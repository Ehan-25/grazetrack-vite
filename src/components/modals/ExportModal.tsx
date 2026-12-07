import { useRef } from 'react';
import Modal from './Modal';
import { exportJSON, exportGeoJSON, exportCSV, exportMilkCSV, importJSON, clearAllData } from '@/lib/export';
import { isMilkProductionEnabled } from '@/lib/farmFeatures';
import { loadFarmProfile } from '@/lib/localStore';

interface Props {
  onClose: () => void;
}

export default function ExportModal({ onClose }: Props) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const milkEnabled = isMilkProductionEnabled(loadFarmProfile());

  async function handleImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const data = JSON.parse(text);
      if (!Array.isArray(data.fields) || !Array.isArray(data.events)) throw new Error();
      if (!confirm(`Import ${data.fields.length} fields and ${data.events.length} events?\nThis replaces all current data.`)) {
        e.target.value = '';
        return;
      }
      await importJSON(new File([text], file.name));
      onClose();
    } catch {
      alert('Invalid backup file.');
    }
    e.target.value = '';
  }

  function handleClear() {
    if (!confirm('Delete ALL data? Export a backup first!\nThis cannot be undone.')) return;
    clearAllData();
    onClose();
  }

  return (
    <Modal
      title="Export and backup"
      onClose={onClose}
      footer={
        <button className="btn-ghost" onClick={onClose}>
          Close
        </button>
      }
    >
      <button className="exp-row" onClick={exportJSON}>
        Export JSON backup
      </button>
      <button className="exp-row" onClick={exportGeoJSON}>
        Export GeoJSON fields
      </button>
      <button className="exp-row" onClick={exportCSV}>
        Export events CSV
      </button>
      {milkEnabled && <button className="exp-row" onClick={exportMilkCSV}>
        Export milk production CSV
      </button>}
      <label className="exp-row">
        Import JSON backup
        <input ref={fileInputRef} type="file" accept=".json" onChange={handleImport} style={{ display: 'none' }} />
      </label>
      <button className="danger-btn" onClick={handleClear}>
        Clear all data
      </button>
    </Modal>
  );
}
