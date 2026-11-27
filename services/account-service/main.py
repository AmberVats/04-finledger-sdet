"""
FinLedger Account Service
Manages accounts and balances (Port 8081)
"""

import os
import uuid
import logging
from datetime import datetime
from contextlib import asynccontextmanager
from typing import Optional

import psycopg2
import psycopg2.extras
from fastapi import FastAPI, HTTPException, status
from pydantic import BaseModel, Field, field_validator

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("account-service")

# Register UUID adapter for psycopg2
psycopg2.extras.register_uuid()

# Database configuration
DB_CONFIG = {
    "host": os.getenv("DB_HOST", "postgres"),
    "port": int(os.getenv("DB_PORT", "5432")),
    "dbname": os.getenv("DB_NAME", "finledger"),
    "user": os.getenv("DB_USER", "finledger"),
    "password": os.getenv("DB_PASSWORD", "finledger123"),
}


def get_db_connection():
    """Create a new database connection."""
    return psycopg2.connect(**DB_CONFIG)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan handler."""
    logger.info("Account Service starting up...")
    # Verify DB connection
    try:
        conn = get_db_connection()
        conn.close()
        logger.info("Database connection verified.")
    except Exception as e:
        logger.error(f"Database connection failed: {e}")
    yield
    logger.info("Account Service shutting down...")


app = FastAPI(
    title="FinLedger Account Service",
    description="Manages accounts and balances",
    version="1.0.0",
    lifespan=lifespan,
)


# ─── Pydantic Models ───────────────────────────────────────────────────────────

class CreateAccountRequest(BaseModel):
    owner_name: str = Field(..., min_length=1, max_length=255)
    currency: str = Field(default="USD", pattern="^[A-Z]{3}$")
    initial_deposit: float = Field(default=0.0, ge=0.0)

    @field_validator("currency")
    @classmethod
    def validate_currency(cls, v):
        allowed = {"USD", "EUR", "GBP", "INR", "JPY"}
        if v not in allowed:
            raise ValueError(f"Currency must be one of {allowed}")
        return v


class AdjustBalanceRequest(BaseModel):
    amount: float = Field(..., description="Positive for credit, negative for debit")
    reference: Optional[str] = None


class AccountResponse(BaseModel):
    id: str
    owner_name: str
    currency: str
    balance: float
    status: str
    created_at: str


class HealthResponse(BaseModel):
    status: str
    service: str
    timestamp: str


# ─── Health Check ───────────────────────────────────────────────────────────────

@app.get("/health", response_model=HealthResponse)
async def health_check():
    """Health check endpoint."""
    try:
        conn = get_db_connection()
        cur = conn.cursor()
        cur.execute("SELECT 1")
        cur.close()
        conn.close()
        return HealthResponse(
            status="UP",
            service="account-service",
            timestamp=datetime.utcnow().isoformat(),
        )
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database connection failed",
        )


# ─── Create Account ────────────────────────────────────────────────────────────

@app.post("/accounts", response_model=AccountResponse, status_code=status.HTTP_201_CREATED)
async def create_account(request: CreateAccountRequest):
    """Create a new account with optional initial deposit."""
    account_id = uuid.uuid4()
    now = datetime.utcnow()

    try:
        conn = get_db_connection()
        cur = conn.cursor()
        cur.execute(
            """
            INSERT INTO accounts (id, owner_name, currency, balance, status, created_at)
            VALUES (%s, %s, %s, %s, 'ACTIVE', %s)
            RETURNING id, owner_name, currency, balance, status, created_at
            """,
            (account_id, request.owner_name, request.currency, request.initial_deposit, now),
        )
        row = cur.fetchone()

        # Audit log
        cur.execute(
            """
            INSERT INTO audit_log (entity_type, entity_id, action, details)
            VALUES ('ACCOUNT', %s, 'CREATED', %s)
            """,
            (account_id, psycopg2.extras.Json({
                "owner_name": request.owner_name,
                "currency": request.currency,
                "initial_deposit": request.initial_deposit,
            })),
        )

        conn.commit()
        cur.close()
        conn.close()

        return AccountResponse(
            id=str(row[0]),
            owner_name=row[1],
            currency=row[2],
            balance=float(row[3]),
            status=row[4],
            created_at=row[5].isoformat(),
        )
    except Exception as e:
        logger.error(f"Error creating account: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to create account: {str(e)}",
        )


# ─── Get Account ───────────────────────────────────────────────────────────────

@app.get("/accounts/{account_id}", response_model=AccountResponse)
async def get_account(account_id: str):
    """Fetch account details by ID."""
    try:
        uuid.UUID(account_id)
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid account ID format. Must be a valid UUID.",
        )

    try:
        conn = get_db_connection()
        cur = conn.cursor()
        cur.execute(
            "SELECT id, owner_name, currency, balance, status, created_at FROM accounts WHERE id = %s",
            (account_id,),
        )
        row = cur.fetchone()
        cur.close()
        conn.close()

        if row is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Account {account_id} not found",
            )

        return AccountResponse(
            id=str(row[0]),
            owner_name=row[1],
            currency=row[2],
            balance=float(row[3]),
            status=row[4],
            created_at=row[5].isoformat(),
        )
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching account: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to fetch account: {str(e)}",
        )


# ─── Adjust Balance (Internal endpoint for ledger-service) ─────────────────────

@app.post("/accounts/{account_id}/adjust", response_model=AccountResponse)
async def adjust_balance(account_id: str, request: AdjustBalanceRequest):
    """
    Internal endpoint called by ledger-service to adjust account balance.
    Positive amount = credit, negative amount = debit.
    """
    try:
        uuid.UUID(account_id)
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid account ID format",
        )

    try:
        conn = get_db_connection()
        cur = conn.cursor()

        # Get current account
        cur.execute(
            "SELECT id, owner_name, currency, balance, status, created_at FROM accounts WHERE id = %s FOR UPDATE",
            (account_id,),
        )
        row = cur.fetchone()

        if row is None:
            cur.close()
            conn.close()
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Account {account_id} not found",
            )

        current_balance = float(row[3])
        account_status = row[4]

        # Check if account is frozen
        if account_status == "FROZEN":
            cur.close()
            conn.close()
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Account {account_id} is frozen. Cannot adjust balance.",
            )

        # Check if account is closed
        if account_status == "CLOSED":
            cur.close()
            conn.close()
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Account {account_id} is closed. Cannot adjust balance.",
            )

        # Check for sufficient funds on debit
        new_balance = current_balance + request.amount
        if new_balance < 0:
            cur.close()
            conn.close()
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=f"Insufficient funds. Current balance: {current_balance}, requested debit: {abs(request.amount)}",
            )

        # Update balance
        cur.execute(
            "UPDATE accounts SET balance = %s WHERE id = %s RETURNING id, owner_name, currency, balance, status, created_at",
            (new_balance, account_id),
        )
        updated = cur.fetchone()

        # Audit log
        cur.execute(
            """
            INSERT INTO audit_log (entity_type, entity_id, action, details)
            VALUES ('ACCOUNT', %s, 'BALANCE_ADJUSTED', %s)
            """,
            (account_id, psycopg2.extras.Json({
                "previous_balance": current_balance,
                "adjustment": request.amount,
                "new_balance": new_balance,
                "reference": request.reference,
            })),
        )

        conn.commit()
        cur.close()
        conn.close()

        return AccountResponse(
            id=str(updated[0]),
            owner_name=updated[1],
            currency=updated[2],
            balance=float(updated[3]),
            status=updated[4],
            created_at=updated[5].isoformat(),
        )
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error adjusting balance: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to adjust balance: {str(e)}",
        )


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8081)
