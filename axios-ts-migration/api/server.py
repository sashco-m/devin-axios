"""FastAPI app exposing /api/status for the migration dashboard."""

from __future__ import annotations

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from orchestrator.state import StateDB

app = FastAPI(title="axios TypeScript Migration API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def _get_db() -> StateDB:
    return StateDB()


@app.get("/api/status")
def get_status() -> dict:
    """Return full migration state for the dashboard."""
    db = _get_db()
    try:
        batches = db.get_all_batches()

        total_files = sum(len(b.files) for b in batches)
        done_files = sum(len(b.files) for b in batches if b.status == "done")
        in_flight_files = sum(len(b.files) for b in batches if b.status == "in_flight")
        pending_files = sum(len(b.files) for b in batches if b.status == "pending")
        failed_files = sum(len(b.files) for b in batches if b.status == "failed")

        percent_complete = int(done_files / total_files * 100) if total_files else 0

        batch_list = []
        for b in batches:
            batch_list.append(
                {
                    "directory": b.directory,
                    "status": b.status,
                    "files": b.files,
                    "session_id": b.session_id,
                    "pr_url": b.pr_url,
                    "branch": b.branch,
                    "base_branch": b.base_branch,
                    "tsc_passed": b.tsc_passed,
                    "tests_passed": b.tests_passed,
                    "any_count": b.any_count,
                    "started_at": b.started_at,
                    "finished_at": b.finished_at,
                    "error": b.error,
                }
            )

        return {
            "summary": {
                "total": total_files,
                "done": done_files,
                "in_flight": in_flight_files,
                "pending": pending_files,
                "failed": failed_files,
                "percent_complete": percent_complete,
            },
            "batches": batch_list,
        }
    finally:
        db.close()
