import { useSearchParams } from 'react-router-dom';
import { ContentState, DateField, EmptyState } from '../components/Tracker.jsx';
import { useResource } from '../hooks/useResource.js';
import { useSelectedDate } from '../hooks/useSelectedDate.js';
import { REPORT_PERIODS, ReportContent, ReportPeriodNav } from './Reports.jsx';

export function DoctorPortal() {
  const directory = useResource('/doctor/patients');
  const { date, today, setDate } = useSelectedDate();
  const [params, setParams] = useSearchParams();
  const period = params.get('period');
  const type = REPORT_PERIODS.some((report) => report.type === period) ? period : 'daily';

  function reportParams(patient, period) {
    return new URLSearchParams({ patient, period, date });
  }

  return <>
    <header className="page-header">
      <div><h1>Assigned patients</h1><p className="mt-1.5 text-sm text-muted">Review glucose reports for the patients you support.</p></div>
      <DateField date={date} today={today} onChange={setDate} />
    </header>
    <ContentState resource={directory}>{(patients) => {
      if (!patients.length) return <section className="panel">
        <EmptyState title="No assigned patients">Reports appear here when a patient is assigned to your account.</EmptyState>
      </section>;
      const patient = patients.find(({ id }) => id === params.get('patient')) ?? patients[0];
      return <>
        <div className="field mb-4 max-w-sm">
          <label htmlFor="doctor-patient">Patient</label>
          <select id="doctor-patient" name="patient" value={patient.id} onChange={(event) => setParams(reportParams(event.target.value, type))}>
            {patients.map(({ id, name, email }) => <option key={id} value={id}>{name} ({email})</option>)}
          </select>
        </div>
        <ReportPeriodNav selected={type} hrefFor={(period) => `/doctor?${reportParams(patient.id, period)}`} />
        <ReportContent type={type} date={date} endpoint={`/doctor/patients/${patient.id}/reports`} />
      </>;
    }}</ContentState>
  </>;
}
