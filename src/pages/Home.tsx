import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import Sidebar from '@/components/Sidebar';
import type { MapViewHandle } from '@/components/MapView';
import TabBar, { type Tab } from '@/components/TabBar';
import StatusBar from '@/components/StatusBar';
import FieldDetail from '@/components/FieldDetail';
import FieldList from '@/components/FieldList';
import BoundaryVertexEditor from '@/components/BoundaryVertexEditor';
import StripBreakPlanner from '@/components/StripBreakPlanner';
import Dashboard from './Dashboard';
import MilkProduction from './MilkProduction';
import RotationPlanner from './RotationPlanner';
import Patterns from './Patterns';
import NameFieldModal from '@/components/modals/NameFieldModal';
import EditFieldModal from '@/components/modals/EditFieldModal';
import GrazingModal from '@/components/modals/GrazingModal';
import HistoryModal from '@/components/modals/HistoryModal';
import ExportModal from '@/components/modals/ExportModal';
import AboutModal from '@/components/modals/AboutModal';
import GroupsManagerModal from '@/components/modals/GroupsManagerModal';
import { COLORS, loadFarmProfile, loadFields, loadEvents, saveFields, saveEvents } from '@/lib/localStore';
import { calcAreaHa } from '@/lib/geo';
import { hasBoundarySelfIntersections } from '@/lib/boundaryEdit';
import { splitBoundary as createCampGeometries, type SplitDirection } from '@/lib/splitGeometry';
import { buildStripBreakPreview, type StripBreakPreview } from '@/lib/stripGeometry';
import { uid } from '@/lib/utils';
import { isMilkProductionEnabled } from '@/lib/farmFeatures';
import { getLocalSaveMessage } from '@/lib/saveFeedback';
import { fetchNdviAvailableDates, firstNdviDateOnOrAfter, getNdviBufferDates } from '@/lib/ndviTimeline';
import type { FieldGeometry, FieldType } from '@/lib/types';
import type { Dispatch, SetStateAction } from 'react';

const NDVI_FRAME_INTERVAL_MS = 650;

function initialNdviDate() {
  const date = new Date();
  date.setDate(date.getDate() - 24);
  return date.toISOString().slice(0, 10);
}

const DEFAULT_HINT = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches
  ? 'Tap a paddock on the map to select it'
  : 'Click a paddock on the map to select it';
const MapView = lazy(() => import('@/components/MapView'));

function MapLoadingFallback({ setLongOperationMessage }: { setLongOperationMessage: Dispatch<SetStateAction<string>> }) {
  useEffect(() => {
    let announced = false;
    const message = 'Map is taking longer than usual to load.';
    const timer = window.setTimeout(() => {
      announced = true;
      setLongOperationMessage(message);
    }, 2000);
    return () => {
      window.clearTimeout(timer);
      if (announced) setLongOperationMessage((current) => current === message ? '' : current);
    };
  }, [setLongOperationMessage]);

  return <div className="map-loading" aria-live="off">Loading map…</div>;
}
const VIEW_LABELS: Record<Tab, string> = {
  today: 'Today',
  paddocks: 'Paddocks',
  plan: 'Plan',
  milk: 'Milk',
  patterns: 'Patterns',
};

function getWorkspaceTab(requestedView: string | null, showMilk: boolean): Tab {
  if (requestedView === 'today' || requestedView === 'paddocks' || requestedView === 'plan' || requestedView === 'patterns') {
    return requestedView;
  }
  if (requestedView === 'milk' && showMilk) return 'milk';
  return 'today';
}

interface NameDetails {
  name: string;
  notes: string;
  type: FieldType;
  restTarget: number;
  maxAUperHa: number | null;
}

interface CampSettings {
  name: string;
  areaHa: number;
  restTarget: number;
}

function makeCampSettings(geometries: FieldGeometry[], previous: CampSettings[], firstNumber: number): CampSettings[] {
  return geometries.map((geometry, index) => ({
    name: previous[index]?.name || `Paddock ${String(firstNumber + index).padStart(2, '0')}`,
    areaHa: calcAreaHa(geometry),
    restTarget: previous[index]?.restTarget ?? 42,
  }));
}

type ModalState =
  | { type: 'name' }
  | { type: 'edit'; fieldId: string }
  | { type: 'grazing'; fieldId: string | null }
  | { type: 'history'; fieldId: string }
  | { type: 'export' }
  | { type: 'about' }
  | { type: 'groups' }
  | null;

export default function Home() {
  const mapRef = useRef<MapViewHandle>(null);
  const mainRef = useRef<HTMLElement>(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const showMilk = isMilkProductionEnabled(loadFarmProfile());
  const requestedView = searchParams.get('view');
  const activeTab = getWorkspaceTab(requestedView, showMilk);
  const patternSection = searchParams.get('section') === 'reports' ? 'Reports' : 'Analytics';

  const [tool, setToolState] = useState<'select' | 'draw' | 'split'>('select');
  const [paddockMode, setPaddockMode] = useState<'map' | 'list'>('map');
  const [vertexCount, setVertexCount] = useState(0);
  const [statusText, setStatusText] = useState(DEFAULT_HINT);
  const [selectedFieldId, setSelectedFieldIdState] = useState<string | null>(null);
  const [politeMessage, setPoliteMessage] = useState('');
  const [longOperationMessage, setLongOperationMessage] = useState('');
  const [focusSelectionRevision, setFocusSelectionRevision] = useState(0);
  const previousView = useRef(activeTab);
  const [sidebarHidden, setSidebarHidden] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileQuickActionsOpen, setMobileQuickActionsOpen] = useState(false);
  const [modal, setModal] = useState<ModalState>(null);
  const [splitBoundary, setSplitBoundary] = useState<FieldGeometry | null>(null);
  const [boundaryEditFieldId, setBoundaryEditFieldId] = useState<string | null>(null);
  const [boundaryDraft, setBoundaryDraft] = useState<FieldGeometry | null>(null);
  const [splitCount, setSplitCount] = useState(4);
  const [splitDirection, setSplitDirection] = useState<SplitDirection>('balanced');
  const [splitAngle, setSplitAngle] = useState(0);
  const [campSettings, setCampSettings] = useState<CampSettings[]>([]);
  const [stripPlannerOpen, setStripPlannerOpen] = useState(false);
  const [stripTargetArea, setStripTargetArea] = useState('');
  const [stripDirection, setStripDirection] = useState<SplitDirection>('balanced');
  const [stripAngle, setStripAngle] = useState(0);
  const [stripWaterAccessChecked, setStripWaterAccessChecked] = useState(false);
  const [ndviEnabled, setNdviEnabled] = useState(false);
  const [ndviStartDate, setNdviStartDate] = useState(initialNdviDate);
  const [ndviDate, setNdviDate] = useState(initialNdviDate);
  const [ndviDates, setNdviDates] = useState<string[]>([]);
  const [ndviDatesLoading, setNdviDatesLoading] = useState(false);
  const [ndviDatesError, setNdviDatesError] = useState('');
  const [ndviPlaying, setNdviPlaying] = useState(false);
  const [ndviLoadedDate, setNdviLoadedDate] = useState('');
  const [ndviBufferProgress, setNdviBufferProgress] = useState({ ready: 0, total: 0 });
  const [ndviRetryCount, setNdviRetryCount] = useState(0);
  const ndviStartDateRef = useRef(ndviStartDate);
  const latestNdviDate = ndviDates[ndviDates.length - 1] ?? '';
  const ndviFrameLoading = ndviEnabled && ndviDate !== ndviLoadedDate;
  const [ndviOpacity, setNdviOpacity] = useState(0.7);
  const [pressureEnabled, setPressureEnabled] = useState(false);
  const campGeometries = useMemo(
    () => splitBoundary
      ? createCampGeometries(
        splitBoundary,
        splitCount,
        splitDirection,
        campSettings.length === splitCount ? campSettings.map((camp) => camp.areaHa) : undefined,
        splitAngle,
      )
      : [],
    [splitBoundary, splitCount, splitDirection, campSettings, splitAngle],
  );
  const campAreas = useMemo(() => campGeometries.map(calcAreaHa), [campGeometries]);
  const campNames = useMemo(() => campSettings.map((camp) => camp.name), [campSettings]);
  const hasValidCampPreview = campGeometries.length === splitCount
    && campAreas.length === splitCount
    && campAreas.every((area) => Number.isFinite(area) && area >= 0.01);
  const campPreviewError = !campGeometries.length
    ? 'No valid split fits this boundary. Try fewer paddocks or another layout.'
    : !hasValidCampPreview
      ? 'Each paddock must be at least 0.01 ha. Change the split count or relative sizes.'
      : '';
  const campAreaRange = hasValidCampPreview
    ? `${Math.min(...campAreas).toFixed(2)}–${Math.max(...campAreas).toFixed(2)} ha each`
    : 'No valid split preview';
  const stripField = selectedFieldId
    ? loadFields().find((field) => field.id === selectedFieldId) ?? null
    : null;
  const stripPreview: StripBreakPreview | null = useMemo(() => {
    if (!stripPlannerOpen || !selectedFieldId || !stripTargetArea.trim()) return null;
    const field = loadFields().find((item) => item.id === selectedFieldId);
    if (!field) return null;
    return buildStripBreakPreview(
      field.geometry,
      Number(stripTargetArea),
      stripDirection,
      stripAngle,
    );
  }, [selectedFieldId, stripAngle, stripDirection, stripPlannerOpen, stripTargetArea]);

  useEffect(() => {
    if (!ndviEnabled) return;

    const controller = new AbortController();
    fetchNdviAvailableDates(controller.signal)
      .then((dates) => {
        if (controller.signal.aborted) return;
        const startDate = firstNdviDateOnOrAfter(ndviStartDateRef.current, dates);
        setNdviDates(dates);
        setNdviBufferProgress({ ready: 0, total: getNdviBufferDates(dates, startDate).length });
        ndviStartDateRef.current = startDate;
        setNdviStartDate(startDate);
        setNdviDate(startDate);
      })
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return;
        setNdviDatesError(cause instanceof Error ? cause.message : 'Could not load NASA NDVI dates.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setNdviDatesLoading(false);
      });

    return () => controller.abort();
  }, [ndviEnabled, ndviRetryCount]);

  useEffect(() => {
    if (!ndviPlaying || ndviDatesLoading || ndviDatesError || ndviFrameLoading || ndviBufferProgress.ready < ndviBufferProgress.total || ndviDates.length < 2) return;

    const timer = window.setTimeout(() => {
      const currentIndex = ndviDates.indexOf(ndviDate);
      if (currentIndex < 0) {
        setNdviDate(firstNdviDateOnOrAfter(ndviStartDate, ndviDates));
      } else if (currentIndex >= ndviDates.length - 1) {
        setNdviPlaying(false);
      } else {
        setNdviDate(ndviDates[currentIndex + 1]);
      }
    }, NDVI_FRAME_INTERVAL_MS);

    return () => window.clearTimeout(timer);
  }, [ndviDate, ndviDates, ndviDatesError, ndviDatesLoading, ndviFrameLoading, ndviBufferProgress, ndviPlaying, ndviStartDate]);

  useEffect(() => {
    if (!ndviEnabled || ndviPlaying || (!ndviDatesLoading && !ndviFrameLoading)) return;
    let announced = false;
    const message = 'Vegetation data is taking longer than usual to load.';
    const timer = window.setTimeout(() => {
      announced = true;
      setLongOperationMessage(message);
    }, 2000);
    return () => {
      window.clearTimeout(timer);
      if (announced) setLongOperationMessage((current) => current === message ? '' : current);
    };
  }, [ndviDatesLoading, ndviEnabled, ndviFrameLoading, ndviPlaying]);

  useEffect(() => {
    if (activeTab === 'paddocks') mapRef.current?.invalidateSize();
  }, [activeTab, paddockMode]);

  useEffect(() => {
    if (requestedView === activeTab) return;
    setSearchParams({ view: activeTab }, { replace: true });
  }, [activeTab, requestedView, setSearchParams]);

  useEffect(() => {
    document.title = activeTab === 'patterns'
      ? `Patterns · ${patternSection} | GrazeTrack`
      : `${VIEW_LABELS[activeTab]} | GrazeTrack`;
  }, [activeTab, patternSection]);

  useEffect(() => {
    if (previousView.current === activeTab) return;
    previousView.current = activeTab;
    const heading = mainRef.current?.querySelector<HTMLElement>('.tab-panel.active h1');
    if (!heading) return;
    heading.tabIndex = -1;
    heading.focus();
  }, [activeTab]);

  useEffect(() => {
    if (activeTab !== 'paddocks' || !selectedFieldId || focusSelectionRevision === 0) return;
    const frame = window.requestAnimationFrame(() => {
      if (paddockMode === 'map') mapRef.current?.flyToField(selectedFieldId);
      const heading = Array.from(document.querySelectorAll<HTMLElement>('.selected-paddock-heading'))
        .find((element) => element.getClientRects().length > 0);
      heading?.focus();
    });
    return () => window.cancelAnimationFrame(frame);
  }, [activeTab, focusSelectionRevision, paddockMode, selectedFieldId]);

  function changeNdviStartDate(requestedDate: string) {
    if (!requestedDate) return;
    const startDate = firstNdviDateOnOrAfter(requestedDate, ndviDates);
    setNdviPlaying(false);
    setNdviBufferProgress({ ready: 0, total: getNdviBufferDates(ndviDates, startDate).length });
    ndviStartDateRef.current = startDate;
    setNdviStartDate(startDate);
    setNdviDate(startDate);
  }

  function toggleNdviLayer() {
    setNdviLoadedDate('');
    setNdviBufferProgress({ ready: 0, total: ndviEnabled ? 0 : getNdviBufferDates(ndviDates, ndviDate).length });
    if (ndviEnabled) {
      setNdviPlaying(false);
      setNdviDatesLoading(false);
    } else {
      setNdviDatesLoading(true);
      setNdviDatesError('');
    }
    setNdviEnabled(!ndviEnabled);
  }

  function toggleNdviPlayback() {
    if (ndviPlaying) {
      setNdviPlaying(false);
      return;
    }
    if (ndviDates.length < 2 || ndviDatesLoading || ndviDatesError || ndviFrameLoading || ndviBufferProgress.ready < ndviBufferProgress.total) return;
    if (ndviDate >= latestNdviDate) setNdviDate(ndviStartDate);
    setNdviPlaying(true);
  }

  function showPaddock(id: string) {
    setSearchParams({ view: 'paddocks' });
    setSelectedFieldIdState(id);
    const paddockName = loadFields().find((field) => field.id === id)?.name ?? 'Paddock';
    setPoliteMessage(`Selected paddock ${paddockName}.`);
    setFocusSelectionRevision((revision) => revision + 1);
    if (activeTab === 'paddocks' && paddockMode === 'map') mapRef.current?.flyToField(id);
  }

  function deselect() {
    setSelectedFieldIdState(null);
  }

  function updateMapStatus(message: string) {
    setStatusText(message);
    if (/^(Drawing|Click to place|Auto-split: trace)/.test(message)) return;
    setPoliteMessage(message);
  }

  function startBoundaryEdit(fieldId: string) {
    const field = loadFields().find((item) => item.id === fieldId);
    if (!field) {
      updateMapStatus('Boundary editor unavailable: paddock not found.');
      return;
    }
    if (splitBoundary) cancelAutoSplit();
    setTool('select');
    setPaddockMode('map');
    setSearchParams({ view: 'paddocks' });
    setSelectedFieldIdState(fieldId);
    setBoundaryEditFieldId(fieldId);
    setBoundaryDraft(field.geometry);
    setMobileQuickActionsOpen(false);
    updateMapStatus(`Editing ${field.name} boundary. Adjust vertices, then save.`);
  }

  function closeBoundaryEdit(message: string) {
    setBoundaryEditFieldId(null);
    setBoundaryDraft(null);
    updateMapStatus(message);
    window.requestAnimationFrame(() => {
      const heading = Array.from(document.querySelectorAll<HTMLElement>('.selected-paddock-heading'))
        .find((element) => element.getClientRects().length > 0);
      heading?.focus();
    });
  }

  function saveBoundaryEdit() {
    if (!boundaryEditFieldId || !boundaryDraft) return;
    if (hasBoundarySelfIntersections(boundaryDraft)) {
      updateMapStatus('Boundary was not saved: adjust the vertices so the boundary does not cross itself.');
      return;
    }
    const areaHa = calcAreaHa(boundaryDraft);
    if (!Number.isFinite(areaHa) || areaHa < 0.01) {
      updateMapStatus('Boundary was not saved: the paddock must be at least 0.01 ha.');
      return;
    }
    const fields = loadFields();
    if (!fields.some((field) => field.id === boundaryEditFieldId)) {
      updateMapStatus('Boundary was not saved: paddock no longer exists.');
      return;
    }
    saveFields(fields.map((field) => field.id === boundaryEditFieldId
      ? { ...field, geometry: boundaryDraft, areaHa }
      : field));
    closeBoundaryEdit(`Updated boundary · ${areaHa.toFixed(2)} ha`);
  }

  function cancelBoundaryEdit() {
    closeBoundaryEdit('Boundary edits discarded.');
  }

  function setTool(t: 'select' | 'draw' | 'split') {
    if (t === 'select' && tool !== 'select') {
      // Bail out of an in-progress draw the same way Escape does in
      // Leaflet-Draw, then let the tool-change effect in MapView tear
      // down the control.
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true }));
      mapRef.current?.cancelPendingField();
      setVertexCount(0);
      setStatusText(DEFAULT_HINT);
    }
    setToolState(t);
  }

  function cancelAutoSplit() {
    mapRef.current?.cancelPendingField();
    setSplitBoundary(null);
    setSplitCount(4);
    setSplitAngle(0);
    setToolState('select');
    setStatusText(DEFAULT_HINT);
  }

  function openStripPlanner() {
    setStripTargetArea('');
    setStripDirection('balanced');
    setStripAngle(0);
    setStripWaterAccessChecked(false);
    setStripPlannerOpen(true);
  }

  function closeStripPlanner() {
    setStripPlannerOpen(false);
    setStripTargetArea('');
    setStripDirection('balanced');
    setStripAngle(0);
    setStripWaterAccessChecked(false);
  }

  function handleFieldDrawn() {
    setModal({ type: 'name' });
  }

  function handleNameSave(details: NameDetails) {
    mapRef.current?.commitPendingField(details);
    setModal(null);
    setToolState('select');
    setStatusText(DEFAULT_HINT);
  }

  function handleNameCancel() {
    mapRef.current?.cancelPendingField();
    setModal(null);
    setToolState('select');
    setStatusText(DEFAULT_HINT);
  }

  function handleBoundaryDrawn(geometry: FieldGeometry) {
    const defaults = createCampGeometries(geometry, splitCount, splitDirection, undefined, splitAngle);
    setCampSettings(makeCampSettings(defaults, [], loadFields().length + 1));
    setSplitBoundary(geometry);
    setToolState('select');
    updateMapStatus('Preview the paddock layout, then create it when the sizes look right.');
  }

  function changeSplitCount(nextCount: number) {
    const count = Math.min(16, Math.max(2, nextCount));
    setSplitCount(count);
    if (!splitBoundary) return;
    const defaults = createCampGeometries(splitBoundary, count, splitDirection, undefined, splitAngle);
    const firstNewNumber = loadFields().length + 1;
    setCampSettings((previous) => makeCampSettings(defaults, previous, firstNewNumber));
  }

  function handleCreateCamps() {
    if (!hasValidCampPreview) {
      updateMapStatus(campPreviewError);
      return;
    }
    const currentFields = loadFields();
    const created = campGeometries.map((geometry, index) => ({
      id: uid(),
      name: campSettings[index]?.name.trim() || `Paddock ${String(currentFields.length + index + 1).padStart(2, '0')}`,
      notes: '',
      type: 'pasture' as FieldType,
      restTarget: campSettings[index]?.restTarget || 42,
      maxAUperHa: null,
      geometry,
      areaHa: calcAreaHa(geometry),
      color: COLORS[(currentFields.length + index) % COLORS.length],
      createdAt: new Date().toISOString(),
    }));
    saveFields([...currentFields, ...created]);
    mapRef.current?.cancelPendingField();
    setSplitBoundary(null);
    updateMapStatus(`${created.length} paddocks created`);
  }

  function updateCampArea(index: number, requestedArea: number) {
    if (!splitBoundary || campSettings.length < 2) return;
    const minimumArea = 0.01;
    const totalArea = calcAreaHa(splitBoundary);
    const maxArea = Math.max(minimumArea, totalArea - minimumArea * (campSettings.length - 1));
    const area = Math.min(maxArea, Math.max(minimumArea, Number.isFinite(requestedArea) ? requestedArea : minimumArea));
    const otherTotal = campSettings.reduce((sum, camp, campIndex) => campIndex === index ? sum : sum + camp.areaHa, 0);
    const remaining = totalArea - area;
    setCampSettings((current) => current.map((camp, campIndex) => {
      if (campIndex === index) return { ...camp, areaHa: area };
      const share = otherTotal > 0 ? camp.areaHa / otherTotal : 1 / (current.length - 1);
      return { ...camp, areaHa: remaining * share };
    }));
  }

  function handleDeleteSelected() {
    if (!selectedFieldId) return;
    const field = loadFields().find((f) => f.id === selectedFieldId);
    if (!field) return;
    if (!confirm(`Delete "${field.name}"? Its grazing history will also be deleted.`)) return;

    saveFields(loadFields().filter((f) => f.id !== selectedFieldId));
    saveEvents(loadEvents().filter((e) => e.fieldId !== selectedFieldId));
    setSelectedFieldIdState(null);
    setStatusText(DEFAULT_HINT);
  }

  function openGrazingModal(fieldId: string | null) {
    setMobileQuickActionsOpen(false);
    setMobileMenuOpen(false);
    if (!loadFields().length) {
      alert('Add a paddock first.');
      return;
    }
    setModal({ type: 'grazing', fieldId });
  }

  function pickFarmLocation() {
    setPaddockMode('map');
    setSearchParams({ view: 'paddocks' });
    setTimeout(() => window.dispatchEvent(new CustomEvent('gt:pick-farm-location')), 100);
  }

  function startAddingField() {
    setMobileQuickActionsOpen(false);
    setMobileMenuOpen(false);
    setPaddockMode('map');
    setSearchParams({ view: 'paddocks' });
    setTool('draw');
    setStatusText('Click to place corners · double-click (or first point) to close · Esc to cancel');
    window.setTimeout(() => mapRef.current?.invalidateSize(), 100);
  }

  function setMapTool(nextTool: 'select' | 'draw' | 'split') {
    setTool(nextTool);
    setMobileMenuOpen(false);
  }

  function changePaddockMode(mode: 'map' | 'list') {
    if (mode === 'list' && (tool !== 'select' || splitBoundary)) {
      mapRef.current?.cancelPendingField();
      setSplitBoundary(null);
      setToolState('select');
      setVertexCount(0);
      setStatusText(DEFAULT_HINT);
    }
    setPaddockMode(mode);
  }

  return (
    <div className="app-shell">
      <a className="skip-link" href="#workspace-main">Skip to main content</a>
      {mobileMenuOpen && <button className="mobile-sidebar-backdrop" aria-label="Close farm menu" onClick={() => setMobileMenuOpen(false)} />}
      <Sidebar
        hidden={sidebarHidden}
        mobileOpen={mobileMenuOpen}
        onCollapse={() => setSidebarHidden((hidden) => !hidden)}
        onMobileClose={() => setMobileMenuOpen(false)}
        activeTab={activeTab}
        paddockMode={paddockMode}
        tool={tool}
        onSetTool={setMapTool}
        vertexCount={vertexCount}
        onUndo={() => mapRef.current?.undoLastVertex()}
        onCancelDraw={() => setMapTool('select')}
        toolHint={statusText}
        selectedFieldId={selectedFieldId}
        onSelectField={showPaddock}
        onDeleteSelected={handleDeleteSelected}
        onEditField={(id) => setModal({ type: 'edit', fieldId: id })}
        onHistoryField={(id) => setModal({ type: 'history', fieldId: id })}
        onGrazeField={(id) => openGrazingModal(id)}
        onEditBoundaryField={startBoundaryEdit}
        onOpenExport={() => setModal({ type: 'export' })}
        onOpenAbout={() => setModal({ type: 'about' })}
        onOpenGroups={() => setModal({ type: 'groups' })}
        onLogGrazing={() => openGrazingModal(null)}
        ndviEnabled={ndviEnabled}
        ndviStartDate={ndviStartDate}
        ndviDate={ndviDate}
        ndviDates={ndviDates}
        ndviDatesLoading={ndviDatesLoading}
        ndviDatesError={ndviDatesError}
        ndviFrameLoading={ndviFrameLoading}
        ndviBufferReady={ndviBufferProgress.ready}
        ndviBufferTotal={ndviBufferProgress.total}
        ndviPlaying={ndviPlaying}
        ndviOpacity={ndviOpacity}
        pressureEnabled={pressureEnabled}
        onToggleNdvi={toggleNdviLayer}
        onChangeNdviStartDate={changeNdviStartDate}
        onSeekNdviDate={(date) => { setNdviPlaying(false); setNdviDate(date); }}
        onToggleNdviPlayback={toggleNdviPlayback}
        onRetryNdviDates={() => {
          setNdviDatesLoading(true);
          setNdviDatesError('');
          setNdviBufferProgress({ ready: 0, total: 0 });
          setNdviRetryCount((count) => count + 1);
        }}
        onChangeNdviOpacity={setNdviOpacity}
        onTogglePressure={() => setPressureEnabled((enabled) => !enabled)}
      />

      <main id="workspace-main" className="app-main" ref={mainRef} tabIndex={-1}>
        <TabBar
          active={activeTab}
          farmName={loadFarmProfile()?.name ?? 'Farm workspace'}
          showMilk={showMilk}
          mobileMenuOpen={mobileMenuOpen}
          onMenu={() => setMobileMenuOpen((open) => !open)}
          onOpenGroups={() => setModal({ type: 'groups' })}
          onOpenExport={() => setModal({ type: 'export' })}
          onOpenAbout={() => setModal({ type: 'about' })}
        />

        <div className={`tab-panel paddocks-tab-panel paddocks-${paddockMode}${activeTab === 'paddocks' ? ' active' : ''}`}>
          <header className="paddock-workspace-toolbar">
            <h1>Paddocks</h1>
            <div className="paddock-view-switch" role="group" aria-label="Paddock view">
              <button type="button" aria-pressed={paddockMode === 'map'} onClick={() => changePaddockMode('map')}>Map</button>
              <button type="button" aria-pressed={paddockMode === 'list'} onClick={() => changePaddockMode('list')}>List</button>
            </div>
            {paddockMode === 'map' && stripField && (
              <button
                type="button"
                className="strip-break-open"
                disabled={Boolean(splitBoundary || boundaryEditFieldId)}
                onClick={openStripPlanner}
              >
                Plan strip break
              </button>
            )}
          </header>
          <div className="paddock-map-stage" hidden={paddockMode !== 'map'}>
          <div className="mobile-map-actions">
            {mobileQuickActionsOpen && (
              <div className="mobile-map-quick-menu">
                <button type="button" onClick={startAddingField}><span aria-hidden="true">⌖</span> Draw a paddock</button>
                <button type="button" onClick={() => openGrazingModal(null)}><span aria-hidden="true">✓</span> Log grazing</button>
              </div>
            )}
            <button
              type="button"
              className="mobile-map-add"
              aria-expanded={mobileQuickActionsOpen}
              aria-label={mobileQuickActionsOpen ? 'Close quick actions' : 'Add paddock or grazing event'}
              onClick={() => setMobileQuickActionsOpen((open) => !open)}
            >
              <span aria-hidden="true">{mobileQuickActionsOpen ? '×' : '+'}</span>
              <span>{mobileQuickActionsOpen ? 'Close' : 'Add'}</span>
            </button>
          </div>
          <Suspense fallback={<MapLoadingFallback setLongOperationMessage={setLongOperationMessage} />}>
          <MapView
            ref={mapRef}
            selectedFieldId={selectedFieldId}
            onSelectField={showPaddock}
            onDeselect={deselect}
            tool={tool}
            onFieldDrawn={handleFieldDrawn}
            onVertexCount={setVertexCount}
            onStatus={updateMapStatus}
            onBoundaryDrawn={handleBoundaryDrawn}
            previewGeometries={campGeometries}
            previewNames={campNames}
            boundaryPreview={boundaryDraft}
            stripPreview={stripPreview}
            ndviEnabled={ndviEnabled}
            ndviDate={ndviDate}
            ndviDates={ndviDates}
            ndviOpacity={ndviOpacity}
            onNdviFrameLoaded={setNdviLoadedDate}
            onNdviBufferProgress={(ready, total) => {
              setNdviBufferProgress((previous) => previous.ready === ready && previous.total === total
                ? previous
                : { ready, total });
            }}
            pressureEnabled={pressureEnabled}
          />
          </Suspense>
          {stripPlannerOpen && stripField && (
            <StripBreakPlanner
              paddockName={stripField.name}
              fieldAreaHa={stripField.areaHa}
              targetArea={stripTargetArea}
              direction={stripDirection}
              angle={stripAngle}
              preview={stripPreview}
              waterAccessChecked={stripWaterAccessChecked}
              onTargetAreaChange={(value) => {
                setStripTargetArea(value);
                setStripWaterAccessChecked(false);
              }}
              onDirectionChange={(direction) => {
                setStripDirection(direction);
                setStripWaterAccessChecked(false);
              }}
              onAngleChange={(angle) => {
                setStripAngle(angle);
                setStripWaterAccessChecked(false);
              }}
              onWaterAccessChange={setStripWaterAccessChecked}
              onClose={closeStripPlanner}
            />
          )}
          {boundaryEditFieldId && boundaryDraft && (
            <aside className="boundary-edit-panel">
              <BoundaryVertexEditor
                geometry={boundaryDraft}
                onGeometryChange={setBoundaryDraft}
                onSave={saveBoundaryEdit}
                onCancel={cancelBoundaryEdit}
              />
            </aside>
          )}
          {splitBoundary && (
            <aside className="as-split-panel open" aria-label="Auto-split camps">
              <div className="as-sp-hdr">
                <span className="as-sp-title">Paddock layout</span>
                <button className="as-sp-close" onClick={cancelAutoSplit} title="Cancel">✕</button>
              </div>
              <div className="as-sp-body">
                <section className="as-section">
                  <div className="as-section-title">Paddocks to create <span className="as-section-hint">2–16</span></div>
                  <div className="as-count-input-row">
                    <button className="as-count-btn" onClick={() => changeSplitCount(splitCount - 1)} aria-label="Fewer paddocks">−</button>
                    <input className="as-count-input" type="number" min="2" max="16" value={splitCount} onChange={(event) => changeSplitCount(Number(event.target.value) || 2)} aria-label="Number of paddocks" />
                    <button className="as-count-btn" onClick={() => changeSplitCount(splitCount + 1)} aria-label="More paddocks">+</button>
                  </div>
                  <input className="as-count-slider" type="range" min="2" max="16" value={splitCount} onChange={(event) => changeSplitCount(Number(event.target.value))} aria-label="Number of paddocks" />
                </section>
                <section className="as-section">
                  <div className="as-section-title">
                    Split preview
                    <span className="as-section-hint">Total {splitBoundary ? calcAreaHa(splitBoundary).toFixed(2) : '0.00'} ha</span>
                  </div>
                  <p className="as-preview-help">Relative sizes set proportions, not target hectares. Actual areas are calculated from the preview.</p>
                  {campGeometries.length > 0 && (
                    <div className="as-preview-areas">
                      {campGeometries.map((_geometry, index) => (
                        <div className="as-preview-camp-row" key={index}>
                          <strong>Paddock {index + 1}</strong>
                          <label className="as-preview-weight">
                            <span>Relative size</span>
                            <input
                              type="number"
                              min="0.01"
                              step="0.1"
                              value={campSettings[index]?.areaHa ?? 0}
                              onChange={(event) => updateCampArea(index, Number(event.target.value))}
                            />
                          </label>
                          <output className="as-preview-actual">
                            Actual area: {campAreas[index]?.toFixed(2) ?? '—'} ha
                          </output>
                        </div>
                      ))}
                    </div>
                  )}
                  {campPreviewError && <p className="as-preview-invalid" role="status">{campPreviewError}</p>}
                </section>
                <details className="as-advanced-options">
                  <summary>Layout and paddock options</summary>
                  <div className="as-advanced-content">
                    <section className="as-section">
                      <div className="as-section-title">Layout style</div>
                      <div className="as-dir-row">
                        <button className={`as-dir-btn${splitDirection === 'balanced' ? ' active' : ''}`} onClick={() => setSplitDirection('balanced')} aria-pressed={splitDirection === 'balanced'} title="Divide the longest remaining side first">▦ Balanced</button>
                        <button className={`as-dir-btn${splitDirection === 'vertical' ? ' active' : ''}`} onClick={() => setSplitDirection('vertical')} aria-pressed={splitDirection === 'vertical'} title="Create long paddocks running north to south">↕ Long N–S</button>
                        <button className={`as-dir-btn${splitDirection === 'horizontal' ? ' active' : ''}`} onClick={() => setSplitDirection('horizontal')} aria-pressed={splitDirection === 'horizontal'} title="Create long paddocks running east to west">↔ Long E–W</button>
                      </div>
                    </section>
                    <section className="as-section">
                      <div className="as-section-title">Boundary angle <span className="as-section-hint">{splitAngle > 0 ? '+' : ''}{splitAngle}° (±45° max)</span></div>
                      <input
                        className="as-angle-slider"
                        type="range"
                        min="-45"
                        max="45"
                        step="1"
                        value={splitAngle}
                        onChange={(event) => setSplitAngle(Number(event.target.value))}
                        aria-label="Paddock boundary angle"
                      />
                      <div className="as-angle-ticks" aria-hidden="true"><span>-45°</span><span>0°</span><span>+45°</span></div>
                    </section>
                    <section className="as-section">
                      <div className="as-section-title">Names and rest targets</div>
                      <div className="as-camp-list">
                        {campGeometries.map((_geometry, index) => {
                          const settings = campSettings[index];
                          return (
                            <div className="as-camp-card" key={index}>
                              <div className="as-camp-name-row">
                                <span className="as-preview-dot" style={{ background: COLORS[(loadFields().length + index) % COLORS.length] }} />
                                <input
                                  className="as-name-input"
                                  type="text"
                                  maxLength={40}
                                  value={settings?.name ?? ''}
                                  onChange={(event) => setCampSettings((current) => current.map((camp, campIndex) => campIndex === index ? { ...camp, name: event.target.value } : camp))}
                                  aria-label={`Paddock ${index + 1} name`}
                                />
                              </div>
                              <label className="as-camp-field">
                                <span>Rest target (days)</span>
                                <input type="number" min="1" max="365" step="1" value={settings?.restTarget ?? 42} onChange={(event) => setCampSettings((current) => current.map((camp, campIndex) => campIndex === index ? { ...camp, restTarget: Math.min(365, Math.max(1, Number(event.target.value) || 1)) } : camp))} />
                              </label>
                            </div>
                          );
                        })}
                      </div>
                    </section>
                  </div>
                </details>
                <div className="as-preview-summary" aria-live="polite">
                  <strong>{hasValidCampPreview ? `${splitCount} paddocks previewed` : 'No valid split preview'}</strong>
                  <span>{campAreaRange}</span>
                  <small>Review the actual hectares before creating paddocks.</small>
                </div>
              </div>
              <div className="as-sp-footer">
                <button className="btn-ghost" onClick={cancelAutoSplit}>Cancel</button>
                <button className="btn-primary" disabled={!hasValidCampPreview} onClick={handleCreateCamps}>✓ Create paddocks</button>
              </div>
            </aside>
          )}
          <StatusBar statusText={statusText} />
          {selectedFieldId && !boundaryEditFieldId && (
            <section className="field-bottom-sheet" aria-label={`Selected paddock ${loadFields().find((field) => field.id === selectedFieldId)?.name ?? ''}`}>
              <div className="field-bottom-sheet-header">
                <button type="button" className="field-sheet-close" onClick={deselect} aria-label="Close field details">×</button>
              </div>
              <FieldDetail
                fieldId={selectedFieldId}
                onEdit={(id) => setModal({ type: 'edit', fieldId: id })}
                onHistory={(id) => setModal({ type: 'history', fieldId: id })}
                onGraze={(id) => openGrazingModal(id)}
                onEditBoundary={startBoundaryEdit}
                onDelete={handleDeleteSelected}
              />
            </section>
          )}
          </div>
          {paddockMode === 'list' && (
            <div className="paddock-list-workspace">
              <section className="paddock-list-panel" aria-label="Paddock list">
                <FieldList selectedFieldId={selectedFieldId} onSelect={showPaddock} />
              </section>
              {selectedFieldId && (
                <section className="paddock-list-detail" aria-label="Selected paddock details">
                  <FieldDetail
                    fieldId={selectedFieldId}
                    onEdit={(id) => setModal({ type: 'edit', fieldId: id })}
                    onHistory={(id) => setModal({ type: 'history', fieldId: id })}
                    onGraze={(id) => openGrazingModal(id)}
                    onEditBoundary={startBoundaryEdit}
                    onDelete={handleDeleteSelected}
                  />
                </section>
              )}
            </div>
          )}
        </div>

        <div className={`tab-panel${activeTab === 'today' ? ' active' : ''}`}>
          {activeTab === 'today' && (
            <Dashboard
              onSelectPaddock={showPaddock}
              onPickFarmLocation={pickFarmLocation}
              onAddPaddock={startAddingField}
              onLogGrazing={(fieldId) => openGrazingModal(fieldId)}
              onLogMilk={() => {
                if (showMilk) setSearchParams({ view: 'milk' });
              }}
              milkTrackingEnabled={showMilk}
              onRecommendationChange={setPoliteMessage}
            />
          )}
        </div>

        {showMilk && <div className={`tab-panel${activeTab === 'milk' ? ' active' : ''}`}>
          {activeTab === 'milk' && (
            <MilkProduction
              onSelectField={showPaddock}
              onOpenGroups={() => setModal({ type: 'groups' })}
              onOpenMap={() => setSearchParams({ view: 'paddocks' })}
            />
          )}
        </div>}

        <div className={`tab-panel${activeTab === 'plan' ? ' active' : ''}`}>
          {activeTab === 'plan' && (
            <RotationPlanner onSelectPaddock={showPaddock} />
          )}
        </div>
        <div className={`tab-panel${activeTab === 'patterns' ? ' active' : ''}`}>
          {activeTab === 'patterns' && (
            <Patterns onSelectPaddock={showPaddock} />
          )}
        </div>
      </main>

      <div className="sr-only" role="status" aria-atomic="true">{politeMessage}</div>
      <div className="sr-only" role="status" aria-atomic="true">{longOperationMessage}</div>

      {modal?.type === 'name' && <NameFieldModal onSave={handleNameSave} onCancel={handleNameCancel} />}

      {modal?.type === 'edit' && (
        <EditFieldModal fieldId={modal.fieldId} onSaved={() => setModal(null)} onClose={() => setModal(null)} />
      )}

      {modal?.type === 'grazing' && (
        <GrazingModal
          preFieldId={modal.fieldId}
          onSaved={(fieldId) => {
            setModal(null);
            showPaddock(fieldId);
            const name = loadFields().find((field) => field.id === fieldId)?.name ?? 'Paddock';
            setPoliteMessage(getLocalSaveMessage('Grazing event', name));
          }}
          onClose={() => setModal(null)}
        />
      )}

      {modal?.type === 'history' && (
        <HistoryModal
          fieldId={modal.fieldId}
          onAddEvent={(fieldId) => setModal({ type: 'grazing', fieldId })}
          onClose={() => setModal(null)}
        />
      )}

      {modal?.type === 'export' && <ExportModal onClose={() => setModal(null)} />}
      {modal?.type === 'about' && <AboutModal onClose={() => setModal(null)} />}
      {modal?.type === 'groups' && <GroupsManagerModal onClose={() => setModal(null)} />}
    </div>
  );
}
