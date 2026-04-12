"""CLI entrypoint: scan | run | status | retry."""

from __future__ import annotations

import sys

from orchestrator import orchestrator as orch
from orchestrator.scanner import scan_and_seed
from orchestrator.state import StateDB


def _print_status(db: StateDB) -> None:
    """Print a human-readable status table."""
    batches = db.get_all_batches()
    if not batches:
        print("No batches found. Run 'scan' first.")
        return

    total_files = sum(len(b.files) for b in batches)
    done_files = sum(len(b.files) for b in batches if b.status == "done")

    print(f"\n{'='*70}")
    print(f"  axios TypeScript Migration — {done_files}/{total_files} files")
    if total_files:
        pct = int(done_files / total_files * 100)
        bar = "█" * (pct // 2) + "░" * (50 - pct // 2)
        print(f"  [{bar}] {pct}%")
    print(f"{'='*70}\n")

    header = f"  {'Directory':<20} {'Status':<12} {'Files':<8} {'PR':<30} {'tsc':<6} {'any':<5}"
    print(header)
    print("  " + "─" * 80)

    status_icons = {
        "done": "✅ Done",
        "in_flight": "⚙️  Active",
        "pending": "⏳ Pending",
        "failed": "❌ Failed",
    }

    for b in batches:
        status_str = status_icons.get(b.status, b.status)
        files_str = f"{len(b.files)}" if b.status != "done" else f"{len(b.files)}/{len(b.files)}"
        pr_str = b.pr_url or "—"
        if len(pr_str) > 28:
            pr_str = pr_str[-28:]
        tsc_str = "✓" if b.tsc_passed else ("✗" if b.tsc_passed is False else "—")
        any_str = str(b.any_count) if b.any_count is not None else "—"
        row = f"  {b.directory:<20} {status_str:<12} {files_str:<8}"
        row += f" {pr_str:<30} {tsc_str:<6} {any_str:<5}"
        print(row)

        if b.error:
            print(f"    └─ Error: {b.error}")

    print()


def _retry(db: StateDB, directory: str) -> None:
    """Reset a failed batch back to pending."""
    batch = db.get_batch_by_directory(directory)
    if batch is None:
        # Try adding trailing slash
        batch = db.get_batch_by_directory(directory.rstrip("/") + "/")
    if batch is None:
        print(f"Batch not found for directory: {directory}")
        sys.exit(1)
    if batch.status not in ("failed", "done"):
        print(f"Batch {directory} is '{batch.status}', not failed/done. Nothing to retry.")
        return
    db.reset_to_pending(batch.id)
    print(f"Reset {directory} to pending. Run 'run' to restart.")


def main() -> None:
    if len(sys.argv) < 2:
        print("Usage: python -m orchestrator.main <scan|run|status|retry> [args]")
        sys.exit(1)

    command = sys.argv[1]
    db = StateDB()

    try:
        if command == "scan":
            scan_and_seed(db)
        elif command == "run":
            orch.run(db)
        elif command == "status":
            _print_status(db)
        elif command == "retry":
            if len(sys.argv) < 3:
                print("Usage: python -m orchestrator.main retry <directory>")
                sys.exit(1)
            _retry(db, sys.argv[2])
        else:
            print(f"Unknown command: {command}")
            sys.exit(1)
    finally:
        db.close()


if __name__ == "__main__":
    main()
