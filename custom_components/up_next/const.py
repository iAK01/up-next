"""Constants for Up Next."""

from typing import Final

DOMAIN: Final = "up_next"
NAME: Final = "Up Next"

# Main entry
CONF_MEDIA_PLAYER: Final = "media_player"
CONF_REMOTE: Final = "remote"
CONF_COUNTRY: Final = "country"
CONF_LANGUAGE: Final = "language"
CONF_ANNOUNCE: Final = "announce_entity"
CONF_SUBSCRIPTIONS: Final = "subscriptions"

# Who watches (Apple TV "Who's watching?" screen, left to right)
CONF_PEOPLE: Final = "people"
CONF_PROFILE_WAIT: Final = "profile_wait"
CONF_NETFLIX_PROFILES: Final = "netflix_profiles"
CONF_AUTO_ADD: Final = "auto_add"

DEFAULT_COUNTRY: Final = "NL"
DEFAULT_LANGUAGE: Final = "en"
# Seconds from the Apple TV reporting it's awake to its profile screen taking a press.
# Measured on tvOS 26: 6 s after waking was swallowed, 12 s works every time.
DEFAULT_PROFILE_WAIT: Final = 12
EVERYONE: Final = "everyone"


def parse_people(value: str | list[str] | None) -> list[str]:
    """'Kenneth, Caroline' -> ['Kenneth', 'Caroline'] (order = left to right on screen)."""
    if not value:
        return []
    items = value if isinstance(value, list) else str(value).replace("\n", ",").split(",")
    out: list[str] = []
    for item in items:
        name = str(item).strip()
        if name and name.lower() not in (p.lower() for p in out) and name.lower() != EVERYONE:
            out.append(name)
    return out

# Show subentries
SUBENTRY_SHOW: Final = "show"
CONF_TITLE: Final = "title"
CONF_JW_ID: Final = "jw_id"
CONF_IMDB_ID: Final = "imdb_id"
CONF_SERVICE: Final = "service"
CONF_SEASON: Final = "season"
CONF_EPISODE: Final = "episode"
CONF_QUERY: Final = "query"
CONF_RESULT: Final = "result"
CONF_START: Final = "start"
CONF_LAST_WATCHED: Final = "last_watched"
CONF_NEXT_EPISODE: Final = "next_episode"

START_BEGINNING: Final = "beginning"
START_CAUGHT_UP: Final = "caught_up"
START_SEASON: Final = "season_start"
START_LATEST: Final = "latest"
START_CUSTOM: Final = "custom"

SIGNAL_UPDATED: Final = f"{DOMAIN}_updated"

REFRESH_HOURS: Final = 6
# Fraction of an episode that counts as "watched".
WATCHED_FRACTION: Final = 0.85
