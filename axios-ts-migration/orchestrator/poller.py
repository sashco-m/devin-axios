"""Background thread that polls active Devin sessions for status updates."""

from __future__ import annotations

import threading
from typing import Optional

from orchestrator import devin_client
from orchestrator.config import POLL_INTERVAL_SECONDS
from orchestrator.state import StateDB


class Poller:
    """Periodically polls in-flight sessions and updates batch state."""

    def __init__(self, db: StateDB) -> None:
        self.db = db
        self._stop_event = threading.Event()
        self._thread: Optional[threading.Thread] = None

    def start(self) -> None:
        """Start the polling loop in a daemon thread."""
        self._thread = threading.Thread(target=self._run, daemon=True)
        self._thread.start()

    def stop(self) -> None:
        """Signal the polling thread to stop."""
        self._stop_event.set()
        if self._thread is not None:
            self._thread.join(timeout=10)

    def _run(self) -> None:
        while not self._stop_event.is_set():
            try:
                self._poll_once()
            except Exception as exc:
                print(f"[Poller] Error during poll: {exc}")
            self._stop_event.wait(POLL_INTERVAL_SECONDS)

    def _poll_once(self) -> None:
        in_flight = self.db.get_batches_by_status("in_flight")
        for batch in in_flight:
            if batch.session_id is None:
                continue
            try:
                session = devin_client.get_session(batch.session_id)
            except Exception as exc:
                print(f"[Poller] Failed to poll session {batch.session_id}: {exc}")
                continue

            status_val = session.get("status_enum", "")

            if status_val == "finished":
                structured = session.get("structured_output") or {}
                pr_url = structured.get("pr_url") or session.get("pull_request_url")
                self.db.mark_done(
                    batch_id=batch.id,
                    pr_url=pr_url,
                    tsc_passed=structured.get("tsc_passed"),
                    tests_passed=structured.get("tests_passed"),
                    any_count=structured.get("any_count"),
                )
                print(f"[Poller] Batch {batch.directory} -> done (PR: {pr_url})")

            elif status_val in ("blocked", "stopped"):
                error_msg = session.get("status_message", f"Session {status_val}")
                self.db.mark_failed(batch.id, error_msg)
                print(f"[Poller] Batch {batch.directory} -> failed: {error_msg}")
