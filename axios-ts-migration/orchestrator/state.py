"""SQLite state layer for batches and sessions."""

from __future__ import annotations

import json
import sqlite3
from dataclasses import dataclass, field
from datetime import datetime, timezone
from typing import Optional

from orchestrator.config import DB_PATH


@dataclass
class Batch:
    id: int = 0
    directory: str = ""
    files: list[str] = field(default_factory=list)
    status: str = "pending"  # pending | in_flight | done | failed
    sequence_order: int = 0
    session_id: Optional[str] = None
    branch: Optional[str] = None
    base_branch: Optional[str] = None
    pr_url: Optional[str] = None
    started_at: Optional[str] = None
    finished_at: Optional[str] = None
    error: Optional[str] = None
    # Structured output fields (populated from Devin response)
    tsc_passed: Optional[bool] = None
    tests_passed: Optional[bool] = None
    any_count: Optional[int] = None


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


class StateDB:
    """Thin wrapper around SQLite for migration state."""

    def __init__(self, db_path: str = DB_PATH) -> None:
        self.db_path = db_path
        self.conn = sqlite3.connect(db_path, check_same_thread=False)
        self.conn.row_factory = sqlite3.Row
        self._create_tables()

    def _create_tables(self) -> None:
        self.conn.execute(
            """
            CREATE TABLE IF NOT EXISTS batches (
                id             INTEGER PRIMARY KEY AUTOINCREMENT,
                directory      TEXT NOT NULL,
                files          TEXT NOT NULL DEFAULT '[]',
                status         TEXT NOT NULL DEFAULT 'pending',
                sequence_order INTEGER NOT NULL,
                session_id     TEXT,
                branch         TEXT,
                base_branch    TEXT,
                pr_url         TEXT,
                started_at     TEXT,
                finished_at    TEXT,
                error          TEXT,
                tsc_passed     INTEGER,
                tests_passed   INTEGER,
                any_count      INTEGER
            )
            """
        )
        self.conn.commit()

    # ------------------------------------------------------------------
    # Helpers
    # ------------------------------------------------------------------

    @staticmethod
    def _row_to_batch(row: sqlite3.Row) -> Batch:
        return Batch(
            id=row["id"],
            directory=row["directory"],
            files=json.loads(row["files"]),
            status=row["status"],
            sequence_order=row["sequence_order"],
            session_id=row["session_id"],
            branch=row["branch"],
            base_branch=row["base_branch"],
            pr_url=row["pr_url"],
            started_at=row["started_at"],
            finished_at=row["finished_at"],
            error=row["error"],
            tsc_passed=bool(row["tsc_passed"]) if row["tsc_passed"] is not None else None,
            tests_passed=bool(row["tests_passed"]) if row["tests_passed"] is not None else None,
            any_count=row["any_count"],
        )

    # ------------------------------------------------------------------
    # CRUD
    # ------------------------------------------------------------------

    def insert_batch(self, directory: str, files: list[str], sequence_order: int) -> int:
        cur = self.conn.execute(
            """
            INSERT INTO batches (directory, files, sequence_order)
            VALUES (?, ?, ?)
            """,
            (directory, json.dumps(files), sequence_order),
        )
        self.conn.commit()
        return cur.lastrowid  # type: ignore[return-value]

    def get_all_batches(self) -> list[Batch]:
        rows = self.conn.execute(
            "SELECT * FROM batches ORDER BY sequence_order"
        ).fetchall()
        return [self._row_to_batch(r) for r in rows]

    def get_batches_by_status(self, status: str) -> list[Batch]:
        rows = self.conn.execute(
            "SELECT * FROM batches WHERE status = ? ORDER BY sequence_order",
            (status,),
        ).fetchall()
        return [self._row_to_batch(r) for r in rows]

    def get_batch_by_directory(self, directory: str) -> Optional[Batch]:
        row = self.conn.execute(
            "SELECT * FROM batches WHERE directory = ?", (directory,)
        ).fetchone()
        return self._row_to_batch(row) if row else None

    def mark_in_flight(
        self,
        batch_id: int,
        session_id: str,
        branch: str,
        base_branch: str,
    ) -> None:
        self.conn.execute(
            """
            UPDATE batches
            SET status = 'in_flight',
                session_id = ?,
                branch = ?,
                base_branch = ?,
                started_at = ?
            WHERE id = ?
            """,
            (session_id, branch, base_branch, _now_iso(), batch_id),
        )
        self.conn.commit()

    def mark_done(
        self,
        batch_id: int,
        pr_url: Optional[str] = None,
        tsc_passed: Optional[bool] = None,
        tests_passed: Optional[bool] = None,
        any_count: Optional[int] = None,
    ) -> None:
        self.conn.execute(
            """
            UPDATE batches
            SET status = 'done',
                pr_url = ?,
                finished_at = ?,
                tsc_passed = ?,
                tests_passed = ?,
                any_count = ?
            WHERE id = ?
            """,
            (
                pr_url,
                _now_iso(),
                int(tsc_passed) if tsc_passed is not None else None,
                int(tests_passed) if tests_passed is not None else None,
                any_count,
                batch_id,
            ),
        )
        self.conn.commit()

    def mark_failed(self, batch_id: int, error: str) -> None:
        self.conn.execute(
            """
            UPDATE batches
            SET status = 'failed',
                finished_at = ?,
                error = ?
            WHERE id = ?
            """,
            (_now_iso(), error, batch_id),
        )
        self.conn.commit()

    def reset_to_pending(self, batch_id: int) -> None:
        self.conn.execute(
            """
            UPDATE batches
            SET status = 'pending',
                session_id = NULL,
                branch = NULL,
                base_branch = NULL,
                pr_url = NULL,
                started_at = NULL,
                finished_at = NULL,
                error = NULL,
                tsc_passed = NULL,
                tests_passed = NULL,
                any_count = NULL
            WHERE id = ?
            """,
            (batch_id,),
        )
        self.conn.commit()

    def batch_count(self) -> int:
        row = self.conn.execute("SELECT COUNT(*) as cnt FROM batches").fetchone()
        return row["cnt"]

    def close(self) -> None:
        self.conn.close()
