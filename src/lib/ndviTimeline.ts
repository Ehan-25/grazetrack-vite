const NDVI_TIME_DOMAIN_URL =
  'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/1.0.0/MODIS_Terra_NDVI_8Day/default/GoogleMapsCompatible_Level9/all/all.xml';

export const NDVI_BUFFER_SIZE = 4;

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const DAY_RANGE_PATTERN = /^(\d{4}-\d{2}-\d{2})\/(\d{4}-\d{2}-\d{2})\/P(\d+)D$/;
const MAX_TIMELINE_DATES = 20_000;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

function parseUtcDate(value: string): number {
  if (!DATE_PATTERN.test(value)) throw new Error(`NASA returned an invalid NDVI date: ${value}`);
  const timestamp = Date.parse(`${value}T00:00:00Z`);
  if (!Number.isFinite(timestamp) || new Date(timestamp).toISOString().slice(0, 10) !== value) {
    throw new Error(`NASA returned an invalid NDVI date: ${value}`);
  }
  return timestamp;
}

export function parseNdviTimeDomain(domain: string): string[] {
  const dates = new Set<string>();

  for (const entry of domain.split(',').map((value) => value.trim()).filter(Boolean)) {
    if (DATE_PATTERN.test(entry)) {
      parseUtcDate(entry);
      dates.add(entry);
      continue;
    }

    const range = DAY_RANGE_PATTERN.exec(entry);
    if (!range) throw new Error(`NASA returned an unsupported NDVI date range: ${entry}`);
    const [, startDate, endDate, stepText] = range;
    const start = parseUtcDate(startDate);
    const end = parseUtcDate(endDate);
    const stepDays = Number(stepText);
    if (start > end || !Number.isSafeInteger(stepDays) || stepDays < 1) {
      throw new Error(`NASA returned an invalid NDVI date range: ${entry}`);
    }

    const dateCount = Math.floor((end - start) / (stepDays * MS_PER_DAY)) + 1;
    if (dates.size + dateCount > MAX_TIMELINE_DATES) {
      throw new Error('NASA returned too many NDVI dates to play.');
    }
    for (let timestamp = start; timestamp <= end; timestamp += stepDays * MS_PER_DAY) {
      dates.add(new Date(timestamp).toISOString().slice(0, 10));
    }
  }

  if (!dates.size) throw new Error('NASA did not provide any NDVI dates.');
  return [...dates].sort();
}

export function firstNdviDateOnOrAfter(requestedDate: string, dates: string[]): string {
  if (!dates.length) return requestedDate;
  const index = dates.findIndex((date) => date >= requestedDate);
  return index < 0 ? dates[dates.length - 1] : dates[index];
}

export function getNdviBufferDates(dates: string[], currentDate: string): string[] {
  const index = dates.indexOf(currentDate);
  return index < 0 ? [] : dates.slice(index + 1, index + NDVI_BUFFER_SIZE + 1);
}

export async function fetchNdviAvailableDates(signal: AbortSignal): Promise<string[]> {
  const response = await fetch(NDVI_TIME_DOMAIN_URL, { signal, cache: 'no-store' });
  if (!response.ok) throw new Error(`Could not load NASA NDVI dates (HTTP ${response.status}).`);

  const xml = new DOMParser().parseFromString(await response.text(), 'application/xml');
  if (xml.getElementsByTagName('parsererror').length) {
    throw new Error('NASA returned an invalid NDVI date list.');
  }

  const domain = xml.getElementsByTagName('Domain')[0]?.textContent?.trim();
  if (!domain) throw new Error('NASA did not return an NDVI date list.');
  return parseNdviTimeDomain(domain);
}
