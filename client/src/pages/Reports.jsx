import { lazy, Suspense } from 'react';
import { CalendarRange } from 'lucide-react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { ContentState, DateField, EmptyState, SlotList, StatsGrid } from '../components/Tracker.jsx';
import { useResource } from '../hooks/useResource.js';
import { useSelectedDate } from '../hooks/useSelectedDate.js';
import { datePath, formatDate } from '../utils/dates.js';

const MonthlyChart = lazy(() => import('../components/MonthlyChart.jsx'));

export const REPORT_PERIODS = [
  { type: 'daily', label: 'Daily' },
  { type: 'month-to-date', label: 'Month-to-date' },
  { type: 'monthly', label: 'Monthly' },
];

export function ReportContent({ type, date, endpoint = '/reports' }) {
  const report = useResource(datePath(`${endpoint}/${type}`, date));
  return <ContentState resource={report}>{(data) => {
    const { startDate, endDate } = data.range;
    return <div className="mt-4">
      <div className="mb-3.5 flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-sm font-bold text-ink [&>svg]:text-teal">
        <CalendarRange size={18} aria-hidden="true" />
        <span>{formatDate(startDate)}{startDate !== endDate && <> – {formatDate(endDate)}</>}</span>
        {type === 'monthly' && <span className="rounded-md bg-[#e8f3eb] px-2 py-1 text-xs text-teal">Previous calendar month</span>}
      </div>
      <StatsGrid stats={data.stats} />
      {data.stats.count === 0 ? <section className="panel">
        <EmptyState title="No readings in this period">Choose another date to view a different period.</EmptyState>
      </section> : type === 'monthly' ? (
        <Suspense fallback={<p className="content-state" role="status">Loading chart…</p>}>
          <MonthlyChart trend={data.trend} range={data.range} />
        </Suspense>
      ) : type === 'daily' && <section className="panel" aria-labelledby="breakdown-title">
        <div className="panel-heading"><h2 id="breakdown-title">Daily breakdown</h2></div>
        <SlotList readings={data.readings} />
      </section>}
    </div>;
  }}</ContentState>;
}

export function ReportPeriodNav({ selected, hrefFor }) {
  return (
    <nav className="flex w-fit max-w-full flex-wrap gap-1 rounded-xl border border-[#d9e7df] bg-[#e8f1eb] p-1" aria-label="Report periods">
      {REPORT_PERIODS.map(({ type, label }) => <Link className="grid min-h-11 place-items-center rounded-lg px-3.5 py-2 text-sm font-bold text-muted no-underline hover:text-teal aria-[current=page]:bg-white aria-[current=page]:text-deep aria-[current=page]:shadow-sm max-[380px]:px-2.5" key={type} to={hrefFor(type)} aria-current={selected === type ? 'page' : undefined}>{label}</Link>)}
    </nav>
  );
}

export function Reports() {
  const { date, setDate, today } = useSelectedDate();
  const { type } = useParams();
  if (!REPORT_PERIODS.some((report) => report.type === type)) return <Navigate to={datePath('/reports/daily', date)} replace />;

  return <>
    <header className="page-header">
      <div><h1>Glucose reports</h1><p className="mt-1.5 text-[.94rem] text-muted">Review readings by date range.</p></div>
      <div className="flex flex-wrap items-center gap-2.5"><DateField date={date} today={today} onChange={setDate} /></div>
    </header>
    <ReportPeriodNav selected={type} hrefFor={(period) => datePath(`/reports/${period}`, date)} />
    <ReportContent type={type} date={date} />
  </>;
}
