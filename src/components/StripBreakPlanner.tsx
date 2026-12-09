import type { ChangeEvent } from 'react';
import type { SplitDirection } from '@/lib/splitGeometry';
import type { StripBreakPreview } from '@/lib/stripGeometry';

interface Props {
  paddockName: string;
  fieldAreaHa: number;
  targetArea: string;
  direction: SplitDirection;
  angle: number;
  preview: StripBreakPreview | null;
  waterAccessChecked: boolean;
  onTargetAreaChange: (value: string) => void;
  onDirectionChange: (direction: SplitDirection) => void;
  onAngleChange: (angle: number) => void;
  onWaterAccessChange: (checked: boolean) => void;
  onClose: () => void;
}

export default function StripBreakPlanner({
  paddockName,
  fieldAreaHa,
  targetArea,
  direction,
  angle,
  preview,
  waterAccessChecked,
  onTargetAreaChange,
  onDirectionChange,
  onAngleChange,
  onWaterAccessChange,
  onClose,
}: Props) {
  const maxAreaHa = Math.max(0, fieldAreaHa - 0.01);
  const targetValue = Number(targetArea);
  const targetIsValid = targetArea.trim() !== ''
    && Number.isFinite(targetValue)
    && targetValue >= 0.01
    && targetValue < maxAreaHa;
  const areaMessage = targetIsValid
    ? 'Could not place a wire for this area and direction. Try another layout.'
    : targetArea.trim()
      ? `Target area must be at least 0.01 ha and less than ${fieldAreaHa} ha.`
      : `Enter a break area under ${fieldAreaHa} ha to preview the wire.`;

  function handleAngleChange(event: ChangeEvent<HTMLInputElement>) {
    onAngleChange(Number(event.target.value));
  }

  return (
    <aside className="strip-break-panel" aria-label="Daily strip break planner">
      <header className="strip-break-header">
        <h2>Strip break · {paddockName}</h2>
        <button type="button" aria-label="Close strip planner" onClick={onClose}>×</button>
      </header>

      <label className="strip-break-area-label" htmlFor="strip-break-area">
        Target break area (ha)
      </label>
      <input
        id="strip-break-area"
        className="strip-break-area-input"
        type="number"
        inputMode="decimal"
        min="0.01"
        max={maxAreaHa}
        step="0.1"
        value={targetArea}
        onChange={(event) => onTargetAreaChange(event.target.value)}
      />

      {preview ? (
        <p className="strip-break-length" aria-live="polite">
          Temporary wire · {Math.round(preview.lengthMeters)} m
        </p>
      ) : (
        <p className="strip-break-guidance" role="status">{areaMessage}</p>
      )}

      <details className="strip-break-adjust">
        <summary>Adjust line</summary>
        <div className="strip-break-adjust-controls">
          <label htmlFor="strip-break-direction">Wire direction</label>
          <select
            id="strip-break-direction"
            value={direction}
            onChange={(event) => {
              const nextDirection = event.target.value;
              if (nextDirection === 'balanced' || nextDirection === 'vertical' || nextDirection === 'horizontal') {
                onDirectionChange(nextDirection);
              }
            }}
          >
            <option value="balanced">Balanced</option>
            <option value="vertical">Vertical</option>
            <option value="horizontal">Horizontal</option>
          </select>

          <label htmlFor="strip-break-angle">Rotate line</label>
          <input
            id="strip-break-angle"
            type="range"
            min="-45"
            max="45"
            step="1"
            value={angle}
            onChange={handleAngleChange}
          />
          <output htmlFor="strip-break-angle">{angle}°</output>
        </div>
      </details>

      <label className="strip-break-water-check">
        <input
          type="checkbox"
          checked={waterAccessChecked}
          onChange={(event) => onWaterAccessChange(event.target.checked)}
        />
        Water access checked
      </label>
    </aside>
  );
}
