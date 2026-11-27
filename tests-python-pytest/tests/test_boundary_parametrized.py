"""
Parametrized Boundary Tests

Uses @pytest.mark.parametrize for decimal precision, currency mismatch,
same-account transfer, and amount boundary validation.
"""

import uuid
import pytest


class TestBoundaryParametrized:
    """Parametrized tests for edge cases and boundary conditions."""

    # ─── Decimal Precision Tests ────────────────────────────────────────────────

    @pytest.mark.parametrize(
        "amount,description",
        [
            (0.01, "minimum decimal precision"),
            (0.99, "sub-dollar decimal"),
            (1.50, "standard decimal"),
            (999.99, "large amount with cents"),
            (10000.00, "round large amount"),
        ],
        ids=["0.01_min_precision", "0.99_sub_dollar", "1.50_standard", "999.99_large", "10000_round"],
    )
    def test_decimal_precision_transfers(
        self, api_client, create_account, ledger_service_url, amount, description
    ):
        """
        Verify transfers work correctly with various decimal precision amounts.
        Amount: {amount} ({description})
        """
        source = create_account(f"Decimal Source {amount}", "USD", 50000.00)
        dest = create_account(f"Decimal Dest {amount}", "USD", 100.00)

        response = api_client.post(
            f"{ledger_service_url}/transfers",
            json={
                "from_account_id": source["id"],
                "to_account_id": dest["id"],
                "amount": amount,
                "idempotency_key": str(uuid.uuid4()),
            },
        )

        assert response.status_code == 201, \
            f"Transfer of {amount} ({description}) should succeed, got {response.status_code}: {response.text}"

        data = response.json()
        assert data["amount"] == pytest.approx(amount, abs=0.01), \
            f"Response amount should be {amount}"

        # Verify balances
        source_resp = api_client.get(f"http://localhost:8081/accounts/{source['id']}")
        dest_resp = api_client.get(f"http://localhost:8081/accounts/{dest['id']}")
        assert source_resp.json()["balance"] == pytest.approx(50000.00 - amount, abs=0.01)
        assert dest_resp.json()["balance"] == pytest.approx(100.00 + amount, abs=0.01)

    # ─── Currency Mismatch Tests ────────────────────────────────────────────────

    @pytest.mark.parametrize(
        "source_currency,dest_currency",
        [
            ("USD", "EUR"),
            ("EUR", "GBP"),
            ("GBP", "USD"),
            ("USD", "INR"),
        ],
        ids=["USD_to_EUR", "EUR_to_GBP", "GBP_to_USD", "USD_to_INR"],
    )
    def test_currency_mismatch_rejected(
        self, api_client, create_account, ledger_service_url,
        source_currency, dest_currency
    ):
        """
        Verify that transfers between accounts with different currencies
        are rejected with a 400 Bad Request.
        """
        source = create_account(f"Curr Source {source_currency}", source_currency, 5000.00)
        dest = create_account(f"Curr Dest {dest_currency}", dest_currency, 1000.00)

        response = api_client.post(
            f"{ledger_service_url}/transfers",
            json={
                "from_account_id": source["id"],
                "to_account_id": dest["id"],
                "amount": 100.00,
                "idempotency_key": str(uuid.uuid4()),
            },
        )

        assert response.status_code == 400, \
            f"Currency mismatch {source_currency}->{dest_currency} should return 400, got {response.status_code}"
        assert "currency" in response.json().get("detail", "").lower() or \
               "mismatch" in response.json().get("detail", "").lower(), \
            "Error should mention currency mismatch"

    # ─── Same-Account Transfer Rejection ────────────────────────────────────────

    def test_same_account_transfer_rejected(
        self, api_client, create_account, ledger_service_url
    ):
        """
        Verify that transferring to the same account is rejected with 422.
        """
        account = create_account("Self Transfer User", "USD", 5000.00)

        response = api_client.post(
            f"{ledger_service_url}/transfers",
            json={
                "from_account_id": account["id"],
                "to_account_id": account["id"],
                "amount": 100.00,
                "idempotency_key": str(uuid.uuid4()),
            },
        )

        assert response.status_code == 422, \
            f"Same-account transfer should return 422, got {response.status_code}"

    # ─── Invalid Amount Tests ───────────────────────────────────────────────────

    @pytest.mark.parametrize(
        "amount,expected_status,description",
        [
            (0, 422, "zero amount"),
            (-1.00, 422, "negative amount"),
            (-0.01, 422, "small negative amount"),
            (-999999.99, 422, "large negative amount"),
        ],
        ids=["zero", "negative_1", "negative_0.01", "large_negative"],
    )
    def test_invalid_amounts_rejected(
        self, api_client, create_account, ledger_service_url,
        amount, expected_status, description
    ):
        """
        Verify that invalid transfer amounts are rejected.
        Amount: {amount} ({description})
        """
        source = create_account(f"Invalid Amt Source {amount}", "USD", 5000.00)
        dest = create_account(f"Invalid Amt Dest {amount}", "USD", 1000.00)

        response = api_client.post(
            f"{ledger_service_url}/transfers",
            json={
                "from_account_id": source["id"],
                "to_account_id": dest["id"],
                "amount": amount,
                "idempotency_key": str(uuid.uuid4()),
            },
        )

        assert response.status_code == expected_status, \
            f"Amount {amount} ({description}) should return {expected_status}, got {response.status_code}"

    # ─── Account Creation Boundary Tests ────────────────────────────────────────

    @pytest.mark.parametrize(
        "owner_name,currency,deposit,should_succeed",
        [
            ("Valid User", "USD", 0.00, True),
            ("Valid User", "EUR", 0.01, True),
            ("Valid User", "GBP", 999999.99, True),
            ("A", "USD", 100.00, True),  # minimum name length
        ],
        ids=["zero_deposit", "min_deposit_EUR", "large_deposit_GBP", "min_name_length"],
    )
    def test_account_creation_boundaries(
        self, api_client, account_service_url,
        owner_name, currency, deposit, should_succeed
    ):
        """
        Verify account creation with various boundary values.
        """
        response = api_client.post(
            f"{account_service_url}/accounts",
            json={
                "owner_name": owner_name,
                "currency": currency,
                "initial_deposit": deposit,
            },
        )

        if should_succeed:
            assert response.status_code == 201, \
                f"Account creation should succeed for {owner_name}/{currency}/{deposit}, got {response.status_code}"
            data = response.json()
            assert data["balance"] == pytest.approx(deposit, abs=0.01)
            assert data["currency"] == currency
        else:
            assert response.status_code in (400, 422), \
                f"Account creation should fail for {owner_name}/{currency}/{deposit}"
