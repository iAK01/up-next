// Up Next dashboard card: one person's shows as posters; tap one to play its next episode.
// type: custom:up-next-card
// Options: title (default "Up next"), person (always show this person's list).

const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const fmtDay = (iso) => {
  if (!iso) return "";
  const d = new Date(iso.length === 10 ? iso + "T12:00:00" : iso);
  return d.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });
};

// One short line under each poster.
function statusOf(s) {
  const n = s.next;
  if (s.hold === "manual") return { text: "On hold", kind: "off" };
  if (s.hold === "auto" && !s.active) {
    return { text: s.plan?.start ? `Starts ${fmtDay(s.plan.start)}` : "Waiting", kind: "off" };
  }
  if (s.status === "available") return { text: `${n?.code || ""} \u00b7 New`, kind: "new" };
  if (s.status === "upcoming") return { text: n?.air_text ? `Out ${n.air_text}` : "Coming soon", kind: "soon" };
  if (s.status === "unavailable") return { text: "Not on your apps", kind: "off" };
  if (s.status === "unknown") return { text: "Loading", kind: "off" };
  return { text: "Caught up", kind: "off" };
}

class UpNextCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._data = null;
    this._person = null; // picked on this card
    this._busy = null; // show id starting
    this._note = "";
  }

  setConfig(config) {
    this._config = { title: "Up next", ...config };
    this._render();
  }

  set hass(hass) {
    const first = !this._hass;
    this._hass = hass;
    if (first) this._connect();
  }

  connectedCallback() {
    if (this._hass && !this._unsub) this._connect();
  }

  disconnectedCallback() {
    if (this._unsub) this._unsub.then((u) => u()).catch(() => {});
    this._unsub = null;
  }

  _connect() {
    this._unsub = this._hass.connection.subscribeMessage(
      (msg) => {
        if (!msg.ready && this._data?.ready) return; // integration reloading
        this._data = msg;
        this._render();
      },
      { type: "up_next/subscribe" }
    );
    this._unsub.catch((e) => {
      this._data = { ready: false, error: e.message || String(e) };
      this._render();
    });
  }

  getCardSize() {
    return 4;
  }

  getGridOptions() {
    return { columns: 12, min_columns: 6, rows: "auto" };
  }

  _who() {
    const people = this._data?.people || [];
    if (!people.length) return null;
    const pick = this._config.person || this._person || this._data.viewer;
    return people.find((p) => p.toLowerCase() === String(pick || "").toLowerCase()) || people[0];
  }

  _shows(who) {
    return (this._data?.shows || []).filter(
      (s) => !s.on_break && s.status !== "finished" && (!who || !s.who || s.who === "everyone" || s.who === who)
    );
  }

  _render() {
    if (!this.shadowRoot || !this._config) return;
    const d = this._data;
    const people = d?.people || [];
    const who = d?.ready ? this._who() : null;
    const shows = d?.ready ? this._shows(who) : [];
    const chips = people.length && !this._config.person
      ? `<div class="chips">${people.map((p) =>
          `<button class="chip ${p === who ? "on" : ""}" data-person="${esc(p)}">${esc(p)}</button>`).join("")}</div>`
      : "";
    let body;
    if (!d) body = `<div class="empty">Loading</div>`;
    else if (!d.ready) body = `<div class="empty">${esc(d.error || "Up Next isn't set up")}</div>`;
    else if (!shows.length) body = `<div class="empty">No shows yet</div>`;
    else {
      body = `<div class="grid">${shows.map((s) => {
        const st = statusOf(s);
        const busy = this._busy === s.id;
        const can = s.playable && !this._busy;
        return `<div class="tile ${s.playable ? "" : "dim"} ${can ? "can" : ""}" data-id="${esc(s.id)}" role="button" tabindex="${can ? 0 : -1}">
          <div class="poster">
            ${s.poster ? `<img src="${esc(s.poster)}" alt="" loading="lazy">` : `<ha-icon icon="mdi:television-classic"></ha-icon>`}
            ${busy ? `<div class="busy"><ha-icon icon="mdi:loading"></ha-icon></div>` : ""}
          </div>
          <div class="name">${esc(s.title)}</div>
          <div class="st ${st.kind}">${esc(st.text)}</div>
        </div>`;
      }).join("")}</div>`;
    }
    this.shadowRoot.innerHTML = `
      <style>${STYLE}</style>
      <ha-card>
        <div class="head">
          <div class="title">${esc(this._config.title)}</div>
          ${chips}
        </div>
        ${this._note ? `<div class="note">${esc(this._note)}</div>` : ""}
        ${body}
      </ha-card>`;
    this.shadowRoot.querySelectorAll("[data-person]").forEach((b) =>
      b.addEventListener("click", () => {
        this._person = b.dataset.person;
        this._render();
      })
    );
    this.shadowRoot.querySelectorAll(".tile.can").forEach((t) => {
      t.addEventListener("click", () => this._play(t.dataset.id));
      t.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          this._play(t.dataset.id);
        }
      });
    });
  }

  async _play(id) {
    const show = (this._data?.shows || []).find((s) => s.id === id);
    if (!show || this._busy) return;
    this._busy = id;
    this._say(`Starting ${show.title}`);
    try {
      await this._hass.callWS({ type: "up_next/play", show_id: id, person: this._who() });
      this._say(`Playing ${show.title}`);
    } catch (e) {
      this._say(e.message || String(e));
    }
    this._busy = null;
    this._render();
  }

  _say(text) {
    this._note = text;
    this._render();
    clearTimeout(this._noteTimer);
    this._noteTimer = setTimeout(() => {
      this._note = "";
      this._render();
    }, 5000);
  }

  static getStubConfig() {
    return { title: "Up next" };
  }
}

const STYLE = `
  ha-card { padding: 16px; }
  .head { display:flex; align-items:center; justify-content:space-between; gap: 12px; margin-bottom: 12px; }
  .title { font-size: 20px; font-weight: 500; }
  .chips { display:flex; gap: 8px; }
  .chip { font: inherit; font-size: 14px; padding: 6px 14px; border-radius: 18px; cursor: pointer;
          border: 1px solid var(--divider-color); background: none; color: var(--primary-text-color); }
  .chip.on { background: var(--primary-color); border-color: transparent; color: var(--text-primary-color, #fff); }
  .note { color: var(--secondary-text-color); font-size: 14px; margin: -4px 0 12px; }
  .grid { display:grid; grid-template-columns: repeat(auto-fill, minmax(104px, 1fr)); gap: 14px 12px; align-items: start; }
  .tile { min-width: 0; outline: none; }
  .tile.can { cursor: pointer; }
  .tile.dim .poster, .tile.dim .name { opacity: .55; }
  .poster { position: relative; aspect-ratio: 2 / 3; border-radius: 10px; overflow: hidden;
            background: rgba(127,127,127,.18); display:flex; align-items:center; justify-content:center;
            color: var(--secondary-text-color); }
  .poster img { width: 100%; height: 100%; object-fit: cover; display:block; }
  .tile.can:hover .poster, .tile.can:focus-visible .poster { outline: 3px solid var(--primary-color); outline-offset: -3px; }
  .busy { position:absolute; inset:0; background: rgba(0,0,0,.45); display:flex; align-items:center; justify-content:center; color:#fff; }
  .busy ha-icon { --mdc-icon-size: 36px; animation: spin 1s linear infinite; }
  @keyframes spin { to { transform: rotate(360deg); } }
  .name { margin-top: 6px; font-size: 14px; font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .st { font-size: 13px; color: var(--secondary-text-color); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .st.new { color: var(--success-color, #43a047); }
  .st.soon { color: var(--primary-color); }
  .empty { color: var(--secondary-text-color); padding: 12px 0; }
`;

if (!customElements.get("up-next-card")) {
  customElements.define("up-next-card", UpNextCard);
  window.customCards = window.customCards || [];
  window.customCards.push({
    type: "up-next-card",
    name: "Up Next",
    description: "Your shows as posters; tap one to play its next episode.",
  });
}
