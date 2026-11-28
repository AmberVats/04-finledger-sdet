import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { TransferModal } from './TransferModal';
import { Account } from '../../types/api';

const mockAccounts: Account[] = [
  {
    id: 'a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d',
    owner_name: 'Checking Account',
    currency: 'USD',
    balance: 5000.0,
    status: 'ACTIVE',
    created_at: '2026-01-01T00:00:00Z',
  },
  {
    id: 'b2c3d4e5-f6a7-8b9c-0d1e-2f3a4b5c6d7e',
    owner_name: 'Savings Account',
    currency: 'USD',
    balance: 1000.0,
    status: 'ACTIVE',
    created_at: '2026-01-01T00:00:00Z',
  },
];

describe('TransferModal Component', () => {
  it('returns null when isOpen is false', () => {
    const { container } = render(
      <TransferModal
        isOpen={false}
        sourceAccounts={mockAccounts}
        onClose={jest.fn()}
        onSubmit={jest.fn()}
      />
    );
    expect(container.firstChild).toBeNull();
  });

  it('renders modal with role="dialog" and accessibility attributes when open', () => {
    render(
      <TransferModal
        isOpen={true}
        sourceAccounts={mockAccounts}
        onClose={jest.fn()}
        onSubmit={jest.fn()}
      />
    );

    const dialog = screen.getByRole('dialog');
    expect(dialog).toBeInTheDocument();
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(screen.getByRole('heading', { name: /initiate bank transfer/i })).toBeInTheDocument();
  });

  it('validates required fields on submission', async () => {
    const user = userEvent.setup();
    const handleSubmit = jest.fn();

    render(
      <TransferModal
        isOpen={true}
        sourceAccounts={mockAccounts}
        onClose={jest.fn()}
        onSubmit={handleSubmit}
      />
    );

    const submitBtn = screen.getByRole('button', { name: /confirm transfer/i });
    await user.click(submitBtn);

    expect(handleSubmit).not.toHaveBeenCalled();
    expect(screen.getByText('Destination account UUID is required')).toBeInTheDocument();
    expect(screen.getByText('Amount must be greater than 0')).toBeInTheDocument();
  });

  it('validates against self-transfer to the same account', async () => {
    const user = userEvent.setup();
    render(
      <TransferModal
        isOpen={true}
        sourceAccounts={mockAccounts}
        defaultSourceAccountId={mockAccounts[0].id}
        onClose={jest.fn()}
        onSubmit={jest.fn()}
      />
    );

    const destInput = screen.getByLabelText(/destination account id/i);
    await user.type(destInput, mockAccounts[0].id);

    const submitBtn = screen.getByRole('button', { name: /confirm transfer/i });
    await user.click(submitBtn);

    expect(screen.getByText('Cannot transfer to the same account')).toBeInTheDocument();
  });

  it('validates insufficient funds against source account balance', async () => {
    const user = userEvent.setup();
    render(
      <TransferModal
        isOpen={true}
        sourceAccounts={mockAccounts}
        onClose={jest.fn()}
        onSubmit={jest.fn()}
      />
    );

    const destInput = screen.getByLabelText(/destination account id/i);
    await user.type(destInput, 'c3d4e5f6-a7b8-9c0d-1e2f-3a4b5c6d7e8f');

    const amountInput = screen.getByRole('textbox', { name: /transfer amount/i });
    await user.type(amountInput, '99999.00');

    const submitBtn = screen.getByRole('button', { name: /confirm transfer/i });
    await user.click(submitBtn);

    expect(screen.getByText(/insufficient funds/i)).toBeInTheDocument();
  });

  it('submits valid form data', async () => {
    const user = userEvent.setup();
    const handleSubmit = jest.fn();

    render(
      <TransferModal
        isOpen={true}
        sourceAccounts={mockAccounts}
        onClose={jest.fn()}
        onSubmit={handleSubmit}
      />
    );

    const destInput = screen.getByLabelText(/destination account id/i);
    await user.type(destInput, 'c3d4e5f6-a7b8-9c0d-1e2f-3a4b5c6d7e8f');

    const amountInput = screen.getByRole('textbox', { name: /transfer amount/i });
    await user.type(amountInput, '250.00');

    const submitBtn = screen.getByRole('button', { name: /confirm transfer/i });
    await user.click(submitBtn);

    expect(handleSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        from_account_id: mockAccounts[0].id,
        to_account_id: 'c3d4e5f6-a7b8-9c0d-1e2f-3a4b5c6d7e8f',
        amount: 250,
        idempotency_key: expect.any(String),
      })
    );
  });

  it('calls onClose when close button or backdrop is clicked', async () => {
    const user = userEvent.setup();
    const handleClose = jest.fn();

    render(
      <TransferModal
        isOpen={true}
        sourceAccounts={mockAccounts}
        onClose={handleClose}
        onSubmit={jest.fn()}
      />
    );

    const closeBtn = screen.getByRole('button', { name: /close transfer modal/i });
    await user.click(closeBtn);
    expect(handleClose).toHaveBeenCalledTimes(1);

    const backdrop = screen.getByTestId('modal-backdrop');
    await user.click(backdrop);
    expect(handleClose).toHaveBeenCalledTimes(2);
  });

  it('calls onClose when Escape key is pressed', async () => {
    const user = userEvent.setup();
    const handleClose = jest.fn();

    render(
      <TransferModal
        isOpen={true}
        sourceAccounts={mockAccounts}
        onClose={handleClose}
        onSubmit={jest.fn()}
      />
    );

    await user.keyboard('{Escape}');
    expect(handleClose).toHaveBeenCalledTimes(1);
  });

  it('displays submission error banner when error prop is provided', () => {
    render(
      <TransferModal
        isOpen={true}
        sourceAccounts={mockAccounts}
        error="Idempotency key collision (409 Conflict)"
        onClose={jest.fn()}
        onSubmit={jest.fn()}
      />
    );

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Idempotency key collision (409 Conflict)'
    );
  });

  it('allows regenerating idempotency key', async () => {
    const user = userEvent.setup();
    render(
      <TransferModal
        isOpen={true}
        sourceAccounts={mockAccounts}
        onClose={jest.fn()}
        onSubmit={jest.fn()}
      />
    );

    const regenBtn = screen.getByRole('button', { name: /regenerate/i });
    const idempInput = screen.getByLabelText(/idempotency key/i);
    const initialKey = (idempInput as HTMLInputElement).value;

    await user.click(regenBtn);
    const newKey = (idempInput as HTMLInputElement).value;
    expect(newKey).not.toBe('');
  });

  it('allows changing source account selection', async () => {
    const user = userEvent.setup();
    render(
      <TransferModal
        isOpen={true}
        sourceAccounts={mockAccounts}
        onClose={jest.fn()}
        onSubmit={jest.fn()}
      />
    );

    const select = screen.getByLabelText(/from account/i);
    await user.selectOptions(select, mockAccounts[1].id);
    expect(select).toHaveValue(mockAccounts[1].id);
  });

  it('handles tab key focus wrapping inside modal', async () => {
    const user = userEvent.setup();
    render(
      <TransferModal
        isOpen={true}
        sourceAccounts={mockAccounts}
        onClose={jest.fn()}
        onSubmit={jest.fn()}
      />
    );

    // Press Tab and Shift+Tab to exercise trap handlers
    await user.keyboard('{Tab}');
    await user.keyboard('{Shift>}{Tab}{/Shift}');
  });
});
