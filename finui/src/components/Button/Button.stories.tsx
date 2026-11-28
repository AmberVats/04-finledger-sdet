import React from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { Button } from './Button';

const meta: Meta<typeof Button> = {
  title: 'Banking/Button',
  component: Button,
  tags: ['autodocs'],
  argTypes: {
    variant: {
      control: 'select',
      options: ['primary', 'secondary', 'danger', 'ghost'],
    },
    size: {
      control: 'select',
      options: ['sm', 'md', 'lg'],
    },
    isLoading: { control: 'boolean' },
    disabled: { control: 'boolean' },
  },
};

export default meta;
type Story = StoryObj<typeof Button>;

export const Primary: Story = {
  args: {
    children: 'Initiate Transfer',
    variant: 'primary',
  },
};

export const Secondary: Story = {
  args: {
    children: 'Download Statement',
    variant: 'secondary',
  },
};

export const Danger: Story = {
  args: {
    children: 'Freeze Account',
    variant: 'danger',
  },
};

export const Ghost: Story = {
  args: {
    children: 'View Details',
    variant: 'ghost',
  },
};

export const Loading: Story = {
  args: {
    children: 'Submit Transfer',
    variant: 'primary',
    isLoading: true,
    loadingText: 'Authorizing Transaction...',
  },
};

export const WithLeftIcon: Story = {
  args: {
    children: 'New Wire Transfer',
    variant: 'primary',
    leftIcon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M12 5v14M5 12h14" />
      </svg>
    ),
  },
};

export const Disabled: Story = {
  args: {
    children: 'Action Restricted',
    variant: 'primary',
    disabled: true,
  },
};

export const Small: Story = {
  args: {
    children: 'Filter',
    size: 'sm',
    variant: 'secondary',
  },
};

export const Large: Story = {
  args: {
    children: 'Open New Account',
    size: 'lg',
    variant: 'primary',
  },
};
