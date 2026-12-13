"""'Play up next' button (expose this one to Alexa)."""

from __future__ import annotations

from homeassistant.components.button import ButtonEntity
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback
from homeassistant.util import slugify

from . import UpNextConfigEntry
from .entity import UpNextEntity
from .manager import UpNextManager


async def async_setup_entry(
    hass: HomeAssistant,
    entry: UpNextConfigEntry,
    async_add_entities: AddConfigEntryEntitiesCallback,
) -> None:
    mgr = entry.runtime_data
    async_add_entities(
        [PlayUpNextButton(mgr), PlaySecondaryButton(mgr)]
        + [PlayForPersonButton(mgr, p) for p in mgr.people]
    )


class PlayUpNextButton(UpNextEntity, ButtonEntity):
    _attr_translation_key = "play_up_next"
    _attr_icon = "mdi:play-circle"

    def __init__(self, manager: UpNextManager) -> None:
        # unique id kept from v0.1 so the Alexa label / entity id survive
        super().__init__(manager, "play_favorite")

    async def async_press(self) -> None:
        await self.manager.async_play_next()


class PlaySecondaryButton(UpNextEntity, ButtonEntity):
    _attr_translation_key = "play_secondary"
    _attr_icon = "mdi:play-circle-outline"

    def __init__(self, manager: UpNextManager) -> None:
        super().__init__(manager, "play_secondary")

    async def async_press(self) -> None:
        await self.manager.async_play_next("secondary")


class PlayForPersonButton(UpNextEntity, ButtonEntity):
    """Next episode from one person's list (turns the TV on for them if it's off)."""

    _attr_translation_key = "play_person"
    _attr_icon = "mdi:play-circle"

    def __init__(self, manager: UpNextManager, person: str) -> None:
        super().__init__(manager, f"play_person_{slugify(person)}")
        self._person = person
        self._attr_translation_placeholders = {"person": person}

    async def async_press(self) -> None:
        await self.manager.async_play_next(person=self._person)
