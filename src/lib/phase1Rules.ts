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

export type TopPaddockRecommendation = Extract<
  NextPaddockRecommendation,
  { status: 'consider' | 'waiting' }
>;

interface PaddockCandidate {
  field: Field;
  lastGrazedDate: string;
  daysFromGrazing: number;
  daysPastTarget: number;
}

function daysSinceDate(date: string, today: string): number {
  const dateMs = Date.parse(`${date}T00:00:00Z`);
  const todayMs = Date.parse(`${today}T00:00:00Z`);
  return Math.round((todayMs - dateMs) / 86_400_000);
}

function getPaddockCandidates(
  fields: Field[],
  events: GrazingEvent[],
  today: string,
): {
  candidates: PaddockCandidate[];
  emptyReason?: 'no-fields' | 'no-history' | 'all-active-or-planned';
} {
  if (fields.length === 0) return { candidates: [], emptyReason: 'no-fields' };
  const fieldIds = new Set(fields.map((field) => field.id));
  const hasGrazingHistory = events.some((event) => fieldIds.has(event.fieldId));
  const withHistory = fields.flatMap((field) => {
    const latest = events
      .filter((event) => event.fieldId === field.id)
      .sort((a, b) => (
        (b.endDate || b.startDate).localeCompare(a.endDate || a.startDate) ||
        b.startDate.localeCompare(a.startDate)
      ))[0];

    if (!latest) return [];
    const lastGrazedDate = latest.endDate || latest.startDate;
    if (latest.startDate > today || lastGrazedDate >= today) return [];

    return [{ field, latest, lastGrazedDate }];
  });

  if (withHistory.length === 0) {
    return {
      candidates: [],
      emptyReason: hasGrazingHistory ? 'all-active-or-planned' : 'no-history',
    };
  }

  return {
    candidates: withHistory.map(({ field, lastGrazedDate }) => ({
      field,
      lastGrazedDate,
      daysFromGrazing: daysSinceDate(lastGrazedDate, today),
      daysPastTarget: daysSinceDate(lastGrazedDate, today) - field.restTarget,
    })),
  };
}

function sortReady(candidates: PaddockCandidate[]) {
  return candidates
    .filter(({ daysPastTarget }) => daysPastTarget >= 0)
    .sort((a, b) => b.daysPastTarget - a.daysPastTarget || a.field.name.localeCompare(b.field.name));
}

function sortWaiting(candidates: PaddockCandidate[]) {
  return candidates
    .filter(({ daysPastTarget }) => daysPastTarget < 0)
    .map((candidate) => ({
      ...candidate,
      daysUntilTarget: candidate.field.restTarget - candidate.daysFromGrazing,
    }))
    .sort((a, b) => a.daysUntilTarget - b.daysUntilTarget || a.field.name.localeCompare(b.field.name));
}

export function getNextPaddockRecommendation(
  fields: Field[],
  events: GrazingEvent[],
  today: string,
): NextPaddockRecommendation {
  const { candidates, emptyReason } = getPaddockCandidates(fields, events, today);
  if (emptyReason) return { status: 'empty', reason: emptyReason };

  const ready = sortReady(candidates);

  if (ready.length > 0) {
    const { field, lastGrazedDate, daysPastTarget } = ready[0];
    return { status: 'consider', field, lastGrazedDate, daysPastTarget };
  }

  const waiting = sortWaiting(candidates)[0];

  return {
    status: 'waiting',
    field: waiting.field,
    lastGrazedDate: waiting.lastGrazedDate,
    daysUntilTarget: waiting.daysUntilTarget,
  };
}

export function getTopPaddockRecommendations(
  fields: Field[],
  events: GrazingEvent[],
  today: string,
): TopPaddockRecommendation[] {
  const { candidates } = getPaddockCandidates(fields, events, today);
  const ready = sortReady(candidates).map(({ field, lastGrazedDate, daysPastTarget }) => ({
    status: 'consider' as const,
    field,
    lastGrazedDate,
    daysPastTarget,
  }));
  const waiting = sortWaiting(candidates).map(({ field, lastGrazedDate, daysUntilTarget }) => ({
    status: 'waiting' as const,
    field,
    lastGrazedDate,
    daysUntilTarget,
  }));

  return [...ready, ...waiting].slice(0, 3);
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

export function averageHeadPerHa(events: GrazingEvent[], areaHa: number): number | null {
  const densities = events
    .map((event) => headPerHa(event.animalCount, areaHa))
    .filter((density): density is number => density !== null);
  return densities.length
    ? densities.reduce((total, density) => total + density, 0) / densities.length
    : null;
}
