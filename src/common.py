"""Shared paths, config loading and small I/O helpers for every pipeline stage."""
from __future__ import annotations

import hashlib
import json
import logging
import os
import unicodedata
from functools import lru_cache
from pathlib import Path
from typing import Any, Iterable

import pandas as pd
import yaml

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
OUT = ROOT / "out"
CACHE = ROOT / "cache"
TEXT_DIR = DATA / "text"
MANUAL_TEXT_DIR = DATA / "manual_text"
EXTRACTIONS_DIR = DATA / "extractions"
WEB_DATA = ROOT / "web" / "src" / "data"

log = logging.getLogger("mathpulse")


def setup_logging(level: int = logging.INFO) -> None:
    logging.basicConfig(level=level, format="%(asctime)s %(levelname)-7s %(name)s: %(message)s", datefmt="%H:%M:%S")


@lru_cache(maxsize=1)
def config() -> dict[str, Any]:
    with open(ROOT / "config.yaml", encoding="utf-8") as fh:
        return yaml.safe_load(fh)


def load_env() -> None:
    """Load a git-ignored .env file (KEY=VALUE lines) without extra dependencies."""
    env = ROOT / ".env"
    if not env.exists():
        return
    for line in env.read_text().splitlines():
        line = line.strip()
        if line and not line.startswith("#") and "=" in line:
            k, v = line.split("=", 1)
            os.environ.setdefault(k.strip(), v.strip().strip('"'))


def sha256(text: str) -> str:
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def read_csv(path: Path) -> pd.DataFrame:
    return pd.read_csv(path, dtype=str, keep_default_na=False)


def write_csv(df: pd.DataFrame, path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    df.to_csv(path, index=False)


def read_jsonl(path: Path) -> list[dict]:
    if not path.exists():
        return []
    with open(path, encoding="utf-8") as fh:
        return [json.loads(line) for line in fh if line.strip()]


def write_jsonl(rows: Iterable[dict], path: Path) -> int:
    path.parent.mkdir(parents=True, exist_ok=True)
    n = 0
    with open(path, "w", encoding="utf-8") as fh:
        for r in rows:
            fh.write(json.dumps(r, ensure_ascii=False) + "\n")
            n += 1
    return n


def write_json(obj: Any, path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with open(path, "w", encoding="utf-8") as fh:
        json.dump(obj, fh, ensure_ascii=False, indent=2, default=str)
        fh.write("\n")


def read_json(path: Path) -> Any:
    with open(path, encoding="utf-8") as fh:
        return json.load(fh)


def truthy(v: Any) -> bool:
    return str(v).strip().lower() in {"true", "1", "yes", "y", "t"}


def fold_name(name: str) -> str:
    """Case- and accent-insensitive key for matching person names."""
    s = unicodedata.normalize("NFKD", name)
    s = "".join(c for c in s if not unicodedata.combining(c))
    return " ".join(s.lower().replace(".", " ").replace("-", " ").split())


def stage_log(stage: str, n_in: int, n_out: int, n_dropped: int, **extra: Any) -> dict:
    """Every stage logs counts in, out and dropped (design section 5)."""
    entry = {"stage": stage, "in": n_in, "out": n_out, "dropped": n_dropped, **extra}
    log.info("%s: in=%d out=%d dropped=%d %s", stage, n_in, n_out, n_dropped, extra or "")
    path = OUT / "stage_log.json"
    existing = read_json(path) if path.exists() else {}
    existing[stage] = entry
    write_json(existing, path)
    return entry
