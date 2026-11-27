"""
FinLedger Ledger Service
Manages fund transfers between accounts (Port 8082)
"""

import os
import uuid
import logging
from datetime import datetime
from contextlib import asynccontextmanager
from typing import Optional

import httpx
import psycopg2
import psycopg2.extras
from fastapi import FastAPI, HTTPException, status
from pydantic import BaseModel, Field, field_validator

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("ledger-service")

# Register UUID adapter
psycopg2.extras.register_uuid()

# Service configuration
ACCOUNT_SERVICE_URL = os.getenv("ACCOUNT_SERVICE_URL", "http://account-service:8081")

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
    logger.info("Ledger Service starting up...")
    try:
        conn = get_db_connection()
        conn.close()
        logger.info("Database connection verified.")
    except Exception as e:
        logger.error(f"Database connection failed: {e}")
    yield
    logger.info("Ledger Service shutting down...")


app = FastAPI(
    title="FinLedger Ledger Service",
    description="Manages fund transfers between accounts",
    version="1.0.0",
    lifespan=lifespan,
)


# ─── Pydantic Models ───────────────────────────────────────────────────────────

class TransferRequest(BaseModel):
    from_account_id: str = Field(..., description="Source account UUID")
    to_account_id: str = Field(..., description="Destination account UUID")
    amount: float = Field(..., gt=0, description="Transfer amount (must be > 0)")
    idempotency_key: str = Field(..., min_length=1, max_length=255)

    @field_validator("from_account_id", "to_account_id")
    @classmethod
    def validate_uuid(cls, v):
        try:
            uuid.UUID(v)
        except ValueError:
            raise ValueError("Must be a valid UUID")
        return v

    @field_validator("to_account_id")
    @classmethod
    def validate_different_accounts(cls, v, info):
        if "from_account_id" in info.data and v == info.data["from_account_id"]:
            raise ValueError("Cannot transfer to the same account")
        return v


class TransferResponse(BaseModel):
    id: str
    from_account_id: str
    to_account_id: str
    amount: float
    idempotency_key: str
    status: str
    created_at: str


class HealthResponse(BaseModel):
    status: str
    service: str
    timestamp: str
    dependencies: dict


# ─── Health Check ───────────────────────────────────────────────────────────────

@app.get("/health", response_model=HealthResponse)
async def health_check():
    """Health check endpoint with dependency status."""
    db_status = "UP"
    account_service_status = "UP"

    try:
        conn = get_db_connection()
        cur = conn.cursor()
        cur.execute("SELECT 1")
        cur.close()
        conn.close()
    except Exception:
        db_status = "DOWN"

    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            resp = await client.get(f"{ACCOUNT_SERVICE_URL}/health")
            if resp.status_code != 200:
                account_service_status = "DOWN"
    except Exception:
        account_service_status = "DOWN"

    overall = "UP" if db_status == "UP" and account_service_status == "UP" else "DEGRADED"

    return HealthResponse(
        status=overall,
        service="ledger-service",
        timestamp=datetime.utcnow().isoformat(),
        dependencies={
            "database": db_status,
            "account-service": account_service_status,
        },
    )


# ─── Create Transfer ───────────────────────────────────────────────────────────

@app.post("/transfers", response_model=TransferResponse, status_code=status.HTTP_201_CREATED)
async def create_transfer(request: TransferRequest):
    """
    Transfer funds between two accounts.
    - Verifies both accounts exist via account-service
    - Enforces idempotency_key (409 on duplicate)
    - Rejects insufficient balance (422)
    - Rejects frozen account operations (403)
    """
    conn = None
    try:
        conn = get_db_connection()
        cur = conn.cursor()

        # 1. Check for duplicate idempotency key
        cur.execute(
            "SELECT id, from_account_id, to_account_id, amount, idempotency_key, status, created_at "
            "FROM transactions WHERE idempotency_key = %s",
            (request.idempotency_key,),
        )
        existing = cur.fetchone()
        if existing:
            cur.close()
            conn.close()
            # Return cached response with 409
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail={
                    "message": "Duplicate idempotency key. Returning cached response.",
                    "transfer": {
                        "id": str(existing[0]),
                        "from_account_id": str(existing[1]),
                        "to_account_id": str(existing[2]),
                        "amount": float(existing[3]),
                        "idempotency_key": existing[4],
                        "status": existing[5],
                        "created_at": existing[6].isoformat(),
                    },
                },
            )

        # 2. Verify accounts exist via account-service
        async with httpx.AsyncClient(timeout=10.0) as client:
            # Verify source account
            from_resp = await client.get(f"{ACCOUNT_SERVICE_URL}/accounts/{request.from_account_id}")
            if from_resp.status_code == 404:
                cur.close()
                conn.close()
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail=f"Source account {request.from_account_id} not found",
                )
            if from_resp.status_code != 200:
                cur.close()
                conn.close()
                raise HTTPException(
                    status_code=status.HTTP_502_BAD_GATEWAY,
                    detail="Failed to verify source account",
                )
            from_account = from_resp.json()

            # Verify destination account
            to_resp = await client.get(f"{ACCOUNT_SERVICE_URL}/accounts/{request.to_account_id}")
            if to_resp.status_code == 404:
                cur.close()
                conn.close()
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail=f"Destination account {request.to_account_id} not found",
                )
            if to_resp.status_code != 200:
                cur.close()
                conn.close()
                raise HTTPException(
                    status_code=status.HTTP_502_BAD_GATEWAY,
                    detail="Failed to verify destination account",
                )
            to_account = to_resp.json()

        # 3. Check if either account is frozen
        if from_account.get("status") == "FROZEN":
            cur.close()
            conn.close()
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Source account {request.from_account_id} is frozen",
            )
        if to_account.get("status") == "FROZEN":
            cur.close()
            conn.close()
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Destination account {request.to_account_id} is frozen",
            )

        # 4. Check currency match
        if from_account.get("currency") != to_account.get("currency"):
            cur.close()
            conn.close()
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Currency mismatch: source={from_account.get('currency')}, destination={to_account.get('currency')}",
            )

        # 5. Debit source account via account-service
        async with httpx.AsyncClient(timeout=10.0) as client:
            debit_resp = await client.post(
                f"{ACCOUNT_SERVICE_URL}/accounts/{request.from_account_id}/adjust",
                json={"amount": -request.amount, "reference": f"transfer-debit-{request.idempotency_key}"},
            )

            if debit_resp.status_code == 422:
                cur.close()
                conn.close()
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                    detail=f"Insufficient funds in source account {request.from_account_id}",
                )
            if debit_resp.status_code == 403:
                cur.close()
                conn.close()
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail=f"Source account {request.from_account_id} is frozen",
                )
            if debit_resp.status_code != 200:
                cur.close()
                conn.close()
                raise HTTPException(
                    status_code=status.HTTP_502_BAD_GATEWAY,
                    detail="Failed to debit source account",
                )

            # 6. Credit destination account
            credit_resp = await client.post(
                f"{ACCOUNT_SERVICE_URL}/accounts/{request.to_account_id}/adjust",
                json={"amount": request.amount, "reference": f"transfer-credit-{request.idempotency_key}"},
            )

            if credit_resp.status_code != 200:
                # Rollback: re-credit the source account
                logger.error("Credit failed, rolling back debit...")
                await client.post(
                    f"{ACCOUNT_SERVICE_URL}/accounts/{request.from_account_id}/adjust",
                    json={"amount": request.amount, "reference": f"transfer-rollback-{request.idempotency_key}"},
                )
                cur.close()
                conn.close()
                raise HTTPException(
                    status_code=status.HTTP_502_BAD_GATEWAY,
                    detail="Failed to credit destination account. Transfer rolled back.",
                )

        # 7. Record transaction in database
        transfer_id = uuid.uuid4()
        now = datetime.utcnow()

        cur.execute(
            """
            INSERT INTO transactions (id, from_account_id, to_account_id, amount, idempotency_key, status, created_at)
            VALUES (%s, %s, %s, %s, %s, 'COMPLETED', %s)
            RETURNING id, from_account_id, to_account_id, amount, idempotency_key, status, created_at
            """,
            (transfer_id, request.from_account_id, request.to_account_id, request.amount, request.idempotency_key, now),
        )
        row = cur.fetchone()

        # Audit log
        cur.execute(
            """
            INSERT INTO audit_log (entity_type, entity_id, action, details)
            VALUES ('TRANSACTION', %s, 'TRANSFER_COMPLETED', %s)
            """,
            (transfer_id, psycopg2.extras.Json({
                "from_account_id": request.from_account_id,
                "to_account_id": request.to_account_id,
                "amount": request.amount,
                "idempotency_key": request.idempotency_key,
            })),
        )

        conn.commit()
        cur.close()
        conn.close()

        return TransferResponse(
            id=str(row[0]),
            from_account_id=str(row[1]),
            to_account_id=str(row[2]),
            amount=float(row[3]),
            idempotency_key=row[4],
            status=row[5],
            created_at=row[6].isoformat(),
        )

    except HTTPException:
        raise
    except Exception as e:
        if conn:
            conn.rollback()
            conn.close()
        logger.error(f"Error creating transfer: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to create transfer: {str(e)}",
        )


# ─── Get Transfer ──────────────────────────────────────────────────────────────

@app.get("/transfers/{transfer_id}", response_model=TransferResponse)
async def get_transfer(transfer_id: str):
    """Fetch transfer status and audit details."""
    try:
        uuid.UUID(transfer_id)
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid transfer ID format. Must be a valid UUID.",
        )

    try:
        conn = get_db_connection()
        cur = conn.cursor()
        cur.execute(
            "SELECT id, from_account_id, to_account_id, amount, idempotency_key, status, created_at "
            "FROM transactions WHERE id = %s",
            (transfer_id,),
        )
        row = cur.fetchone()
        cur.close()
        conn.close()

        if row is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Transfer {transfer_id} not found",
            )

        return TransferResponse(
            id=str(row[0]),
            from_account_id=str(row[1]),
            to_account_id=str(row[2]),
            amount=float(row[3]),
            idempotency_key=row[4],
            status=row[5],
            created_at=row[6].isoformat(),
        )
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching transfer: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to fetch transfer: {str(e)}",
        )


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8082)
