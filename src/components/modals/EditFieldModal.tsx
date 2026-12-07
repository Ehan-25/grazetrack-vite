import { useState } from 'react';
import Modal from './Modal';
import { COLORS, loadFields, saveFields } from '@/lib/localStore';
import { optionalPositiveNumber } from '@/lib/utils';
import type { FieldType } from '@/lib/types';

interface Props {
  fieldId: string;
  onSaved: () => void;
  onClose: () => void;
}

export default function EditFieldModal({ fieldId, onSaved, onClose }: Props) {
  const field = loadFields().find((f) => f.id === fieldId);

  const [name, setName] = useState(field?.name ?? '');
  const [notes, setNotes] = useState(field?.notes ?? '');
  const [type, setType] = useState<FieldType>(field?.type ?? 'pasture');
  const [restTarget, setRestTarget] = useState(field?.restTarget ?? 42);
  const [maxAU, setMaxAU] = useState(field?.maxAUperHa != null ? String(field.maxAUperHa) : '');
  const [color, setColor] = useState(field?.color ?? COLORS[0]);
  const [error, setError] = useState('');

  if (!field) return null;

  function handleSave() {
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Enter a field name.');
      return;
    }
    if (!Number.isInteger(restTarget) || restTarget < 1 || restTarget > 365) {
      setError('Rest target must be a whole number between 1 and 365 days.');
      return;
    }
    const maxStocking = optionalPositiveNumber(maxAU);
    if (!maxStocking.valid) {
      setError('Max head/ha must be greater than zero, or left blank.');
      return;
    }
    const fields = loadFields();
    const idx = fields.findIndex((f) => f.id === fieldId);
    if (idx === -1) return;

    fields[idx] = {
      ...fields[idx],
      name: trimmed,
      notes: notes.trim(),
      type,
      restTarget,
      maxAUperHa: maxStocking.value,
      color,
    };
    saveFields(fields);
    onSaved();
  }

  return (
    <Modal
      title="Edit field"
      onClose={onClose}
      footer={
        <>
          <button className="btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button className="btn-primary" onClick={handleSave}>
            Save
          </button>
        </>
      }
    >
      <div className="fg">
        <label htmlFor="edit-field-name">Field name</label>
        <input
          id="edit-field-name"
          type="text"
          autoFocus
          maxLength={40}
          value={name}
          onChange={(e) => { setName(e.target.value); setError(''); }}
        />
      </div>
      <div className="fg">
        <label htmlFor="edit-field-notes">Notes</label>
        <textarea
          id="edit-field-notes"
          rows={3}
          maxLength={2000}
          placeholder="Optional notes about this field"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
      </div>
      <div className="frow">
        <div className="fg">
          <label htmlFor="edit-field-type">Type</label>
          <select id="edit-field-type" value={type} onChange={(e) => setType(e.target.value as FieldType)}>
            <option value="pasture">Pasture</option>
            <option value="hay">Hay</option>
            <option value="crop">Crop</option>
            <option value="other">Other</option>
          </select>
        </div>
        <div className="fg">
          <label htmlFor="edit-field-rest-target">Rest target (days)</label>
          <input
            id="edit-field-rest-target"
            type="number"
            min={1}
            max={365}
            step={1}
            value={restTarget}
            onChange={(e) => { setRestTarget(e.target.value === '' ? 0 : Number(e.target.value)); setError(''); }}
          />
        </div>
      </div>
      <div className="fg">
        <label htmlFor="edit-field-max-stock">Max head/ha</label>
        <input id="edit-field-max-stock" type="number" min={0} step="any" value={maxAU} onChange={(e) => { setMaxAU(e.target.value); setError(''); }} />
      </div>
      <div className="fg">
        <label>Colour</label>
        <div className="color-swatches">
          {COLORS.map((c) => (
            <button
              type="button"
              key={c}
              className={`color-swatch${c === color ? ' chosen' : ''}`}
              style={{ background: c }}
              title={`Set colour ${c}`}
              aria-label={`Set field colour ${c}`}
              aria-pressed={c === color}
              onClick={() => setColor(c)}
            />
          ))}
        </div>
      </div>
      {error && <p className="form-validation-error" role="alert">{error}</p>}
    </Modal>
  );
}
