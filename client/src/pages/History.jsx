import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Pencil, Plus, Trash2 } from 'lucide-react';
import { SLOTS } from '@sweety/shared';
import { ReadingDialog } from '../components/ReadingDialog.jsx';
import { ContentState, EmptyState } from '../components/Tracker.jsx';
import { useSelectedDate } from '../hooks/useSelectedDate.js';
import { useResource } from '../hooks/useResource.js';
import { formatDate } from '../utils/dates.js';

export function History() {
  const { date, today } = useSelectedDate();
  const [params, setParams] = useSearchParams();
  const headingRef = useRef(null);
  const requestedPage = Number(params.get('page'));
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 && requestedPage <= Math.floor(Number.MAX_SAFE_INTEGER / 20)
    ? requestedPage : 1;
  const history = useResource(`/readings?page=${page}&limit=20`, { envelope: true });

  function goToPage(nextPage) {
    const next = new URLSearchParams(params);
    next.set('page', String(nextPage));
    setParams(next);
    headingRef.current?.focus();
  }
  const [operation, setOperation] = useState(null);
  const [notice, setNotice] = useState('');
  const feedbackRef = useRef(null);
  useEffect(() => {
    if (notice) feedbackRef.current?.focus();
  }, [notice]);
  const open = (operation) => {
    setNotice('');
    setOperation(operation);
  };

  function complete(message) {
    setOperation(null);
    setNotice(message);
    if (operation?.type === 'delete' && page > 1 && history.data?.data.length === 1) goToPage(page - 1);
    else history.refresh();
  }

  return <>
    <header className="page-header">
      <div><h1 ref={headingRef} tabIndex={-1}>Reading history</h1><p className="mt-1.5 text-[.94rem] text-muted">View and manage your recorded glucose readings.</p></div>
      <button className="button primary" onClick={() => open({ type: 'add' })}><Plus size={18} aria-hidden="true" /> Add reading</button>
    </header>
    {notice && <p className="notice success-notice" role="status" tabIndex={-1} ref={feedbackRef}>{notice}</p>}
    <section className="panel" aria-label="Recorded readings">
      <ContentState resource={history}>{({ data: readings, pagination }) => <>
        {readings.length ? <table className="history-table">
          <thead><tr><th scope="col">Date</th><th scope="col">Time slot</th><th scope="col">Glucose</th><th scope="col"><span className="sr-only">Actions</span></th></tr></thead>
          <tbody>{readings.map((reading) => {
            const label = `${SLOTS[reading.timeSlot]} reading on ${formatDate(reading.date)}`;
            return <tr key={reading.id}>
              <td><time dateTime={reading.date}>{formatDate(reading.date, { day: 'numeric', month: 'short', year: 'numeric' })}</time></td>
              <td>{SLOTS[reading.timeSlot]}</td>
              <td className="slot-value">{reading.glucoseValue} <small>mg/dL</small></td>
              <td><div className="flex justify-end max-[550px]:flex-col max-[550px]:items-end">
                <button type="button" className="icon-button" aria-label={`Edit ${label}`} onClick={() => open({ type: 'edit', reading })}><Pencil size={17} aria-hidden="true" /></button>
                <button type="button" className="icon-button hover:bg-[#fcf0ee] hover:text-negative" aria-label={`Delete ${label}`} onClick={() => open({ type: 'delete', reading })}><Trash2 size={17} aria-hidden="true" /></button>
              </div></td>
            </tr>;
          })}</tbody>
        </table> : <EmptyState title={pagination.total ? 'No readings on this page' : 'No readings yet'}>
          {pagination.total ? 'Go to an earlier page to see your readings.' : 'Add a reading to start building your history.'}
        </EmptyState>}
        {(pagination.total > 0 || page > 1) && <nav className="flex flex-wrap items-center justify-between gap-3 border-t border-edge p-3 sm:px-4" aria-label="Reading history pages">
          <p className="text-sm text-muted" role="status">{pagination.total} readings · Page {page}{pagination.totalPages > 0 && ` of ${pagination.totalPages}`}</p>
          <div className="flex gap-2">
            <button className="button secondary disabled:cursor-default" onClick={() => goToPage(Math.min(page - 1, pagination.totalPages || 1))} disabled={page <= 1}><ChevronLeft size={16} aria-hidden="true" /> Previous</button>
            <button className="button secondary disabled:cursor-default" onClick={() => goToPage(page + 1)} disabled={page >= pagination.totalPages}>Next <ChevronRight size={16} aria-hidden="true" /></button>
          </div>
        </nav>}
      </>}</ContentState>
    </section>
    {operation && <ReadingDialog operation={operation} date={date} today={today} onCancel={() => setOperation(null)} onComplete={complete} />}
  </>;
}
