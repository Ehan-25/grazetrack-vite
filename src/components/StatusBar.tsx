import { loadFields } from '@/lib/localStore';
import { getStatus } from '@/lib/status';

export default function StatusBar({ statusText }: { statusText: string }) {
  const fields = loadFields();
  const totalHa = fields.reduce((s, f) => s + f.areaHa, 0);
  const statuses = fields.map(getStatus);
  const grazing = statuses.filter((s) => s.cls === 'grazing').length;
  const restTargetMet = statuses.filter((s) => s.cls === 'ready').length;

  return (
    <div className="map-statusbar">
      <span className="map-status-text" role="status" aria-live="polite" aria-atomic="true">{statusText}</span>
      <div className="map-stats">
        <span className="stat-item"><span>Paddocks</span> {fields.length}</span>
        <span className="stat-item"><span>Area</span> {totalHa.toFixed(1)} ha</span>
        <span className="stat-item"><span>Grazing</span> {grazing}</span>
        <span className="stat-item"><span>Rest target met</span> {restTargetMet}</span>
      </div>
    </div>
  );
}
