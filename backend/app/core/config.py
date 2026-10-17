"""Configuration settings for SynchroGov backend."""

import os
from pathlib import Path
from dotenv import load_dotenv

# Path resolution: find .env from project root or backend dir
CURRENT_FILE = Path(__file__).resolve()
APP_DIR = CURRENT_FILE.parent.parent
BACKEND_DIR = APP_DIR.parent
PROJECT_ROOT = BACKEND_DIR.parent

root_env = PROJECT_ROOT / ".env"
backend_env = BACKEND_DIR / ".env"

if root_env.exists():
    load_dotenv(root_env)
elif backend_env.exists():
    load_dotenv(backend_env)
else:
    load_dotenv()

# Database URL: default to local zero-cost SQLite with WAL mode
DEFAULT_SQLITE_PATH = BACKEND_DIR / "synchrogov.db"
DATABASE_URL = os.getenv("DATABASE_URL", f"sqlite:///{DEFAULT_SQLITE_PATH}")

ENVIRONMENT = os.getenv("ENVIRONMENT", "local")
PROJECT_NAME = "SynchroGov"
API_V1_PREFIX = "/api/v1"
