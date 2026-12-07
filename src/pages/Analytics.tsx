import { loadEvents, loadFarmProfile, loadFields, loadGroups, loadMilkRecords } from '@/lib/localStore';
import { summarizeMilkByCamp } from '@/lib/milk';
import { getReadinessPct, getStatus, getStatusDescription } from '@/lib/status';
import { addDays, daysBetween, daysSince, todayStr } from '@/lib/utils';
import { useGtRefresh } from '@/lib/useGtRefresh';
import { isMilkProductionEnabled } from '@/lib/farmFeatures';

interface Props {
  onSelectField: (id: string) => void;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export default function Analytics({ onSelectField }: Props) {
  useGtRefresh();

  const fields = loadFields();
  const events = loadEvents();
  const groups = loadGroups();
  const milkEnabled = isMilkProductionEnabled(loadFarmProfile());
  const milkRecords = milkEnabled ? loadMilkRecords() : [];
  const milkByCamp = summarizeMilkByCamp(milkRecords, fields);
  const today = todayStr();
  const trailingYearStart = addDays(today, -364);
  const statuses = fields.map(getStatus);
  const totalHa = fields.reduce((sum, field) => sum + field.areaHa, 0);
  const activeEvents = events.filter((event) => event.startDate <= today && event.endDate >= today);
  const activeAnimals = activeEvents.reduce((sum, event) => sum + event.animalCount, 0);
  const restTargetMetCount = statuses.filter((status) => status.cls === 'ready').length;
  const compliance = fields.length ? Math.round(fields.reduce((sum, field) => sum + getReadinessPct(field), 0) / fields.length) : 0;
  const months = Array.from({ length: 6 }, (_, index) => {
    const date = new Date();
    date.setDate(1);
    date.setMonth(date.getMonth() - (5 - index));
    const key = date.toISOString().slice(0, 7);
    return { key, label: MONTHS[date.getMonth()], count: events.filter((event) => event.startDate.startsWith(key)).length };
  });
  const maxMonthlyEvents = Math.max(1, ...months.map((month) => month.count));
  const performance = fields.map((field) => {
    const history = events.filter((event) => event.fieldId === field.id).sort((a, b) => b.endDate.localeCompare(a.endDate) || b.startDate.localeCompare(a.startDate));
    const last = history[0];
    const totalDays = history.reduce((sum, event) => sum + daysBetween(event.startDate, event.endDate), 0);
    const trailingYearDays = history.reduce((sum, event) => {
      const start = event.startDate < trailingYearStart ? trailingYearStart : event.startDate;
      const end = event.endDate > today ? today : event.endDate;
      return end < start ? sum : sum + daysBetween(start, end);
    }, 0);
    const avgStocking = history.length && field.areaHa > 0
      ? history.reduce((sum, event) => sum + event.animalCount / field.areaHa, 0) / history.length
      : null;
    return { field, history, last, totalDays, trailingYearDays, avgStocking };
  }).sort((a, b) => b.totalDays - a.totalDays);

  return (
    <div className="sv analytics-view">
      <header className="analytics-header">
        <div className="analytics-eyebrow">FARM PERFORMANCE</div>
        <h2>Farm analytics</h2>
        <p>Grazing activity, recovery progress, and paddock use at a glance.</p>
      </header>

      {!fields.length ? (
        <div className="analytics-empty">
          <strong>No data to analyse yet</strong>
          <span>Add fields and log grazing events to see farm insights here.</span>
        </div>
      ) : (
        <>
          <div className="kpi-row analytics-kpis">
            <div className="kpi"><div className="kpi-lbl">Total fields</div><div className="kpi-val">{fields.length}</div><div className="kpi-sub">{totalHa.toFixed(1)} ha total</div></div>
            <div className="kpi"><div className="kpi-lbl">Grazing now</div><div className="kpi-val">{activeEvents.length}</div><div className="kpi-sub">{activeAnimals} animals active</div></div>
            <div className="kpi"><div className="kpi-lbl">Rest target met</div><div className="kpi-val">{restTargetMetCount}</div><div className="kpi-sub">fields have met their rest target</div></div>
            <div className="kpi"><div className="kpi-lbl">Rest progress</div><div className="kpi-val">{compliance}%</div><div className="kpi-sub">average across fields</div></div>
          </div>

          <div className="analytics-grid">
            <section className="card analytics-card">
              <h3 className="card-title">Grazing activity</h3>
              <p className="analytics-subtitle">Events started in the last six months</p>
              <div
                className="activity-chart"
                role="img"
                aria-label={`Grazing events by month: ${months.map(({ label, count }) => `${label}: ${count} ${count === 1 ? 'event' : 'events'}`).join('; ')}`}
              >
                {months.map((month) => (
                  <div className="activity-column" key={month.key}>
                    <span>{month.count}</span>
                    <div><i style={{ height: `${Math.max(4, (month.count / maxMonthlyEvents) * 100)}%` }} /></div>
                    <small>{month.label}</small>
                  </div>
                ))}
              </div>
            </section>

            <section className="card analytics-card">
              <h3 className="card-title">Rest compliance</h3>
              <p className="analytics-subtitle">Recovery toward each field's target</p>
              <div className="compliance-list">
                {performance.slice().sort((a, b) => getReadinessPct(a.field) - getReadinessPct(b.field)).slice(0, 8).map(({ field }) => {
                  const pct = getReadinessPct(field);
                  const status = getStatus(field);
                  return (
                    <button className="compliance-row" key={field.id} onClick={() => onSelectField(field.id)}>
                      <span className={`compliance-dot ${status.cls}`} />
                      <span className="compliance-name">
                        {field.name}
                        <small className="compliance-status">{status.cls === 'ready' ? 'Rest target met' : status.label}</small>
                      </span>
                      <span className="compliance-track"><i style={{ width: `${pct}%` }} /></span>
                      <strong>{pct}%</strong>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>

            <section className="card analytics-card analytics-performance">
            <h3 className="card-title">Field performance</h3>
            <div className="table-scroll">
              <table className="htbl">
                <thead><tr><th>Field</th><th>Status</th><th>Events</th><th>Grazing days</th><th>Last grazed</th><th>Avg head/ha</th><th>12-mo utilization</th></tr></thead>
                <tbody>{performance.map(({ field, history, last, totalDays, trailingYearDays, avgStocking }) => {
                  const utilization = Math.min(100, Math.round(Math.min(365, trailingYearDays) / 365 * 100));
                  return (
                    <tr key={field.id} className="analytics-table-row">
                      <td><button type="button" className="analytics-field-link" onClick={() => onSelectField(field.id)}>{field.name}</button></td>
                      <td><span className={`pill pill-${getStatus(field).cls}`} title={getStatusDescription(field)}>{getStatus(field).label}</span></td>
                      <td>{history.length}</td>
                      <td>{totalDays}</td>
                      <td>{last ? `${daysSince(last.endDate)}d ago` : 'Never'}</td>
                      <td>{avgStocking === null ? '—' : avgStocking.toFixed(1)}</td>
                      <td><span className="utilization-value">{utilization}%</span><span className="utilization-track"><i style={{ width: `${utilization}%` }} /></span></td>
                    </tr>
                  );
                })}</tbody>
              </table>
            </div>
          </section>

          {groups.length > 0 && <section className="card analytics-card groups-summary">
            <h3 className="card-title">Animal groups</h3>
            <div className="group-summary-list">{groups.map((group) => <div key={group.id}><span>{group.name}</span><strong>{group.count} {group.type}</strong></div>)}</div>
          </section>}

          {milkRecords.length > 0 && <section className="card analytics-card analytics-milk-summary">
            <h3 className="card-title">Milk yield by camp</h3>
            <p className="analytics-subtitle">Weighted average litres per animal per recorded day.</p>
            <div className="milk-camp-list">
              {milkByCamp.map((summary) => (
                <button type="button" className="milk-camp-row" key={summary.fieldId} onClick={() => onSelectField(summary.fieldId)}>
                  <span className="milk-camp-info">
                    <span className="milk-camp-name">{summary.fieldName}</span>
                    <span className="milk-camp-sample">{summary.recordCount} {summary.recordCount === 1 ? 'entry' : 'entries'} · {summary.totalLitres.toLocaleString(undefined, { maximumFractionDigits: 1 })} L</span>
                  </span>
                  <strong className="milk-camp-yield">{summary.litresPerAnimalDay.toFixed(1)}<small>L / head / day</small></strong>
                </button>
              ))}
            </div>
            <p className="milk-caveat">Camp averages show an association only. Herd, feed, weather, health and lactation stage can also affect milk yield.</p>
          </section>}
        </>
      )}
    </div>
  );
}