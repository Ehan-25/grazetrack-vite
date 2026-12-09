import { loadEvents, loadFields } from '@/lib/localStore';
import { getNextPaddockRecommendation } from '@/lib/phase1Rules';
import { getReadinessPct, getStatus, getStatusDescription } from '@/lib/status';
import { daysSince, todayStr, fmtDate } from '@/lib/utils';
import { useGtRefresh } from '@/lib/useGtRefresh';

interface Props {
  onSelectPaddock: (id: string) => void;
}

export default function RotationPlanner({ onSelectPaddock }: Props) {
  useGtRefresh();

  const fields = loadFields();
  const events = loadEvents();
  const today = todayStr();
  const recommendation = getNextPaddockRecommendation(fields, events, today);
  const scored = fields
    .map((field) => {
      const history = events
        .filter((event) => event.fieldId === field.id)
        .sort((a, b) => b.endDate.localeCompare(a.endDate));
      const lastEvent = history[0];
      const activeEvent = history.find((event) => event.startDate <= today && event.endDate >= today);
      const restDays = lastEvent ? Math.max(0, daysSince(lastEvent.endDate)) : null;
      const daysToReady = lastEvent ? Math.max(0, field.restTarget - (restDays ?? 0)) : 0;
      const daysPastTarget = lastEvent && !activeEvent ? Math.max(0, (restDays ?? 0) - field.restTarget) : 0;
      return { field, history, lastEvent, activeEvent, restDays, daysToReady, daysPastTarget, pct: history.length ? getReadinessPct(field) : 0, status: getStatus(field) };
    })
    .sort((a, b) => b.daysPastTarget - a.daysPastTarget || b.pct - a.pct || a.field.name.localeCompare(b.field.name));

  return (
    <div className="sv rotation-view">
      <header className="analytics-header">
        <div className="analytics-eyebrow">GRAZING PLAN</div>
        <h1>Rotation planner</h1>
        <p>Use recovery progress to choose the next field and plan upcoming moves.</p>
      </header>
      <section className="rotation-hero">
        {recommendation.status === 'consider' ? (
          <>
            <h2>Consider next paddock</h2>
            <button type="button" className="rotation-recommendation" onClick={() => onSelectPaddock(recommendation.field.id)}>
              <span>{recommendation.field.name}</span>
              <span>{recommendation.field.areaHa.toFixed(1)} ha · rest target met{recommendation.daysPastTarget ? ` ${recommendation.daysPastTarget} days ago` : ' today'}</span>
            </button>
          </>
        ) : recommendation.status === 'waiting' ? (
          <>
            <h2>No paddock has met its rest target yet</h2>
            <button type="button" className="rotation-recommendation" onClick={() => onSelectPaddock(recommendation.field.id)}>
              <span>{recommendation.field.name}</span>
              <span>Closest recorded rest target · {recommendation.daysUntilTarget} {recommendation.daysUntilTarget === 1 ? 'day' : 'days'} remaining</span>
            </button>
          </>
        ) : recommendation.reason === 'no-fields' ? (
          <>
            <h2>No paddocks to plan</h2>
            <p>Add paddocks and log grazing events to get a rest-target-based rotation recommendation.</p>
          </>
        ) : recommendation.reason === 'no-history' ? (
          <>
            <h2>No grazing history yet</h2>
            <p>Log a grazing event to start tracking rest targets.</p>
          </>
        ) : (
          <>
            <h2>No paddock to consider yet</h2>
            <p>All recorded grazing events are active or planned.</p>
          </>
        )}
      </section>

      <section className="rotation-list" aria-label="Paddock rotation plan">
        <div className="rotation-list-heading">
          <h2>Paddock rotation plan</h2>
          <span>{fields.length} {fields.length === 1 ? 'paddock' : 'paddocks'}</span>
        </div>
        {scored.length ? scored.map(({ field, history, activeEvent, restDays, daysToReady, pct, status }) => (
          <button type="button" className="rotation-item" key={field.id} onClick={() => onSelectPaddock(field.id)}>
            <span className="rotation-item-top">
              <span>
                <strong>{field.name}</strong>
                <small>{field.areaHa.toFixed(1)} ha · {activeEvent ? `Grazing since ${fmtDate(activeEvent.startDate)}` : history.length ? `${restDays} days resting` : 'No history'} · rest target {field.restTarget} days</small>
              </span>
              <span className={`pill pill-${status.cls}`} title={getStatusDescription(field)}>{status.label}</span>
            </span>
            <span className="rotation-progress"><span style={{ width: `${pct}%` }} /></span>
            <span className="rotation-progress-copy">
              <span>{history.length ? `${pct}% rest complete` : 'No history'}</span>
              <span>{activeEvent ? 'Currently grazing' : daysToReady ? `${daysToReady}d until rest target met` : history.length ? 'Rest target met' : 'No history'}</span>
            </span>
          </button>
        )) : <p className="no-history">No paddocks have been added yet.</p>}
      </section>
    </div>
  );
}