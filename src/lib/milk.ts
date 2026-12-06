import type { Field, MilkRecord } from './types';

export interface CampMilkSummary {
  fieldId: string;
  fieldName: string;
  recordCount: number;
  totalLitres: number;
  totalAnimalDays: number;
  litresPerAnimalDay: number;
}

export function hasMilkRecordForGroupAndDate(
  records: MilkRecord[],
  groupId: string,
  date: string,
  excludingId?: string,
): boolean {
  return records.some((record) => record.id !== excludingId && record.groupId === groupId && record.date === date);
}

export function summarizeMilkByCamp(records: MilkRecord[], fields: Field[]): CampMilkSummary[] {
  const fieldsById = new Map(fields.map((field) => [field.id, field]));
  const summaries = new Map<string, CampMilkSummary>();

  records.forEach((record) => {
    const field = fieldsById.get(record.fieldId);
    if (!field || record.animalsMilked <= 0 || !Number.isFinite(record.litres) || record.litres < 0) return;
    const summary = summaries.get(field.id) ?? {
      fieldId: field.id,
      fieldName: field.name,
      recordCount: 0,
      totalLitres: 0,
      totalAnimalDays: 0,
      litresPerAnimalDay: 0,
    };
    summary.recordCount += 1;
    summary.totalLitres += record.litres;
    summary.totalAnimalDays += record.animalsMilked;
    summaries.set(field.id, summary);
  });

  return [...summaries.values()]
    .map((summary) => ({
      ...summary,
      litresPerAnimalDay: summary.totalAnimalDays ? summary.totalLitres / summary.totalAnimalDays : 0,
    }))
    .sort((a, b) => b.litresPerAnimalDay - a.litresPerAnimalDay);
}

export function milkForDate(records: MilkRecord[], date: string): MilkRecord[] {
  return records.filter((record) => record.date === date);
}

export function milkForTrailingDays(records: MilkRecord[], throughDate: string, days: number): MilkRecord[] {
  const end = new Date(`${throughDate}T00:00:00Z`);
  const start = new Date(end);
  start.setUTCDate(start.getUTCDate() - (days - 1));
  const startDate = start.toISOString().slice(0, 10);
  return records.filter((record) => record.date >= startDate && record.date <= throughDate);
}

export function litresPerAnimalDay(records: MilkRecord[]): number | null {
  const animals = records.reduce((sum, record) => sum + record.animalsMilked, 0);
  if (!animals) return null;
  return records.reduce((sum, record) => sum + record.litres, 0) / animals;
}
