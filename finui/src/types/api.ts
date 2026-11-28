/**
 * FinLedger API Types & Contract Models
 * Strongly typed interface mirror of FastAPI account & ledger microservices
 */

export type AccountStatus = 'ACTIVE' | 'FROZEN' | 'CLOSED';

export type TransferStatus = 'PENDING' | 'COMPLETED' | 'FAILED' | 'REVERSED';

export type CurrencyCode = 'USD' | 'EUR' | 'GBP' | 'INR' | 'JPY';

export interface Account {
  id: string;
  owner_name: string;
  currency: CurrencyCode;
  balance: number;
  status: AccountStatus;
  created_at: string;
}

export interface CreateAccountPayload {
  owner_name: string;
  currency?: CurrencyCode;
  initial_deposit?: number;
}

export interface Transfer {
  id: string;
  from_account_id: string;
  to_account_id: string;
  amount: number;
  idempotency_key: string;
  status: TransferStatus;
  created_at: string;
}

export interface CreateTransferPayload {
  from_account_id: string;
  to_account_id: string;
  amount: number;
  idempotency_key: string;
}

export interface ApiError {
  detail: string | { loc: string[]; msg: string; type: string }[];
}
