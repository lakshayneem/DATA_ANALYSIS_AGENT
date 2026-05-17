"""In-memory session store: maps sandbox_id → session data."""
from __future__ import annotations

_sessions: dict[str, dict] = {}


def set_session(sandbox_id: str, schema: str) -> None:
    _sessions[sandbox_id] = {"schema": schema}


def get_schema(sandbox_id: str) -> str | None:
    entry = _sessions.get(sandbox_id)
    return entry["schema"] if entry else None


def has_session(sandbox_id: str) -> bool:
    return sandbox_id in _sessions


def remove_session(sandbox_id: str) -> None:
    _sessions.pop(sandbox_id, None)
