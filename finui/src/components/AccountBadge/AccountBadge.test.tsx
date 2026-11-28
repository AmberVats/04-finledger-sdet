import React from 'react';
import { render, screen } from '@testing-library/react';
import { AccountBadge } from './AccountBadge';

describe('AccountBadge Component', () => {
  it('renders ACTIVE status with correct label and aria-label', () => {
    render(<AccountBadge status="ACTIVE" />);
    const badge = screen.getByRole('status');
    expect(badge).toBeInTheDocument();
    expect(badge).toHaveAttribute('aria-label', 'Status: Active');
    expect(screen.getByText('Active')).toBeInTheDocument();
  });

  it('renders FROZEN status with correct label', () => {
    render(<AccountBadge status="FROZEN" />);
    const badge = screen.getByRole('status');
    expect(badge).toHaveAttribute('aria-label', 'Status: Frozen');
    expect(screen.getByText('Frozen')).toBeInTheDocument();
  });

  it('renders CLOSED status with correct label', () => {
    render(<AccountBadge status="CLOSED" />);
    const badge = screen.getByRole('status');
    expect(badge).toHaveAttribute('aria-label', 'Status: Closed');
    expect(screen.getByText('Closed')).toBeInTheDocument();
  });

  it('renders transfer statuses (PENDING, COMPLETED, FAILED, REVERSED)', () => {
    const { rerender } = render(<AccountBadge status="PENDING" />);
    expect(screen.getByText('Pending')).toBeInTheDocument();

    rerender(<AccountBadge status="COMPLETED" />);
    expect(screen.getByText('Completed')).toBeInTheDocument();

    rerender(<AccountBadge status="FAILED" />);
    expect(screen.getByText('Failed')).toBeInTheDocument();

    rerender(<AccountBadge status="REVERSED" />);
    expect(screen.getByText('Reversed')).toBeInTheDocument();
  });

  it('supports hiding the icon', () => {
    const { container } = render(<AccountBadge status="ACTIVE" showIcon={false} />);
    expect(container.querySelector('svg')).toBeNull();
    expect(screen.getByText('Active')).toBeInTheDocument();
  });

  it('renders size variants (sm, md)', () => {
    const { rerender } = render(<AccountBadge status="ACTIVE" size="sm" />);
    expect(screen.getByRole('status')).toBeInTheDocument();

    rerender(<AccountBadge status="ACTIVE" size="md" />);
    expect(screen.getByRole('status')).toBeInTheDocument();
  });
});
