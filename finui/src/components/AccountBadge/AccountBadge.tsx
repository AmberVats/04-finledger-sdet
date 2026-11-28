import React from 'react';
import { AccountStatus, TransferStatus } from '../../types/api';
import styles from './AccountBadge.module.css';

export type BadgeStatus = AccountStatus | TransferStatus;

export interface AccountBadgeProps {
  status: BadgeStatus;
  size?: 'sm' | 'md';
  showIcon?: boolean;
  className?: string;
}

export const AccountBadge: React.FC<AccountBadgeProps> = ({
  status,
  size = 'md',
  showIcon = true,
  className,
}) => {
  const normalized = status.toUpperCase();

  const getStatusConfig = () => {
    switch (normalized) {
      case 'ACTIVE':
      case 'COMPLETED':
        return {
          styleClass: styles.active,
          label: normalized === 'ACTIVE' ? 'Active' : 'Completed',
          icon: (
            <svg viewBox="0 0 16 16" fill="currentColor" className={styles.icon} aria-hidden="true">
              <path
                fillRule="evenodd"
                d="M13.78 4.22a.75.75 0 010 1.06l-7.25 7.25a.75.75 0 01-1.06 0L2.22 9.28a.75.75 0 011.06-1.06L6 10.94l6.72-6.72a.75.75 0 011.06 0z"
              />
            </svg>
          ),
        };
      case 'FROZEN':
        return {
          styleClass: styles.frozen,
          label: 'Frozen',
          icon: (
            <svg viewBox="0 0 16 16" fill="currentColor" className={styles.icon} aria-hidden="true">
              <path
                fillRule="evenodd"
                d="M4.5 5.5a3.5 3.5 0 017 0V7h.5a1.5 1.5 0 011.5 1.5v5a1.5 1.5 0 01-1.5 1.5h-8A1.5 1.5 0 012 13.5v-5A1.5 1.5 0 013.5 7h.5V5.5zm6 1.5V5.5a2.5 2.5 0 00-5 0V7h5z"
              />
            </svg>
          ),
        };
      case 'PENDING':
        return {
          styleClass: styles.pending,
          label: 'Pending',
          icon: (
            <svg viewBox="0 0 16 16" fill="currentColor" className={styles.icon} aria-hidden="true">
              <path
                fillRule="evenodd"
                d="M1 8a7 7 0 1114 0A7 7 0 011 8zm7.75-4.25a.75.75 0 00-1.5 0v4.5c0 .414.336.75.75.75h3.25a.75.75 0 000-1.5h-2.5V3.75z"
              />
            </svg>
          ),
        };
      case 'FAILED':
      case 'REVERSED':
        return {
          styleClass: styles.failed,
          label: normalized === 'FAILED' ? 'Failed' : 'Reversed',
          icon: (
            <svg viewBox="0 0 16 16" fill="currentColor" className={styles.icon} aria-hidden="true">
              <path
                fillRule="evenodd"
                d="M8 15A7 7 0 108 1a7 7 0 000 14zm2.78-9.28a.75.75 0 00-1.06-1.06L8 6.94 6.28 5.22a.75.75 0 00-1.06 1.06L6.94 8l-1.72 1.72a.75.75 0 101.06 1.06L8 9.06l1.72 1.72a.75.75 0 101.06-1.06L9.06 8l1.72-1.72z"
              />
            </svg>
          ),
        };
      case 'CLOSED':
      default:
        return {
          styleClass: styles.closed,
          label: normalized === 'CLOSED' ? 'Closed' : normalized,
          icon: (
            <svg viewBox="0 0 16 16" fill="currentColor" className={styles.icon} aria-hidden="true">
              <path d="M8 9.5a1.5 1.5 0 100-3 1.5 1.5 0 000 3z" />
              <path
                fillRule="evenodd"
                d="M1.38 8.28a.75.75 0 010-.56C2.66 4.3 5.14 2.5 8 2.5c2.86 0 5.34 1.8 6.62 5.22a.75.75 0 010 .56C13.34 11.7 10.86 13.5 8 13.5c-2.86 0-5.34-1.8-6.62-5.22zM8 11.5a3.5 3.5 0 100-7 3.5 3.5 0 000 7z"
              />
            </svg>
          ),
        };
    }
  };

  const { styleClass, label, icon } = getStatusConfig();

  return (
    <span
      role="status"
      aria-label={`Status: ${label}`}
      className={[
        styles.badge,
        styleClass,
        styles[size],
        className || '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {showIcon && icon}
      <span className={styles.label}>{label}</span>
    </span>
  );
};
