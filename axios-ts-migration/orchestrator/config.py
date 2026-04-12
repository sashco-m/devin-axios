"""Load configuration from .env file and environment variables."""

import os
from pathlib import Path

from dotenv import load_dotenv

# Load .env from project root (one level up from orchestrator/)
_env_path = Path(__file__).resolve().parent.parent / ".env"
load_dotenv(_env_path)

DEVIN_API_KEY: str = os.environ.get("DEVIN_API_KEY", "")
GITHUB_REPO: str = os.environ.get("GITHUB_REPO", "")
GITHUB_BASE_BRANCH: str = os.environ.get("GITHUB_BASE_BRANCH", "main")
PLAYBOOK_ID: str = os.environ.get("PLAYBOOK_ID", "")
API_PORT: int = int(os.environ.get("API_PORT", "8000"))

DEVIN_API_BASE = "https://api.devin.ai"

# Polling / orchestrator timing
POLL_INTERVAL_SECONDS: int = int(os.environ.get("POLL_INTERVAL_SECONDS", "30"))
MAX_RETRIES: int = 5

# Database path
DB_PATH: str = os.environ.get(
    "DB_PATH",
    str(Path(__file__).resolve().parent.parent / "migration.db"),
)

# Fixed migration order
MIGRATION_ORDER: list[dict[str, str]] = [
    {"directory": "lib/cancel/", "sequence_order": 1},
    {"directory": "lib/defaults/", "sequence_order": 2},
    {"directory": "lib/core/", "sequence_order": 3},
    {"directory": "lib/platform/", "sequence_order": 4},
    {"directory": "lib/env/", "sequence_order": 5},
    {"directory": "lib/adapters/", "sequence_order": 6},
    {"directory": "lib/helpers/", "sequence_order": 7},
]
