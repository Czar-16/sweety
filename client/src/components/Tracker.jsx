import { useId, useState } from 'react';
import {
  Activity, ArrowDownRight, ArrowUpRight, CalendarDays, Coffee, ListChecks, Moon, Sunrise, Utensils,
} from 'lucide-react';
import { dateError, SLOT_IDS, SLOTS } from '@sweety/shared';

export function DateField({ date, today, onChange }) {
  const [draft, setDraft] = useState(null);
  const id = useId();
  const active = draft?.initialDate === date;
  const value = active ? draft.value : date;
  const error = active ? draft.error : '';

  function change(event) {
    const next = event.target.value;
    const problem = dateError(next, today);
    if (!problem) {
      setDraft(null);
      onChange(next);
    } else {
      setDraft({ initialDate: date, value: next, error: next ? problem : '' });
    }
  }

  function blur() {
    const problem = dateError(value, today);
    if (problem) setDraft({ initialDate: date, value: date, error: problem });
  }

  return <div className="grid gap-1">
    <label className="date-control">
      <CalendarDays size={17} aria-hidden="true" />
      <span className="sr-only">Selected date</span>
      <input type="date" name="selectedDate" value={value} max={today} onChange={change} onBlur={blur}
        aria-invalid={Boolean(error)} aria-describedby={error ? id : undefined} />
    </label>
    {error && <p className="field-error" role="alert" id={id}>{error}</p>}
  </div>;
}

const statsCards = [
  { key: 'highest', label: 'Highest reading', icon: ArrowUpRight },
  { key: 'lowest', label: 'Lowest reading', icon: ArrowDownRight },
  { key: 'average', label: 'Average reading', icon: Activity },
  { key: 'count', label: 'Total readings', icon: ListChecks },
];

export function StatsGrid({ stats }) {
  return <dl className="mb-5 grid grid-cols-4 gap-3 max-[1090px]:gap-2 max-[650px]:grid-cols-2">
    {statsCards.map(({ key, label, icon: Icon }) => {
      const value = stats?.[key];
      return <div className="min-w-0 rounded-[13px] border border-edge bg-white p-4 max-[1090px]:p-3" key={key}>
        <dt className="flex items-center gap-2 text-[.81rem] font-bold text-muted max-[650px]:gap-1.5"><span className="stat-icon"><Icon size={18} aria-hidden="true" /></span>{label}</dt>
        <dd className="mt-3 text-[clamp(1.5rem,3vw,2.15rem)] leading-none font-extrabold tracking-[-.067em] tabular-nums">{value == null ? '—' : key === 'average' ? value.toFixed(1) : value}
          {key !== 'count' && value != null && <small className="ml-1.5 text-xs font-semibold tracking-normal whitespace-nowrap text-muted">mg/dL</small>}
        </dd>
      </div>;
    })}
  </dl>;
}

const slotIcons = { morning_fasting: Sunrise, after_breakfast: Coffee, after_lunch: Utensils, after_dinner: Moon };

export function SlotList({ readings, onAdd, onEdit }) {
  const bySlot = new Map(readings.map((reading) => [reading.timeSlot, reading]));
  return <ul className="divide-y divide-[#e9f0ec] px-[17px]">
    {SLOT_IDS.map((id) => {
      const Icon = slotIcons[id];
      const reading = bySlot.get(id);
      const action = reading ? onEdit : onAdd;
      return <li key={id} className="flex min-h-[62px] items-center gap-2.5 py-2">
        <span className="slot-icon"><Icon size={17} aria-hidden="true" /></span>
        <span className="flex-1 text-sm font-bold">{SLOTS[id]}</span>
        {reading ? <span className="slot-value">{reading.glucoseValue} <small>mg/dL</small></span> : <span className="text-right text-xs text-muted">Not recorded</span>}
        {action && <button className="min-h-11 min-w-11 rounded-lg bg-[#f0f7f2] px-1.5 text-xs font-bold text-teal hover:bg-[#dceee2]" type="button" aria-label={`${reading ? 'Edit' : 'Add'} ${SLOTS[id]} reading`} onClick={() => action(reading ?? id)}>{reading ? 'Edit' : 'Add'}</button>}
      </li>;
    })}
  </ul>;
}

export function ContentState({ resource, children }) {
  if (resource.loading) return <p className="content-state" role="status">Loading…</p>;
  if (resource.error) return <div className="content-state">
    <p role="alert">{resource.error}</p>
    <button className="button secondary" onClick={resource.refresh}>Try again</button>
  </div>;
  return children(resource.data);
}

export function EmptyState({ title, children }) {
  return <div className="empty-state"><Activity size={22} aria-hidden="true" /><h3>{title}</h3><p>{children}</p></div>;
}
