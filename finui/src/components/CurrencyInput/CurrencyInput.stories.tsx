import type { Meta, StoryObj } from '@storybook/react';
import { CurrencyInput } from './CurrencyInput';

const meta: Meta<typeof CurrencyInput> = {
  title: 'Banking/CurrencyInput',
  component: CurrencyInput,
  tags: ['autodocs'],
  argTypes: {
    currency: {
      control: 'select',
      options: ['USD', 'EUR', 'GBP', 'INR', 'JPY'],
    },
    disabled: { control: 'boolean' },
    required: { control: 'boolean' },
  },
};

export default meta;
type Story = StoryObj<typeof CurrencyInput>;

export const DefaultUSD: Story = {
  args: {
    label: 'Transfer Amount',
    currency: 'USD',
    placeholder: '0.00',
    helperText: 'Standard ACH limits: $50,000.00 / day',
  },
};

export const FilledAmount: Story = {
  args: {
    label: 'Initial Deposit',
    currency: 'USD',
    value: 2500.5,
    required: true,
  },
};

export const EuroCurrency: Story = {
  args: {
    label: 'SEPA Direct Debit',
    currency: 'EUR',
    value: 750.0,
  },
};

export const BritishPound: Story = {
  args: {
    label: 'Faster Payment Amount',
    currency: 'GBP',
    value: 1200.0,
  },
};

export const IndianRupee: Story = {
  args: {
    label: 'IMPS Transfer Amount',
    currency: 'INR',
    value: 50000,
  },
};

export const JapaneseYen: Story = {
  args: {
    label: 'Yen Transfer (No Decimals)',
    currency: 'JPY',
    value: 100000,
  },
};

export const WithError: Story = {
  args: {
    label: 'Wire Transfer Amount',
    currency: 'USD',
    value: 15000,
    error: 'Amount exceeds available balance ($10,000.00)',
    required: true,
  },
};

export const Disabled: Story = {
  args: {
    label: 'Fixed Monthly Settlement',
    currency: 'USD',
    value: 350.0,
    disabled: true,
    helperText: 'Account setting locked by administrator',
  },
};
