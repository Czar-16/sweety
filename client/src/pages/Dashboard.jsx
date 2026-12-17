import { useEffect, useRef, useState } from 'react';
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
  const history = useResource('/readings?limit=4');
  const [operation, setOperation] = useState(null);
  const [notice, setNotice] = useState('');
  const feedbackRef = useRef(null);
  useEffect(() => {
    if (notice) feedbackRef.current?.focus();
  }, [notice]);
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
        <p className="mt-1.5 text-[.94rem] text-muted">{formatDate(date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
      </div>
      <div className="flex flex-wrap items-center gap-2.5"><DateField date={date} today={today} onChange={setDate} />
        <button className="button primary" onClick={() => open({ type: 'add' })}><Plus size={18} aria-hidden="true" /> Add reading</button>
      </div>
    </header>

    {notice && <p className="notice success-notice" role="status" tabIndex={-1} ref={feedbackRef}>{notice}</p>}
    <section className="mb-5 grid grid-cols-[1fr_minmax(190px,.62fr)] items-center gap-[22px] rounded-[15px] border border-[#cee3d5] bg-[#e6f2e9] p-[23px] max-[650px]:mb-3.5 max-[650px]:grid-cols-1 max-[650px]:gap-[15px] max-[650px]:p-4" aria-labelledby="daily-progress-title">
      <div className="flex min-w-0 items-center gap-3.5 [&_h2]:text-xl [&_h2]:tracking-[-.035em] [&_p]:mt-1 [&_p]:text-[.84rem] [&_p]:text-muted">
        <span className="grid size-[46px] shrink-0 place-items-center rounded-xl bg-teal text-[#e5f5e9]"><Activity size={24} aria-hidden="true" /></span>
        <div><h2 id="daily-progress-title">Daily progress</h2><p>{date === today ? 'Today’s scheduled time slots' : `Scheduled time slots for ${formatDate(date, { day: 'numeric', month: 'short' })}`}</p></div>
      </div>
      <div className="text-[.84rem] text-muted [&_strong]:text-xl [&_strong]:text-ink">
        <p><strong>{count ?? '—'}</strong> / {SLOT_IDS.length} readings recorded</p>
        <div className="mt-2 grid grid-cols-4 gap-1.5" role={count == null ? undefined : 'progressbar'} aria-label="Readings recorded" aria-valuemin={0} aria-valuemax={SLOT_IDS.length} aria-valuenow={count}>
          {SLOT_IDS.map((slot) => <span key={slot} className={`h-[7px] rounded-full ${readings.some(({ timeSlot }) => timeSlot === slot) ? 'bg-teal' : 'bg-[#c5dbcc]'}`} />)}
        </div>
      </div>
    </section>

    <StatsGrid stats={daily.data?.stats} />

    <div className="grid grid-cols-[minmax(0,1.16fr)_minmax(0,.84fr)] gap-4 max-[650px]:grid-cols-1">
      <section className="panel" aria-labelledby="schedule-title">
        <div className="panel-heading">
          <div><h2 id="schedule-title">Daily time slots</h2><p>One reading per time slot</p></div>
          <Link className="inline-flex min-h-11 shrink-0 items-center gap-1 text-xs font-extrabold text-teal no-underline hover:underline" to={datePath('/reports/daily', date)}>Daily report <ArrowRight size={15} aria-hidden="true" /></Link>
        </div>
        <ContentState resource={daily}>{({ readings }) => <SlotList readings={readings} onAdd={(timeSlot) => open({ type: 'add', timeSlot })} onEdit={(reading) => open({ type: 'edit', reading })} />}</ContentState>
      </section>
      <section className="panel" aria-labelledby="recent-title">
        <div className="panel-heading"><div><h2 id="recent-title">Recent readings</h2><p>Your latest entries</p></div><Link className="inline-flex min-h-11 shrink-0 items-center gap-1 text-xs font-extrabold text-teal no-underline hover:underline" to={datePath('/readings', date)}>View history <ArrowRight size={15} aria-hidden="true" /></Link></div>
        <ContentState resource={history}>{(items) => items.length ? (
          <ul className="divide-y divide-[#e9f0ec] px-[17px] [&>li]:flex [&>li]:min-h-[62px] [&>li]:items-center [&>li]:justify-between [&>li]:gap-2.5 [&>li]:py-2">
            {items.slice(0, 4).map((reading) => <li key={reading.id}>
              <span className="grid gap-0.5 text-xs text-muted [&>strong]:text-sm [&>strong]:text-ink"><strong>{SLOTS[reading.timeSlot]}</strong>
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
