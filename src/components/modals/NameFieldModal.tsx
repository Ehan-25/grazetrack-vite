import { useState } from 'react';
import Modal from './Modal';
import { optionalPositiveNumber } from '@/lib/utils';
import type { FieldType } from '@/lib/types';

interface Props {
  onSave: (details: { name: string; notes: string; type: FieldType; restTarget: number; maxAUperHa: number | null }) => void;
  onCancel: () => void;
}

export default function NameFieldModal({ onSave, onCancel }: Props) {
  const [name, setName] = useState('');
  const [notes, setNotes] = useState('');
  const [type, setType] = useState<FieldType>('pasture');
  const [restTarget, setRestTarget] = useState(42);
  const [maxAU, setMaxAU] = useState('');
  const [error, setError] = useState('');

  function handleSave() {
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Please enter a field name.');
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
    setError('');
    onSave({
      name: trimmed,
      notes: notes.trim(),
      type,
      restTarget,
      maxAUperHa: maxStocking.value,
    });
  }

  return (
    <Modal
      title="Name your field"
      onClose={onCancel}
      footer={
        <>
          <button className="btn-ghost" onClick={onCancel}>
            Cancel
          </button>
          <button className="btn-primary" onClick={handleSave}>
            Save field
          </button>
        </>
      }
    >
      <div className="fg">
        <label htmlFor="new-field-name">Field name</label>
        <input
          id="new-field-name"
          type="text"
          autoFocus
          maxLength={40}
          placeholder="e.g. North Paddock"
          value={name}
          onChange={(e) => { setName(e.target.value); setError(''); }}
          onKeyDown={(e) => e.key === 'Enter' && handleSave()}
        />
      </div>
      <div className="fg">
        <label htmlFor="new-field-notes">Notes</label>
        <textarea
          id="new-field-notes"
          rows={3}
          maxLength={2000}
          placeholder="Optional notes about this field"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
      </div>
      <div className="frow">
        <div className="fg">
          <label htmlFor="new-field-type">Type</label>
          <select id="new-field-type" value={type} onChange={(e) => setType(e.target.value as FieldType)}>
            <option value="pasture">Pasture</option>
            <option value="hay">Hay</option>
            <option value="crop">Crop</option>
            <option value="other">Other</option>
          </select>
        </div>
        <div className="fg">
          <label htmlFor="new-field-rest-target">Rest target (days)</label>
          <input
            id="new-field-rest-target"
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
        <label htmlFor="new-field-max-stock">Max head/ha</label>
        <input
          id="new-field-max-stock"
          type="number"
          min={0}
          step="any"
          placeholder="e.g. 2.5"
          value={maxAU}
          onChange={(e) => { setMaxAU(e.target.value); setError(''); }}
        />
      </div>
      {error && <p className="form-validation-error" role="alert">{error}</p>}
    </Modal>
  );
}
