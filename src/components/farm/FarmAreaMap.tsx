import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet-draw';
import 'leaflet/dist/leaflet.css';
import 'leaflet-draw/dist/leaflet.draw.css';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

// Fix default marker icon path under bundlers (Vite)
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

// Patch leaflet-draw's readableArea which throws "type is not defined" in some builds
const GeometryUtil: any = (L as any).GeometryUtil;
if (GeometryUtil && GeometryUtil.readableArea) {
  const original = GeometryUtil.readableArea;
  GeometryUtil.readableArea = function (area: number, isMetric: any, precision: any) {
    try {
      return original.call(this, area, isMetric, precision);
    } catch {
      const acres = area / 4046.8564224;
      const ha = area / 10000;
      return acres >= 0.1
        ? `${acres.toFixed(2)} acres`
        : `${ha.toFixed(4)} ha`;
    }
  };
}

interface FarmAreaMapProps {
  center: [number, number]; // [lat, lng]
  initialPolygon?: [number, number][] | null;
  onAreaChange: (polygon: [number, number][], areaAcres: number, centroid: [number, number]) => void;
}

// Compute polygon area in square meters using spherical excess (good for small areas)
function polygonAreaSqMeters(latlngs: L.LatLng[]): number {
  if (latlngs.length < 3) return 0;
  const R = 6378137;
  let area = 0;
  for (let i = 0, len = latlngs.length; i < len; i++) {
    const p1 = latlngs[i];
    const p2 = latlngs[(i + 1) % len];
    area += ((p2.lng - p1.lng) * Math.PI / 180) *
            (2 + Math.sin(p1.lat * Math.PI / 180) + Math.sin(p2.lat * Math.PI / 180));
  }
  return Math.abs(area * R * R / 2);
}

function centroidOf(latlngs: L.LatLng[]): [number, number] {
  const lat = latlngs.reduce((s, p) => s + p.lat, 0) / latlngs.length;
  const lng = latlngs.reduce((s, p) => s + p.lng, 0) / latlngs.length;
  return [lat, lng];
}

export default function FarmAreaMap({ center, initialPolygon, onAreaChange }: FarmAreaMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const drawnItemsRef = useRef<L.FeatureGroup | null>(null);
  const onAreaChangeRef = useRef(onAreaChange);
  onAreaChangeRef.current = onAreaChange;

  // Initialize map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center,
      zoom: 17,
      zoomControl: true,
    });
    mapRef.current = map;

    // Esri World Imagery (free, no key) for satellite view
    L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      {
        attribution: 'Tiles © Esri',
        maxZoom: 19,
      }
    ).addTo(map);

    // Optional labels overlay
    L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
      { maxZoom: 19, opacity: 0.85 }
    ).addTo(map);

    const drawnItems = new L.FeatureGroup();
    drawnItemsRef.current = drawnItems;
    map.addLayer(drawnItems);

    const drawControl = new (L.Control as any).Draw({
      position: 'topright',
      draw: {
        polygon: {
          shapeOptions: { color: '#22c55e', weight: 3, fillOpacity: 0.25 },
          allowIntersection: false,
          showArea: true,
        },
        polyline: false,
        rectangle: { shapeOptions: { color: '#22c55e', weight: 3, fillOpacity: 0.25 } },
        circle: false,
        circlemarker: false,
        marker: false,
      },
      edit: { featureGroup: drawnItems, remove: true },
    });
    map.addControl(drawControl);

    const handleCreated = (e: any) => {
      drawnItems.clearLayers(); // only one polygon at a time
      drawnItems.addLayer(e.layer);
      const latlngs = (e.layer.getLatLngs()[0] as L.LatLng[]);
      const sqm = polygonAreaSqMeters(latlngs);
      const acres = sqm / 4046.8564224;
      const c = centroidOf(latlngs);
      onAreaChangeRef.current(latlngs.map(p => [p.lat, p.lng]), acres, c);
    };

    const handleEdited = (e: any) => {
      e.layers.eachLayer((layer: any) => {
        const latlngs = (layer.getLatLngs()[0] as L.LatLng[]);
        const sqm = polygonAreaSqMeters(latlngs);
        const acres = sqm / 4046.8564224;
        const c = centroidOf(latlngs);
        onAreaChangeRef.current(latlngs.map(p => [p.lat, p.lng]), acres, c);
      });
    };

    const handleDeleted = () => {
      onAreaChangeRef.current([], 0, center);
    };

    map.on((L as any).Draw.Event.CREATED, handleCreated);
    map.on((L as any).Draw.Event.EDITED, handleEdited);
    map.on((L as any).Draw.Event.DELETED, handleDeleted);

    // Restore initial polygon if any
    if (initialPolygon && initialPolygon.length >= 3) {
      const poly = L.polygon(initialPolygon, { color: '#22c55e', weight: 3, fillOpacity: 0.25 });
      drawnItems.addLayer(poly);
      map.fitBounds(poly.getBounds(), { padding: [20, 20] });
    }

    // Fix sizing if container was hidden / animated in
    const invalidate = () => map.invalidateSize();
    const t1 = setTimeout(invalidate, 50);
    const t2 = setTimeout(invalidate, 250);
    const t3 = setTimeout(invalidate, 600);

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && containerRef.current) {
      ro = new ResizeObserver(() => map.invalidateSize());
      ro.observe(containerRef.current);
    }

    return () => {
      clearTimeout(t1); clearTimeout(t2); clearTimeout(t3);
      if (ro) ro.disconnect();
      map.remove();
      mapRef.current = null;
      drawnItemsRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Recenter when center changes (e.g., GPS captured or manual location typed)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const items = drawnItemsRef.current;
    if (items && items.getLayers().length === 0) {
      map.setView(center, 17);
      setTimeout(() => map.invalidateSize(), 100);
    }
  }, [center[0], center[1]]);

  return (
    <div
      ref={containerRef}
      className="w-full h-[360px] rounded-lg border border-input overflow-hidden z-0"
    />
  );
}
