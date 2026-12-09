import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import L from 'leaflet';
import 'leaflet-draw';
import 'leaflet/dist/leaflet.css';
import 'leaflet-draw/dist/leaflet.draw.css';
import { loadEvents, loadFields, loadFarmProfile, saveFarmProfile, saveFields, nextColor, onDataChanged } from '@/lib/localStore';
import { getStatus, getStatusDescription } from '@/lib/status';
import { calcAreaHa } from '@/lib/geo';
import type { Field, FieldGeometry, FieldType } from '@/lib/types';
import { getNdviBufferDates } from '@/lib/ndviTimeline';
import { daysBetween, uid } from '@/lib/utils';
import type { StripBreakPreview } from '@/lib/stripGeometry';

export interface MapViewHandle {
  commitPendingField(details: { name: string; notes: string; type: FieldType; restTarget: number; maxAUperHa: number | null }): void;
  cancelPendingField(): void;
  undoLastVertex(): void;
  flyToField(id: string): void;
  invalidateSize(): void;
  editBoundary(id: string): void;
}

interface Props {
  selectedFieldId: string | null;
  onSelectField: (id: string) => void;
  onDeselect: () => void;
  tool: 'select' | 'draw' | 'split';
  onFieldDrawn: () => void;
  onBoundaryDrawn: (geometry: FieldGeometry) => void;
  previewGeometries: FieldGeometry[];
  previewNames: string[];
  boundaryPreview: FieldGeometry | null;
  stripPreview: StripBreakPreview | null;
  ndviEnabled: boolean;
  ndviDate: string;
  ndviDates: string[];
  ndviOpacity: number;
  onNdviFrameLoaded: (date: string) => void;
  onNdviBufferProgress: (ready: number, total: number) => void;
  pressureEnabled: boolean;
  onVertexCount: (n: number) => void;
  onStatus: (msg: string) => void;
}

// Same fill logic as the original app's statusFillColor(): the map tints
// each field by its current grazing status, falling back to the field's
// own assigned colour when there's nothing more urgent to show.
function statusFillColor(field: Field): string {
  const s = getStatus(field);
  if (s.cls === 'grazing') return '#22c55e';
  if (s.cls === 'ready') return '#4ade80';
  if (s.cls === 'resting') return '#facc15';
  if (s.cls === 'danger') return '#f87171';
  return field.color || '#2d6a4f';
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character]!);
}

interface NdviFrameLayer {
  layer: L.TileLayer;
  loaded: boolean;
  onLoad: () => void;
  onTileError: () => void;
}

const MapView = forwardRef<MapViewHandle, Props>(function MapView(
  { selectedFieldId, onSelectField, onDeselect, tool, onFieldDrawn, onBoundaryDrawn, previewGeometries, previewNames, boundaryPreview, stripPreview, ndviEnabled, ndviDate, ndviDates, ndviOpacity, onNdviFrameLoaded, onNdviBufferProgress, pressureEnabled, onVertexCount, onStatus },
  ref,
) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const fieldLayerGroupRef = useRef<L.FeatureGroup | null>(null);
  const fieldBoundsRef = useRef(new Map<string, L.LatLngBounds>());
  const drawControlRef = useRef<L.Control.Draw | null>(null);
  const pendingLayerRef = useRef<L.Layer | null>(null);
  const previewLayerGroupRef = useRef<L.FeatureGroup | null>(null);
  const ndviLayerRef = useRef<L.TileLayer | null>(null);
  const ndviFrameLayersRef = useRef(new Map<string, NdviFrameLayer>());
  const boundaryEditGroupRef = useRef<L.FeatureGroup | null>(null);
  const boundaryEditControlRef = useRef<L.Control.Draw | null>(null);
  const boundaryEditFieldIdRef = useRef<string | null>(null);
  const selectedFieldIdRef = useRef<string | null>(null);
  const hasFittedFieldsRef = useRef(false);
  const farmLocationKeyRef = useRef<string | null>(null);
  const pickingFarmLocationRef = useRef(false);
  const toolRef = useRef(tool);
  const onBoundaryDrawnRef = useRef(onBoundaryDrawn);
  const onStatusRef = useRef(onStatus);
  const onNdviFrameLoadedRef = useRef(onNdviFrameLoaded);
  const onNdviBufferProgressRef = useRef(onNdviBufferProgress);
  const ndviOpacityRef = useRef(ndviOpacity);
  const ndviDateRef = useRef(ndviDate);
  const ndviDatesRef = useRef(ndviDates);
  toolRef.current = tool;
  onBoundaryDrawnRef.current = onBoundaryDrawn;
  onStatusRef.current = onStatus;
  onNdviFrameLoadedRef.current = onNdviFrameLoaded;
  onNdviBufferProgressRef.current = onNdviBufferProgress;
  ndviOpacityRef.current = ndviOpacity;
  ndviDateRef.current = ndviDate;
  ndviDatesRef.current = ndviDates;

  useEffect(() => {
    selectedFieldIdRef.current = selectedFieldId;
  }, [selectedFieldId]);

  // ---- one-time map setup ----
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const location = loadFarmProfile()?.location;
    farmLocationKeyRef.current = location ? `${location.latitude},${location.longitude}` : null;
    const mapCenter: L.LatLngExpression = location
      ? [location.latitude, location.longitude]
      : [-33.9, 18.5];
    const map = L.map(containerRef.current, { zoomControl: false }).setView(mapCenter, 15);
    mapRef.current = map;

    const streets = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 20,
      attribution: '&copy; OpenStreetMap contributors',
    });
    const satellite = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
      maxZoom: 20,
      attribution: 'Tiles &copy; Esri',
    }).addTo(map);
    const terrain = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}', {
      maxZoom: 20,
      attribution: 'Tiles &copy; Esri',
    });
    L.control.layers({ Satellite: satellite, Streets: streets, Terrain: terrain }, {}, { position: 'topleft' }).addTo(map);
    L.control.zoom({ position: 'topright' }).addTo(map);

    const fieldLayerGroup = new L.FeatureGroup().addTo(map);
    fieldLayerGroupRef.current = fieldLayerGroup;
    previewLayerGroupRef.current = new L.FeatureGroup().addTo(map);

    // Same shape options as the original: polygon-only, dashed while
    // drawing, no rectangle/circle/marker tools.
    const drawControl = new L.Control.Draw({
      position: 'topright',
      draw: {
        polygon: {
          allowIntersection: false,
          showArea: false,
          shapeOptions: { color: '#52b788', fillColor: '#52b788', fillOpacity: 0.25, weight: 2.5, dashArray: '6 4' },
        },
        rectangle: false,
        circle: false,
        circlemarker: false,
        marker: false,
        polyline: false,
      } as any,
      edit: false as any,
    });
    drawControlRef.current = drawControl;

    map.on((L as any).Draw.Event.CREATED, (e: any) => {
      pendingLayerRef.current = e.layer;
      fieldLayerGroup.addLayer(e.layer);
      try {
        map.removeControl(drawControl);
      } catch {
        /* already removed */
      }
      onVertexCount(0);
      if (toolRef.current === 'split') {
        onBoundaryDrawnRef.current(e.layer.toGeoJSON().geometry as FieldGeometry);
      } else {
        onFieldDrawn();
      }
    });

    map.on((L as any).Draw.Event.EDITED, () => {
      const fieldId = boundaryEditFieldIdRef.current;
      const editGroup = boundaryEditGroupRef.current;
      if (!fieldId || !editGroup) return;
      const geometries: FieldGeometry[] = [];
      editGroup.eachLayer((layer: any) => {
        const geometry = layer.toGeoJSON().geometry as FieldGeometry;
        if (geometry.type === 'Polygon') geometries.push(geometry);
        else geometries.push(...geometry.coordinates.map((coordinates: any) => ({ type: 'Polygon' as const, coordinates })));
      });
      const original = loadFields().find((field) => field.id === fieldId);
      if (!original || !geometries.length) return;
      const geometry: FieldGeometry = original.geometry.type === 'MultiPolygon' || geometries.length > 1
        ? { type: 'MultiPolygon', coordinates: geometries.map((part) => part.coordinates) }
        : geometries[0];
      const areaHa = calcAreaHa(geometry);
      if (!Number.isFinite(areaHa) || areaHa < 0.01) {
        onStatus('Boundary was not saved: the edited paddock must be at least 0.01 ha.');
        return;
      }
      saveFields(loadFields().map((field) => field.id === fieldId ? { ...field, geometry, areaHa } : field));
      onStatus(`Updated boundary · ${areaHa.toFixed(2)} ha`);
    });

    map.on((L as any).Draw.Event.EDITSTOP, () => {
      const editGroup = boundaryEditGroupRef.current;
      const editControl = boundaryEditControlRef.current;
      if (editGroup) map.removeLayer(editGroup);
      if (editControl) map.removeControl(editControl);
      boundaryEditGroupRef.current = null;
      boundaryEditControlRef.current = null;
      boundaryEditFieldIdRef.current = null;
    });

    map.on('draw:drawvertex', (e: any) => {
      const pts: L.LatLng[] = [];
      e.layers.eachLayer((l: any) => pts.push(l.getLatLng()));
      onVertexCount(pts.length);
      if (pts.length >= 3) {
        const geo = {
          type: 'Polygon' as const,
          coordinates: [[...pts, pts[0]].map((p) => [p.lng, p.lat])],
        };
        onStatus(`Drawing — ${pts.length} points · ~${calcAreaHa(geo).toFixed(1)} ha · double-click to finish`);
      } else {
        onStatus(`Drawing — ${pts.length} point${pts.length !== 1 ? 's' : ''} placed · need at least 3`);
      }
    });

    const startFarmLocationPick = () => {
      pickingFarmLocationRef.current = true;
      onStatusRef.current('Tap the map to set the farm location');
    };
    window.addEventListener('gt:pick-farm-location', startFarmLocationPick);

    map.on('click', (event: L.LeafletMouseEvent) => {
      if (pickingFarmLocationRef.current) {
        pickingFarmLocationRef.current = false;
          const previous = loadFarmProfile();
          const location = {
          latitude: event.latlng.lat,
          longitude: event.latlng.lng,
          accuracyM: 0,
          capturedAt: new Date().toISOString(),
        };
        saveFarmProfile(previous ? { ...previous, location } : { name: 'My Farm', deviceMode: 'multiple', location });
        onStatusRef.current('Farm location saved');
        return;
      }
      // A plain map click while in select mode clears the current selection.
      if (!pendingLayerRef.current) onDeselect();
    });

    return () => {
      window.removeEventListener('gt:pick-farm-location', startFarmLocationPick);
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ---- rebuild all field polygons whenever the underlying data changes ----
  function rebuildFieldLayers() {
    const map = mapRef.current;
    const group = fieldLayerGroupRef.current;
    if (!map || !group) return;

    const location = loadFarmProfile()?.location;
    const locationKey = location ? `${location.latitude},${location.longitude}` : null;
    if (location && locationKey !== farmLocationKeyRef.current) {
      map.setView([location.latitude, location.longitude], 15);
      farmLocationKeyRef.current = locationKey;
    } else if (!location) {
      farmLocationKeyRef.current = null;
    }

    group.clearLayers();
    fieldBoundsRef.current.clear();
    const fields = loadFields();
    const allBounds = L.latLngBounds([]);
    const events = loadEvents();
    const cutoff = new Date();
    cutoff.setFullYear(cutoff.getFullYear() - 1);
    const cutoffDate = cutoff.toISOString().slice(0, 10);
    const pressures = fields.map((field) => {
      const animalDays = events
        .filter((event) => event.fieldId === field.id && event.endDate >= cutoffDate)
        .reduce((sum, event) => sum + event.animalCount * daysBetween(event.startDate < cutoffDate ? cutoffDate : event.startDate, event.endDate), 0);
      return { id: field.id, value: field.areaHa > 0 ? animalDays / field.areaHa : 0 };
    });
    const maxPressure = Math.max(1, ...pressures.map((pressure) => pressure.value));

    fields.forEach((field) => {
      const layer = L.geoJSON(field.geometry as any, {
        style: () => {
          const pressure = pressures.find((item) => item.id === field.id)?.value ?? 0;
          const ratio = pressure / maxPressure;
          const fill = pressureEnabled
            ? ratio > 0.75 ? '#b91c1c' : ratio > 0.5 ? '#ea580c' : ratio > 0.25 ? '#eab308' : '#65a30d'
            : statusFillColor(field);
          const selected = field.id === selectedFieldIdRef.current;
          return { color: selected ? '#173d31' : fill, fillColor: fill, fillOpacity: selected ? 0.58 : 0.38, weight: selected ? 4 : 2.5 };
        },
      });
      layer.eachLayer((l: any) => {
        const status = getStatus(field);
        l.bindTooltip(`<strong>${escapeHtml(field.name)}</strong><br>${field.areaHa.toFixed(1)} ha · ${escapeHtml(status.label)}`, {
          permanent: true,
          direction: 'center',
          className: 'field-label',
        });
        l.on('mouseover', () => {
          l.getElement()?.setAttribute('title', `${status.label}: ${getStatusDescription(field)}`);
        });
        l.on('click', (e: any) => {
          L.DomEvent.stopPropagation(e);
          onSelectField(field.id);
        });
      });
      group.addLayer(layer);
      const bounds = layer.getBounds();
      fieldBoundsRef.current.set(field.id, bounds);
      allBounds.extend(bounds);
    });
    if (!location && !hasFittedFieldsRef.current && allBounds.isValid()) {
      map.fitBounds(allBounds, { padding: [40, 40], maxZoom: 17 });
      hasFittedFieldsRef.current = true;
    }
  }

  useEffect(() => {
    rebuildFieldLayers();
    return onDataChanged(rebuildFieldLayers);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pressureEnabled, selectedFieldId]);

  useEffect(() => {
    const group = previewLayerGroupRef.current;
    if (!group) return;
    group.clearLayers();
    const colors = ['#286747', '#387a91', '#ad6538', '#62894d', '#93674e', '#5578a4'];
    previewGeometries.forEach((geometry, index) => {
      const preview = L.geoJSON(geometry as any, {
        style: { color: '#fff', fillColor: colors[index % colors.length], fillOpacity: 0.6, weight: 2, dashArray: '5 3' },
      }).addTo(group);
      preview.eachLayer((layer) => {
        layer.bindTooltip(
          escapeHtml(previewNames[index]?.trim() || `P${String(index + 1).padStart(2, '0')}`),
          { permanent: true, direction: 'center', className: 'camp-lbl', opacity: 1 },
        );
      });
    });
    if (boundaryPreview) {
      L.geoJSON(boundaryPreview as any, {
        interactive: false,
        style: { color: '#172c24', fillColor: '#f0b429', fillOpacity: 0.24, weight: 4, dashArray: '8 4' },
      }).addTo(group);
    }
    if (stripPreview) {
      stripPreview.segments.forEach((segment) => {
        const points: L.LatLngExpression[] = segment.map(([longitude, latitude]) => [latitude, longitude]);
        if (points.length < 2) return;
        L.polyline(points, {
          interactive: false,
          color: '#173F2D',
          weight: 8,
          dashArray: '8 4',
          lineCap: 'round',
          lineJoin: 'round',
        }).addTo(group);
        L.polyline(points, {
          interactive: false,
          color: '#FFFFFF',
          weight: 5,
          dashArray: '8 4',
          lineCap: 'round',
          lineJoin: 'round',
        }).addTo(group);
        const wire = L.polyline(points, {
          interactive: false,
          color: '#E5A33B',
          weight: 3,
          dashArray: '8 4',
          lineCap: 'round',
          lineJoin: 'round',
        }).addTo(group);
        wire.bindTooltip(`Temporary wire · ${Math.round(stripPreview.lengthMeters)} m`, {
          permanent: true,
          direction: 'center',
          className: 'strip-wire-label',
          opacity: 1,
        });
      });
    }
  }, [previewGeometries, previewNames, boundaryPreview, stripPreview]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const reportBufferProgress = () => {
      const currentDate = ndviDateRef.current;
      const dates = getNdviBufferDates(ndviDatesRef.current, currentDate);
      const ready = dates.filter((date) => ndviFrameLayersRef.current.get(date)?.loaded).length;
      onNdviBufferProgressRef.current(ready, dates.length);
    };

    const removeFrameLayer = (date: string, frame: NdviFrameLayer) => {
      frame.layer.off('load', frame.onLoad);
      frame.layer.off('tileerror', frame.onTileError);
      if (map.hasLayer(frame.layer)) map.removeLayer(frame.layer);
      ndviFrameLayersRef.current.delete(date);
    };

    const showFrame = (date: string, frame: NdviFrameLayer) => {
      const previousLayer = ndviLayerRef.current;
      if (previousLayer === frame.layer) {
        onNdviFrameLoadedRef.current(date);
        return;
      }

      ndviLayerRef.current = frame.layer;
      frame.layer.setOpacity(ndviOpacityRef.current);
      onNdviFrameLoadedRef.current(date);

      if (previousLayer) {
        window.setTimeout(() => {
          if (mapRef.current !== map || ndviLayerRef.current === previousLayer) return;
          const previousDate = [...ndviFrameLayersRef.current.entries()]
            .find(([, candidate]) => candidate.layer === previousLayer)?.[0];
          if (previousDate !== undefined) {
            const previousFrame = ndviFrameLayersRef.current.get(previousDate);
            if (previousFrame) removeFrameLayer(previousDate, previousFrame);
          } else if (map.hasLayer(previousLayer)) {
            map.removeLayer(previousLayer);
          }
        }, 240);
      }
    };

    if (!ndviEnabled) {
      for (const [date, frame] of ndviFrameLayersRef.current) removeFrameLayer(date, frame);
      ndviLayerRef.current = null;
      onNdviBufferProgressRef.current(0, 0);
      return;
    }

    const currentIndex = ndviDates.indexOf(ndviDate);
    const bufferedDates = getNdviBufferDates(ndviDates, ndviDate);
    const desiredDates = new Set([ndviDate, ...bufferedDates]);

    for (const [date, frame] of ndviFrameLayersRef.current) {
      if (!desiredDates.has(date) && frame.layer !== ndviLayerRef.current) {
        removeFrameLayer(date, frame);
      }
    }

    const ensureFrameLayer = (date: string): NdviFrameLayer => {
      const cached = ndviFrameLayersRef.current.get(date);
      if (cached) return cached;

      const layer = L.tileLayer(
        `https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/MODIS_Terra_NDVI_8Day/default/${date}/GoogleMapsCompatible_Level9/{z}/{y}/{x}.png`,
        { maxNativeZoom: 9, maxZoom: 20, opacity: 0, keepBuffer: 1, attribution: 'NASA GIBS / MODIS' },
      );
      let hadTileError = false;
      const frame: NdviFrameLayer = {
        layer,
        loaded: false,
        onLoad: () => undefined,
        onTileError: () => undefined,
      };
      frame.onLoad = () => {
        frame.loaded = true;
        if (ndviDateRef.current === date) showFrame(date, frame);
        reportBufferProgress();
      };
      frame.onTileError = () => {
        if (hadTileError || ndviDateRef.current !== date) return;
        hadTileError = true;
        onStatusRef.current('Vegetation imagery is unavailable for this date or area.');
      };
      ndviFrameLayersRef.current.set(date, frame);
      layer.on('load', frame.onLoad);
      layer.on('tileerror', frame.onTileError);
      layer.addTo(map);
      const container = layer.getContainer();
      if (container) container.style.transition = 'opacity 240ms ease';
      return frame;
    };

    const currentFrame = ensureFrameLayer(ndviDate);
    if (currentFrame.loaded || currentIndex < 0) {
      if (currentFrame.loaded) showFrame(ndviDate, currentFrame);
    }
    bufferedDates.forEach(ensureFrameLayer);
    reportBufferProgress();
  }, [ndviEnabled, ndviDate, ndviDates]);

  useEffect(() => {
    ndviLayerRef.current?.setOpacity(ndviOpacity);
  }, [ndviOpacity]);

  // ---- draw tool on/off, mirrors the original's setTool('draw') ----
  useEffect(() => {
    const map = mapRef.current;
    const drawControl = drawControlRef.current;
    if (!map || !drawControl) return;

    if (tool === 'draw' || tool === 'split') {
      map.addControl(drawControl);
      const timer = setTimeout(() => {
        const btn = document.querySelector<HTMLElement>('.leaflet-draw-draw-polygon');
        btn?.click();
      }, 60);
      onStatusRef.current(tool === 'split' ? 'Auto-split: trace the outside boundary · double-click to finish' : 'Click to place corners · double-click (or first point) to close · Esc to cancel');
      return () => clearTimeout(timer);
    } else {
      try {
        map.removeControl(drawControl);
      } catch {
        /* wasn't added */
      }
    }
  }, [tool]);

  useImperativeHandle(ref, () => ({
    commitPendingField(details) {
      const layer = pendingLayerRef.current as any;
      if (!layer) return;
      const group = fieldLayerGroupRef.current;
      group?.removeLayer(layer); // the persisted-field rebuild effect will redraw it properly styled
      pendingLayerRef.current = null;

      const geometry = layer.toGeoJSON().geometry;
      const areaHa = calcAreaHa(geometry);
      if (!Number.isFinite(areaHa) || areaHa < 0.01) {
        fieldLayerGroupRef.current?.removeLayer(layer);
        pendingLayerRef.current = null;
        onStatus('Paddock was not saved: its boundary must cover at least 0.01 ha.');
        return;
      }
      const field: Field = {
        id: uid(),
        name: details.name,
        notes: details.notes,
        type: details.type,
        restTarget: details.restTarget,
        maxAUperHa: details.maxAUperHa,
        geometry,
        areaHa,
        color: nextColor(),
        createdAt: new Date().toISOString(),
      };
      saveFields([...loadFields(), field]);
      onStatus(`Paddock "${field.name}" saved — ${field.areaHa.toFixed(2)} ha`);
    },

    cancelPendingField() {
      const layer = pendingLayerRef.current;
      if (layer) {
        fieldLayerGroupRef.current?.removeLayer(layer);
        pendingLayerRef.current = null;
      }
      onVertexCount(0);
    },

    undoLastVertex() {
      // Same trick as the original: Leaflet-Draw listens for Ctrl+Z on
      // the document to pop the last placed vertex — there's no public
      // JS API for it, so we synthesize the same keyboard event.
      const evt = new KeyboardEvent('keydown', { key: 'z', code: 'KeyZ', ctrlKey: true, bubbles: true, cancelable: true });
      Object.defineProperty(evt, 'keyCode', { get: () => 90 });
      document.dispatchEvent(evt);
    },

    flyToField(id) {
      const map = mapRef.current;
      const bounds = fieldBoundsRef.current.get(id);
      if (map && bounds) map.fitBounds(bounds, { padding: [60, 60], maxZoom: 17 });
    },

    invalidateSize() {
      // The map panel is kept mounted (not unmounted) when another tab is
      // active, just hidden via CSS — Leaflet needs this nudge once it's
      // visible again or tiles render at the wrong size/offset.
      requestAnimationFrame(() => mapRef.current?.invalidateSize());
    },

    editBoundary(id) {
      const map = mapRef.current;
      const field = loadFields().find((item) => item.id === id);
      if (!map || !field) return;
      if (boundaryEditControlRef.current) {
        map.removeControl(boundaryEditControlRef.current);
        if (boundaryEditGroupRef.current) map.removeLayer(boundaryEditGroupRef.current);
      }
      const editGroup = new L.FeatureGroup();
      const shapes = L.geoJSON(field.geometry as any);
      shapes.eachLayer((layer) => editGroup.addLayer(layer));
      editGroup.addTo(map);
      const editControl = new L.Control.Draw({
        draw: {
          polygon: false,
          polyline: false,
          rectangle: false,
          circle: false,
          marker: false,
          circlemarker: false,
        },
        edit: { featureGroup: editGroup, remove: false },
      });
      boundaryEditGroupRef.current = editGroup;
      boundaryEditControlRef.current = editControl;
      boundaryEditFieldIdRef.current = id;
      editControl.addTo(map);
      map.fitBounds(editGroup.getBounds(), { padding: [60, 60], maxZoom: 17 });
      onStatus('Drag boundary points to reshape the paddock, then save or cancel in the map toolbar.');
    },
  }));

  return <div ref={containerRef} id="map" role="region" aria-label="Farm paddock map" />;
});

export default MapView;
