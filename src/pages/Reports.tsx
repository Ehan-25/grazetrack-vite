import { useMemo, useState } from 'react';
import { loadEvents, loadFarmProfile, loadFields, loadMilkRecords } from '@/lib/localStore';
import { getStatus } from '@/lib/status';
import { summarizeMilkByCamp } from '@/lib/milk';
import { exportCSV, exportGeoJSON, exportJSON, exportMilkCSV } from '@/lib/export';
import { addDays, fmtDate, todayStr } from '@/lib/utils';
import { isMilkProductionEnabled } from '@/lib/farmFeatures';
import { getMonthlyReportCounts, getReportEvents } from '@/lib/reporting';
import { useGtRefresh } from '@/lib/useGtRefresh';
import type { MilkRecord } from '@/lib/types';

type ReportSection = 'summary' | 'fieldStatus' | 'grazingEvents' | 'milkProduction' | 'charts';
const REPORT_OPTIONS: { id: ReportSection; label: string; description: string }[] = [
  { id: 'summary', label: 'Period summary', description: 'Activity totals for the selected dates' },
  { id: 'fieldStatus', label: 'Field status', description: 'Current status for fields active in this period' },
  { id: 'grazingEvents', label: 'Grazing events', description: 'Event details and notes, clipped to the selected dates' },
  { id: 'milkProduction', label: 'Milk production', description: 'Production records in the selected dates' },
  { id: 'charts', label: 'Charts', description: 'Monthly grazing activity and milk production graphs' },
];

function monthLabel(month: string) {
  return new Intl.DateTimeFormat(undefined, { month: 'short', timeZone: 'UTC' }).format(new Date(`${month}-01T00:00:00Z`));
}

function milkByMonth(records: MilkRecord[]) {
  const totals = new Map<string, number>();
  records.forEach((record) => totals.set(record.date.slice(0, 7), (totals.get(record.date.slice(0, 7)) ?? 0) + record.litres));
  return [...totals.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([key, litres]) => ({ key, label: monthLabel(key), litres }));
}

function drawBarChart(
  document: InstanceType<typeof import('jspdf')['jsPDF']>,
  title: string,
  values: { label: string; value: number }[],
  y: number,
  margin: number,
  pageWidth: number,
) {
  document.setFont('helvetica', 'bold');
  document.setFontSize(10);
  document.setTextColor(45, 106, 79);
  document.text(title, margin, y);
  y += 7;
  if (!values.length) {
    document.setFont('helvetica', 'normal');
    document.setFontSize(8);
    document.setTextColor(90, 90, 90);
    document.text('No data in the selected period.', margin, y);
    return y + 8;
  }
  const max = Math.max(1, ...values.map((entry) => entry.value));
  const chartWidth = pageWidth - margin * 2;
  const slot = chartWidth / values.length;
  const barWidth = Math.min(20, slot * 0.62);
  const baseline = y + 32;
  document.setDrawColor(210, 220, 213);
  document.line(margin, baseline, pageWidth - margin, baseline);
  values.forEach((entry, index) => {
    const height = 22 * entry.value / max;
    const x = margin + index * slot + (slot - barWidth) / 2;
    document.setFillColor(65, 155, 105);
    document.roundedRect(x, baseline - height, barWidth, height, 1.5, 1.5, 'F');
    document.setFont('helvetica', 'normal');
    document.setFontSize(7);
    document.setTextColor(65, 75, 67);
    document.text(String(entry.value), x + barWidth / 2, baseline - height - 2, { align: 'center' });
    document.text(entry.label, x + barWidth / 2, baseline + 5, { align: 'center' });
  });
  return baseline + 13;
}

export default function Reports() {
  useGtRefresh();
  const today = todayStr();
  const [from, setFrom] = useState(() => addDays(today, -29));
  const [to, setTo] = useState(today);
  const [sections, setSections] = useState<ReportSection[]>(['summary', 'grazingEvents', 'charts']);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const milkEnabled = isMilkProductionEnabled(loadFarmProfile());
  const fields = loadFields();
  const allEvents = loadEvents();
  const reportEvents = useMemo(() => getReportEvents(allEvents, from, to), [allEvents, from, to]);
  const scopedFieldIds = new Set(reportEvents.map(({ event }) => event.fieldId));
  const scopedFields = fields.filter((field) => scopedFieldIds.has(field.id));
  const milkRecords = milkEnabled
    ? loadMilkRecords().filter((record) => record.date >= from && record.date <= to).sort((a, b) => a.date.localeCompare(b.date))
    : [];
  const monthlyGrazing = getMonthlyReportCounts(reportEvents);
  const monthlyMilk = milkByMonth(milkRecords);
  const totalGrazingDays = reportEvents.reduce((sum, record) => sum + record.days, 0);
  const periodValid = Boolean(from && to && from <= to);
  const hasSelection = sections.some((section) => section !== 'milkProduction' || milkEnabled);

  function choosePeriod(period: 'month' | '30days' | '90days') {
    setTo(today);
    setFrom(period === 'month' ? `${today.slice(0, 7)}-01` : addDays(today, period === '30days' ? -29 : -89));
    setError('');
  }

  function toggleSection(section: ReportSection) {
    setSections((current) => current.includes(section)
      ? current.filter((value) => value !== section)
      : [...current, section]);
  }

  async function downloadReport() {
    setError('');
    if (!periodValid) {
      setError('The start date must be on or before the end date.');
      return;
    }
    if (!hasSelection) {
      setError('Select at least one report section.');
      return;
    }
    setBusy(true);
    try {
      const { jsPDF } = await import('jspdf');
      const document = new jsPDF({ orientation: 'landscape' });
      const pageHeight = document.internal.pageSize.getHeight();
      const pageWidth = document.internal.pageSize.getWidth();
      const margin = 12;
      let y = 16;
      const hasSection = (section: ReportSection) => sections.includes(section);

      function ensureRoom(height: number) {
        if (y + height > pageHeight - 12) {
          document.addPage();
          y = 16;
        }
      }

      function section(title: string) {
        ensureRoom(12);
        document.setFont('helvetica', 'bold');
        document.setFontSize(12);
        document.setTextColor(45, 106, 79);
        document.text(title, margin, y);
        y += 7;
      }

      document.setFillColor(45, 106, 79);
      document.rect(0, 0, pageWidth, 20, 'F');
      document.setTextColor(255, 255, 255);
      document.setFont('helvetica', 'bold');
      document.setFontSize(15);
      document.text(`${loadFarmProfile()?.name || 'Farm'} · Grazing report`, margin, 13);
      document.setFont('helvetica', 'normal');
      document.setFontSize(8);
      document.text(`${fmtDate(from)} – ${fmtDate(to)}`, pageWidth - margin, 13, { align: 'right' });
      y = 29;

      if (hasSection('summary')) {
        section('Period summary');
        document.setFont('helvetica', 'normal');
        document.setFontSize(9);
        document.setTextColor(55, 65, 58);
        document.text(`${reportEvents.length} grazing events · ${scopedFields.length} fields · ${totalGrazingDays} grazing days`, margin, y);
        y += 8;
      }

      if (hasSection('fieldStatus')) {
        section('Current status of fields active in this period');
        if (!scopedFields.length) {
          document.setFont('helvetica', 'normal');
          document.setFontSize(8);
          document.text('No grazing events overlap this period.', margin, y);
          y += 7;
        }
        scopedFields.forEach((field) => {
          ensureRoom(7);
          document.setFont('helvetica', 'normal');
          document.setFontSize(8);
          document.setTextColor(45, 55, 48);
          document.text(`${field.name.slice(0, 50)} · ${field.areaHa.toFixed(1)} ha · ${getStatus(field).label}`, margin, y);
          y += 6;
        });
      }

      if (hasSection('charts')) {
        ensureRoom(58);
        y = drawBarChart(document, 'Grazing events active by month', monthlyGrazing.map(({ label, count }) => ({ label, value: count })), y, margin, pageWidth);
        if (milkEnabled && hasSection('milkProduction')) {
          ensureRoom(58);
          y = drawBarChart(document, 'Milk production by month (litres)', monthlyMilk.map(({ label, litres }) => ({ label, value: Math.round(litres) })), y, margin, pageWidth);
        }
      }

      if (milkEnabled && hasSection('milkProduction')) {
        ensureRoom(12);
        section('Milk production in this period');
        const totalLitres = milkRecords.reduce((sum, record) => sum + record.litres, 0);
        document.setFont('helvetica', 'normal');
        document.setFontSize(8);
        document.setTextColor(55, 65, 58);
        document.text(`${milkRecords.length} records · ${totalLitres.toFixed(1)} L recorded`, margin, y);
        y += 7;
        const summaries = summarizeMilkByCamp(milkRecords, fields);
        summaries.forEach((summary) => {
          ensureRoom(7);
          document.text(`${summary.fieldName.slice(0, 48)} · ${summary.litresPerAnimalDay.toFixed(1)} L/animal/day · ${summary.recordCount} records`, margin, y);
          y += 6;
        });
      }

      if (hasSection('grazingEvents')) {
        ensureRoom(14);
        section('Grazing events in this period');
        if (!reportEvents.length) {
          document.setFont('helvetica', 'normal');
          document.setFontSize(8);
          document.text('No grazing events overlap this period.', margin, y);
          y += 7;
        }
        reportEvents.forEach(({ event, startDate, endDate, days }) => {
          ensureRoom(11);
          const field = fields.find((item) => item.id === event.fieldId);
          const lines = document.splitTextToSize(
            `${field?.name ?? 'Unknown field'} · ${fmtDate(startDate)}–${fmtDate(endDate)} · ${days} days · ${event.animalCount} ${event.animalType}${event.herd ? ` · ${event.herd}` : ''}${event.notes ? ` · ${event.notes}` : ''}`,
            pageWidth - margin * 2,
          ) as string[];
          ensureRoom(lines.length * 4 + 2);
          document.setFont('helvetica', 'normal');
          document.setFontSize(7.5);
          document.setTextColor(45, 45, 45);
          document.text(lines, margin, y);
          y += lines.length * 4 + 2;
        });
      }

      document.save(`grazingtrack-report-${from}-to-${to}.pdf`);
    } catch (cause) {
      setError(cause instanceof Error ? `Could not generate the report: ${cause.message}` : 'Could not generate the report.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="sv reports-view">
      <header className="analytics-header">
        <div className="analytics-eyebrow">FARM RECORDS</div>
        <h2>Reports &amp; exports</h2>
        <p>Choose the period and data that should appear. Reports only include records overlapping these dates.</p>
      </header>
      <section className="card report-section report-builder">
        <div>
          <h3 className="card-title">Build a PDF report</h3>
          <p>Pick a reporting period and select the sections to include.</p>
        </div>
        <div className="report-period-presets" role="group" aria-label="Quick date ranges">
          <button type="button" onClick={() => choosePeriod('month')}>This month</button>
          <button type="button" onClick={() => choosePeriod('30days')}>Last 30 days</button>
          <button type="button" onClick={() => choosePeriod('90days')}>Last 90 days</button>
        </div>
        <div className="report-date-fields">
          <label>From<input type="date" value={from} max={to || undefined} onChange={(event) => { setFrom(event.target.value); setError(''); }} /></label>
          <label>To<input type="date" value={to} min={from || undefined} max={today} onChange={(event) => { setTo(event.target.value); setError(''); }} /></label>
        </div>
        <fieldset className="report-section-options">
          <legend>Include in report</legend>
          {REPORT_OPTIONS.map((option) => (
            <label key={option.id} className="report-option">
              <input
                type="checkbox"
                checked={sections.includes(option.id) && (option.id !== 'milkProduction' || milkEnabled)}
                disabled={option.id === 'milkProduction' && !milkEnabled}
                onChange={() => toggleSection(option.id)}
              />
              <span><strong>{option.label}</strong><small>{option.id === 'milkProduction' && !milkEnabled ? 'Enable milk tracking in farm settings to include this.' : option.description}</small></span>
            </label>
          ))}
        </fieldset>
        <div className="report-live-summary" aria-live="polite">
          <strong>{periodValid ? `${reportEvents.length} events · ${scopedFields.length} fields · ${totalGrazingDays} grazing days` : 'Choose a valid date range'}</strong>
          <span>{milkEnabled ? `${milkRecords.reduce((sum, record) => sum + record.litres, 0).toFixed(1)} L milk in period` : 'Milk production is disabled'}</span>
        </div>
        {sections.includes('charts') && (
          <div className="report-chart-grid">
            <section className="report-chart" aria-labelledby="grazing-chart-heading">
              <h4 id="grazing-chart-heading">Grazing events by month</h4>
              {monthlyGrazing.length ? <div
                className="report-bars"
                role="img"
                aria-label={`Grazing events by month: ${monthlyGrazing.map(({ label, count }) => `${label}: ${count} ${count === 1 ? 'event' : 'events'}`).join('; ')}`}
              >{monthlyGrazing.map(({ key, label, count }) => (
                <div className="report-bar-column" key={key} title={`${label}: ${count} active events`}>
                  <strong>{count}</strong><span style={{ height: `${Math.max(4, count / Math.max(...monthlyGrazing.map((month) => month.count)) * 100)}%` }} /><small>{label}</small>
                </div>
              ))}</div> : <p>No grazing activity in this period.</p>}
            </section>
            {milkEnabled && sections.includes('milkProduction') && <section className="report-chart" aria-label="Milk production by month chart">
              <h4>Milk litres by month</h4>
              {monthlyMilk.length ? <div
                className="report-bars"
                role="img"
                aria-label={`Milk production by month: ${monthlyMilk.map(({ label, litres }) => `${label}: ${litres.toFixed(1)} litres`).join('; ')}`}
              >{monthlyMilk.map(({ key, label, litres }) => (
                <div className="report-bar-column" key={key} title={`${label}: ${litres.toFixed(1)} L`}>
                  <strong>{Math.round(litres)}</strong><span style={{ height: `${Math.max(4, litres / Math.max(...monthlyMilk.map((month) => month.litres)) * 100)}%` }} /><small>{label}</small>
                </div>
              ))}</div> : <p>No milk records in this period.</p>}
            </section>}
          </div>
        )}
        {error && <p className="account-message error" role="alert">{error}</p>}
        <button className="report-primary" type="button" disabled={!periodValid || !hasSelection || busy} onClick={() => void downloadReport()}>
          {busy ? 'Generating report…' : '↓ Generate selected PDF report'}
        </button>
      </section>
      <section className="card report-section">
        <div>
          <h3 className="card-title">Data export</h3>
          <p>Download a complete backup or export farm records for other tools.</p>
        </div>
        <div className="report-export-actions">
          <button className="report-export" onClick={exportJSON}>↓ JSON backup</button>
          <button className="report-export" onClick={exportGeoJSON}>↓ GeoJSON fields</button>
          <button className="report-export" onClick={exportCSV}>↓ Events CSV</button>
          {milkEnabled && <button className="report-export" onClick={exportMilkCSV}>↓ Milk production CSV</button>}
        </div>
        <div className="report-formats">
          <span><strong>GeoJSON</strong> includes field boundaries and notes.</span>
          <span><strong>CSV</strong> opens grazing history in spreadsheets.</span>
          <span><strong>JSON</strong> includes records, farm profile, and workspace preferences.</span>
        </div>
      </section>
    </div>
  );
}
