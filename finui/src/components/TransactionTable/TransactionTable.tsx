import React from 'react';
import { Transfer, CurrencyCode } from '../../types/api';
import { AccountBadge } from '../AccountBadge/AccountBadge';
import { Button } from '../Button/Button';
import styles from './TransactionTable.module.css';

export interface TransactionTableProps {
  transactions: Transfer[];
  currency?: CurrencyCode;
  isLoading?: boolean;
  error?: string;
  onRetry?: () => void;
  onSort?: (field: keyof Transfer, direction: 'asc' | 'desc') => void;
  sortField?: keyof Transfer;
  sortDirection?: 'asc' | 'desc';
  emptyMessage?: string;
  caption?: string;
  className?: string;
}

export const TransactionTable: React.FC<TransactionTableProps> = ({
  transactions,
  currency = 'USD',
  isLoading = false,
  error,
  onRetry,
  onSort,
  sortField = 'created_at',
  sortDirection = 'desc',
  emptyMessage = 'No transactions found for this account.',
  caption = 'Account Transaction History',
  className,
}) => {
  const formatAmount = (amount: number, curr: CurrencyCode) => {
    try {
      return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: curr,
        minimumFractionDigits: curr === 'JPY' ? 0 : 2,
      }).format(amount);
    } catch {
      return `${curr} ${amount.toFixed(2)}`;
    }
  };

  const formatDate = (isoString: string) => {
    try {
      const date = new Date(isoString);
      return new Intl.DateTimeFormat('en-US', {
        month: 'short',
        day: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }).format(date);
    } catch {
      return isoString;
    }
  };

  const handleSortClick = (field: keyof Transfer) => {
    if (!onSort) return;
    if (sortField === field) {
      onSort(field, sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      onSort(field, 'asc');
    }
  };

  const renderSortIndicator = (field: keyof Transfer) => {
    if (sortField !== field) {
      return (
        <span className={styles.sortIconInactive} aria-hidden="true">
          ↕
        </span>
      );
    }
    return (
      <span className={styles.sortIconActive} aria-hidden="true">
        {sortDirection === 'asc' ? '▲' : '▼'}
      </span>
    );
  };

  const getAriaSort = (field: keyof Transfer) => {
    if (sortField !== field) return 'none';
    return sortDirection === 'asc' ? 'ascending' : 'descending';
  };

  return (
    <div className={[styles.wrapper, className || ''].filter(Boolean).join(' ')}>
      {error && (
        <div role="alert" className={styles.errorBanner}>
          <div className={styles.errorContent}>
            <svg
              className={styles.errorIcon}
              viewBox="0 0 20 20"
              fill="currentColor"
              aria-hidden="true"
            >
              <path
                fillRule="evenodd"
                d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
                clipRule="evenodd"
              />
            </svg>
            <span>{error}</span>
          </div>
          {onRetry && (
            <Button size="sm" variant="secondary" onClick={onRetry}>
              Retry
            </Button>
          )}
        </div>
      )}

      <div className={styles.tableScroll}>
        <table className={styles.table}>
          <caption className={styles.srOnly}>{caption}</caption>
          <thead>
            <tr>
              <th scope="col" aria-sort={getAriaSort('created_at')}>
                <button
                  type="button"
                  className={styles.headerButton}
                  onClick={() => handleSortClick('created_at')}
                  aria-label={`Sort by date, currently ${getAriaSort('created_at')}`}
                >
                  <span>Date & Time</span>
                  {renderSortIndicator('created_at')}
                </button>
              </th>
              <th scope="col">From Account</th>
              <th scope="col">To Account</th>
              <th scope="col" aria-sort={getAriaSort('amount')} className={styles.alignRight}>
                <button
                  type="button"
                  className={[styles.headerButton, styles.alignRightBtn].join(' ')}
                  onClick={() => handleSortClick('amount')}
                  aria-label={`Sort by amount, currently ${getAriaSort('amount')}`}
                >
                  <span>Amount</span>
                  {renderSortIndicator('amount')}
                </button>
              </th>
              <th scope="col">Idempotency Key</th>
              <th scope="col" aria-sort={getAriaSort('status')}>
                <button
                  type="button"
                  className={styles.headerButton}
                  onClick={() => handleSortClick('status')}
                  aria-label={`Sort by status, currently ${getAriaSort('status')}`}
                >
                  <span>Status</span>
                  {renderSortIndicator('status')}
                </button>
              </th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              // Loading Skeleton Rows
              Array.from({ length: 4 }).map((_, index) => (
                <tr key={`skeleton-${index}`} className={styles.skeletonRow}>
                  <td colSpan={6}>
                    <div className={styles.skeletonPulse} />
                  </td>
                </tr>
              ))
            ) : transactions.length === 0 ? (
              // Empty State
              <tr>
                <td colSpan={6} className={styles.emptyCell}>
                  <div className={styles.emptyState}>
                    <svg
                      className={styles.emptyIcon}
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      aria-hidden="true"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M2.25 18.75a60.07 60.07 0 0115.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 013 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75h.75m-1.5-1.5h.375c.621 0 1.125.504 1.125 1.125v9.75c0 .621-.504 1.125-1.125 1.125h-.375m1.5-1.5H21a.75.75 0 00-.75.75v.75m0 0H3.75m0 0h-.375a1.125 1.125 0 01-1.125-1.125V15m1.5 1.5v-.75A.75.75 0 003 15h-.75M15 10.5a3 3 0 11-6 0 3 3 0 016 0zm3 0h.008v.008H18V10.5zm-12 0h.008v.008H6V10.5z"
                      />
                    </svg>
                    <p className={styles.emptyText}>{emptyMessage}</p>
                  </div>
                </td>
              </tr>
            ) : (
              // Transaction Rows
              transactions.map((tx) => (
                <tr key={tx.id} className={styles.row}>
                  <td className={styles.dateCell}>{formatDate(tx.created_at)}</td>
                  <td className={styles.monoCell} title={tx.from_account_id}>
                    {tx.from_account_id.slice(0, 8)}...
                  </td>
                  <td className={styles.monoCell} title={tx.to_account_id}>
                    {tx.to_account_id.slice(0, 8)}...
                  </td>
                  <td className={[styles.amountCell, styles.alignRight].join(' ')}>
                    {formatAmount(tx.amount, currency)}
                  </td>
                  <td className={styles.monoCell} title={tx.idempotency_key}>
                    <code className={styles.keyTag}>{tx.idempotency_key}</code>
                  </td>
                  <td>
                    <AccountBadge status={tx.status} size="sm" />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
