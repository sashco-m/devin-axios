"""Main orchestration loop: spawns Devin sessions and advances the queue."""

from __future__ import annotations

import time
from typing import Optional

from orchestrator import devin_client
from orchestrator.config import (
    GITHUB_BASE_BRANCH,
    GITHUB_REPO,
    PLAYBOOK_ID,
    POLL_INTERVAL_SECONDS,
)
from orchestrator.poller import Poller
from orchestrator.state import Batch, StateDB

_PROMPT_TEMPLATE = """\
You are migrating a specific directory of the axios library from JavaScript to TypeScript.

Repository: {github_repo_url}
Branch to create: {branch_name}
Base branch: {base_branch}

Your task:
1. Checkout a new branch `{branch_name}` from `{base_branch}`
2. Migrate ONLY the following files (do not touch any other files):
   {file_list}
3. For each file:
   - Rename .js → .ts
   - Add TypeScript types. Be specific — avoid `any` unless truly unavoidable.
   - If a type is already defined in a previously migrated file (imported from a .ts file
     in the same repo), import it — do not re-declare it.
   - Preserve all runtime behaviour exactly.
4. After migrating all files, run `npx tsc --noEmit` from the repo root.
   Fix ALL type errors before proceeding. Do not open a PR if tsc reports errors.
5. Run the existing test suite (`npm test`). Fix any failures caused by your changes.
6. Open a pull request from `{branch_name}` into `{base_branch}` with a clear
   description of what was migrated.

Definition of done: tsc passes (strict mode), tests pass, PR is open.
Do not modify package.json, tsconfig.json, or any files outside {directory}.
"""


def _branch_name(directory: str) -> str:
    """Derive a branch name from a directory path like 'lib/cancel/'."""
    slug = directory.replace("lib/", "").strip("/")
    return f"ts-migration/{slug}"


def _build_prompt(batch: Batch, base_branch: str) -> str:
    branch = _branch_name(batch.directory)
    file_list = "\n   ".join(batch.files)
    return _PROMPT_TEMPLATE.format(
        github_repo_url=GITHUB_REPO,
        branch_name=branch,
        base_branch=base_branch,
        file_list=file_list,
        directory=batch.directory,
    )


def _resolve_base_branch(db: StateDB) -> str:
    """Return the branch of the last completed batch, or the default base branch."""
    done_batches = db.get_batches_by_status("done")
    if done_batches:
        last_done = done_batches[-1]
        if last_done.branch:
            return last_done.branch
    return GITHUB_BASE_BRANCH


def _start_next_batch(db: StateDB) -> Optional[Batch]:
    """Pick the next pending batch and create a Devin session for it.

    Returns the batch if one was started, None otherwise.
    """
    pending = db.get_batches_by_status("pending")
    if not pending:
        return None

    next_batch = pending[0]
    base_branch = _resolve_base_branch(db)
    branch = _branch_name(next_batch.directory)
    prompt = _build_prompt(next_batch, base_branch)

    tags = ["ts-migration", next_batch.directory.strip("/")]

    print(f"\n{'='*60}")
    print(f"Starting session for {next_batch.directory}")
    print(f"  Branch: {branch}  (base: {base_branch})")
    print(f"  Files:  {len(next_batch.files)}")
    print(f"{'='*60}\n")

    response = devin_client.create_session(
        prompt=prompt,
        playbook_id=PLAYBOOK_ID,
        tags=tags,
    )

    session_id = response.get("session_id", "")
    db.mark_in_flight(
        batch_id=next_batch.id,
        session_id=session_id,
        branch=branch,
        base_branch=base_branch,
    )
    print(f"  Session created: {session_id}")
    return next_batch


def run(db: StateDB) -> None:
    """Main orchestrator loop. Runs until all batches are done or failed."""
    poller = Poller(db)
    poller.start()
    print("[Orchestrator] Started. Polling every", POLL_INTERVAL_SECONDS, "seconds.")

    try:
        while True:
            all_batches = db.get_all_batches()
            in_flight = [b for b in all_batches if b.status == "in_flight"]
            pending = [b for b in all_batches if b.status == "pending"]
            done = [b for b in all_batches if b.status == "done"]
            failed = [b for b in all_batches if b.status == "failed"]

            # Check termination conditions
            if not pending and not in_flight:
                print("\n[Orchestrator] All batches processed.")
                print(f"  Done: {len(done)}  Failed: {len(failed)}")
                break

            # Only one session at a time
            if not in_flight and pending:
                _start_next_batch(db)

            time.sleep(POLL_INTERVAL_SECONDS)

    except KeyboardInterrupt:
        print("\n[Orchestrator] Interrupted by user.")
    finally:
        poller.stop()
        print("[Orchestrator] Stopped.")
