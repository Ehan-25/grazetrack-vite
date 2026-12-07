// ============================================================
//  status.ts — ported 1:1 from gt-map.js's getStatus() / getReadinessPct().
//  Governs the coloured status pill on every field, the map tint, and
//  the dashboard KPIs, so all three stay consistent with each other —
//  exactly like the original app.
// ============================================================

import type { Field, FieldStatus } from './types';
import { loadEvents } from './localStore';
import { todayStr, daysSince } from './utils';

export function getEffectiveRestTarget(field: Field): number {
  return field.restTarget;
}

export function getStatus(field: Field): FieldStatus {
  const events = loadEvents()
    .filter((e) => e.fieldId === field.id)
    .sort((a, b) => b.endDate.localeCompare(a.endDate) || b.startDate.localeCompare(a.startDate));

  if (!events.length) return { label: 'Never grazed', cls: 'none' };

  const latest = events[0];
  const today = todayStr();

  if (latest.startDate > today) return { label: 'Planned', cls: 'resting' };
  if (latest.startDate <= today && latest.endDate >= today) {
    return { label: 'Grazing now', cls: 'grazing' };
  }

  const rest = daysSince(latest.endDate);
  if (rest < 0) return { label: 'Planned', cls: 'resting' };

  const target = getEffectiveRestTarget(field);
  if (rest >= target) return { label: 'Rest target met', cls: 'ready' };
  return { label: `Resting · ${Math.max(0, target - rest)} days to go`, cls: 'resting' };
}

export function getStatusDescription(field: Field): string {
  const status = getStatus(field);
  if (status.cls === 'none') return 'No grazing history has been recorded for this field.';
  if (status.cls === 'grazing') return 'Grazing is currently active in this field.';
  if (status.cls === 'ready') return `The ${field.restTarget}-day rest target has been met.`;
  if (status.cls === 'danger') return 'Review this field before planning more grazing.';

  const latest = loadEvents()
    .filter((event) => event.fieldId === field.id)
    .sort((a, b) => b.endDate.localeCompare(a.endDate) || b.startDate.localeCompare(a.startDate))[0];
  if (latest?.startDate && latest.startDate > todayStr()) {
    return `Grazing is planned to start on ${latest.startDate}.`;
  }
  const daysToGo = Math.max(0, field.restTarget - daysSince(latest?.endDate ?? todayStr()));
  return `${daysToGo} ${daysToGo === 1 ? 'day' : 'days'} of rest remaining before the ${field.restTarget}-day target.`;
}

export function getReadinessPct(field: Field): number {
  const events = loadEvents()
    .filter((e) => e.fieldId === field.id)
    .sort((a, b) => b.endDate.localeCompare(a.endDate) || b.startDate.localeCompare(a.startDate));

  if (!events.length) return 100;

  const latest = events[0];
  const today = todayStr();
  if (latest.startDate > today) return 0;
  if (latest.startDate <= today && latest.endDate >= today) return 0;

  const target = getEffectiveRestTarget(field);
  return Math.min(100, Math.round((Math.max(0, daysSince(latest.endDate)) / target) * 100));
}
