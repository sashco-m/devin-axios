"""Thin wrapper around the Devin REST API."""

from __future__ import annotations

import time
from typing import Any, Optional

import httpx

from orchestrator.config import DEVIN_API_BASE, DEVIN_API_KEY, MAX_RETRIES

_HEADERS = {
    "Authorization": f"Bearer {DEVIN_API_KEY}",
    "Content-Type": "application/json",
}

_STRUCTURED_OUTPUT_SCHEMA: dict[str, Any] = {
    "type": "object",
    "properties": {
        "files_migrated": {"type": "array", "items": {"type": "string"}},
        "tsc_passed": {"type": "boolean"},
        "tests_passed": {"type": "boolean"},
        "pr_url": {"type": "string"},
        "any_count": {
            "type": "integer",
            "description": "Number of `any` types used",
        },
    },
}


def _request_with_retry(
    method: str,
    url: str,
    *,
    json_body: Optional[dict[str, Any]] = None,
) -> httpx.Response:
    """Make an HTTP request with exponential backoff on 429 / 5xx."""
    for attempt in range(MAX_RETRIES):
        try:
            resp = httpx.request(
                method,
                url,
                headers=_HEADERS,
                json=json_body,
                timeout=30.0,
            )
            if resp.status_code in (429, 500, 502, 503, 504):
                wait = 2**attempt
                print(f"  Retryable status {resp.status_code}, waiting {wait}s...")
                time.sleep(wait)
                continue
            resp.raise_for_status()
            return resp
        except httpx.HTTPStatusError:
            raise
        except httpx.HTTPError as exc:
            if attempt == MAX_RETRIES - 1:
                raise
            wait = 2**attempt
            print(f"  HTTP error ({exc}), retrying in {wait}s...")
            time.sleep(wait)
    # Should not reach here, but satisfy type checker
    raise RuntimeError("Max retries exceeded")


# ------------------------------------------------------------------
# Public API
# ------------------------------------------------------------------


def create_session(
    prompt: str,
    playbook_id: str,
    tags: list[str],
) -> dict[str, Any]:
    """Create a new Devin session. Returns the session payload."""
    body: dict[str, Any] = {
        "prompt": prompt,
        "idempotent": True,
        "tags": tags,
        "structured_output_schema": _STRUCTURED_OUTPUT_SCHEMA,
    }
    if playbook_id:
        body["playbook_id"] = playbook_id
    resp = _request_with_retry(
        "POST",
        f"{DEVIN_API_BASE}/v1/sessions",
        json_body=body,
    )
    return resp.json()


def get_session(session_id: str) -> dict[str, Any]:
    """Get the current status of a Devin session."""
    resp = _request_with_retry(
        "GET",
        f"{DEVIN_API_BASE}/v1/sessions/{session_id}",
    )
    return resp.json()


def send_message(session_id: str, message: str) -> dict[str, Any]:
    """Send a follow-up message to an active Devin session."""
    resp = _request_with_retry(
        "POST",
        f"{DEVIN_API_BASE}/v1/sessions/{session_id}/message",
        json_body={"message": message},
    )
    return resp.json()
