import { CalendarRange } from 'lucide-react';
import { Navigate, NavLink, useParams } from 'react-router-dom';
import { ContentState, DateField, EmptyState, SlotList, StatsGrid } from '../components/Tracker.jsx';
import { useResource } from '../hooks/useResource.js';
import { useSelectedDate } from '../hooks/useSelectedDate.js';
import { datePath, formatDate } from '../utils/dates.js';

const reports = [
  { type: 'daily', label: 'Daily' },
  { type: 'month-to-date', label: 'Month-to-date' },
  { type: 'monthly', label: 'Monthly' },
];

function ReportContent({ type, date }) {
  const report = useResource(datePath(`/reports/${type}`, date));
  return <ContentState resource={report}>{(data) => {
    const { startDate, endDate } = data.range;
    return <div className="report-data">
      <div className="report-range">
        <CalendarRange size={18} aria-hidden="true" />
        <span>{formatDate(startDate)}{startDate !== endDate && <> – {formatDate(endDate)}</>}</span>
        {type === 'monthly' && <span className="period-note">Previous calendar month</span>}
      </div>
      <StatsGrid stats={data.stats} />
      {data.stats.count === 0 ? <section className="panel">
        <EmptyState title="No readings in this period">Choose another date to view a different period.</EmptyState>
      </section> : type === 'daily' && <section className="panel" aria-labelledby="breakdown-title">
        <div className="panel-heading"><h2 id="breakdown-title">Daily breakdown</h2></div>
        <SlotList readings={data.readings} />
      </section>}
    </div>;
  }}</ContentState>;
}

export function Reports() {
  const { date, setDate, today } = useSelectedDate();
  const { type } = useParams();
  if (!reports.some((report) => report.type === type)) return <Navigate to={datePath('/reports/daily', date)} replace />;

  return <>
    <header className="page-header">
      <div><h1>Glucose reports</h1><p className="page-subtitle">Review readings by date range.</p></div>
      <div className="page-actions"><DateField date={date} today={today} onChange={setDate} /></div>
    </header>
    <nav className="report-nav" aria-label="Report periods">
      {reports.map(({ type, label }) => <NavLink key={type} to={datePath(`/reports/${type}`, date)}>{label}</NavLink>)}
    </nav>
    <ReportContent type={type} date={date} />
  </>;
}
