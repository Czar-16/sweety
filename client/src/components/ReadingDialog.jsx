import { useState } from 'react';
import { SLOTS } from '@sweety/shared';
import { api } from '../services/api.js';
import { formatDate } from '../utils/dates.js';
import { Dialog } from './Dialog.jsx';
import { ReadingForm } from './ReadingForm.jsx';

export function ReadingDialog({ operation, date, today, onCancel, onComplete }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const reading = operation.reading;
  const deleting = operation.type === 'delete';
  const editing = operation.type === 'edit';

  async function save(values) {
    const updated = await api(reading ? `/readings/${reading.id}` : '/readings', {
      method: editing ? 'PATCH' : 'POST', body: values,
    });
    onComplete(editing ? 'Reading updated.' : 'Reading added.', updated);
  }

  async function remove() {
    setBusy(true);
    setError('');
    try {
      await api(`/readings/${reading.id}`, { method: 'DELETE' });
      onComplete('Reading deleted.');
    } catch (error) {
      setError(error.message || 'Unable to delete this reading. Try again.');
      setBusy(false);
    }
  }

  if (deleting) return <Dialog title="Delete reading?" description={`${SLOTS[reading.timeSlot]} · ${formatDate(reading.date)} · ${reading.glucoseValue} mg/dL`}
    onDismiss={onCancel} busy={busy} critical>
    {error && <p role="alert" className="notice error-notice">{error}</p>}
    <div className="mt-4 flex flex-wrap justify-end gap-2">
      <button className="button secondary" type="button" onClick={onCancel} disabled={busy}>Cancel</button>
      <button className="button danger" type="button" onClick={remove} disabled={busy}>{busy ? 'Deleting…' : 'Delete reading'}</button>
    </div>
  </Dialog>;

  return <Dialog title={editing ? 'Edit reading' : 'Add reading'} description="Enter a blood glucose value for one time slot."
    onDismiss={onCancel} busy={busy}>
    <ReadingForm initial={{
      date: reading?.date ?? date,
      timeSlot: reading?.timeSlot ?? operation.timeSlot ?? '',
      glucoseValue: reading?.glucoseValue ?? '',
    }} today={today} onSave={save} onCancel={onCancel} onBusy={setBusy} editing={editing} />
  </Dialog>;
}
