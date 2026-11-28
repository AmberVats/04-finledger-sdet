import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { TransactionTable } from './TransactionTable';
import { Transfer } from '../../types/api';

const mockTransactions: Transfer[] = [
  {
    id: 'tx-1',
    from_account_id: 'a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d',
    to_account_id: 'b2c3d4e5-f6a7-8b9c-0d1e-2f3a4b5c6d7e',
    amount: 1500.5,
    idempotency_key: 'idemp-001',
    status: 'COMPLETED',
    created_at: '2026-11-28T12:00:00Z',
  },
  {
    id: 'tx-2',
    from_account_id: 'b2c3d4e5-f6a7-8b9c-0d1e-2f3a4b5c6d7e',
    to_account_id: 'a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d',
    amount: 300.0,
    idempotency_key: 'idemp-002',
    status: 'PENDING',
    created_at: '2026-11-27T10:30:00Z',
  },
];

describe('TransactionTable Component', () => {
  it('renders table headers and transaction rows', () => {
    render(<TransactionTable transactions={mockTransactions} currency="USD" />);

    expect(screen.getByRole('table')).toBeInTheDocument();
    expect(screen.getByText('Account Transaction History')).toBeInTheDocument();
    expect(screen.getByText('idemp-001')).toBeInTheDocument();
    expect(screen.getByText('idemp-002')).toBeInTheDocument();
    expect(screen.getByText('$1,500.50')).toBeInTheDocument();
    expect(screen.getByText('$300.00')).toBeInTheDocument();
  });

  it('renders loading skeleton when isLoading is true', () => {
    const { container } = render(<TransactionTable transactions={[]} isLoading={true} />);
    const skeletons = container.querySelectorAll('.skeletonRow');
    expect(skeletons.length).toBe(4);
  });

  it('renders empty state when transactions list is empty', () => {
    render(<TransactionTable transactions={[]} emptyMessage="No transactions available" />);
    expect(screen.getByText('No transactions available')).toBeInTheDocument();
  });

  it('renders error banner and handles retry click', async () => {
    const user = userEvent.setup();
    const handleRetry = jest.fn();
    render(
      <TransactionTable
        transactions={[]}
        error="Network error fetching transactions"
        onRetry={handleRetry}
      />
    );

    expect(screen.getByRole('alert')).toHaveTextContent('Network error fetching transactions');
    const retryBtn = screen.getByRole('button', { name: /retry/i });
    await user.click(retryBtn);
    expect(handleRetry).toHaveBeenCalledTimes(1);
  });

  it('handles column sorting clicks and toggles direction', async () => {
    const user = userEvent.setup();
    const handleSort = jest.fn();

    const { rerender } = render(
      <TransactionTable
        transactions={mockTransactions}
        sortField="created_at"
        sortDirection="desc"
        onSort={handleSort}
      />
    );

    const sortDateBtn = screen.getByRole('button', { name: /sort by date/i });
    await user.click(sortDateBtn);
    expect(handleSort).toHaveBeenCalledWith('created_at', 'asc');

    const sortAmountBtn = screen.getByRole('button', { name: /sort by amount/i });
    await user.click(sortAmountBtn);
    expect(handleSort).toHaveBeenCalledWith('amount', 'asc');

    rerender(
      <TransactionTable
        transactions={mockTransactions}
        sortField="status"
        sortDirection="asc"
        onSort={handleSort}
      />
    );
    const sortStatusBtn = screen.getByRole('button', { name: /sort by status/i });
    await user.click(sortStatusBtn);
    expect(handleSort).toHaveBeenCalledWith('status', 'desc');
  });
});
