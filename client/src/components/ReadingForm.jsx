import { useState } from 'react';
import { readingErrors, SLOT_IDS, SLOTS } from '@sweety/shared';

export function ReadingForm({ initial, today, onSave, onCancel, onBusy = () => {}, editing = false }) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState({});
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);

  function change(event) {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: undefined }));
    setNotice('');
  }

  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const invalid = readingErrors(values, today);
    setErrors(invalid);
    setNotice('');
    if (Object.keys(invalid).length) {
      form.elements.namedItem(Object.keys(invalid)[0])?.focus();
      return;
    }
    setSaving(true);
    onBusy(true);
    try {
      await onSave({ ...values, glucoseValue: Number(values.glucoseValue) });
    } catch (error) {
      const fields = error.fields || {};
      setErrors(fields);
      if (Object.keys(fields).length) form.elements.namedItem(Object.keys(fields)[0])?.focus();
      else setNotice(error.message || 'Unable to save this reading. Try again.');
    } finally {
      setSaving(false);
      onBusy(false);
    }
  }

  function props(name) {
    return {
      id: `reading-${name}`, name, value: values[name], onChange: change, required: true,
      'aria-invalid': Boolean(errors[name]),
      'aria-describedby': errors[name] ? `reading-${name}-error` : undefined,
    };
  }

  function fieldError(name) {
    return errors[name] && <span role="alert" className="field-error" id={`reading-${name}-error`}>{errors[name]}</span>;
  }

  return <form className="form-stack" onSubmit={submit} noValidate>
    <div className="field">
      <label htmlFor="reading-date">Date</label>
      <input type="date" max={today} {...props('date')} />
      {fieldError('date')}
    </div>
    <div className="field">
      <label htmlFor="reading-timeSlot">Time slot</label>
      <select {...props('timeSlot')}>
        <option value="">Choose a time slot</option>
        {SLOT_IDS.map((id) => <option value={id} key={id}>{SLOTS[id]}</option>)}
      </select>
      {fieldError('timeSlot')}
    </div>
    <div className="field">
      <label htmlFor="reading-glucoseValue">Glucose value (mg/dL)</label>
      <input type="text" inputMode="numeric" autoComplete="off" placeholder="e.g. 120" {...props('glucoseValue')} />
      {fieldError('glucoseValue')}
    </div>
    {notice && <p className="notice error-notice" role="alert">{notice}</p>}
    <div className="flex flex-wrap justify-end gap-2">
      <button type="button" className="button secondary" onClick={onCancel} disabled={saving}>Cancel</button>
      <button className="button primary" type="submit" disabled={saving}>
        {saving ? 'Saving…' : editing ? 'Save changes' : 'Save reading'}
      </button>
    </div>
  </form>;
}
