import type { Meta, StoryObj } from '@storybook/react';
import { TransactionTable } from './TransactionTable';
import { Transfer } from '../../types/api';

const mockTransactions: Transfer[] = [
  {
    id: 'f47ac10b-58cc-4372-a567-0e02b2c3d479',
    from_account_id: 'a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d',
    to_account_id: 'b2c3d4e5-f6a7-8b9c-0d1e-2f3a4b5c6d7e',
    amount: 1250.75,
    idempotency_key: 'idemp-tx-2026-001',
    status: 'COMPLETED',
    created_at: '2026-11-28T10:15:30Z',
  },
  {
    id: 'c28d921a-49bb-4122-b231-1e92a1c2d380',
    from_account_id: 'a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d',
    to_account_id: 'c3d4e5f6-a7b8-9c0d-1e2f-3a4b5c6d7e8f',
    amount: 500.0,
    idempotency_key: 'idemp-tx-2026-002',
    status: 'PENDING',
    created_at: '2026-11-28T09:45:00Z',
  },
  {
    id: 'e19b841c-38aa-4011-a120-2e81b0a1c291',
    from_account_id: 'b2c3d4e5-f6a7-8b9c-0d1e-2f3a4b5c6d7e',
    to_account_id: 'a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d',
    amount: 75.25,
    idempotency_key: 'idemp-tx-2026-003',
    status: 'FAILED',
    created_at: '2026-11-27T16:20:10Z',
  },
];

const meta: Meta<typeof TransactionTable> = {
  title: 'Banking/TransactionTable',
  component: TransactionTable,
  tags: ['autodocs'],
  argTypes: {
    currency: {
      control: 'select',
      options: ['USD', 'EUR', 'GBP', 'INR', 'JPY'],
    },
    isLoading: { control: 'boolean' },
  },
};

export default meta;
type Story = StoryObj<typeof TransactionTable>;

export const WithTransactions: Story = {
  args: {
    transactions: mockTransactions,
    currency: 'USD',
  },
};

export const LoadingSkeleton: Story = {
  args: {
    transactions: [],
    isLoading: true,
  },
};

export const EmptyState: Story = {
  args: {
    transactions: [],
    isLoading: false,
    emptyMessage: 'No transactions recorded for this billing cycle.',
  },
};

export const ErrorStateWithRetry: Story = {
  args: {
    transactions: [],
    isLoading: false,
    error: 'Failed to fetch ledger transactions from backend service.',
    onRetry: () => alert('Retrying fetch...'),
  },
};
