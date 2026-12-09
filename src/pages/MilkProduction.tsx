import { useState, type FormEvent } from 'react';
import { loadFields, loadGroups, loadMilkRecords, saveMilkRecords } from '@/lib/localStore';
import { hasMilkRecordForGroupAndDate, litresPerAnimalDay, milkForDate, milkForTrailingDays, summarizeMilkByCamp } from '@/lib/milk';
import { fmtDate, positiveInteger, todayStr, uid } from '@/lib/utils';
import { getLocalSaveMessage } from '@/lib/saveFeedback';
import { useGtRefresh } from '@/lib/useGtRefresh';
import type { MilkRecord } from '@/lib/types';

interface Props {
  onSelectField: (id: string) => void;
  onOpenGroups: () => void;
  onOpenMap: () => void;
}

export default function MilkProduction({ onSelectField, onOpenGroups, onOpenMap }: Props) {
  useGtRefresh();

  const fields = loadFields();
  const groups = loadGroups();
  const records = loadMilkRecords();
  const today = todayStr();
  const [recordId, setRecordId] = useState<string | null>(null);
  const [date, setDate] = useState(today);
  const [fieldId, setFieldId] = useState(fields[0]?.id ?? '');
  const [groupId, setGroupId] = useState(groups[0]?.id ?? '');
  const [litres, setLitres] = useState('');
  const [animalsMilked, setAnimalsMilked] = useState(groups[0]?.count ? String(groups[0].count) : '');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [savedMessage, setSavedMessage] = useState('');

  const activeGroup = groups.find((group) => group.id === groupId);
  const todayRecords = milkForDate(records, today);
  const trailingWeek = milkForTrailingDays(records, today, 7);
  const campSummary = summarizeMilkByCamp(records, fields);
  const topCamp = campSummary[0];
  const weekLitres = trailingWeek.reduce((sum, record) => sum + record.litres, 0);
  const uniqueDays = new Set(trailingWeek.map((record) => record.date)).size;
  const maxCampYield = Math.max(0, ...campSummary.map((summary) => summary.litresPerAnimalDay));

  function resetForm() {
    setRecordId(null);
    setDate(today);
    setLitres('');
    setNotes('');
    setError('');
    setSavedMessage('');
    const firstGroup = groups[0];
    setGroupId(firstGroup?.id ?? '');
    setAnimalsMilked(firstGroup?.count ? String(firstGroup.count) : '');
    setFieldId(fields[0]?.id ?? '');
  }

  function saveRecord(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    const parsedLitres = Number(litres);
    const parsedAnimals = positiveInteger(animalsMilked);
    if (!date) {
      setError('Choose the date for this production record.');
      return;
    }
    if (date > today) {
      setError('Milk records cannot be dated in the future.');
      return;
    }
    if (!fields.some((field) => field.id === fieldId)) {
      setError('Add a camp before recording milk production.');
      return;
    }
    if (!groups.some((group) => group.id === groupId)) {
      setError('Add an animal group before recording milk production.');
      return;
    }
    if (!litres.trim() || !Number.isFinite(parsedLitres) || parsedLitres < 0 || parsedLitres > 100000) {
      setError('Enter a daily milk total from 0 to 100,000 litres.');
      return;
    }
    if (parsedAnimals === null) {
      setError('Enter a whole number of animals milked greater than zero.');
      return;
    }

    const current = loadMilkRecords();
    if (hasMilkRecordForGroupAndDate(current, groupId, date, recordId ?? undefined)) {
      setError('A daily milk total is already recorded for this group and date. Edit that entry to update its camp or total.');
      return;
    }
    const existing = recordId ? current.find((record) => record.id === recordId) : undefined;
    const nextRecord: MilkRecord = {
      id: recordId ?? uid(),
      date,
      groupId,
      fieldId,
      litres: parsedLitres,
      animalsMilked: parsedAnimals,
      notes: notes.trim(),
      ...(existing?.updatedAt ? { updatedAt: existing.updatedAt } : {}),
    };
    saveMilkRecords(recordId
      ? current.map((record) => record.id === recordId ? nextRecord : record)
      : [...current, nextRecord]);
    resetForm();
    setSavedMessage(getLocalSaveMessage('Milk record'));
  }

  function editRecord(record: MilkRecord) {
    setRecordId(record.id);
    setDate(record.date);
    setFieldId(record.fieldId);
    setGroupId(record.groupId);
    setLitres(String(record.litres));
    setAnimalsMilked(String(record.animalsMilked));
    setNotes(record.notes);
    setError('');
    setSavedMessage('');
    document.getElementById('milk-production-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function deleteRecord(id: string) {
    const record = records.find((item) => item.id === id);
    if (!record || !window.confirm(`Delete the ${record.litres} litre milk record from ${fmtDate(record.date)}?`)) return;
    saveMilkRecords(records.filter((item) => item.id !== id));
    if (recordId === id) resetForm();
  }

  const sortedRecords = [...records].sort((a, b) => b.date.localeCompare(a.date));

  return (
    <div className="sv milk-view">
      <header className="analytics-header">
        <div className="analytics-eyebrow">DAIRY PERFORMANCE</div>
        <h1>Milk production</h1>
        <p>Track daily group output by camp and compare production per animal.</p>
      </header>

      <div className="kpi-row milk-kpis">
        <div className="kpi"><div className="kpi-lbl">Milk recorded today</div><div className="kpi-val">{todayRecords.reduce((sum, record) => sum + record.litres, 0).toLocaleString(undefined, { maximumFractionDigits: 1 })}</div><div className="kpi-sub">litres across {todayRecords.length} {todayRecords.length === 1 ? 'entry' : 'entries'}</div></div>
        <div className="kpi"><div className="kpi-lbl">7-day average</div><div className="kpi-val">{litresPerAnimalDay(trailingWeek)?.toFixed(1) ?? '—'}</div><div className="kpi-sub">litres / animal / day · {uniqueDays} recorded {uniqueDays === 1 ? 'day' : 'days'}</div></div>
        <div className="kpi"><div className="kpi-lbl">Top recorded camp</div><div className="kpi-val milk-kpi-name">{topCamp?.fieldName ?? '—'}</div><div className="kpi-sub">{topCamp ? `${topCamp.litresPerAnimalDay.toFixed(1)} L / animal / day · ${topCamp.recordCount} ${topCamp.recordCount === 1 ? 'entry' : 'entries'}` : 'Log milk against a camp to compare'}</div></div>
        <div className="kpi"><div className="kpi-lbl">7-day total</div><div className="kpi-val">{weekLitres.toLocaleString(undefined, { maximumFractionDigits: 1 })}</div><div className="kpi-sub">litres recorded in the last 7 days</div></div>
      </div>

      <div className="milk-layout">
        <section className="card milk-form-card" id="milk-production-form">
          <div className="milk-section-heading">
            <div>
              <h2 className="card-title">{recordId ? 'Edit milk record' : 'Record daily milk'}</h2>
              <p className="analytics-subtitle">Enter one daily total for a group grazing in a camp.</p>
            </div>
          </div>
          {!fields.length || !groups.length ? (
            <div className="milk-prerequisite">
              <p>{!fields.length ? 'Add at least one camp before recording milk.' : 'Create an animal group before recording milk.'}</p>
              <div>
                {!fields.length && <button type="button" className="report-export" onClick={onOpenMap}>Open farm map</button>}
                {!groups.length && <button type="button" className="report-export" onClick={onOpenGroups}>Add animal group</button>}
              </div>
            </div>
          ) : (
            <form className="milk-entry-form" onSubmit={saveRecord}>
              <div className="milk-form-grid">
                <label>Date
                  <input type="date" max={today} value={date} onChange={(event) => { setDate(event.target.value); setSavedMessage(''); }} required />
                </label>
                <label>Milking group
                  <select value={groupId} onChange={(event) => {
                    const nextGroup = groups.find((group) => group.id === event.target.value);
                    setGroupId(event.target.value);
                    setAnimalsMilked(nextGroup?.count ? String(nextGroup.count) : '');
                    setSavedMessage('');
                  }}>
                    {!groups.some((group) => group.id === groupId) && <option value="" disabled>Choose a group</option>}
                    {groups.map((group) => <option key={group.id} value={group.id}>{group.name} · {group.count} {group.type}</option>)}
                  </select>
                </label>
                <label>Camp / field
                  <select value={fieldId} onChange={(event) => { setFieldId(event.target.value); setSavedMessage(''); }}>
                    {fields.map((field) => <option key={field.id} value={field.id}>{field.name}</option>)}
                  </select>
                </label>
                <label>Milk produced (litres)
                  <input type="number" min="0" max="100000" step="0.1" inputMode="decimal" value={litres} onChange={(event) => { setLitres(event.target.value); setSavedMessage(''); }} placeholder="e.g. 420" required />
                </label>
                <label>Animals milked
                  <input type="number" min="1" step="1" inputMode="numeric" value={animalsMilked} onChange={(event) => { setAnimalsMilked(event.target.value); setSavedMessage(''); }} required />
                  <small>Group size: {activeGroup?.count ?? '—'}</small>
                </label>
                <label className="milk-notes-field">Notes <span>Optional</span>
                  <input type="text" maxLength={240} value={notes} onChange={(event) => { setNotes(event.target.value); setSavedMessage(''); }} placeholder="Feed, weather, health or other context" />
                </label>
              </div>
              {error && <p className="form-validation-error" role="alert">{error}</p>}
              <p className="milk-save-status" role="status" aria-live="polite" aria-atomic="true">{savedMessage}</p>
              <div className="milk-form-actions">
                <button type="submit" className="btn-primary">{recordId ? 'Save changes' : 'Save milk record'}</button>
                {recordId && <button type="button" className="btn-ghost" onClick={resetForm}>Cancel edit</button>}
              </div>
              <p className="milk-entry-context">Per-animal yield is calculated as litres divided by animals milked for that entry.</p>
            </form>
          )}
        </section>

        <section className="card milk-camp-card">
          <h2 className="card-title">Production by camp</h2>
          <p className="analytics-subtitle">Animal-weighted daily yield for each camp with milk records.</p>
          {!campSummary.length ? (
            <div className="milk-empty">Camp comparisons appear after you save milk records.</div>
          ) : (
            <div className="milk-camp-list">
              {campSummary.map((summary, index) => (
                <button type="button" className="milk-camp-row" key={summary.fieldId} onClick={() => onSelectField(summary.fieldId)}>
                  <span className="milk-camp-rank">{String(index + 1).padStart(2, '0')}</span>
                  <span className="milk-camp-info">
                    <span className="milk-camp-name">{summary.fieldName}</span>
                    <span className="milk-camp-sample">{summary.recordCount} {summary.recordCount === 1 ? 'entry' : 'entries'} · {summary.totalLitres.toLocaleString(undefined, { maximumFractionDigits: 1 })} L total</span>
                    <span className="milk-camp-track"><i style={{ width: `${maxCampYield ? Math.max(3, (summary.litresPerAnimalDay / maxCampYield) * 100) : 0}%` }} /></span>
                  </span>
                  <strong className="milk-camp-yield">{summary.litresPerAnimalDay.toFixed(1)}<small>L / head / day</small></strong>
                </button>
              ))}
            </div>
          )}
          <p className="milk-caveat">These are observed averages, not proof that a camp caused a yield change. Compare enough records and consider group, season, feed, weather, health and lactation stage.</p>
        </section>
      </div>

      <section className="card milk-records-card">
        <div className="milk-section-heading">
          <div>
            <h2 className="card-title">Milk records</h2>
            <p className="analytics-subtitle">Daily production history by group and camp.</p>
          </div>
          <span className="milk-record-count">{records.length} {records.length === 1 ? 'record' : 'records'}</span>
        </div>
        {!sortedRecords.length ? (
          <div className="milk-empty">No milk records yet. Start with a daily group total above.</div>
        ) : (
          <div className="table-scroll">
            <table className="htbl milk-record-table">
              <thead><tr><th>Date</th><th>Camp</th><th>Group</th><th>Animals milked</th><th>Milk (L)</th><th>L / head / day</th><th>Notes</th><th>Actions</th></tr></thead>
              <tbody>
                {sortedRecords.map((record) => {
                  const field = fields.find((item) => item.id === record.fieldId);
                  const group = groups.find((item) => item.id === record.groupId);
                  return (
                    <tr key={record.id} className="analytics-table-row">
                      <td>{fmtDate(record.date)}</td>
                      <td>{field?.name ?? 'Removed camp'}</td>
                      <td>{group?.name ?? 'Removed group'}</td>
                      <td>{record.animalsMilked}</td>
                      <td>{record.litres.toLocaleString(undefined, { maximumFractionDigits: 1 })}</td>
                      <td>{record.animalsMilked ? (record.litres / record.animalsMilked).toFixed(1) : '—'}</td>
                      <td>{record.notes || '—'}</td>
                      <td>
                        <div className="milk-row-actions">
                          <button type="button" className="milk-row-action" onClick={() => editRecord(record)}>Edit</button>
                          <button type="button" className="milk-row-action danger" onClick={() => deleteRecord(record.id)}>Delete</button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
