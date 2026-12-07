import { useRef, useState } from 'react';
import Modal from './Modal';
import { loadGroups, saveGroups } from '@/lib/localStore';
import { positiveInteger, uid } from '@/lib/utils';
import type { AnimalGroup } from '@/lib/types';

interface Props {
  editId: string | null; // null = creating a new group
  onSaved: (savedId: string) => void;
  onClose: () => void;
}

export default function GroupModal({ editId, onSaved, onClose }: Props) {
  const existing = editId ? loadGroups().find((g) => g.id === editId) : null;

  const [name, setName] = useState(existing?.name ?? '');
  const [type, setType] = useState(existing?.type ?? 'cattle');
  const [count, setCount] = useState(existing?.count ? String(existing.count) : '');
  const [herd, setHerd] = useState(existing?.herd ?? '');
  const [errors, setErrors] = useState<{ name?: string; count?: string }>({});
  const nameRef = useRef<HTMLInputElement>(null);
  const countRef = useRef<HTMLInputElement>(null);

  function handleSave() {
    const trimmedName = name.trim();
    const trimmedType = type.trim();
    const n = positiveInteger(count);
    const nextErrors: { name?: string; count?: string } = {};

    if (!trimmedName) nextErrors.name = 'Enter a group name.';
    if (!trimmedType) nextErrors.name ??= 'Choose an animal type.';
    if (n === null) nextErrors.count = 'Enter a whole number of animals greater than zero.';
    setErrors(nextErrors);
    const firstInvalid = nextErrors.name ? nameRef : nextErrors.count ? countRef : null;
    if (firstInvalid) {
      window.setTimeout(() => firstInvalid.current?.focus(), 0);
      return;
    }
    if (n === null) return;

    const groups = loadGroups();
    let savedId = editId;

    if (editId) {
      const idx = groups.findIndex((g) => g.id === editId);
      if (idx !== -1) groups[idx] = { ...groups[idx], name: trimmedName, type: trimmedType, count: n, herd };
    } else {
      savedId = 'grp-' + uid();
      const newGroup: AnimalGroup = { id: savedId, name: trimmedName, type: trimmedType, count: n, herd };
      groups.push(newGroup);
    }

    saveGroups(groups);
    onSaved(savedId!);
  }

  return (
    <Modal
      title={editId ? 'Edit group' : 'Add animal group'}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="btn-primary" onClick={handleSave}>
            Save group
          </button>
        </>
      }
    >
      <div className="fg">
        <label htmlFor="group-name">Group name</label>
        <input
          ref={nameRef}
          id="group-name"
          type="text"
          maxLength={40}
          required
          value={name}
          aria-invalid={errors.name ? true : undefined}
          aria-describedby={errors.name ? 'group-name-error' : undefined}
          onChange={(e) => { setName(e.target.value); setErrors((current) => ({ ...current, name: undefined })); }}
        />
        {errors.name && <span className="form-field-error" id="group-name-error">{errors.name}</span>}
      </div>
      <div className="frow">
        <div className="fg">
          <label htmlFor="group-type">Animal type</label>
          <select id="group-type" value={type} onChange={(e) => { setType(e.target.value); setErrors((current) => ({ ...current, name: undefined })); }}>
            <option value="cattle">Cattle</option>
            <option value="sheep">Sheep</option>
            <option value="goats">Goats</option>
            <option value="horses">Horses</option>
            <option value="pigs">Pigs</option>
            <option value="mixed">Mixed</option>
          </select>
        </div>
        <div className="fg">
          <label htmlFor="group-count">Number of animals</label>
          <input
            ref={countRef}
            id="group-count"
            type="number"
            min={1}
            step={1}
            required
            value={count}
            aria-invalid={errors.count ? true : undefined}
            aria-describedby={errors.count ? 'group-count-error' : undefined}
            onChange={(e) => { setCount(e.target.value); setErrors((current) => ({ ...current, count: undefined })); }}
          />
          {errors.count && <span className="form-field-error" id="group-count-error">{errors.count}</span>}
        </div>
      </div>
      <div className="fg">
        <label htmlFor="group-herd">Herd name</label>
        <input id="group-herd" type="text" maxLength={40} value={herd} onChange={(e) => setHerd(e.target.value)} />
      </div>
      <p className="form-validation-error" role="alert">
        {[errors.name, errors.count].filter(Boolean).join(' ')}
      </p>
    </Modal>
  );
}
