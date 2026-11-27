"""
PyTest configuration and shared fixtures for FinLedger test suite.
"""

import uuid
import pytest
import httpx
import psycopg2
import psycopg2.extras


# ─── Configuration ──────────────────────────────────────────────────────────────

ACCOUNT_SERVICE_URL = "http://localhost:8081"
LEDGER_SERVICE_URL = "http://localhost:8082"

DB_CONFIG = {
    "host": "localhost",
    "port": 5432,
    "dbname": "finledger",
    "user": "finledger",
    "password": "finledger123",
}

# Pre-seeded account IDs (from init.sql)
SEED_ACCOUNT_IDS = [
    "a0000000-0000-0000-0000-000000000001",
    "a0000000-0000-0000-0000-000000000002",
    "a0000000-0000-0000-0000-000000000003",
    "a0000000-0000-0000-0000-000000000004",
]


# ─── Fixtures ───────────────────────────────────────────────────────────────────

@pytest.fixture(scope="session")
def db_connection():
    """Create a PostgreSQL database connection for the test session."""
    conn = psycopg2.connect(**DB_CONFIG)
    conn.autocommit = False
    yield conn
    conn.close()


@pytest.fixture
def db_cursor(db_connection):
    """Provide a database cursor that rolls back after each test."""
    cur = db_connection.cursor(cursor_factory=psycopg2.extras.RealDictCursor)
    yield cur
    db_connection.rollback()
    cur.close()


@pytest.fixture(scope="session")
def api_client():
    """Provide a shared HTTP client for the test session."""
    with httpx.Client(timeout=30.0) as client:
        yield client


@pytest.fixture
def account_service_url():
    """Return the account service base URL."""
    return ACCOUNT_SERVICE_URL


@pytest.fixture
def ledger_service_url():
    """Return the ledger service base URL."""
    return LEDGER_SERVICE_URL


@pytest.fixture
def create_account(api_client, account_service_url):
    """
    Factory fixture: creates an account via the API and returns the response dict.
    Usage: account = create_account("Owner Name", "USD", 1000.00)
    """
    created_ids = []

    def _create(owner_name="Test User", currency="USD", initial_deposit=1000.00):
        response = api_client.post(
            f"{account_service_url}/accounts",
            json={
                "owner_name": owner_name,
                "currency": currency,
                "initial_deposit": initial_deposit,
            },
        )
        assert response.status_code == 201, f"Failed to create account: {response.text}"
        data = response.json()
        created_ids.append(data["id"])
        return data

    yield _create

    # Cleanup: we don't delete accounts to avoid FK issues, but this tracks them


@pytest.fixture
def create_transfer(api_client, ledger_service_url):
    """
    Factory fixture: creates a transfer via the API and returns the response dict.
    """

    def _create(from_account_id, to_account_id, amount, idempotency_key=None):
        if idempotency_key is None:
            idempotency_key = str(uuid.uuid4())
        response = api_client.post(
            f"{ledger_service_url}/transfers",
            json={
                "from_account_id": from_account_id,
                "to_account_id": to_account_id,
                "amount": amount,
                "idempotency_key": idempotency_key,
            },
        )
        return response

    yield _create


@pytest.fixture
def unique_key():
    """Generate a unique idempotency key."""
    return str(uuid.uuid4())
