import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, ArrowRight, Plus } from 'lucide-react';
import { SLOT_IDS, SLOTS } from '@sweety/shared';
import { useAuth } from '../context/auth.js';
import { useResource } from '../hooks/useResource.js';
import { useSelectedDate } from '../hooks/useSelectedDate.js';
import { ReadingDialog } from '../components/ReadingDialog.jsx';
import { ContentState, DateField, EmptyState, SlotList, StatsGrid } from '../components/Tracker.jsx';
import { datePath, formatDate } from '../utils/dates.js';

export function Dashboard() {
  const { account } = useAuth();
  const { date, setDate, today } = useSelectedDate();
  const daily = useResource(datePath('/reports/daily', date));
  const history = useResource('/readings');
  const [operation, setOperation] = useState(null);
  const [notice, setNotice] = useState('');
  function open(operation) {
    setNotice('');
    setOperation(operation);
  }
  function complete(message, reading) {
    setOperation(null);
    setNotice(message);
    if (reading && reading.date !== date) setDate(reading.date);
    daily.refresh();
    history.refresh();
  }
  const firstName = account.user.name.split(/\s+/)[0];
  const count = daily.data?.stats.count;
  const readings = daily.data?.readings ?? [];

  return <>
    <header className="page-header">
      <div>
        <h1>Hello, {firstName}.</h1>
        <p className="page-subtitle">{formatDate(date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
      </div>
      <div className="page-actions"><DateField date={date} today={today} onChange={setDate} />
        <button className="button primary" onClick={() => open({ type: 'add' })}><Plus size={18} aria-hidden="true" /> Add reading</button>
      </div>
    </header>

    {notice && <p className="notice success-notice" role="status">{notice}</p>}
    <section className="progress-panel" aria-labelledby="daily-progress-title">
      <div className="progress-summary">
        <span className="progress-icon"><Activity size={24} aria-hidden="true" /></span>
        <div><h2 id="daily-progress-title">Daily progress</h2><p>{date === today ? 'Today’s scheduled time slots' : `Scheduled time slots for ${formatDate(date, { day: 'numeric', month: 'short' })}`}</p></div>
      </div>
      <div className="progress-content">
        <p><strong>{count ?? '—'}</strong> / {SLOT_IDS.length} readings recorded</p>
        <div className="progress-steps" role={count == null ? undefined : 'progressbar'} aria-label="Readings recorded" aria-valuemin={0} aria-valuemax={SLOT_IDS.length} aria-valuenow={count}>
          {SLOT_IDS.map((slot) => <span key={slot} className={readings.some(({ timeSlot }) => timeSlot === slot) ? 'filled' : ''} />)}
        </div>
      </div>
    </section>

    <StatsGrid stats={daily.data?.stats} />

    <div className="dashboard-panels">
      <section className="panel" aria-labelledby="schedule-title">
        <div className="panel-heading">
          <div><h2 id="schedule-title">Daily time slots</h2><p>One reading per time slot</p></div>
          <Link className="panel-link" to={datePath('/reports/daily', date)}>Daily report <ArrowRight size={15} aria-hidden="true" /></Link>
        </div>
        <ContentState resource={daily}>{({ readings }) => <SlotList readings={readings} onAdd={(timeSlot) => open({ type: 'add', timeSlot })} onEdit={(reading) => open({ type: 'edit', reading })} />}</ContentState>
      </section>
      <section className="panel" aria-labelledby="recent-title">
        <div className="panel-heading"><div><h2 id="recent-title">Recent readings</h2><p>Your latest entries</p></div><Link className="panel-link" to={datePath('/readings', date)}>View history <ArrowRight size={15} aria-hidden="true" /></Link></div>
        <ContentState resource={history}>{(items) => items.length ? (
          <ul className="recent-list">
            {items.slice(0, 4).map((reading) => <li key={reading.id}>
              <span className="recent-details"><strong>{SLOTS[reading.timeSlot]}</strong>
                <span>{formatDate(reading.date, { day: 'numeric', month: 'short', year: 'numeric' })}</span>
              </span>
              <strong className="slot-value">{reading.glucoseValue} <small>mg/dL</small></strong>
            </li>)}
          </ul>
        ) : <EmptyState title="No readings yet">Your recorded readings will appear here.</EmptyState>}</ContentState>
      </section>
    </div>
    {operation && <ReadingDialog operation={operation} date={date} today={today} onCancel={() => setOperation(null)} onComplete={complete} />}
  </>;
}
