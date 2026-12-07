import { useEffect, useRef } from 'react';
import { getNextPaddockRecommendation, headPerHa } from '@/lib/phase1Rules';
import { loadAppPreferences, loadFields, loadEvents } from '@/lib/localStore';
import { useGtRefresh } from '@/lib/useGtRefresh';
import { fmtDate, daysBetween, todayStr } from '@/lib/utils';
import { loadFarmProfile, saveFarmProfile } from '@/lib/localStore';
import WeatherCard from '@/components/WeatherCard';

interface Props {
  onSelectPaddock: (id: string) => void;
  onPickFarmLocation: () => void;
  onAddPaddock: () => void;
  onLogGrazing: (paddockId: string | null) => void;
  onLogMilk: () => void;
  milkTrackingEnabled: boolean;
  onRecommendationChange: (message: string) => void;
}

export default function Dashboard({
  onSelectPaddock,
  onPickFarmLocation,
  onAddPaddock,
  onLogGrazing,
  onLogMilk,
  milkTrackingEnabled,
  onRecommendationChange,
}: Props) {
  useGtRefresh();

  const fields = loadFields();
  const events = loadEvents();
  const preferences = loadAppPreferences();
  const today = todayStr();
  const recommendation = getNextPaddockRecommendation(fields, events, today);
  const recommendationCopy = recommendation.status === 'consider'
    ? `Consider next: ${recommendation.field.name}. Rest target met${recommendation.daysPastTarget ? ` ${recommendation.daysPastTarget} days ago` : ' today'}.`
    : recommendation.status === 'waiting'
      ? `Closest recorded rest target: ${recommendation.field.name}, ${recommendation.daysUntilTarget} ${recommendation.daysUntilTarget === 1 ? 'day' : 'days'} remaining.`
      : recommendation.reason === 'no-fields'
        ? 'No paddocks have been added yet.'
        : recommendation.reason === 'no-history'
          ? 'No grazing history has been recorded yet.'
          : 'All recorded grazing events are active or planned.';
  const previousRecommendation = useRef(recommendationCopy);

  useEffect(() => {
    if (previousRecommendation.current === recommendationCopy) return;
    previousRecommendation.current = recommendationCopy;
    onRecommendationChange(recommendationCopy);
  }, [recommendationCopy, onRecommendationChange]);

  const recent = [...events]
    .filter((event) => fields.some((field) => field.id === event.fieldId))
    .sort((a, b) => b.startDate.localeCompare(a.startDate) || b.loggedAt.localeCompare(a.loggedAt))
    .slice(0, preferences.showRecentEvents ? 8 : 4);
  const recentById = new Map(fields.map((field) => [field.id, field]));
  const dateLabel = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(new Date(`${today}T12:00:00`));

  return (
    <div className={`sv dashboard-view${preferences.compactDashboard ? ' dashboard-compact' : ''}`}>
      <header className="page-heading">
        <div>
          <p className="page-heading-kicker">DAILY GRAZING</p>
          <h1>Today</h1>
          <p className="page-heading-copy">Use recorded grazing dates and rest targets to plan your next move.</p>
        </div>
        <div className="page-heading-actions">
          {fields.length === 0 ? (
            <button type="button" className="dashboard-add-field" onClick={onAddPaddock}>
              <span aria-hidden="true">+</span> Add paddock
            </button>
          ) : (
            <>
              <button
                type="button"
                className="dashboard-log-grazing"
                onClick={() => onLogGrazing(recommendation.status === 'consider' ? recommendation.field.id : null)}
              >
                Log grazing
              </button>
              {milkTrackingEnabled && (
                <button type="button" className="dashboard-log-milk" onClick={onLogMilk}>
                  Log milk
                </button>
              )}
            </>
          )}
          <time dateTime={today} className="page-heading-date">{dateLabel}</time>
        </div>
      </header>

      <div className={`dashboard-overview${preferences.showWeather ? '' : ' dashboard-overview-no-weather'}`}>
        <section className="card dashboard-recommendation" aria-labelledby="today-recommendation-heading">
          <div className="dashboard-card-kicker">REST-TARGET GUIDANCE</div>
          <h2 id="today-recommendation-heading">Consider next</h2>
          {recommendation.status === 'consider' ? (
            <>
              <button
                type="button"
                className="dashboard-recommendation-paddock"
                onClick={() => onSelectPaddock(recommendation.field.id)}
              >
                {recommendation.field.name}
              </button>
              <p>
                Last grazed {fmtDate(recommendation.lastGrazedDate)} · {recommendation.field.restTarget}-day rest target met
                {recommendation.daysPastTarget ? ` ${recommendation.daysPastTarget} days ago` : ' today'}.
              </p>
            </>
          ) : recommendation.status === 'waiting' ? (
            <>
              <button
                type="button"
                className="dashboard-recommendation-paddock"
                onClick={() => onSelectPaddock(recommendation.field.id)}
              >
                {recommendation.field.name}
              </button>
              <p>
                Closest recorded rest target · last grazed {fmtDate(recommendation.lastGrazedDate)} ·{' '}
                {recommendation.daysUntilTarget} {recommendation.daysUntilTarget === 1 ? 'day' : 'days'} remaining.
              </p>
            </>
          ) : recommendation.reason === 'no-fields' ? (
            <div className="dashboard-recommendation-empty">
              <p>Add a paddock to start tracking grazing and rest targets.</p>
              <button type="button" className="dashboard-empty-action" onClick={onAddPaddock}>Add paddock</button>
            </div>
          ) : recommendation.reason === 'no-history' ? (
            <p>No grazing history yet. Log a grazing event to start tracking rest targets.</p>
          ) : (
            <p>No completed grazing event is available to calculate a rest target yet.</p>
          )}
        </section>
        {preferences.showWeather && (
          <WeatherCard
            location={loadFarmProfile()?.location ?? null}
            onPickMap={onPickFarmLocation}
            onSaveFarmLocation={(location) => {
              const profile = loadFarmProfile();
              saveFarmProfile(profile
                ? { ...profile, location }
                : { name: 'My Farm', deviceMode: 'multiple', location });
            }}
          />
        )}
      </div>

      <section className="card dashboard-recent" aria-labelledby="today-recent-heading">
        <div className="dashboard-recent-heading">
          <h2 id="today-recent-heading">Recent grazing activity</h2>
          <span>{recent.length} {recent.length === 1 ? 'event' : 'events'}</span>
        </div>
        {recent.length ? (
          <ul className="dashboard-activity-list">
            {recent.map((event) => {
              const paddock = recentById.get(event.fieldId);
              if (!paddock) return null;
              const density = headPerHa(event.animalCount, paddock.areaHa);
              return (
                <li key={event.id}>
                  <button type="button" className="dashboard-activity-paddock" onClick={() => onSelectPaddock(paddock.id)}>
                    {paddock.name}
                  </button>
                  <span>{fmtDate(event.startDate)}–{fmtDate(event.endDate)}</span>
                  <span>{event.animalCount} {event.animalType}{density !== null ? ` · ${density.toFixed(1)} head/ha` : ''}</span>
                  <span>{daysBetween(event.startDate, event.endDate)} days</span>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="no-history">No grazing events logged yet.</p>
        )}
      </section>
    </div>
  );
}
