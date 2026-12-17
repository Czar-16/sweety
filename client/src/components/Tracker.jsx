import {
  Activity, ArrowDownRight, ArrowUpRight, CalendarDays, Coffee, ListChecks, Moon, Sunrise, Utensils,
} from 'lucide-react';
import { SLOT_IDS, SLOTS } from '@sweety/shared';

export function DateField({ date, today, onChange }) {
  return <label className="date-control">
    <CalendarDays size={17} aria-hidden="true" />
    <span className="visually-hidden">Selected date</span>
    <input type="date" name="selectedDate" value={date} max={today} onChange={(event) => onChange(event.target.value)} />
  </label>;
}

const statsCards = [
  { key: 'highest', label: 'Highest reading', icon: ArrowUpRight },
  { key: 'lowest', label: 'Lowest reading', icon: ArrowDownRight },
  { key: 'average', label: 'Average reading', icon: Activity },
  { key: 'count', label: 'Total readings', icon: ListChecks },
];

export function StatsGrid({ stats }) {
  return <dl className="stats-grid">
    {statsCards.map(({ key, label, icon: Icon }) => {
      const value = stats?.[key];
      return <div className="stat-card" key={key}>
        <dt><span className="stat-icon"><Icon size={18} aria-hidden="true" /></span>{label}</dt>
        <dd>{value == null ? '—' : key === 'average' ? value.toFixed(1) : value}
          {key !== 'count' && value != null && <small>mg/dL</small>}
        </dd>
      </div>;
    })}
  </dl>;
}

const slotIcons = { morning_fasting: Sunrise, after_breakfast: Coffee, after_lunch: Utensils, after_dinner: Moon };

export function SlotList({ readings, onAdd, onEdit }) {
  const bySlot = new Map(readings.map((reading) => [reading.timeSlot, reading]));
  return <ul className="slot-list">
    {SLOT_IDS.map((id) => {
      const Icon = slotIcons[id];
      const reading = bySlot.get(id);
      const action = reading ? onEdit : onAdd;
      return <li key={id} className="slot-item">
        <span className="slot-icon"><Icon size={17} aria-hidden="true" /></span>
        <span className="slot-label">{SLOTS[id]}</span>
        {reading ? <span className="slot-value">{reading.glucoseValue} <small>mg/dL</small></span> : <span className="slot-empty">Not recorded</span>}
        {action && <button className="slot-action" type="button" aria-label={`${reading ? 'Edit' : 'Add'} ${SLOTS[id]} reading`} onClick={() => action(reading ?? id)}>{reading ? 'Edit' : 'Add'}</button>}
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
