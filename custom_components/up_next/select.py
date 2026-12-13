"""'Watching' select: who's in front of the TV (set when the TV is turned on for someone)."""

from __future__ import annotations

from homeassistant.components.select import SelectEntity
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback

from . import UpNextConfigEntry
from .entity import UpNextEntity
from .manager import UpNextManager


async def async_setup_entry(
    hass: HomeAssistant,
    entry: UpNextConfigEntry,
    async_add_entities: AddConfigEntryEntitiesCallback,
) -> None:
    if entry.runtime_data.people:
        async_add_entities([WatchingSelect(entry.runtime_data)])


class WatchingSelect(UpNextEntity, SelectEntity):
    """Changing it only says who's watching; it doesn't touch the TV."""

    _attr_translation_key = "watching"
    _attr_icon = "mdi:account-eye"

    def __init__(self, manager: UpNextManager) -> None:
        super().__init__(manager, "watching")
        self._attr_options = list(manager.people)

    @property
    def current_option(self) -> str | None:
        return self.manager.viewer

    async def async_select_option(self, option: str) -> None:
        self.manager.set_viewer(option)
