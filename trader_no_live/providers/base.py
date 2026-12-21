"""Provider-neutral contracts for live football feeds."""
from dataclasses import dataclass, asdict
from typing import Any, Protocol

@dataclass(frozen=True)
class NormalizedEvent:
    provider: str
    provider_event_id: str
    match_id: str
    event_type: str
    team_side: str | None
    period: str | None
    clock_minute: int | None
    clock_second: int | None
    added_time_minute: int | None
    event_timestamp_utc: str | None
    received_at_utc: str
    time_precision: str
    raw: dict[str, Any]
    def to_dict(self): return asdict(self)

@dataclass(frozen=True)
class NormalizedSnapshot:
    provider: str
    match_id: str
    home_id: str | None
    away_id: str | None
    home_name: str
    away_name: str
    status: str
    minute: int | None
    period: str | None
    home_goals: int | None
    away_goals: int | None
    home_corners: int | None
    away_corners: int | None
    prematch_home_1x2: float | None
    prematch_draw_1x2: float | None
    prematch_away_1x2: float | None
    live_odds: dict[str, Any] | None
    statistics: dict[str, Any]
    observed_at_utc: str
    raw: dict[str, Any]
    def to_dict(self): return asdict(self)

class LiveFootballProvider(Protocol):
    name: str
    def list_live_matches(self) -> list[dict[str, Any]]: ...
    def get_match(self, match_id: str) -> dict[str, Any]: ...
