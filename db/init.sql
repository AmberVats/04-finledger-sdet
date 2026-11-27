-- FinLedger Database Schema
-- PostgreSQL initialization script

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Accounts table
CREATE TABLE IF NOT EXISTS accounts (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    owner_name      VARCHAR(255) NOT NULL,
    currency        VARCHAR(3) NOT NULL DEFAULT 'USD',
    balance         NUMERIC(15, 2) NOT NULL DEFAULT 0.00,
    status          VARCHAR(20) NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'FROZEN', 'CLOSED')),
    created_at      TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Transactions table
CREATE TABLE IF NOT EXISTS transactions (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    from_account_id     UUID NOT NULL REFERENCES accounts(id),
    to_account_id       UUID NOT NULL REFERENCES accounts(id),
    amount              NUMERIC(15, 2) NOT NULL CHECK (amount > 0),
    idempotency_key     VARCHAR(255) NOT NULL UNIQUE,
    status              VARCHAR(20) NOT NULL DEFAULT 'COMPLETED' CHECK (status IN ('PENDING', 'COMPLETED', 'FAILED', 'REVERSED')),
    created_at          TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Audit log table
CREATE TABLE IF NOT EXISTS audit_log (
    id              BIGSERIAL PRIMARY KEY,
    entity_type     VARCHAR(50) NOT NULL,
    entity_id       UUID NOT NULL,
    action          VARCHAR(50) NOT NULL,
    details         JSONB,
    created_at      TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_transactions_from_account ON transactions(from_account_id);
CREATE INDEX IF NOT EXISTS idx_transactions_to_account ON transactions(to_account_id);
CREATE INDEX IF NOT EXISTS idx_transactions_idempotency ON transactions(idempotency_key);
CREATE INDEX IF NOT EXISTS idx_audit_log_entity ON audit_log(entity_type, entity_id);

-- Seed data for testing (optional, can be removed)
INSERT INTO accounts (id, owner_name, currency, balance, status) VALUES
    ('a0000000-0000-0000-0000-000000000001', 'Alice Johnson', 'USD', 10000.00, 'ACTIVE'),
    ('a0000000-0000-0000-0000-000000000002', 'Bob Smith', 'USD', 5000.00, 'ACTIVE'),
    ('a0000000-0000-0000-0000-000000000003', 'Charlie Brown', 'EUR', 7500.00, 'ACTIVE'),
    ('a0000000-0000-0000-0000-000000000004', 'Diana Prince', 'USD', 0.00, 'FROZEN')
ON CONFLICT DO NOTHING;
