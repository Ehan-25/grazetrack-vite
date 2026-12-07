import type { GrazingEvent } from './types';
import { daysBetween } from './utils';

export interface ReportEvent {
  event: GrazingEvent;
  startDate: string;
  endDate: string;
  days: number;
}

export interface MonthlyReportCount {
  key: string;
  label: string;
  count: number;
}

export function getReportEvents(events: GrazingEvent[], from: string, to: string): ReportEvent[] {
  if (!from || !to || from > to) return [];
  return events
    .filter((event) => event.startDate <= to && event.endDate >= from)
    .map((event) => {
      const startDate = event.startDate < from ? from : event.startDate;
      const endDate = event.endDate > to ? to : event.endDate;
      return { event, startDate, endDate, days: daysBetween(startDate, endDate) };
    })
    .sort((a, b) => a.startDate.localeCompare(b.startDate) || a.event.id.localeCompare(b.event.id));
}

export function getMonthlyReportCounts(reportEvents: ReportEvent[]): MonthlyReportCount[] {
  const counts = new Map<string, number>();
  for (const { startDate, endDate } of reportEvents) {
    const month = new Date(`${startDate}T00:00:00Z`);
    const lastMonth = new Date(`${endDate}T00:00:00Z`);
    month.setUTCDate(1);
    lastMonth.setUTCDate(1);
    while (month <= lastMonth) {
      const key = month.toISOString().slice(0, 7);
      counts.set(key, (counts.get(key) ?? 0) + 1);
      month.setUTCMonth(month.getUTCMonth() + 1);
    }
  }
  return [...counts.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, count]) => ({
      key,
      label: new Intl.DateTimeFormat(undefined, { month: 'short', year: '2-digit', timeZone: 'UTC' })
        .format(new Date(`${key}-01T00:00:00Z`)),
      count,
    }));
}
