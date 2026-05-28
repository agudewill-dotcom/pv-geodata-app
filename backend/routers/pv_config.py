""""PV module configuration endpoints."""

from __future__ import annotations

import logging
from typing import Any

from fastapi import APIRouter

from models.pv_schemas import PVProjectConfig, PVTableConfig, PVConfigUpdateRequest

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/pv", tags=["pv-config"])

# In-memory PV configuration
_pv_config = PVProjectConfig()


@router.get("/config")
async def get_pv_config() -> dict[str, Any]:
    """Get the current PV project configuration."""
    return _pv_config.model_dump()


@router.post("/config")
async def update_pv_config(body: PVConfigUpdateRequest) -> dict[str, Any]:
    """Update a specific table configuration."""
    global _pv_config

    idx = body.table_index
    # Extend tables list if needed
    while len(_pv_config.tables) <= idx:
        _pv_config.tables.append(PVTableConfig(name=f"Table {len(_pv_config.tables) + 1}"))

    _pv_config.tables[idx] = body.config
    _pv_config.active_table_index = idx

    return {
        "success": True,
        "config": _pv_config.model_dump(),
        "message": f"Table '{body.config.name}' updated.",
    }


@router.post("/add-table")
async def add_table(config: PVTableConfig) -> dict[str, Any]:
    """Add a new table configuration."""
    global _pv_config
    _pv_config.tables.append(config)
    idx = len(_pv_config.tables) - 1
    _pv_config.active_table_index = idx

    return {
        "success": True,
        "table_index": idx,
        "config": _pv_config.model_dump(),
    }


@router.delete("/table/{index}")
async def remove_table(index: int) -> dict[str, Any]:
    """Remove a table configuration."""
    global _pv_config
    if 0 <= index < len(_pv_config.tables) and len(_pv_config.tables) > 1:
        del _pv_config.tables[index]
        _pv_config.active_table_index = max(0, min(_pv_config.active_table_index, len(_pv_config.tables) - 1))
        
    return {
        "success": True,
        "config": _pv_config.model_dump(),
    }