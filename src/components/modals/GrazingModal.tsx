import { useRef, useState } from 'react';
import Modal from './Modal';
import GroupModal from './GroupModal';
import { loadFields, loadEvents, saveEvents, loadGroups } from '@/lib/localStore';
import { useGtRefresh } from '@/lib/useGtRefresh';
import { uid, todayStr, addDays, groupMark, positiveInteger } from '@/lib/utils';
import type { AnimalType } from '@/lib/types';

type ErrorKey = 'group' | 'start' | 'end' | 'animalType' | 'count';
type FormErrors = Partial<Record<ErrorKey, string>>;

interface Props {
  preFieldId: string | null;
  onSaved: (fieldId: string) => void;
  onClose: () => void;
}

export default function GrazingModal({ preFieldId, onSaved, onClose }: Props) {
  useGtRefresh(); // so a newly-created group shows up in the picker immediately

  const fields = loadFields();
  const groups = loadGroups();

  const [fieldId, setFieldId] = useState(
    preFieldId && fields.some((field) => field.id === preFieldId) ? preFieldId : fields[0]?.id ?? '',
  );
  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(() => groups.length === 1 ? groups[0].id : null);
  const initialGroup = groups.length === 1 ? groups[0] : null;
  const [animalType, setAnimalType] = useState<AnimalType>(initialGroup?.type ?? '');
  const [count, setCount] = useState(initialGroup ? String(initialGroup.count) : '');
  const [herd, setHerd] = useState(initialGroup?.herd ?? '');
  const [start, setStart] = useState(todayStr());
  const [end, setEnd] = useState(addDays(todayStr(), 7));
  const [notes, setNotes] = useState('');
  const [showAddGroup, setShowAddGroup] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const groupChoiceRef = useRef<HTMLInputElement>(null);
  const startRef = useRef<HTMLInputElement>(null);
  const endRef = useRef<HTMLInputElement>(null);
  const animalTypeRef = useRef<HTMLSelectElement>(null);
  const countRef = useRef<HTMLInputElement>(null);
  const groupTriggerRef = useRef<HTMLButtonElement>(null);
  const manualMode = groups.length === 0 || selectedGroupId !== null;

  if (!fields.length) return null;

  function selectGroup(groupId: string) {
    const g = loadGroups().find((x) => x.id === groupId);
    if (!g) return;
    setSelectedGroupId(groupId);
    setAnimalType(g.type);
    setCount(String(g.count));
    setHerd(g.herd || '');
    setErrors((current) => ({ ...current, group: undefined, animalType: undefined, count: undefined }));
  }

  function clearError(key: ErrorKey) {
    setErrors((current) => {
      if (!current[key]) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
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
    const trimmedType = (animalType || '').trim();
    const nextErrors: FormErrors = {};
    if (groups.length > 1 && !selectedGroupId) nextErrors.group = 'Choose an animal group.';
    if (!start) nextErrors.start = 'Enter a start date.';
    if (!end) nextErrors.end = 'Enter an end date.';
    else if (start && end < start) nextErrors.end = 'End date must be on or after the start date.';
    if (!trimmedType) nextErrors.animalType = 'Choose an animal type.';
    if (countNum === null) nextErrors.count = 'Enter a whole number of animals greater than zero.';
    setErrors(nextErrors);
    const firstInvalid = (Object.keys(nextErrors) as ErrorKey[])[0];
    if (firstInvalid) {
      const focusTargets: Record<ErrorKey, HTMLInputElement | HTMLSelectElement | null> = {
        group: groupChoiceRef.current,
        start: startRef.current,
        end: endRef.current,
        animalType: animalTypeRef.current,
        count: countRef.current,
      };
      window.setTimeout(() => focusTargets[firstInvalid]?.focus(), 0);
      return;
    }
    if (countNum === null) return;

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
            <button type="button" className="btn-ghost" onClick={onClose}>
              Cancel
            </button>
            <button type="button" className="btn-primary" onClick={handleSave}>
              Save event
            </button>
          </>
        }
      >
        <div className="fg">
          <label htmlFor="grazing-paddock">Paddock</label>
          <select id="grazing-paddock" required value={fieldId} onChange={(e) => setFieldId(e.target.value)}>
            {fields.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>
        </div>

        <div className="grazing-group-picker">
          {!groups.length ? (
            <div className="grp-none">
              <p className="grp-none-msg">No saved animal groups yet</p>
              <p className="grp-none-or">Fill in manually below</p>
            </div>
          ) : (
            <fieldset className="grp-choice-fieldset" aria-describedby={errors.group ? 'grazing-group-error' : undefined}>
              <legend>Choose an animal group</legend>
              <div className="grp-cards">
                {groups.map((g) => (
                  <label
                    key={g.id}
                    className={`grp-card${selectedGroupId === g.id ? ' selected' : ''}`}
                  >
                    <input
                      ref={groups[0].id === g.id ? groupChoiceRef : undefined}
                      type="radio"
                      name="grazing-group"
                      value={g.id}
                      checked={selectedGroupId === g.id}
                      required
                      aria-invalid={errors.group ? true : undefined}
                      aria-describedby={errors.group ? 'grazing-group-error' : undefined}
                      onChange={() => selectGroup(g.id)}
                    />
                    <div className="grp-card-icon" aria-hidden="true">{groupMark(g.type)}</div>
                    <div className="grp-card-name">{g.name}</div>
                    <div className="grp-card-sub">
                      {g.count} {g.type}
                      {g.herd ? ` · ${g.herd}` : ''}
                    </div>
                  </label>
                ))}
              </div>
              {errors.group && <span className="form-field-error" id="grazing-group-error">{errors.group}</span>}
            </fieldset>
          )}
          <button
            ref={groupTriggerRef}
            type="button"
            className="grp-none-add"
            onClick={() => setShowAddGroup(true)}
          >
            + Create an animal group
          </button>
        </div>

        {manualMode && (
          <div>
            <div className="frow">
              <div className="fg">
                <label htmlFor="grazing-animal-type">Animal type</label>
                <select
                  ref={animalTypeRef}
                  id="grazing-animal-type"
                  value={animalType}
                  required
                  aria-invalid={errors.animalType ? true : undefined}
                  aria-describedby={errors.animalType ? 'grazing-animal-type-error' : undefined}
                  onChange={(e) => { setAnimalType(e.target.value); clearError('animalType'); }}
                >
                  <option value="">Choose animal type</option>
                  <option value="cattle">Cattle</option>
                  <option value="sheep">Sheep</option>
                  <option value="goats">Goats</option>
                  <option value="horses">Horses</option>
                  <option value="pigs">Pigs</option>
                  <option value="mixed">Mixed</option>
                </select>
                {errors.animalType && <span className="form-field-error" id="grazing-animal-type-error">{errors.animalType}</span>}
              </div>
              <div className="fg">
                <label htmlFor="grazing-animal-count">Number of animals</label>
                <input
                  ref={countRef}
                  id="grazing-animal-count"
                  type="number"
                  min={1}
                  step={1}
                  required
                  value={count}
                  aria-invalid={errors.count ? true : undefined}
                  aria-describedby={errors.count ? 'grazing-animal-count-error' : undefined}
                  onChange={(e) => { setCount(e.target.value); clearError('count'); }}
                />
                {errors.count && <span className="form-field-error" id="grazing-animal-count-error">{errors.count}</span>}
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
            <input
              ref={startRef}
              id="grazing-start-date"
              type="date"
              required
              value={start}
              aria-invalid={errors.start ? true : undefined}
              aria-describedby={errors.start ? 'grazing-start-date-error' : undefined}
              onChange={(e) => { setStart(e.target.value); clearError('start'); clearError('end'); }}
            />
            {errors.start && <span className="form-field-error" id="grazing-start-date-error">{errors.start}</span>}
          </div>
          <div className="fg">
            <label htmlFor="grazing-end-date">End date</label>
            <input
              ref={endRef}
              id="grazing-end-date"
              type="date"
              required
              value={end}
              aria-invalid={errors.end ? true : undefined}
              aria-describedby={errors.end ? 'grazing-end-date-error' : undefined}
              onChange={(e) => { setEnd(e.target.value); clearError('end'); }}
            />
            {errors.end && <span className="form-field-error" id="grazing-end-date-error">{errors.end}</span>}
          </div>
        </div>
        <div className="fg">
          <label htmlFor="grazing-notes">Notes</label>
          <textarea id="grazing-notes" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </div>
        <p className="form-validation-error" role="alert">
          {Object.values(errors).filter(Boolean).join(' ')}
        </p>
        {warning && <div className={`warn-box${warning.alert ? ' alert' : ''}`} role={warning.alert ? 'alert' : 'status'}>{warning.text}</div>}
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
