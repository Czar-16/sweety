import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { DateField } from '../components/Tracker.jsx';

it('explains a future selection and preserves the active report date', () => {
  const onChange = vi.fn();
  render(<DateField date="2026-10-14" today="2026-10-15" onChange={onChange} />);
  const input = screen.getByLabelText('Selected date', { exact: true });
  fireEvent.change(input, { target: { value: '2026-10-16' } });
  expect(screen.getByRole('alert')).toHaveTextContent('Date cannot be in the future.');
  expect(onChange).not.toHaveBeenCalled();
  fireEvent.blur(input);
  expect(input).toHaveValue('2026-10-14');
  fireEvent.change(input, { target: { value: '2026-10-13' } });
  expect(onChange).toHaveBeenCalledWith('2026-10-13');
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});
