"""
Double-Entry Reconciliation Tests

Verifies the fundamental accounting invariant: total system balance
remains constant across all transfers (zero money creation/loss).
"""

import uuid
import pytest


class TestDoubleEntryReconciliation:
    """Tests proving the double-entry accounting invariant holds."""

    def test_total_balance_invariant_after_batch_transfers(
        self, api_client, create_account, db_connection, ledger_service_url
    ):
        """
        Execute a batch of 5 transfers between various accounts, then verify
        that the total system balance equals the initial total.
        No money should be created or destroyed.
        """
        # Setup: create 4 accounts with known balances
        accounts = [
            create_account("Recon User A", "USD", 10000.00),
            create_account("Recon User B", "USD", 5000.00),
            create_account("Recon User C", "USD", 3000.00),
            create_account("Recon User D", "USD", 2000.00),
        ]

        initial_total = 10000.00 + 5000.00 + 3000.00 + 2000.00  # = 20000.00

        # Verify initial total via SQL
        account_ids = [a["id"] for a in accounts]
        cur = db_connection.cursor()
        placeholders = ",".join(["%s"] * len(account_ids))
        cur.execute(
            f"SELECT SUM(balance) FROM accounts WHERE id IN ({placeholders})",
            account_ids,
        )
        db_initial_total = float(cur.fetchone()[0])
        db_connection.rollback()
        assert db_initial_total == pytest.approx(initial_total, abs=0.01), \
            f"Initial total should be {initial_total}"

        # Execute batch of 5 transfers
        transfers = [
            (accounts[0]["id"], accounts[1]["id"], 500.00),   # A -> B
            (accounts[1]["id"], accounts[2]["id"], 1000.00),  # B -> C
            (accounts[2]["id"], accounts[3]["id"], 750.00),   # C -> D
            (accounts[3]["id"], accounts[0]["id"], 300.00),   # D -> A
            (accounts[0]["id"], accounts[2]["id"], 200.00),   # A -> C
        ]

        for from_id, to_id, amount in transfers:
            resp = api_client.post(
                f"{ledger_service_url}/transfers",
                json={
                    "from_account_id": from_id,
                    "to_account_id": to_id,
                    "amount": amount,
                    "idempotency_key": str(uuid.uuid4()),
                },
            )
            assert resp.status_code == 201, \
                f"Transfer {from_id} -> {to_id} of {amount} failed: {resp.text}"

        # Verify: total balance unchanged
        cur = db_connection.cursor()
        cur.execute(
            f"SELECT SUM(balance) FROM accounts WHERE id IN ({placeholders})",
            account_ids,
        )
        db_final_total = float(cur.fetchone()[0])
        db_connection.rollback()

        assert db_final_total == pytest.approx(initial_total, abs=0.01), \
            f"Total balance should remain {initial_total} after transfers, got {db_final_total}"

    def test_transaction_amounts_balance_with_account_changes(
        self, api_client, create_account, db_connection, ledger_service_url
    ):
        """
        Run reconciliation query: sum of all debit amounts should equal
        sum of all credit amounts across the transactions table.
        """
        # Setup
        source = create_account("Recon Debit User", "USD", 10000.00)
        dest = create_account("Recon Credit User", "USD", 1000.00)

        # Execute multiple transfers
        amounts = [100.00, 250.50, 75.25, 500.00, 33.33]
        for amount in amounts:
            resp = api_client.post(
                f"{ledger_service_url}/transfers",
                json={
                    "from_account_id": source["id"],
                    "to_account_id": dest["id"],
                    "amount": amount,
                    "idempotency_key": str(uuid.uuid4()),
                },
            )
            assert resp.status_code == 201

        total_transferred = sum(amounts)

        # Verify via SQL: total debits = total credits for these accounts
        cur = db_connection.cursor()

        # Sum of amounts where this account was debited (from_account_id)
        cur.execute(
            "SELECT COALESCE(SUM(amount), 0) FROM transactions WHERE from_account_id = %s",
            (source["id"],),
        )
        total_debited = float(cur.fetchone()[0])

        # Sum of amounts where this account was credited (to_account_id)
        cur.execute(
            "SELECT COALESCE(SUM(amount), 0) FROM transactions WHERE to_account_id = %s",
            (dest["id"],),
        )
        total_credited = float(cur.fetchone()[0])
        db_connection.rollback()

        assert total_debited == pytest.approx(total_transferred, abs=0.01), \
            f"Total debited should equal {total_transferred}, got {total_debited}"
        assert total_credited == pytest.approx(total_transferred, abs=0.01), \
            f"Total credited should equal {total_transferred}, got {total_credited}"
        assert total_debited == pytest.approx(total_credited, abs=0.01), \
            "Total debits should equal total credits (double-entry invariant)"

    def test_individual_balance_correctness_after_transfers(
        self, api_client, create_account, db_connection, ledger_service_url
    ):
        """
        Verify that each account's balance matches:
        initial_deposit - SUM(outgoing) + SUM(incoming)
        """
        a = create_account("Balance Check A", "USD", 5000.00)
        b = create_account("Balance Check B", "USD", 3000.00)

        # A sends 1000 to B, then B sends 500 back to A
        api_client.post(
            f"{ledger_service_url}/transfers",
            json={
                "from_account_id": a["id"],
                "to_account_id": b["id"],
                "amount": 1000.00,
                "idempotency_key": str(uuid.uuid4()),
            },
        )
        api_client.post(
            f"{ledger_service_url}/transfers",
            json={
                "from_account_id": b["id"],
                "to_account_id": a["id"],
                "amount": 500.00,
                "idempotency_key": str(uuid.uuid4()),
            },
        )

        # Expected: A = 5000 - 1000 + 500 = 4500, B = 3000 + 1000 - 500 = 3500
        cur = db_connection.cursor()
        cur.execute("SELECT balance FROM accounts WHERE id = %s", (a["id"],))
        a_balance = float(cur.fetchone()[0])
        cur.execute("SELECT balance FROM accounts WHERE id = %s", (b["id"],))
        b_balance = float(cur.fetchone()[0])
        db_connection.rollback()

        assert a_balance == pytest.approx(4500.00, abs=0.01)
        assert b_balance == pytest.approx(3500.00, abs=0.01)
