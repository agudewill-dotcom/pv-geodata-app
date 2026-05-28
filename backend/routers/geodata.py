""""Geodata detection, fetching, status, and override endpoints."""

from __future__ import annotations

import logging
from typing import Any

from fastapi import APIRouter, File, Request, UploadFile

from models.schemas import DetectRequest, GeodataStatus
from routers.photos import get_photo_points

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/geodata", tags=["geodata"])

@router.post("/detect")
async def detect_project_area(body: DetectRequest, request: Request) -> dict[str, Any]:
    return {}

@router.post("/fetch")
async def fetch_geodata(request: Request) -> dict[str, Any]:
    return {}

@router.post("/override")
async def override_geodata(body: dict[str, Any]) -> dict[str, Any]:
    return {}