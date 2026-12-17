import { ChartNoAxesCombined } from 'lucide-react';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { calendarDate } from '@sweety/shared';
import { formatDate } from '../utils/dates.js';

const shortDate = (date) => formatDate(date, { day: 'numeric', month: 'short' });

function monthPoints(trend, { startDate, endDate }) {
  const [year, month] = startDate.split('-').map(Number);
  const lastDay = Number(endDate.slice(-2));
  const recorded = new Map(trend.map((entry) => [entry.date, entry]));
  return Array.from({ length: lastDay }, (_, index) => {
    const date = calendarDate(year, month, index + 1);
    return recorded.get(date) ?? { date, average: null };
  });
}

export default function MonthlyChart({ trend, range }) {
  const points = monthPoints(trend, range);
  return <section className="panel" aria-labelledby="chart-title">
    <div className="panel-heading">
      <div><h2 id="chart-title">Daily glucose averages</h2><p>Average of readings per day, in mg/dL</p></div>
      <ChartNoAxesCombined size={20} aria-hidden="true" />
    </div>
    <div className="h-[300px] min-w-0 px-2 pt-4 sm:px-4">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={points} margin={{ top: 10, right: 13, bottom: 8 }} accessibilityLayer>
          <CartesianGrid vertical={false} stroke="#e4ede8" strokeDasharray="4 4" />
          <XAxis dataKey="date" tickFormatter={shortDate} minTickGap={22} interval="preserveStartEnd"
            tickLine={false} stroke="#516b62" tickMargin={9} tick={{ fontSize: 11 }} />
          <YAxis tickLine={false} axisLine={false} width={44} stroke="#516b62" tick={{ fontSize: 11 }}
            domain={['dataMin - 10', 'dataMax + 10']} allowDecimals={false} />
          <Tooltip labelFormatter={shortDate} formatter={(value) => [`${Number(value).toFixed(1)} mg/dL`, 'Daily average']} />
          <Line dataKey="average" type="linear" stroke="#146653" strokeWidth={2}
            dot={{ r: 2.8, fill: '#146653', strokeWidth: 0 }} activeDot={{ r: 5 }}
            connectNulls={false} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
    <details className="border-t border-edge px-4">
      <summary className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-bold text-teal">View chart data</summary>
      <table className="history-table mb-4">
        <thead><tr><th scope="col">Date</th><th scope="col">Average (mg/dL)</th><th scope="col">Readings</th></tr></thead>
        <tbody>{trend.map(({ date, average, count }) => <tr key={date}>
          <td><time dateTime={date}>{shortDate(date)}</time></td><td>{average.toFixed(1)}</td><td>{count}</td>
        </tr>)}</tbody>
      </table>
    </details>
  </section>;
}
