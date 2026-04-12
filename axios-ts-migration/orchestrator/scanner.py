"""Walk lib/ in the target repo clone and build the batch list."""

from __future__ import annotations

import subprocess
import tempfile
from pathlib import Path

from orchestrator.config import GITHUB_BASE_BRANCH, GITHUB_REPO, MIGRATION_ORDER
from orchestrator.state import StateDB


def _clone_repo(dest: Path) -> None:
    """Shallow-clone the target repo to inspect its file tree."""
    subprocess.run(
        [
            "git",
            "clone",
            "--depth",
            "1",
            "--branch",
            GITHUB_BASE_BRANCH,
            GITHUB_REPO,
            str(dest),
        ],
        check=True,
        capture_output=True,
        text=True,
    )


def _collect_js_files(repo_root: Path, directory: str) -> list[str]:
    """Return a sorted list of .js file paths relative to repo root."""
    target = repo_root / directory
    if not target.is_dir():
        return []
    files: list[str] = []
    for p in sorted(target.rglob("*.js")):
        files.append(str(p.relative_to(repo_root)))
    return files


def scan_and_seed(db: StateDB) -> int:
    """Clone the repo, discover JS files per directory, seed the DB.

    Returns the number of batches created.
    """
    if db.batch_count() > 0:
        print("Database already seeded. Use a fresh DB or clear it first.")
        return 0

    with tempfile.TemporaryDirectory() as tmp:
        repo_root = Path(tmp) / "repo"
        print(f"Cloning {GITHUB_REPO} (branch {GITHUB_BASE_BRANCH})...")
        _clone_repo(repo_root)

        created = 0
        for entry in MIGRATION_ORDER:
            directory = entry["directory"]
            seq = int(entry["sequence_order"])
            files = _collect_js_files(repo_root, directory)
            if not files:
                print(f"  WARNING: no .js files found in {directory}, skipping")
                continue
            db.insert_batch(directory=directory, files=files, sequence_order=seq)
            print(f"  Batch {seq}: {directory} — {len(files)} file(s)")
            created += 1

    print(f"\nSeeded {created} batch(es).")
    return created
