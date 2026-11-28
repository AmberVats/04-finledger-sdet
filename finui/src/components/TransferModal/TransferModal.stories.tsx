import type { Meta, StoryObj } from '@storybook/react';
import { TransferModal } from './TransferModal';
import { Account } from '../../types/api';

const mockAccounts: Account[] = [
  {
    id: 'a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d',
    owner_name: 'Deutsche Bank Liquidity Ops',
    currency: 'USD',
    balance: 85400.0,
    status: 'ACTIVE',
    created_at: '2026-01-15T08:00:00Z',
  },
  {
    id: 'b2c3d4e5-f6a7-8b9c-0d1e-2f3a4b5c6d7e',
    owner_name: 'Clearing Escrow Account',
    currency: 'USD',
    balance: 14200.5,
    status: 'ACTIVE',
    created_at: '2026-02-10T09:30:00Z',
  },
  {
    id: 'c3d4e5f6-a7b8-9c0d-1e2f-3a4b5c6d7e8f',
    owner_name: 'Frozen Reserve Account',
    currency: 'USD',
    balance: 50000.0,
    status: 'FROZEN',
    created_at: '2026-03-01T10:00:00Z',
  },
];

const meta: Meta<typeof TransferModal> = {
  title: 'Banking/TransferModal',
  component: TransferModal,
  tags: ['autodocs'],
  argTypes: {
    isOpen: { control: 'boolean' },
    isSubmitting: { control: 'boolean' },
  },
};

export default meta;
type Story = StoryObj<typeof TransferModal>;

export const DefaultOpen: Story = {
  args: {
    isOpen: true,
    sourceAccounts: mockAccounts,
    onClose: () => console.log('Closed modal'),
    onSubmit: (payload) => console.log('Transfer submitted:', payload),
  },
};

export const SubmittingState: Story = {
  args: {
    isOpen: true,
    sourceAccounts: mockAccounts,
    isSubmitting: true,
    onClose: () => console.log('Closed modal'),
    onSubmit: (payload) => console.log('Transfer submitted:', payload),
  },
};

export const WithSubmissionError: Story = {
  args: {
    isOpen: true,
    sourceAccounts: mockAccounts,
    error: 'Transfer rejected: Idempotency conflict (409 Conflict)',
    onClose: () => console.log('Closed modal'),
    onSubmit: (payload) => console.log('Transfer submitted:', payload),
  },
};
