"""
End-to-End Persistence Tests

Verifies that API operations correctly persist data in PostgreSQL.
Calls the API, then queries the database directly to validate row state.
"""

import uuid
import pytest


class TestE2EPersistence:
    """End-to-end tests verifying API calls persist correctly to PostgreSQL."""

    def test_transfer_persists_transaction_row(
        self, api_client, create_account, db_connection, ledger_service_url
    ):
        """
        Call POST /transfers, then query PostgreSQL to assert exact
        transactions row state and updated account balances.
        """
        # Setup: create two accounts
        source = create_account("Persist Source", "USD", 5000.00)
        dest = create_account("Persist Dest", "USD", 1000.00)
        idempotency_key = str(uuid.uuid4())
        transfer_amount = 250.00

        # Act: execute transfer via API
        response = api_client.post(
            f"{ledger_service_url}/transfers",
            json={
                "from_account_id": source["id"],
                "to_account_id": dest["id"],
                "amount": transfer_amount,
                "idempotency_key": idempotency_key,
            },
        )
        assert response.status_code == 201, f"Transfer failed: {response.text}"
        transfer_data = response.json()

        # Verify: query transactions table
        cur = db_connection.cursor()
        cur.execute(
            "SELECT from_account_id, to_account_id, amount, status, idempotency_key "
            "FROM transactions WHERE id = %s",
            (transfer_data["id"],),
        )
        row = cur.fetchone()
        db_connection.rollback()

        assert row is not None, "Transaction row should exist in database"
        assert str(row[0]) == source["id"], "from_account_id should match source"
        assert str(row[1]) == dest["id"], "to_account_id should match destination"
        assert float(row[2]) == transfer_amount, "Amount should match transfer amount"
        assert row[3] == "COMPLETED", "Status should be COMPLETED"
        assert row[4] == idempotency_key, "Idempotency key should match"

        # Verify: check updated balances in accounts table
        cur = db_connection.cursor()
        cur.execute("SELECT balance FROM accounts WHERE id = %s", (source["id"],))
        source_balance = float(cur.fetchone()[0])

        cur.execute("SELECT balance FROM accounts WHERE id = %s", (dest["id"],))
        dest_balance = float(cur.fetchone()[0])
        db_connection.rollback()

        assert source_balance == pytest.approx(5000.00 - transfer_amount, abs=0.01), \
            f"Source balance should be debited. Expected {5000.00 - transfer_amount}, got {source_balance}"
        assert dest_balance == pytest.approx(1000.00 + transfer_amount, abs=0.01), \
            f"Dest balance should be credited. Expected {1000.00 + transfer_amount}, got {dest_balance}"

    def test_create_account_persists_to_database(
        self, create_account, db_connection
    ):
        """
        Create an account via the API and verify the row exists in the
        accounts table with correct field values.
        """
        # Act
        account = create_account("DB Verify User", "EUR", 7777.77)

        # Verify: query accounts table directly
        cur = db_connection.cursor()
        cur.execute(
            "SELECT id, owner_name, currency, balance, status FROM accounts WHERE id = %s",
            (account["id"],),
        )
        row = cur.fetchone()
        db_connection.rollback()

        assert row is not None, "Account row should exist in database"
        assert str(row[0]) == account["id"], "ID should match"
        assert row[1] == "DB Verify User", "Owner name should match"
        assert row[2] == "EUR", "Currency should match"
        assert float(row[3]) == pytest.approx(7777.77, abs=0.01), "Balance should match initial deposit"
        assert row[4] == "ACTIVE", "Status should be ACTIVE"

    def test_transfer_creates_audit_log_entry(
        self, api_client, create_account, db_connection, ledger_service_url
    ):
        """
        Verify that a completed transfer creates an audit_log entry.
        """
        source = create_account("Audit Source", "USD", 3000.00)
        dest = create_account("Audit Dest", "USD", 500.00)

        response = api_client.post(
            f"{ledger_service_url}/transfers",
            json={
                "from_account_id": source["id"],
                "to_account_id": dest["id"],
                "amount": 100.00,
                "idempotency_key": str(uuid.uuid4()),
            },
        )
        assert response.status_code == 201
        transfer_id = response.json()["id"]

        # Check audit log
        cur = db_connection.cursor()
        cur.execute(
            "SELECT entity_type, action, details FROM audit_log "
            "WHERE entity_id = %s AND entity_type = 'TRANSACTION'",
            (transfer_id,),
        )
        audit_row = cur.fetchone()
        db_connection.rollback()

        assert audit_row is not None, "Audit log entry should exist for transfer"
        assert audit_row[0] == "TRANSACTION"
        assert audit_row[1] == "TRANSFER_COMPLETED"
