import FieldList from './FieldList';
import FieldDetail from './FieldDetail';
import Icon from './Icon';
import SyncStatusBadge from './SyncStatusBadge';
import { useGtRefresh } from '@/lib/useGtRefresh';
import { getStorageUsage } from '@/lib/localStore';

interface Props {
  hidden: boolean;
  mobileOpen: boolean;
  onCollapse: () => void;
  onMobileClose: () => void;
  tool: 'select' | 'draw' | 'split';
  onSetTool: (t: 'select' | 'draw' | 'split') => void;
  vertexCount: number;
  onUndo: () => void;
  onCancelDraw: () => void;
  toolHint: string;
  selectedFieldId: string | null;
  onSelectField: (id: string) => void;
  onDeleteSelected: () => void;
  onEditField: (id: string) => void;
  onHistoryField: (id: string) => void;
  onGrazeField: (id: string) => void;
  onEditBoundaryField: (id: string) => void;
  onOpenExport: () => void;
  onOpenAbout: () => void;
  onOpenGroups: () => void;
  onShowDashboard: () => void;
  onLogGrazing: () => void;
  ndviEnabled: boolean;
  ndviStartDate: string;
  ndviDate: string;
  ndviDates: string[];
  ndviDatesLoading: boolean;
  ndviDatesError: string;
  ndviFrameLoading: boolean;
  ndviBufferReady: number;
  ndviBufferTotal: number;
  ndviPlaying: boolean;
  ndviOpacity: number;
  pressureEnabled: boolean;
  onToggleNdvi: () => void;
  onChangeNdviStartDate: (date: string) => void;
  onSeekNdviDate: (date: string) => void;
  onToggleNdviPlayback: () => void;
  onRetryNdviDates: () => void;
  onChangeNdviOpacity: (opacity: number) => void;
  onTogglePressure: () => void;
}

export default function Sidebar(props: Props) {
  useGtRefresh();

  const storage = getStorageUsage();
  const storagePct = Math.min(100, storage.pct);
  const storageKB = (storage.used / 1024).toFixed(0);
  const maxKB = (storage.max / 1024).toFixed(0);
  const ndviStartIndex = Math.max(0, props.ndviDates.indexOf(props.ndviStartDate));
  const currentNdviIndex = props.ndviDates.indexOf(props.ndviDate);
  const ndviFrameIndex = currentNdviIndex < ndviStartIndex ? ndviStartIndex : currentNdviIndex;
  const latestNdviDate = props.ndviDates[props.ndviDates.length - 1] ?? '';
  const ndviBuffering = props.ndviFrameLoading || props.ndviBufferReady < props.ndviBufferTotal;

  return (
    <aside className={`sidebar${props.hidden ? ' sb-hidden' : ''}${props.mobileOpen ? ' mobile-open' : ''}`}>
      <div className="sb-header">
        <div className="sb-brand">
          <span className="sb-leaf" aria-hidden="true">G</span>
          <div className="sb-brand-text">
            <div className="sb-name">GrazingTrack</div>
            <div className="sb-sub">Offline-first grazing</div>
          </div>
        </div>
        <div className="sb-header-actions">
          <button className="sb-mobile-close" onClick={props.onMobileClose} aria-label="Close farm menu" title="Close farm menu">×</button>
          <button className="sb-collapse-btn" onClick={props.onCollapse} title="Collapse sidebar">
            ◀
          </button>
        </div>
      </div>

      <details className="sb-tools">
        <summary className="sb-label">Drawing tools</summary>
        <div className="tool-grid">
          <button
            className={`tcrd${props.tool === 'select' ? ' active' : ''}`}
            onClick={() => props.onSetTool('select')}
          >
            Select
          </button>
          <button
            className={`tcrd${props.tool === 'draw' ? ' active' : ''}`}
            onClick={() => props.onSetTool('draw')}
          >
            Draw boundary
          </button>
          <button
            className={`tcrd${props.tool === 'split' ? ' active' : ''}`}
            onClick={() => props.onSetTool('split')}
          >
            Split field
          </button>
        </div>
        {props.tool !== 'select' && (
          <>
            {props.vertexCount > 0 && (
              <button className="undo-btn" onClick={props.onUndo}>
                Undo last point
              </button>
            )}
            <button className="undo-btn" onClick={props.onCancelDraw}>
              Cancel drawing
            </button>
          </>
        )}
        <button className="btn-grazing" onClick={props.onLogGrazing}>
          Log grazing event
        </button>
        <button className={`ndvi-toggle-btn${props.ndviEnabled ? ' active' : ''}`} onClick={props.onToggleNdvi}>
          Vegetation index (NDVI)
        </button>
        {props.ndviEnabled && (
          <div className="ndvi-panel">
            <div className="ndvi-heading"><strong>Vegetation condition</strong><span>MODIS 8-day</span></div>
            <div className="ndvi-legend-bar" />
            <div className="ndvi-legend-labels"><span>Low growth</span><span>High growth</span></div>
            <label className="ndvi-control-label">Play from date
              <input
                type="date"
                value={props.ndviStartDate}
                min={props.ndviDates[0]}
                max={latestNdviDate || undefined}
                disabled={props.ndviDatesLoading || !props.ndviDates.length}
                onChange={(event) => props.onChangeNdviStartDate(event.target.value)}
              />
            </label>
            <div className="ndvi-playback">
              <button
                type="button"
                className="ndvi-play-button"
                disabled={props.ndviDatesLoading
                  || Boolean(props.ndviDatesError)
                  || props.ndviDates.length < 2
                  || (!props.ndviPlaying && ndviBuffering)}
                onClick={props.onToggleNdviPlayback}
              >
                {props.ndviPlaying ? 'Pause' : 'Play'}
              </button>
              <span className="ndvi-frame-date" role="status">
                {ndviBuffering && !props.ndviDatesLoading && !props.ndviDatesError && (
                  <span className="ndvi-buffer-spinner" aria-hidden="true" />
                )}
                {props.ndviDatesLoading
                  ? 'Loading dates…'
                  : props.ndviDatesError
                    ? 'Timeline unavailable'
                    : props.ndviFrameLoading
                      ? `Buffering ${props.ndviDate}…`
                      : props.ndviBufferReady < props.ndviBufferTotal
                        ? `Preparing next frames ${props.ndviBufferReady}/${props.ndviBufferTotal}…`
                    : props.ndviDate
                      ? `Showing ${props.ndviDate}`
                      : 'No dates available'}
              </span>
            </div>
            <input
              className="ndvi-timeline"
              type="range"
              min={ndviStartIndex}
              max={Math.max(ndviStartIndex, props.ndviDates.length - 1)}
              value={ndviFrameIndex < 0 ? ndviStartIndex : ndviFrameIndex}
              disabled={props.ndviDatesLoading || props.ndviDates.length < 2}
              aria-label="NDVI playback timeline"
              aria-valuetext={props.ndviDate}
              onChange={(event) => {
                const date = props.ndviDates[Number(event.target.value)];
                if (date) props.onSeekNdviDate(date);
              }}
            />
            <div className="ndvi-timeline-labels">
              <span>{props.ndviStartDate}</span>
              <span>{latestNdviDate ? `Latest ${latestNdviDate}` : ''}</span>
            </div>
            {props.ndviDatesError && (
              <div className="ndvi-timeline-error" role="alert">
                <span>{props.ndviDatesError}</span>
                <button type="button" onClick={props.onRetryNdviDates}>Retry</button>
              </div>
            )}
            <label className="ndvi-control-label">Opacity
              <input type="range" min="0.2" max="0.9" step="0.05" value={props.ndviOpacity} onChange={(event) => props.onChangeNdviOpacity(Number(event.target.value))} />
            </label>
          </div>
        )}
        <button className={`pressure-toggle-btn${props.pressureEnabled ? ' active' : ''}`} onClick={props.onTogglePressure}>
          Historical grazing pressure
        </button>
        {props.pressureEnabled && (
          <div className="pressure-legend">
            <span>Lower pressure</span><i /><span>Higher pressure · last 12 months</span>
          </div>
        )}
        <p className="tool-hint">{props.toolHint}</p>
      </details>

      <details className="sb-fields" open>
        <summary className="sb-label">
          Fields
        </summary>
        <FieldList selectedFieldId={props.selectedFieldId} onSelect={props.onSelectField} />
      </details>

      {props.selectedFieldId && (
        <details className="sb-detail" open>
          <summary className="sb-label">Selected field</summary>
          <FieldDetail
            fieldId={props.selectedFieldId}
            onEdit={props.onEditField}
            onHistory={props.onHistoryField}
            onGraze={props.onGrazeField}
            onEditBoundary={props.onEditBoundaryField}
            onDelete={props.onDeleteSelected}
          />
        </details>
      )}

      <div className="sb-account">
        <SyncStatusBadge />
      </div>

      <div className="sb-storage">
        <div className="stor-track">
          <div className="stor-fill" style={{ width: `${storagePct}%` }} />
        </div>
        <div className="stor-lbl">
          Storage: {storageKB} KB / {maxKB} KB
        </div>
      </div>

      <div className="sb-footer">
        <button className="sb-ftn" onClick={props.onShowDashboard}>
          <Icon name="dashboard" /><span>Dashboard</span>
        </button>
        <button className="sb-ftn" onClick={props.onOpenExport}>
          <Icon name="download" /><span>Export</span>
        </button>
        <button className="sb-ftn" onClick={props.onOpenGroups}>
          <Icon name="groups" /><span>Groups</span>
        </button>
        <button className="sb-ftn" onClick={props.onOpenAbout}>
          <Icon name="info" /><span>About</span>
        </button>
      </div>
    </aside>
  );
}
