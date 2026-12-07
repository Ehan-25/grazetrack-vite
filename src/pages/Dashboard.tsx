import { loadAppPreferences, loadFields, loadEvents } from '@/lib/localStore';
import { getStatus, getStatusDescription } from '@/lib/status';
import { useGtRefresh } from '@/lib/useGtRefresh';
import { fmtDate, daysBetween, todayStr } from '@/lib/utils';
import { loadFarmProfile, saveFarmProfile } from '@/lib/localStore';
import WeatherCard from '@/components/WeatherCard';

function statusFillColor(field: ReturnType<typeof loadFields>[number], status: { cls: string }): string {
  if (status.cls === 'grazing') return '#286747';
  if (status.cls === 'ready') return '#b7d98f';
  if (status.cls === 'resting') return '#e8c06a';
  if (status.cls === 'danger') return '#c76458';
  return field.color || '#2d6a4f';
}

interface Props {
  onSelectField: (id: string) => void;
  onPickFarmLocation: () => void;
  onAddField: () => void;
}

export default function Dashboard({ onSelectField, onPickFarmLocation, onAddField }: Props) {
  useGtRefresh();

  const fields = loadFields();
  const events = loadEvents();
  const preferences = loadAppPreferences();
  const today = todayStr();
  const thisMonth = today.slice(0, 7);
  const totalHa = fields.reduce((s, f) => s + f.areaHa, 0);
  const statuses = fields.map(getStatus);
  const nG = statuses.filter((s) => s.cls === 'grazing').length;
  const nR = statuses.filter((s) => s.cls === 'ready' || s.cls === 'none').length;
  const nRe = statuses.filter((s) => s.cls === 'resting').length;
  const nD = statuses.filter((s) => s.cls === 'danger').length;
  const evM = events.filter((e) => e.startDate.startsWith(thisMonth)).length;

  const kpis = [
    { label: 'Total fields', val: fields.length, sub: `${totalHa.toFixed(1)} ha` },
    { label: 'Grazing now', val: nG, sub: nG ? 'fields active' : 'none active' },
    { label: 'Ready to graze', val: nR, sub: 'rest target met' },
    { label: 'Events this month', val: evM, sub: thisMonth },
    { label: 'Resting', val: nRe, sub: 'building up' },
    { label: 'Need rest', val: nD, sub: nD ? 'Review these fields' : 'All fields on track' },
  ];

  const recent = [...events].sort((a, b) => b.startDate.localeCompare(a.startDate)).slice(0, 8);

  const stocking = fields
    .map((f) => {
      const fe = events.filter((e) => e.fieldId === f.id).sort((a, b) => b.endDate.localeCompare(a.endDate) || b.startDate.localeCompare(a.startDate));
      if (!fe.length) return null;
      const last = fe[0];
      const auHa = (last.animalCount / f.areaHa).toFixed(1);
      const over = f.maxAUperHa != null && last.animalCount / f.areaHa > f.maxAUperHa;
      return { field: f, auHa, over };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  return (
    <div className={`sv dashboard-view${preferences.compactDashboard ? ' dashboard-compact' : ''}`}>
      <header className="page-heading">
        <div>
          <p className="page-heading-kicker">FARM OVERVIEW</p>
          <h1>Dashboard</h1>
          <p className="page-heading-copy">A summary of field activity and farm conditions.</p>
        </div>
        <div className="page-heading-actions">
          <button type="button" className="dashboard-add-field" onClick={onAddField}>
            <span aria-hidden="true">+</span> Add field
          </button>
          <time dateTime={today} className="page-heading-date">
            {new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(new Date(`${today}T12:00:00`))}
          </time>
        </div>
      </header>
      <div className="kpi-row">
        {kpis.map((c) => (
          <div className="kpi" key={c.label}>
            <div className="kpi-lbl">{c.label}</div>
            <div className="kpi-val">{c.val}</div>
            <div className="kpi-sub">{c.sub}</div>
          </div>
        ))}
      </div>

      <div className={`cr dashboard-overview${preferences.showWeather ? '' : ' dashboard-overview-no-weather'}`}>
        <div className="card clg">
          <div className="card-title">Field status overview</div>
          {fields.length ? (
            <div className="status-grid">
              {fields.map((f) => {
                const s = getStatus(f);
                return (
                  <button
                    type="button"
                    key={f.id}
                    className={`status-tile status-tile-${s.cls}`}
                    style={{ background: statusFillColor(f, s) }}
                    title={`${s.label}: ${getStatusDescription(f)}`}
                    onClick={() => onSelectField(f.id)}
                    aria-label={`${f.name}, ${f.areaHa.toFixed(1)} hectares, ${s.label}. Show on map`}
                  >
                    <span className="status-tile-name">{f.name}</span>
                    <span className="status-tile-sub">
                      {f.areaHa.toFixed(1)} ha · {s.label}
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="dashboard-empty-fields">
              <span className="dashboard-empty-mark" aria-hidden="true">＋</span>
              <div>
                <strong>Your farm map is ready</strong>
                <p>Add your first field boundary to start tracking grazing, recovery and farm activity.</p>
              </div>
              <button type="button" className="dashboard-empty-action" onClick={onAddField}>
                Draw your first field <span aria-hidden="true">→</span>
              </button>
            </div>
          )}
        </div>
        {preferences.showWeather && <WeatherCard
          location={loadFarmProfile()?.location ?? null}
          onPickMap={onPickFarmLocation}
          onSaveFarmLocation={(location) => {
            const profile = loadFarmProfile();
            saveFarmProfile(profile
              ? { ...profile, location }
              : { name: 'My Farm', deviceMode: 'multiple', location });
          }}
        />}
      </div>

      {(preferences.showRecentEvents || preferences.showStockingRates) && <div className="cr dashboard-secondary">
        {preferences.showRecentEvents && <div className="card clg">
          <div className="card-title">Recent grazing events</div>
          {recent.length ? (
            <table className="htbl">
              <thead>
                <tr>
                  <th>Field</th>
                  <th>Start</th>
                  <th>Animals</th>
                  <th>Days</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((e) => {
                  const f = fields.find((x) => x.id === e.fieldId);
                  return (
                    <tr key={e.id}>
                      <td>{f ? f.name : '—'}</td>
                      <td>{fmtDate(e.startDate)}</td>
                      <td>
                        {e.animalCount} {e.animalType}
                      </td>
                      <td>{daysBetween(e.startDate, e.endDate)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : (
            <p className="no-history">No events logged yet.</p>
          )}
        </div>}

        {preferences.showStockingRates && <div className="card">
          <div className="card-title">Stocking rates</div>
          {stocking.length ? (
            stocking.map(({ field, auHa, over }) => (
              <div className="detail-row" key={field.id}>
                <span className="detail-key">{field.name}</span>
                <span className="detail-val" style={{ color: over ? '#dc2626' : '#166534' }}>
                  {auHa} head/ha{over ? ' · Over limit' : ''}
                </span>
              </div>
            ))
          ) : (
            <p style={{ color: '#9ca3af', fontSize: 12 }}>No events yet.</p>
          )}
        </div>}
      </div>}
    </div>
  );
}
