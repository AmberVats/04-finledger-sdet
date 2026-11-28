import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CurrencyInput } from './CurrencyInput';

describe('CurrencyInput Component', () => {
  it('renders input with label and default USD currency prefix and badge', () => {
    render(<CurrencyInput label="Transfer Amount" currency="USD" />);
    expect(screen.getByLabelText(/transfer amount/i)).toBeInTheDocument();
    expect(screen.getByText('$')).toBeInTheDocument();
    expect(screen.getByText('USD')).toBeInTheDocument();
  });

  it('renders correct currency symbols for different ISO currencies', () => {
    const { rerender } = render(<CurrencyInput label="Amount" currency="EUR" />);
    expect(screen.getByText('€')).toBeInTheDocument();
    expect(screen.getByText('EUR')).toBeInTheDocument();

    rerender(<CurrencyInput label="Amount" currency="GBP" />);
    expect(screen.getByText('£')).toBeInTheDocument();

    rerender(<CurrencyInput label="Amount" currency="INR" />);
    expect(screen.getByText('₹')).toBeInTheDocument();

    rerender(<CurrencyInput label="Amount" currency="JPY" />);
    expect(screen.getByText('¥')).toBeInTheDocument();
  });

  it('calls onChange with parsed number on valid input', async () => {
    const user = userEvent.setup();
    const handleChange = jest.fn();
    render(<CurrencyInput label="Amount" onChange={handleChange} />);

    const input = screen.getByRole('textbox', { name: /amount/i });
    await user.type(input, '150.50');

    expect(handleChange).toHaveBeenLastCalledWith(150.5);
  });

  it('formats decimals to 2 places on blur for standard currency', async () => {
    const user = userEvent.setup();
    const handleBlur = jest.fn();
    render(<CurrencyInput label="Amount" currency="USD" onBlur={handleBlur} />);

    const input = screen.getByRole('textbox', { name: /amount/i });
    await user.type(input, '25');
    await user.tab();

    expect(input).toHaveValue('25.00');
    expect(handleBlur).toHaveBeenCalledTimes(1);
  });

  it('formats to integer on blur for JPY', async () => {
    const user = userEvent.setup();
    render(<CurrencyInput label="Amount" currency="JPY" />);

    const input = screen.getByRole('textbox', { name: /amount/i });
    await user.type(input, '2500');
    await user.tab();

    expect(input).toHaveValue('2500');
  });

  it('handles clearing input and calls onChange with undefined', async () => {
    const user = userEvent.setup();
    const handleChange = jest.fn();
    render(<CurrencyInput label="Amount" value={100} onChange={handleChange} />);

    const input = screen.getByRole('textbox', { name: /amount/i });
    await user.clear(input);

    expect(input).toHaveValue('');
    expect(handleChange).toHaveBeenCalledWith(undefined);
  });

  it('ignores invalid non-numeric input characters', async () => {
    const user = userEvent.setup();
    const handleChange = jest.fn();
    render(<CurrencyInput label="Amount" onChange={handleChange} />);

    const input = screen.getByRole('textbox', { name: /amount/i });
    await user.type(input, 'abc');

    expect(input).toHaveValue('');
    expect(handleChange).not.toHaveBeenCalled();
  });

  it('displays error message with role="alert" and aria-invalid', () => {
    render(
      <CurrencyInput
        label="Amount"
        value={50}
        error="Insufficient account balance"
      />
    );

    const input = screen.getByRole('textbox', { name: /amount/i });
    expect(input).toHaveAttribute('aria-invalid', 'true');

    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('Insufficient account balance');
  });

  it('displays helper text when no error exists', () => {
    render(
      <CurrencyInput
        label="Amount"
        helperText="Daily ACH limit applies"
      />
    );

    expect(screen.getByText('Daily ACH limit applies')).toBeInTheDocument();
  });

  it('supports required and disabled attributes', () => {
    render(
      <CurrencyInput
        label="Amount"
        required
        disabled
      />
    );

    const input = screen.getByRole('textbox', { name: /amount/i });
    expect(input).toBeDisabled();
    expect(input).toBeRequired();
  });
});
