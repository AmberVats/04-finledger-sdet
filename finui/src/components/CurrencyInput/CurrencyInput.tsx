import React, { useId, useState, useEffect } from 'react';
import { CurrencyCode } from '../../types/api';
import styles from './CurrencyInput.module.css';

export interface CurrencyInputProps {
  id?: string;
  name?: string;
  label: string;
  value?: number;
  defaultValue?: number;
  currency?: CurrencyCode;
  onChange?: (value: number | undefined) => void;
  onBlur?: (e: React.FocusEvent<HTMLInputElement>) => void;
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
  error?: string;
  helperText?: string;
  min?: number;
  max?: number;
  step?: number;
  className?: string;
}

const CURRENCY_SYMBOLS: Record<CurrencyCode, string> = {
  USD: '$',
  EUR: '€',
  GBP: '£',
  INR: '₹',
  JPY: '¥',
};

export const CurrencyInput: React.FC<CurrencyInputProps> = ({
  id: propId,
  name,
  label,
  value,
  defaultValue,
  currency = 'USD',
  onChange,
  onBlur,
  placeholder = '0.00',
  disabled = false,
  required = false,
  error,
  helperText,
  min = 0,
  max,
  className,
}) => {
  const generatedId = useId();
  const inputId = propId || `currency-input-${generatedId}`;
  const errorId = `${inputId}-error`;
  const helperId = `${inputId}-helper`;

  const [rawText, setRawText] = useState<string>(() => {
    if (value !== undefined) return value.toString();
    if (defaultValue !== undefined) return defaultValue.toString();
    return '';
  });

  useEffect(() => {
    if (value !== undefined) {
      setRawText(value.toString());
    }
  }, [value]);

  const currencySymbol = CURRENCY_SYMBOLS[currency] || '$';

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const inputVal = e.target.value;

    // Allow empty
    if (inputVal === '') {
      setRawText('');
      onChange?.(undefined);
      return;
    }

    // Format check: only allow digits and at most one decimal point
    // JPY doesn't have decimals
    const regex = currency === 'JPY' ? /^[0-9]*$/ : /^[0-9]*\.?[0-9]{0,2}$/;
    if (!regex.test(inputVal)) {
      return;
    }

    setRawText(inputVal);
    const parsed = parseFloat(inputVal);
    if (!isNaN(parsed)) {
      onChange?.(parsed);
    } else {
      onChange?.(undefined);
    }
  };

  const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    if (rawText !== '') {
      const parsed = parseFloat(rawText);
      if (!isNaN(parsed)) {
        if (currency === 'JPY') {
          setRawText(Math.round(parsed).toString());
        } else {
          setRawText(parsed.toFixed(2));
        }
      }
    }
    onBlur?.(e);
  };

  const describedBy = [
    error ? errorId : null,
    helperText ? helperId : null,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={[styles.container, className || ''].filter(Boolean).join(' ')}>
      <label htmlFor={inputId} className={styles.label}>
        {label}
        {required && <span className={styles.requiredMark} aria-hidden="true">*</span>}
      </label>

      <div
        className={[
          styles.inputWrapper,
          error ? styles.inputError : '',
          disabled ? styles.inputDisabled : '',
        ]
          .filter(Boolean)
          .join(' ')}
      >
        <span className={styles.currencyPrefix} aria-hidden="true">
          {currencySymbol}
        </span>

        <input
          id={inputId}
          name={name}
          type="text"
          inputMode="decimal"
          value={rawText}
          onChange={handleInputChange}
          onBlur={handleBlur}
          placeholder={placeholder}
          disabled={disabled}
          required={required}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy || undefined}
          aria-required={required}
          className={styles.input}
          data-min={min}
          data-max={max}
        />

        <span className={styles.currencyBadge} aria-hidden="true">
          {currency}
        </span>
      </div>

      {error ? (
        <div id={errorId} role="alert" aria-live="polite" className={styles.errorMessage}>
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
          {error}
        </div>
      ) : helperText ? (
        <div id={helperId} className={styles.helperMessage}>
          {helperText}
        </div>
      ) : null}
    </div>
  );
};
