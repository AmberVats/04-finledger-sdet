import React, { useEffect, useRef, useState, useId } from 'react';
import { Account, CreateTransferPayload } from '../../types/api';
import { Button } from '../Button/Button';
import { CurrencyInput } from '../CurrencyInput/CurrencyInput';
import styles from './TransferModal.module.css';

export interface TransferModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (payload: CreateTransferPayload) => void | Promise<void>;
  sourceAccounts: Account[];
  defaultSourceAccountId?: string;
  isSubmitting?: boolean;
  error?: string;
}

export const TransferModal: React.FC<TransferModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  sourceAccounts,
  defaultSourceAccountId,
  isSubmitting = false,
  error: submitError,
}) => {
  const dialogRef = useRef<HTMLDivElement>(null);
  const previousActiveElement = useRef<HTMLElement | null>(null);
  const titleId = useId();
  const descId = useId();

  const [fromAccountId, setFromAccountId] = useState<string>(
    defaultSourceAccountId || (sourceAccounts[0]?.id || '')
  );
  const [toAccountId, setToAccountId] = useState<string>('');
  const [amount, setAmount] = useState<number | undefined>(undefined);
  const [idempotencyKey, setIdempotencyKey] = useState<string>('');
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});

  // Generate UUID for idempotency key on mount or open
  useEffect(() => {
    if (isOpen) {
      if (typeof crypto !== 'undefined' && crypto.randomUUID) {
        setIdempotencyKey(crypto.randomUUID());
      } else {
        setIdempotencyKey(`idemp-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`);
      }
      setValidationErrors({});
    }
  }, [isOpen]);

  // Sync default account if changed
  useEffect(() => {
    if (defaultSourceAccountId) {
      setFromAccountId(defaultSourceAccountId);
    } else if (sourceAccounts.length > 0 && !fromAccountId) {
      setFromAccountId(sourceAccounts[0].id);
    }
  }, [defaultSourceAccountId, sourceAccounts, fromAccountId]);

  // Focus trap and Escape key handling
  useEffect(() => {
    if (!isOpen) return;

    previousActiveElement.current = document.activeElement as HTMLElement;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }

      if (e.key === 'Tab' && dialogRef.current) {
        const focusableElements = dialogRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        const firstElement = focusableElements[0];
        const lastElement = focusableElements[focusableElements.length - 1];

        if (e.shiftKey) {
          if (document.activeElement === firstElement) {
            e.preventDefault();
            lastElement?.focus();
          }
        } else {
          if (document.activeElement === lastElement) {
            e.preventDefault();
            firstElement?.focus();
          }
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);

    // Initial focus on dialog
    const timer = setTimeout(() => {
      const firstInput = dialogRef.current?.querySelector<HTMLElement>('select, input, button');
      firstInput?.focus();
    }, 50);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      clearTimeout(timer);
      if (previousActiveElement.current) {
        previousActiveElement.current.focus();
      }
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const selectedSourceAccount = sourceAccounts.find((a) => a.id === fromAccountId);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const errors: Record<string, string> = {};

    if (!fromAccountId) {
      errors.from_account_id = 'Source account is required';
    }

    if (!toAccountId.trim()) {
      errors.to_account_id = 'Destination account UUID is required';
    } else if (toAccountId.trim() === fromAccountId) {
      errors.to_account_id = 'Cannot transfer to the same account';
    }

    if (!amount || amount <= 0) {
      errors.amount = 'Amount must be greater than 0';
    } else if (selectedSourceAccount && amount > selectedSourceAccount.balance) {
      errors.amount = `Insufficient funds. Available: ${selectedSourceAccount.balance.toFixed(2)}`;
    }

    if (!idempotencyKey.trim()) {
      errors.idempotency_key = 'Idempotency key is required';
    }

    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors);
      return;
    }

    setValidationErrors({});
    onSubmit({
      from_account_id: fromAccountId,
      to_account_id: toAccountId.trim(),
      amount: amount!,
      idempotency_key: idempotencyKey.trim(),
    });
  };

  return (
    <div className={styles.backdrop} onClick={onClose} data-testid="modal-backdrop">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descId}
        className={styles.modal}
        onClick={(e) => e.stopPropagation()}
      >
        <div className={styles.header}>
          <div>
            <h2 id={titleId} className={styles.title}>
              Initiate Bank Transfer
            </h2>
            <p id={descId} className={styles.subtitle}>
              Secure fund transfer between ledger accounts
            </p>
          </div>
          <button
            type="button"
            className={styles.closeButton}
            onClick={onClose}
            aria-label="Close transfer modal"
          >
            ✕
          </button>
        </div>

        {submitError && (
          <div role="alert" className={styles.errorAlert}>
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
            <span>{submitError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className={styles.form} noValidate>
          {/* Source Account */}
          <div className={styles.fieldGroup}>
            <label htmlFor="source-account-select" className={styles.label}>
              From Account <span className={styles.requiredMark}>*</span>
            </label>
            <select
              id="source-account-select"
              value={fromAccountId}
              onChange={(e) => setFromAccountId(e.target.value)}
              className={styles.select}
              required
            >
              {sourceAccounts.map((acc) => (
                <option key={acc.id} value={acc.id} disabled={acc.status === 'FROZEN'}>
                  {acc.owner_name} ({acc.id.slice(0, 8)}...) — {acc.currency} {acc.balance.toFixed(2)}{' '}
                  [{acc.status}]
                </option>
              ))}
            </select>
            {validationErrors.from_account_id && (
              <span role="alert" className={styles.fieldError}>
                {validationErrors.from_account_id}
              </span>
            )}
          </div>

          {/* Destination Account */}
          <div className={styles.fieldGroup}>
            <label htmlFor="dest-account-input" className={styles.label}>
              Destination Account ID <span className={styles.requiredMark}>*</span>
            </label>
            <input
              id="dest-account-input"
              type="text"
              value={toAccountId}
              onChange={(e) => setToAccountId(e.target.value)}
              placeholder="e.g. 550e8400-e29b-41d4-a716-446655440000"
              className={[
                styles.textInput,
                validationErrors.to_account_id ? styles.inputError : '',
              ]
                .filter(Boolean)
                .join(' ')}
              aria-invalid={Boolean(validationErrors.to_account_id)}
              required
            />
            {validationErrors.to_account_id && (
              <span role="alert" className={styles.fieldError}>
                {validationErrors.to_account_id}
              </span>
            )}
          </div>

          {/* Amount */}
          <CurrencyInput
            label="Transfer Amount"
            currency={selectedSourceAccount?.currency || 'USD'}
            value={amount}
            onChange={(val) => setAmount(val)}
            error={validationErrors.amount}
            required
            min={0.01}
            helperText={
              selectedSourceAccount
                ? `Available Balance: ${selectedSourceAccount.currency} ${selectedSourceAccount.balance.toFixed(2)}`
                : undefined
            }
          />

          {/* Idempotency Key */}
          <div className={styles.fieldGroup}>
            <label htmlFor="idempotency-key-input" className={styles.label}>
              Idempotency Key (Safe Replay Token) <span className={styles.requiredMark}>*</span>
            </label>
            <div className={styles.idempRow}>
              <input
                id="idempotency-key-input"
                type="text"
                value={idempotencyKey}
                onChange={(e) => setIdempotencyKey(e.target.value)}
                className={styles.textInput}
                required
              />
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
                    setIdempotencyKey(crypto.randomUUID());
                  } else {
                    setIdempotencyKey(`idemp-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`);
                  }
                }}
              >
                Regenerate
              </Button>
            </div>
            {validationErrors.idempotency_key && (
              <span role="alert" className={styles.fieldError}>
                {validationErrors.idempotency_key}
              </span>
            )}
          </div>

          {/* Footer Actions */}
          <div className={styles.footer}>
            <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              isLoading={isSubmitting}
              loadingText="Processing Transfer..."
            >
              Confirm Transfer
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
