# axios TypeScript Migration Automation

Automates the migration of the [axios](https://github.com/axios/axios) JavaScript codebase to TypeScript using the [Devin API](https://docs.devin.ai). Sessions run sequentially (one per directory), creating stacked PRs so humans can review each batch independently. A real-time web dashboard surfaces all progress.

## Architecture

```
orchestrator/   Python — scans the repo, spawns Devin sessions, polls for completion
api/            FastAPI — serves /api/status for the dashboard
dashboard/      React + Vite + Tailwind — real-time migration dashboard
```

## Migration Order

Sessions run in this fixed sequence so foundational types are available to later modules:

| Step | Directory       | ~Files |
|------|-----------------|--------|
| 1    | `lib/cancel/`   | 3      |
| 2    | `lib/defaults/` | 2      |
| 3    | `lib/core/`     | 9      |
| 4    | `lib/platform/` | 7      |
| 5    | `lib/env/`      | 4      |
| 6    | `lib/adapters/` | 4      |
| 7    | `lib/helpers/`  | 31     |

## Prerequisites

- Python 3.10+
- Node.js 18+
- A [Devin API key](https://app.devin.ai/settings)
- A GitHub fork of axios connected to Devin

## Setup

```bash
# 1. Clone this repo
cd axios-ts-migration

# 2. Install Python dependencies
pip install -e .

# 3. Configure environment
cp .env.example .env
# Edit .env with your DEVIN_API_KEY, GITHUB_REPO, PLAYBOOK_ID

# 4. Install dashboard dependencies
cd dashboard && npm install && cd ..
```

## Usage

### CLI Commands

```bash
# Scan the repo and seed the database (run once)
python -m orchestrator.main scan

# Start the orchestrator loop (keeps running, spawns sessions)
python -m orchestrator.main run

# Print current status to terminal
python -m orchestrator.main status

# Retry a failed batch
python -m orchestrator.main retry lib/core/
```

### API Server

```bash
# Start the API server (separate terminal)
cd axios-ts-migration
uvicorn api.server:app --port 8000
```

### Dashboard

```bash
# Start the dashboard dev server (separate terminal)
cd axios-ts-migration/dashboard
npm run dev
```

Open http://localhost:5173 to view the dashboard.

## How It Works

1. **Scan** — The scanner clones the target repo, discovers `.js` files in each directory, and seeds the SQLite database with one batch per directory.

2. **Orchestrate** — The orchestrator loop picks the next pending batch, builds a detailed prompt from the template, and creates a Devin session via the API. Only one session runs at a time to ensure each session sees previously committed TypeScript files.

3. **Poll** — A background thread polls the Devin API for session status. When a session finishes, it extracts structured output (tsc pass/fail, `any` count, PR URL) and updates the database.

4. **Dashboard** — The React dashboard polls `/api/status` every 15 seconds and displays real-time progress: overall completion, per-directory status, PR links, and quality metrics.

## Devin Session Prompt

Each session receives a prompt that instructs Devin to:
- Check out a new branch from the previous batch's branch (stacked PRs)
- Rename `.js` → `.ts` and add full type annotations
- Import shared types from already-migrated files
- Run `npx tsc --noEmit` and fix all errors
- Run the test suite and fix any failures
- Open a pull request

## .env Variables

| Variable             | Description                          |
|----------------------|--------------------------------------|
| `DEVIN_API_KEY`      | Devin API bearer token               |
| `GITHUB_REPO`        | HTTPS URL of the target GitHub repo  |
| `GITHUB_BASE_BRANCH` | Base branch (default: `main`)        |
| `PLAYBOOK_ID`        | Devin playbook ID for migration task |
| `API_PORT`           | Port for the FastAPI server          |

## Database

State is stored in `migration.db` (SQLite). The `batches` table tracks:
- Directory, files list, status (`pending` / `in_flight` / `done` / `failed`)
- Devin session ID, branch names, PR URL
- Structured output: `tsc_passed`, `tests_passed`, `any_count`
- Timestamps for started/finished

## Playbook

Create a Devin Playbook titled **"TypeScript Migration — Single Directory"** with the procedure outlined in the TRD. Store the returned `playbook_id` in `.env`.
