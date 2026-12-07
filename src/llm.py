"""Provider-agnostic LLM wrapper with a content-addressed cache.

Cache key = sha256(model + prompt_version + text). A cached response is reused on every
later run, so `--offline` rebuilds never call a model.

Providers
- "anthropic": Claude Messages API, structured output via a forced tool whose input schema
  is generated from the pydantic Extraction model; temperature 0; one retry on invalid JSON.
- "agent": reads data/extractions/<sid>.json, extractions produced during curation by a
  Claude Code research agent following src/prompts/extract_v1.md and the same schema.
"""
from __future__ import annotations

import json
import os
from pathlib import Path

from pydantic import ValidationError

from .common import CACHE, EXTRACTIONS_DIR, ROOT, config, load_env, log, read_json, sha256, write_json
from .schemas import Extraction

PROMPT_PATH = ROOT / "src" / "prompts" / "extract_v1.md"


class ExtractionError(RuntimeError):
    pass


def _model_label() -> str:
    c = config()["llm"]
    return c["agent_model_label"] if c["provider"] == "agent" else c["model"]


def cache_key(text: str) -> str:
    c = config()["llm"]
    return sha256(_model_label() + c["prompt_version"] + text)


def _cache_path(key: str) -> Path:
    return CACHE / "llm" / f"{key}.json"


def _call_anthropic(source_id: str, text: str) -> dict:
    import anthropic

    load_env()
    if not os.environ.get("ANTHROPIC_API_KEY"):
        raise ExtractionError("ANTHROPIC_API_KEY not set (put it in .env) or switch llm.provider")
    c = config()["llm"]
    client = anthropic.Anthropic()
    tool = {
        "name": "record_extraction",
        "description": "Record the voices and claims extracted from the source.",
        "input_schema": Extraction.model_json_schema(),
    }
    user = f"source_id: {source_id}\n\nSOURCE TEXT START\n{text}\nSOURCE TEXT END"
    last_err: Exception | None = None
    for attempt in range(2):  # one retry on invalid output, then log
        msg = client.messages.create(
            model=c["model"],
            max_tokens=c["max_tokens"],
            temperature=c["temperature"],
            system=PROMPT_PATH.read_text(encoding="utf-8"),
            tools=[tool],
            tool_choice={"type": "tool", "name": "record_extraction"},
            messages=[{"role": "user", "content": user}],
        )
        block = next((b for b in msg.content if b.type == "tool_use"), None)
        try:
            if block is None:
                raise ExtractionError("no tool_use block")
            return Extraction.model_validate(block.input).model_dump()
        except (ValidationError, ExtractionError) as exc:
            last_err = exc
            log.warning("%s: invalid extraction on attempt %d: %s", source_id, attempt + 1, exc)
    raise ExtractionError(f"{source_id}: invalid output after retry: {last_err}")


def _call_agent(source_id: str, text: str) -> dict:  # noqa: ARG001 - same signature as other providers
    path = EXTRACTIONS_DIR / f"{source_id}.json"
    if not path.exists():
        raise ExtractionError(f"{source_id}: no agent extraction at {path.relative_to(ROOT)}")
    return Extraction.model_validate(read_json(path)).model_dump()


def extract(source_id: str, text: str, offline: bool) -> tuple[dict, bool]:
    """Return (extraction, cache_hit)."""
    key = cache_key(text)
    path = _cache_path(key)
    if path.exists():
        return read_json(path)["response"], True
    provider = config()["llm"]["provider"]
    if provider == "anthropic" and offline:
        raise ExtractionError(f"{source_id}: not in cache and --offline forbids API calls")
    fn = {"anthropic": _call_anthropic, "agent": _call_agent}[provider]
    response = fn(source_id, text)
    write_json({"model": _model_label(), "prompt_version": config()["llm"]["prompt_version"],
                "source_id": source_id, "text_sha256": sha256(text), "response": response}, path)
    return response, False


def dumps(obj: dict) -> str:
    return json.dumps(obj, ensure_ascii=False)
