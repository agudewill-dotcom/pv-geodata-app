""""DWG binary reader â extract drawing extents from DWG header.

For AC1032 (AutoCAD 2018+), the header variables section contains
EXTMIN and EXTMAX stored as 3D points (3 doubles each).

Strategy: Since the header is compressed in AC1032, we scan the
full file for double-triplet patterns matching expected coordinate ranges.
We look for pairs of EXTMIN/EXTMAX (min followed by max within 24-48 bytes).
"""

from __future__ import annotations

import logging
import math
import struct
from typing import Optional

logger = logging.getLogger(__name__)


def _scan_for_coordinate_pairs(
    data: bytes,
    x_range: tuple[float, float],
    y_range: tuple[float, float],
    max_scan: int = 0,  # 0 = full file
) -> list[tuple[float, float, float, float, int]]:
    """Scan binary data for pairs of (min_x, min_y) / (max_x, max_y).
    
    Returns list of (min_x, min_y, max_x, max_y, offset).
    """
    scan_len = max_scan if max_scan else len(data)
    scan_len = min(scan_len, len(data) - 48)
    
    candidates = []
    
    for i in range(0, scan_len, 1):
        try:
            x1 = struct.unpack_from("<d", data, i)[0]
            if not (x_range[0] <= x1 <= x_range[1]):
                continue
                
            y1 = struct.unpack_from("<d", data, i + 8)[0]
            if not (y_range[0] <= y1 <= y_range[1]):
                continue
            
            z1 = struct.unpack_from("<d", data, i + 16)[0]
            
            # Look for the matching max point shortly after (within 48 bytes)
            for gap in (24, 32, 40, 48):
                j = i + gap
                if j + 24 > len(data):
                    break
                x2 = struct.unpack_from("<d", data, j)[0]
                y2 = struct.unpack_from("<d", data, j + 8)[0]
                z2 = struct.unpack_from("<d", data, j + 16)[0]
                
                if (x_range[0] <= x2 <= x_range[1] and
                    y_range[0] <= y2 <= y_range[1
<truncated 3913 bytes>