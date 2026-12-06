import { useState } from 'react';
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
  const [error, setError] = useState('');

  function handleSave() {
    const trimmedName = name.trim();
    const trimmedType = type.trim();
    const n = positiveInteger(count);

    if (!trimmedName) {
      setError('Enter a group name.');
      return;
    }
    if (!trimmedType) {
      setError('Select an animal type.');
      return;
    }
    if (n === null) {
      setError('Enter a whole number of animals greater than zero.');
      return;
    }
    setError('');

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
          <button className="btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button className="btn-primary" onClick={handleSave}>
            Save group
          </button>
        </>
      }
    >
      <div className="fg">
        <label htmlFor="group-name">Group name</label>
        <input
          id="group-name"
          type="text"
          autoFocus
          maxLength={40}
          value={name}
          onChange={(e) => { setName(e.target.value); setError(''); }}
        />
      </div>
      <div className="frow">
        <div className="fg">
          <label htmlFor="group-type">Animal type</label>
          <select id="group-type" value={type} onChange={(e) => { setType(e.target.value); setError(''); }}>
            <option value="cattle">Cattle</option>
            <option value="sheep">Sheep</option>
            <option value="goats">Goats</option>
            <option value="horses">Horses</option>
            <option value="pigs">Pigs</option>
            <option value="mixed">Mixed</option>
          </select>
        </div>
        <div className="fg">
          <label htmlFor="group-count">Number</label>
          <input id="group-count" type="number" min={1} step={1} value={count} onChange={(e) => { setCount(e.target.value); setError(''); }} />
        </div>
      </div>
      <div className="fg">
        <label htmlFor="group-herd">Herd name</label>
        <input id="group-herd" type="text" maxLength={40} value={herd} onChange={(e) => setHerd(e.target.value)} />
      </div>
      {error && <p className="form-validation-error" role="alert">{error}</p>}
    </Modal>
  );
}
