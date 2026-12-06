import { useState } from 'react';
import Modal from './Modal';
import GroupModal from './GroupModal';
import { loadFields, loadEvents, saveEvents, loadGroups } from '@/lib/localStore';
import { useGtRefresh } from '@/lib/useGtRefresh';
import { uid, todayStr, addDays, groupMark, positiveInteger } from '@/lib/utils';
import type { AnimalType } from '@/lib/types';

interface Props {
  preFieldId: string | null;
  onSaved: (fieldId: string) => void;
  onClose: () => void;
}

export default function GrazingModal({ preFieldId, onSaved, onClose }: Props) {
  useGtRefresh(); // so a newly-created group shows up in the picker immediately

  const fields = loadFields();
  const groups = loadGroups();

  const [fieldId, setFieldId] = useState(preFieldId ?? fields[0]?.id ?? '');
  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null);
  const [manualMode, setManualMode] = useState(groups.length === 0);
  const [animalType, setAnimalType] = useState<AnimalType>('cattle');
  const [count, setCount] = useState('');
  const [herd, setHerd] = useState('');
  const [start, setStart] = useState(todayStr());
  const [end, setEnd] = useState(addDays(todayStr(), 7));
  const [notes, setNotes] = useState('');
  const [showAddGroup, setShowAddGroup] = useState(false);
  const [error, setError] = useState('');

  if (!fields.length) return null;

  function selectGroup(groupId: string) {
    const g = groups.find((x) => x.id === groupId);
    if (!g) return;
    setSelectedGroupId(groupId);
    setAnimalType(g.type);
    setCount(String(g.count));
    setHerd(g.herd || '');
    setManualMode(true); // reveal the (now pre-filled) fields, matches original
  }

  function selectManual() {
    setSelectedGroupId(null);
    setAnimalType('');
    setCount('');
    setHerd('');
    setManualMode(true);
  }

  // Live stocking-rate warning — ported from checkStockingLive()
  const field = fields.find((f) => f.id === fieldId);
  const countNum = positiveInteger(count);
  let warning: { text: string; alert: boolean } | null = null;
  if (field && countNum !== null && field.maxAUperHa) {
    const auHa = countNum / field.areaHa;
    if (auHa > field.maxAUperHa) {
      warning = { text: `${auHa.toFixed(1)} head/ha exceeds the limit of ${field.maxAUperHa} head/ha.`, alert: true };
    } else if (auHa > field.maxAUperHa * 0.85) {
      warning = { text: `Note: ${auHa.toFixed(1)} head/ha — approaching limit of ${field.maxAUperHa} head/ha.`, alert: false };
    }
  }

  function handleSave() {
    if (!start || !end) {
      setError('Enter start and end dates.');
      return;
    }
    if (end < start) {
      setError('End date must be on or after start date.');
      return;
    }
    const trimmedType = (animalType || '').trim();
    if (!trimmedType) {
      setError('Select a group or enter an animal type.');
      return;
    }
    if (countNum === null) {
      setError('Enter a whole number of animals greater than zero.');
      return;
    }
    setError('');

    const events = loadEvents();
    events.push({
      id: uid(),
      fieldId,
      startDate: start,
      endDate: end,
      animalType: trimmedType,
      animalCount: countNum,
      herd: herd.trim(),
      notes: notes.trim(),
      loggedAt: new Date().toISOString(),
    });
    saveEvents(events);
    onSaved(fieldId);
  }

  return (
    <>
      <Modal
        title="Log grazing event"
        onClose={onClose}
        footer={
          <>
            <button className="btn-ghost" onClick={onClose}>
              Cancel
            </button>
            <button className="btn-primary" onClick={handleSave}>
              Save event
            </button>
          </>
        }
      >
        <div className="fg">
          <label htmlFor="grazing-field">Field</label>
          <select id="grazing-field" value={fieldId} onChange={(e) => setFieldId(e.target.value)}>
            {fields.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>
        </div>

        <div style={{ margin: '10px 0' }}>
          {!groups.length ? (
            <div className="grp-none">
              <p className="grp-none-msg">No saved animal groups yet</p>
              <button className="grp-none-add" onClick={() => setShowAddGroup(true)}>
                + Create an animal group
              </button>
              <p className="grp-none-or">Fill in manually below</p>
            </div>
          ) : (
            <>
              <div className="grp-header">Select a group or enter manually:</div>
              <div className="grp-cards">
                {groups.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    className={`grp-card${selectedGroupId === g.id ? ' selected' : ''}`}
                    onClick={() => selectGroup(g.id)}
                  >
                    <div className="grp-card-icon" aria-hidden="true">{groupMark(g.type)}</div>
                    <div className="grp-card-name">{g.name}</div>
                    <div className="grp-card-sub">
                      {g.count} {g.type}
                      {g.herd ? ` · ${g.herd}` : ''}
                    </div>
                  </button>
                ))}
                <button
                  type="button"
                  className={`grp-card grp-card-manual${selectedGroupId === null && manualMode ? ' selected' : ''}`}
                  onClick={selectManual}
                >
                  <div className="grp-card-icon" aria-hidden="true">MAN</div>
                  <div className="grp-card-name">Manual</div>
                  <div className="grp-card-sub">Enter details</div>
                </button>
              </div>
            </>
          )}
        </div>

        {manualMode && (
          <div>
            <div className="frow">
              <div className="fg">
                <label htmlFor="grazing-animal-type">Animal type</label>
                <select id="grazing-animal-type" value={animalType} onChange={(e) => { setAnimalType(e.target.value); setError(''); }}>
                  <option value="cattle">Cattle</option>
                  <option value="sheep">Sheep</option>
                  <option value="goats">Goats</option>
                  <option value="horses">Horses</option>
                  <option value="pigs">Pigs</option>
                  <option value="mixed">Mixed</option>
                </select>
              </div>
              <div className="fg">
                <label htmlFor="grazing-animal-count">Number</label>
                <input id="grazing-animal-count" type="number" min={1} step={1} value={count} onChange={(e) => { setCount(e.target.value); setError(''); }} />
              </div>
            </div>
            <div className="fg">
              <label htmlFor="grazing-herd">Herd name</label>
              <input id="grazing-herd" type="text" value={herd} onChange={(e) => setHerd(e.target.value)} />
            </div>
          </div>
        )}

        <div className="frow">
          <div className="fg">
            <label htmlFor="grazing-start-date">Start date</label>
            <input id="grazing-start-date" type="date" value={start} onChange={(e) => { setStart(e.target.value); setError(''); }} />
          </div>
          <div className="fg">
            <label htmlFor="grazing-end-date">End date</label>
            <input id="grazing-end-date" type="date" value={end} onChange={(e) => { setEnd(e.target.value); setError(''); }} />
          </div>
        </div>
        <div className="fg">
          <label htmlFor="grazing-notes">Notes</label>
          <textarea id="grazing-notes" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </div>
        {error && <p className="form-validation-error" role="alert">{error}</p>}
        {warning && <div className={`warn-box${warning.alert ? ' alert' : ''}`}>{warning.text}</div>}
      </Modal>

      {showAddGroup && (
        <GroupModal
          editId={null}
          onClose={() => setShowAddGroup(false)}
          onSaved={(newId) => {
            setShowAddGroup(false);
            selectGroup(newId);
          }}
        />
      )}
    </>
  );
}
