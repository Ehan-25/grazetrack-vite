import type { Field, GrazingEvent } from './types';

export type NextPaddockRecommendation =
  | {
      status: 'consider';
      field: Field;
      lastGrazedDate: string;
      daysPastTarget: number;
    }
  | {
      status: 'waiting';
      field: Field;
      lastGrazedDate: string;
      daysUntilTarget: number;
    }
  | {
      status: 'empty';
      reason: 'no-fields' | 'no-history' | 'all-active-or-planned';
    };

function daysSinceDate(date: string, today: string): number {
  const dateMs = Date.parse(`${date}T00:00:00Z`);
  const todayMs = Date.parse(`${today}T00:00:00Z`);
  return Math.round((todayMs - dateMs) / 86_400_000);
}

export function getNextPaddockRecommendation(
  fields: Field[],
  events: GrazingEvent[],
  today: string,
): NextPaddockRecommendation {
  if (fields.length === 0) return { status: 'empty', reason: 'no-fields' };

  const fieldIds = new Set(fields.map((field) => field.id));
  const hasGrazingHistory = events.some((event) => fieldIds.has(event.fieldId));
  const withHistory = fields.flatMap((field) => {
    const latest = events
      .filter((event) => (
        event.fieldId === field.id &&
        event.startDate <= today &&
        event.endDate < today
      ))
      .sort((a, b) => b.endDate.localeCompare(a.endDate) || b.startDate.localeCompare(a.startDate))[0];

    return latest ? [{ field, latest }] : [];
  });

  if (withHistory.length === 0) {
    return {
      status: 'empty',
      reason: hasGrazingHistory ? 'all-active-or-planned' : 'no-history',
    };
  }

  const candidates = withHistory.map(({ field, latest }) => ({
    field,
    lastGrazedDate: latest.endDate,
    daysFromGrazing: daysSinceDate(latest.endDate, today),
    daysPastTarget: daysSinceDate(latest.endDate, today) - field.restTarget,
  }));
  const ready = candidates
    .filter(({ daysPastTarget }) => daysPastTarget >= 0)
    .sort((a, b) => b.daysPastTarget - a.daysPastTarget || a.field.name.localeCompare(b.field.name));

  if (ready.length > 0) {
    const { field, lastGrazedDate, daysPastTarget } = ready[0];
    return { status: 'consider', field, lastGrazedDate, daysPastTarget };
  }

  const waiting = candidates
    .map((candidate) => ({
      ...candidate,
      daysUntilTarget: candidate.field.restTarget - candidate.daysFromGrazing,
    }))
    .sort((a, b) => a.daysUntilTarget - b.daysUntilTarget || a.field.name.localeCompare(b.field.name))[0];

  return {
    status: 'waiting',
    field: waiting.field,
    lastGrazedDate: waiting.lastGrazedDate,
    daysUntilTarget: waiting.daysUntilTarget,
  };
}

export function headPerHa(animalCount: number, areaHa: number): number | null {
  if (
    !Number.isFinite(animalCount) ||
    animalCount <= 0 ||
    !Number.isFinite(areaHa) ||
    areaHa <= 0
  ) {
    return null;
  }
  return animalCount / areaHa;
}
