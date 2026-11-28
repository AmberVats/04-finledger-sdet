import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Button } from './Button';

describe('Button Component', () => {
  it('renders children with default primary variant and medium size', () => {
    render(<Button>Transfer Funds</Button>);
    const button = screen.getByRole('button', { name: /transfer funds/i });
    expect(button).toBeInTheDocument();
    expect(button).not.toBeDisabled();
    expect(button).toHaveAttribute('type', 'button');
  });

  it('renders different variants and sizes', () => {
    const { rerender } = render(
      <Button variant="danger" size="lg">
        Delete Account
      </Button>
    );
    let button = screen.getByRole('button', { name: /delete account/i });
    expect(button).toBeInTheDocument();

    rerender(
      <Button variant="secondary" size="sm">
        Cancel
      </Button>
    );
    button = screen.getByRole('button', { name: /cancel/i });
    expect(button).toBeInTheDocument();

    rerender(
      <Button variant="ghost">
        View
      </Button>
    );
    button = screen.getByRole('button', { name: /view/i });
    expect(button).toBeInTheDocument();
  });

  it('handles click events when enabled', async () => {
    const user = userEvent.setup();
    const handleClick = jest.fn();
    render(<Button onClick={handleClick}>Click Me</Button>);

    await user.click(screen.getByRole('button', { name: /click me/i }));
    expect(handleClick).toHaveBeenCalledTimes(1);
  });

  it('is disabled and prevents click when disabled prop is true', async () => {
    const user = userEvent.setup();
    const handleClick = jest.fn();
    render(
      <Button disabled onClick={handleClick}>
        Disabled Button
      </Button>
    );

    const button = screen.getByRole('button', { name: /disabled button/i });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-disabled', 'true');
    await user.click(button);
    expect(handleClick).not.toHaveBeenCalled();
  });

  it('handles loading state with spinner and loadingText', async () => {
    const user = userEvent.setup();
    const handleClick = jest.fn();
    render(
      <Button isLoading loadingText="Processing..." onClick={handleClick}>
        Submit
      </Button>
    );

    const button = screen.getByRole('button');
    expect(button).toHaveAttribute('aria-busy', 'true');
    expect(button).toBeDisabled();
    expect(screen.getByText('Processing...')).toBeInTheDocument();
    expect(screen.queryByText('Submit')).not.toBeInTheDocument();

    await user.click(button);
    expect(handleClick).not.toHaveBeenCalled();
  });

  it('renders left and right icons when not loading', () => {
    render(
      <Button
        leftIcon={<span data-testid="left-icon">Left</span>}
        rightIcon={<span data-testid="right-icon">Right</span>}
      >
        Icon Button
      </Button>
    );

    expect(screen.getByTestId('left-icon')).toBeInTheDocument();
    expect(screen.getByTestId('right-icon')).toBeInTheDocument();
    expect(screen.getByText('Icon Button')).toBeInTheDocument();
  });
});
