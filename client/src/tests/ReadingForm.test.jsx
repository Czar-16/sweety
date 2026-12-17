import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { ReadingForm } from '../components/ReadingForm.jsx';

const initial = { date: '2026-10-15', timeSlot: 'after_lunch', glucoseValue: '' };

function setup(onSave = vi.fn().mockResolvedValue(undefined), overrides = {}) {
  const user = userEvent.setup();
  render(<ReadingForm initial={{ ...initial, ...overrides }} today="2026-10-15" onCancel={vi.fn()} onSave={onSave} />);
  const input = screen.getByRole('textbox', { name: 'Glucose value (mg/dL)' });
  const save = () => user.click(screen.getByRole('button', { name: 'Save reading' }));
  return { user, input, save, onSave };
}

it('submits the selected date and slot with a numeric glucose value', async () => {
  const { user, input, save, onSave } = setup();
  await user.type(input, '142');
  await user.selectOptions(screen.getByLabelText('Time slot'), 'after_dinner');
  await save();
  expect(onSave).toHaveBeenCalledExactlyOnceWith({ date: initial.date, timeSlot: 'after_dinner', glucoseValue: 142 });
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});

it('announces a required value and focuses the field', async () => {
  const { input, save, onSave } = setup();
  await save();
  expect(screen.getByRole('alert')).toHaveTextContent('Please enter a glucose value.');
  expect(input).toHaveFocus();
  expect(onSave).not.toHaveBeenCalled();
});

it.each(['39', '601', '121.5', 'high'])('rejects invalid whole-number input %s before saving', async (value) => {
  const { user, input, save, onSave } = setup();
  await user.type(input, value);
  await save();
  expect(screen.getByRole('alert')).toHaveTextContent('Value must be between 40 and 600 mg/dl.');
  expect(onSave).not.toHaveBeenCalled();
});

it('rejects a future date independently of native input validation', async () => {
  const { save, onSave } = setup(undefined, { glucoseValue: '120' });
  fireEvent.change(screen.getByLabelText('Date', { exact: true }), { target: { value: '2026-10-16' } });
  await save();
  expect(screen.getByRole('alert')).toHaveTextContent('Date cannot be in the future.');
  expect(onSave).not.toHaveBeenCalled();
});

it('shows a duplicate-slot error beside the affected field and preserves the reading', async () => {
  const message = 'You already have an After lunch reading for this date.';
  const rejected = vi.fn().mockRejectedValue({ message, fields: { timeSlot: message } });
  const { save, input } = setup(rejected, { glucoseValue: '135' });
  await save();
  expect(await screen.findByRole('alert')).toHaveTextContent(message);
  expect(screen.getByLabelText('Time slot')).toHaveAccessibleDescription(message);
  expect(input).toHaveValue('135');
});

it('prevents duplicate submissions while a save is in progress and recovers afterward', async () => {
  let finish;
  const onSave = vi.fn(() => new Promise((resolve) => { finish = resolve; }));
  const { save } = setup(onSave, { glucoseValue: '40' });
  await save();
  expect(screen.getByRole('button', { name: 'Saving…' })).toBeDisabled();
  finish();
  expect(await screen.findByRole('button', { name: 'Save reading' })).toBeEnabled();
  expect(onSave).toHaveBeenCalledTimes(1);
});
