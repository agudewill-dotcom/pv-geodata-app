""""DWG to DXF online conversion using Aspose.CAD Cloud API.

Uses the direct POST /cad/saveAs endpoint â no cloud storage needed.
The file is sent as multipart form data and the converted result is returned.

Auth: JWT token obtained via /connect/token using App SID + App Key.
"""

from __future__ import annotations

import logging
import os
from typing import Optional

import httpx

logger = logging.getLogger(__name__)

# Aspose Cloud configuration
# Set via environment variables or directly below
_APP_SID = os.environ.get("ASPOSE_APP_SID", "7ada7530-ff72-47f1-bd2e-b3e57e8ab25d")
_APP_KEY = os.environ.get("ASPOSE_APP_KEY", "")
_BASE_URL = "https://api.aspose.cloud/v3.0"
_AUTH_URL = "https://api.aspose.cloud/connect/token"
_TIMEOUT = 120.0


async def _get_jwt_token() -> Optional[str]:
    """Obtain JWT token from Aspose Cloud OAuth2 endpoint."""
    if not _APP_SID or not _APP_KEY:
        logger.warning("Aspose credentials not fully configured (need both SID and KEY)")
        return None
    
    async with httpx.AsyncClient(timeout=30.0) as client:
        try:
            resp = await client.post(
                _AUTH_URL,
                data={
                    "grant_type": "client_credentials",
                    "client_id": _APP_SID,
                    "client_secret": _APP_KEY,
                },
                headers={"Content-Type": "application/x-www-form-urlencoded"},
            )
            resp.raise_for_status()
            token_data = resp.json()
            token = token_data.get("access_token")
            if token:
                logger.info("Aspose Cloud: JWT token obtained successfully")
                return token
            else:
                logger.error("Aspose Cloud: No access_token in response: %s", token_data)
                return None
        except Exception as exc:
            logger.error("Aspose Cloud: Failed to get JWT token: %s", exc)
            return N
<truncated 2424 bytes>