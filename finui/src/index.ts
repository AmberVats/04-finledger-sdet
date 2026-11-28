/**
 * FinUI - Banking Design System & Component Library
 * Deutsche Bank UI Candidate Portfolio Component Library
 */

import './tokens/theme.css';

// Components
export { Button } from './components/Button/Button';
export type { ButtonProps } from './components/Button/Button';

export { CurrencyInput } from './components/CurrencyInput/CurrencyInput';
export type { CurrencyInputProps } from './components/CurrencyInput/CurrencyInput';

export { AccountBadge } from './components/AccountBadge/AccountBadge';
export type { AccountBadgeProps, BadgeStatus } from './components/AccountBadge/AccountBadge';

export { TransactionTable } from './components/TransactionTable/TransactionTable';
export type { TransactionTableProps } from './components/TransactionTable/TransactionTable';

export { TransferModal } from './components/TransferModal/TransferModal';
export type { TransferModalProps } from './components/TransferModal/TransferModal';

// Types & Contracts
export type {
  Account,
  AccountStatus,
  CreateAccountPayload,
  Transfer,
  TransferStatus,
  CreateTransferPayload,
  CurrencyCode,
  ApiError,
} from './types/api';
