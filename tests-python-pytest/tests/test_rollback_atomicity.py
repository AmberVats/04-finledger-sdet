"""
Rollback & Atomicity Validation Tests

Verifies that failed transfers leave NO partial state:
no orphan transaction rows, no partial debits.
"""

import uuid
import pytest


class TestRollbackAtomicity:
    """Tests verifying atomicity: failed transfers leave zero partial state."""

    def test_missing_destination_no_partial_debit(
        self, api_client, create_account, db_connection, ledger_service_url
    ):
        """
        Trigger a failing transfer (destination account doesn't exist).
        Verify via SQL that:
        1. Source balance is unchanged (no partial debit)
        2. No orphan transaction row exists
        """
        source = create_account("Atomic Source", "USD", 5000.00)
        fake_dest_id = str(uuid.uuid4())
        idempotency_key = str(uuid.uuid4())

        # Attempt transfer to non-existent destination
        response = api_client.post(
            f"{ledger_service_url}/transfers",
            json={
                "from_account_id": source["id"],
                "to_account_id": fake_dest_id,
                "amount": 500.00,
                "idempotency_key": idempotency_key,
            },
        )
        assert response.status_code == 404, \
            f"Expected 404 for missing destination, got {response.status_code}"

        # Verify: source balance unchanged
        cur = db_connection.cursor()
        cur.execute("SELECT balance FROM accounts WHERE id = %s", (source["id"],))
        balance = float(cur.fetchone()[0])
        assert balance == pytest.approx(5000.00, abs=0.01), \
            f"Source balance should remain 5000.00 after failed transfer, got {balance}"

        # Verify: no orphan transaction row
        cur.execute(
            "SELECT COUNT(*) FROM transactions WHERE idempotency_key = %s",
            (idempotency_key,),
        )
        count = cur.fetchone()[0]
        db_connection.rollback()
        assert count == 0, \
            f"No transaction row should exist for failed transfer, found {count}"

    def test_insufficient_funds_no_partial_records(
        self, api_client, create_account, db_connection, ledger_service_url
    ):
        """
        Trigger a transfer with insufficient funds.
        Verify via SQL that no partial debit or orphan transaction exists.
        """
        source = create_account("Low Balance User", "USD", 100.00)
        dest = create_account("Would-be Recipient", "USD", 500.00)
        idempotency_key = str(uuid.uuid4())

        # Attempt transfer exceeding balance
        response = api_client.post(
            f"{ledger_service_url}/transfers",
            json={
                "from_account_id": source["id"],
                "to_account_id": dest["id"],
                "amount": 999.00,
                "idempotency_key": idempotency_key,
            },
        )
        assert response.status_code == 422, \
            f"Expected 422 for insufficient funds, got {response.status_code}"

        # Verify: both balances unchanged
        cur = db_connection.cursor()
        cur.execute("SELECT balance FROM accounts WHERE id = %s", (source["id"],))
        source_balance = float(cur.fetchone()[0])
        cur.execute("SELECT balance FROM accounts WHERE id = %s", (dest["id"],))
        dest_balance = float(cur.fetchone()[0])

        assert source_balance == pytest.approx(100.00, abs=0.01), \
            f"Source balance should remain 100.00, got {source_balance}"
        assert dest_balance == pytest.approx(500.00, abs=0.01), \
            f"Dest balance should remain 500.00, got {dest_balance}"

        # Verify: no transaction row
        cur.execute(
            "SELECT COUNT(*) FROM transactions WHERE idempotency_key = %s",
            (idempotency_key,),
        )
        count = cur.fetchone()[0]
        db_connection.rollback()
        assert count == 0, f"No transaction row should exist, found {count}"

    def test_frozen_account_no_partial_records(
        self, api_client, create_account, db_connection, ledger_service_url
    ):
        """
        Trigger a transfer from a frozen account.
        Verify via SQL that no partial debit or orphan transaction exists.
        """
        # Use pre-seeded frozen account
        frozen_account_id = "a0000000-0000-0000-0000-000000000004"
        dest = create_account("Frozen Test Dest", "USD", 500.00)
        idempotency_key = str(uuid.uuid4())

        response = api_client.post(
            f"{ledger_service_url}/transfers",
            json={
                "from_account_id": frozen_account_id,
                "to_account_id": dest["id"],
                "amount": 100.00,
                "idempotency_key": idempotency_key,
            },
        )
        assert response.status_code == 403, \
            f"Expected 403 for frozen account, got {response.status_code}"

        # Verify: frozen account balance unchanged
        cur = db_connection.cursor()
        cur.execute("SELECT balance FROM accounts WHERE id = %s", (frozen_account_id,))
        frozen_balance = float(cur.fetchone()[0])
        assert frozen_balance == pytest.approx(0.00, abs=0.01), \
            f"Frozen account balance should remain 0.00, got {frozen_balance}"

        # Verify: no transaction row
        cur.execute(
            "SELECT COUNT(*) FROM transactions WHERE idempotency_key = %s",
            (idempotency_key,),
        )
        count = cur.fetchone()[0]
        db_connection.rollback()
        assert count == 0, f"No transaction row should exist, found {count}"

    def test_missing_source_no_partial_records(
        self, api_client, create_account, db_connection, ledger_service_url
    ):
        """
        Trigger a transfer from a non-existent source account.
        Verify no orphan transaction row exists.
        """
        fake_source_id = str(uuid.uuid4())
        dest = create_account("Orphan Check Dest", "USD", 1000.00)
        idempotency_key = str(uuid.uuid4())

        response = api_client.post(
            f"{ledger_service_url}/transfers",
            json={
                "from_account_id": fake_source_id,
                "to_account_id": dest["id"],
                "amount": 100.00,
                "idempotency_key": idempotency_key,
            },
        )
        assert response.status_code == 404

        # Verify: destination balance unchanged
        cur = db_connection.cursor()
        cur.execute("SELECT balance FROM accounts WHERE id = %s", (dest["id"],))
        dest_balance = float(cur.fetchone()[0])
        assert dest_balance == pytest.approx(1000.00, abs=0.01)

        # Verify: no transaction row
        cur.execute(
            "SELECT COUNT(*) FROM transactions WHERE idempotency_key = %s",
            (idempotency_key,),
        )
        count = cur.fetchone()[0]
        db_connection.rollback()
        assert count == 0
