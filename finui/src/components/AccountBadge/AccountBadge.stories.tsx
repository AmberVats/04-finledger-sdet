import type { Meta, StoryObj } from '@storybook/react';
import { AccountBadge } from './AccountBadge';

const meta: Meta<typeof AccountBadge> = {
  title: 'Banking/AccountBadge',
  component: AccountBadge,
  tags: ['autodocs'],
  argTypes: {
    status: {
      control: 'select',
      options: ['ACTIVE', 'FROZEN', 'CLOSED', 'PENDING', 'COMPLETED', 'FAILED'],
    },
    size: {
      control: 'select',
      options: ['sm', 'md'],
    },
    showIcon: { control: 'boolean' },
  },
};

export default meta;
type Story = StoryObj<typeof AccountBadge>;

export const Active: Story = {
  args: {
    status: 'ACTIVE',
  },
};

export const Frozen: Story = {
  args: {
    status: 'FROZEN',
  },
};

export const Closed: Story = {
  args: {
    status: 'CLOSED',
  },
};

export const Pending: Story = {
  args: {
    status: 'PENDING',
  },
};

export const Completed: Story = {
  args: {
    status: 'COMPLETED',
  },
};

export const Failed: Story = {
  args: {
    status: 'FAILED',
  },
};

export const SmallWithoutIcon: Story = {
  args: {
    status: 'ACTIVE',
    size: 'sm',
    showIcon: false,
  },
};
