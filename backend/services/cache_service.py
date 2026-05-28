""""Local file-cache for orthophoto tiles and elevation rasters."""

from __future__ import annotations

import hashlib
import logging
import shutil
from pathlib import Path
from typing import Optional

logger = logging.getLogger(__name__)


class CacheService:
    """Simple disk-based cache keyed by (category, hash)."""

    def __init__(self, base_dir: str = "./cache") -> None:
        self.base = Path(base_dir)
        self.base.mkdir(parents=True, exist_ok=True)

    @staticmethod
    def _make_key(*parts: str) -> str:
        raw = "|".join(str(p) for p in parts)
        return hashlib.sha256(raw.encode()).hexdigest()[:16]

    def _category_dir(self, category: str) -> Path:
        d = self.base / category
        d.mkdir(parents=True, exist_ok=True)
        return d

    def get_cached(self, category: str, *key_parts: str) -> Optional[Path]:
        """Return cached file path if it exists, else None."""
        key = self._make_key(*key_parts)
        cat_dir = self._category_dir(category)
        matches = list(cat_dir.glob(f"{key}.*"))
        if matches:
            logger.debug("Cache hit: %s/%s", category, key)
            return matches[0]
        return None

    def store(
        self,
        category: str,
        data: bytes,
        extension: str = ".tif",
        *key_parts: str,
    ) -> Path:
        """Write *data* to cache, return its path."""
        key = self._make_key(*key_parts)
        dest = self._category_dir(category) / f"{key}{extension}"
        dest.write_bytes(data)
        logger.info(f"Cached {len(data)} bytes to {dest}")
        return dest

    def clear(self, category: Optional[str] = None) -> None:
        if category:
            cat_dir = self._category_dir(category)
            if cat_dir.exists():
                shutil.rmtree(cat_dir)
        else:
            if self.base.exists():
                shutil.rmtree(self.base)
            self.base.mkdir(parents=True, exist_ok=True)

    def stats(self) -> dict:
        total_size = 0
        file_count = 0
        categories = {}
        for cat_dir in self.base.iterdir():
            if cat_dir.is_dir():
                cat_size = 0
                cat_count = 0
                for f in cat_dir.rglob("*"):
                    if f.is_file():
                        cat_size += f.stat().st_size
                        cat_count += 1
                categories[cat_dir.name] = cat_count
                total_size += cat_size
                file_count += cat_count
        return {
            "file_count": file_count,
            "total_size_mb": round(total_size / (1024 * 1024), 2),
            "categories": categories,
        }