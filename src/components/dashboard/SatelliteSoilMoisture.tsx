import { useEffect, useRef, useState, useCallback } from 'react';
import { Satellite, Loader2, Layers, Info, Eye, RefreshCw } from 'lucide-react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';

interface Props {
  latitude: number | null;
  longitude: number | null;
  farmName: string;
  soilType: string;
  boundary?: [number, number][] | null;
}

type BaseMapStyle = 'satellite' | 'light' | 'dark';
type DepthLayer = 'surface' | 'shallow' | 'deep';

const BASE_MAPS: Record<BaseMapStyle, { url: string; attribution: string; label: string }> = {
  satellite: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: '© Esri',
    label: '🛰️ Satellite',
  },
  light: {
    url: 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png',
    attribution: '© CartoDB',
    label: '🗺️ Light',
  },
  dark: {
    url: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
    attribution: '© CartoDB',
    label: '🌙 Dark',
  },
};

const DEPTH_LAYERS: { id: DepthLayer; label: string; param: string; description: string }[] = [
  { id: 'surface', label: 'Surface', param: 'soil_moisture_0_to_1cm', description: '0-1cm depth' },
  { id: 'shallow', label: 'Shallow', param: 'soil_moisture_1_to_3cm', description: '1-3cm depth' },
  { id: 'deep', label: 'Root Zone', param: 'soil_moisture_27_to_81cm', description: '27-81cm depth' },
];

interface MoisturePoint {
  lat: number;
  lng: number;
  value: number;
  cellLat?: number;
  cellLng?: number;
}

function getMoistureColor(value: number): string {
  // value is volumetric water content in m³/m³ (0 to ~0.6)
  if (value < 0.05) return '#8B4513';   // Very Dry - brown
  if (value < 0.10) return '#CD853F';   // Dry - peru
  if (value < 0.18) return '#DAA520';   // Moderate dry - goldenrod
  if (value < 0.25) return '#9ACD32';   // Slightly moist - yellow-green
  if (value < 0.32) return '#228B22';   // Moist - forest green
  if (value < 0.40) return '#006400';   // Wet - dark green
  if (value < 0.48) return '#1E90FF';   // Very wet - dodger blue
  return '#00008B';                      // Saturated - dark blue
}

function getMoistureLabel(value: number): string {
  if (value < 0.05) return 'Very Dry';
  if (value < 0.10) return 'Dry';
  if (value < 0.18) return 'Moderate';
  if (value < 0.25) return 'Slightly Moist';
  if (value < 0.32) return 'Moist';
  if (value < 0.40) return 'Wet';
  if (value < 0.48) return 'Very Wet';
  return 'Saturated';
}

const MOISTURE_SCALE = [
  { color: '#8B4513', label: 'Very Dry', range: '<5%' },
  { color: '#CD853F', label: 'Dry', range: '5-10%' },
  { color: '#DAA520', label: 'Moderate', range: '10-18%' },
  { color: '#9ACD32', label: 'Slightly Moist', range: '18-25%' },
  { color: '#228B22', label: 'Moist', range: '25-32%' },
  { color: '#006400', label: 'Wet', range: '32-40%' },
  { color: '#1E90FF', label: 'Very Wet', range: '40-48%' },
  { color: '#00008B', label: 'Saturated', range: '>48%' },
];

// Generate a grid of points around the farm for sampling
function generateSampleGrid(lat: number, lng: number, gridSize: number = 5, spacing: number = 0.15): { lat: number; lng: number }[] {
  const points: { lat: number; lng: number }[] = [];
  const halfGrid = Math.floor(gridSize / 2);
  for (let i = -halfGrid; i <= halfGrid; i++) {
    for (let j = -halfGrid; j <= halfGrid; j++) {
      points.push({
        lat: lat + i * spacing,
        lng: lng + j * spacing,
      });
    }
  }
  return points;
}

// Point-in-polygon (ray casting)
function pointInPolygon(lat: number, lng: number, poly: [number, number][]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [yi, xi] = poly[i];
    const [yj, xj] = poly[j];
    const intersect = (yi > lat) !== (yj > lat) &&
      lng < ((xj - xi) * (lat - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

// Generate grid sample points covering polygon bbox (only those inside polygon)
function generatePolygonGrid(poly: [number, number][], gridSize: number = 8): { lat: number; lng: number; cellLat: number; cellLng: number }[] {
  const lats = poly.map(p => p[0]);
  const lngs = poly.map(p => p[1]);
  const minLat = Math.min(...lats), maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs), maxLng = Math.max(...lngs);
  const stepLat = (maxLat - minLat) / gridSize;
  const stepLng = (maxLng - minLng) / gridSize;
  const points: { lat: number; lng: number; cellLat: number; cellLng: number }[] = [];
  for (let i = 0; i < gridSize; i++) {
    for (let j = 0; j < gridSize; j++) {
      const lat = minLat + (i + 0.5) * stepLat;
      const lng = minLng + (j + 0.5) * stepLng;
      if (pointInPolygon(lat, lng, poly)) {
        points.push({ lat, lng, cellLat: stepLat, cellLng: stepLng });
      }
    }
  }
  return points;
}

async function fetchMoistureData(
  points: { lat: number; lng: number; cellLat?: number; cellLng?: number }[],
  depthParam: string
): Promise<MoisturePoint[]> {
  const results: MoisturePoint[] = [];

  const batches: typeof points[] = [];
  for (let i = 0; i < points.length; i += 5) {
    batches.push(points.slice(i, i + 5));
  }

  for (const batch of batches) {
    const promises = batch.map(async (pt) => {
      try {
        const url = `https://api.open-meteo.com/v1/forecast?latitude=${pt.lat.toFixed(4)}&longitude=${pt.lng.toFixed(4)}&hourly=${depthParam}&timezone=auto&forecast_days=1`;
        const res = await fetch(url);
        if (!res.ok) return null;
        const data = await res.json();
        const values: number[] = data?.hourly?.[depthParam] ?? [];
        const latest = values.filter((v: number | null) => v !== null).pop();
        if (latest == null) return null;
        return { lat: pt.lat, lng: pt.lng, value: latest, cellLat: pt.cellLat, cellLng: pt.cellLng } as MoisturePoint;
      } catch {
        return null;
      }
    });

    const batchResults = await Promise.all(promises);
    results.push(...batchResults.filter((r): r is MoisturePoint => r !== null));

    if (batches.indexOf(batch) < batches.length - 1) {
      await new Promise((r) => setTimeout(r, 200));
    }
  }

  return results;
}

export default function SatelliteSoilMoisture({ latitude, longitude, farmName, soilType, boundary }: Props) {
  const mapRef = useRef<HTMLDivElement>(null);
  const leafletMap = useRef<L.Map | null>(null);
  const baseLayerRef = useRef<L.TileLayer | null>(null);
  const labelsLayerRef = useRef<L.TileLayer | null>(null);
  const moistureLayerRef = useRef<L.LayerGroup | null>(null);

  const [activeDepth, setActiveDepth] = useState<DepthLayer>('surface');
  const [loading, setLoading] = useState(true);
  const [dataLoading, setDataLoading] = useState(false);
  const [showLegend, setShowLegend] = useState(true);
  const [opacity, setOpacity] = useState(75);
  const [baseMap, setBaseMap] = useState<BaseMapStyle>('satellite');
  const [moistureData, setMoistureData] = useState<Record<DepthLayer, MoisturePoint[]>>({
    surface: [],
    shallow: [],
    deep: [],
  });

  const lat = latitude ?? 20.5;
  const lng = longitude ?? 78.9;
  const hasBoundary = !!(boundary && boundary.length >= 3);

  // Fetch moisture data
  const loadMoistureData = useCallback(async (depth: DepthLayer) => {
    if (moistureData[depth].length > 0) return;

    setDataLoading(true);
    try {
      let samplePoints: { lat: number; lng: number; cellLat?: number; cellLng?: number }[];
      if (hasBoundary) {
        samplePoints = generatePolygonGrid(boundary as [number, number][], 8);
        // Ensure at least the centroid is sampled if grid empty (very small polygon)
        if (samplePoints.length === 0) {
          samplePoints = [{ lat, lng, cellLat: 0.001, cellLng: 0.001 }];
        }
      } else {
        samplePoints = generateSampleGrid(lat, lng, 5, 0.15);
      }
      const depthConfig = DEPTH_LAYERS.find((d) => d.id === depth)!;
      const data = await fetchMoistureData(samplePoints, depthConfig.param);

      setMoistureData((prev) => ({ ...prev, [depth]: data }));
    } catch (err) {
      console.error('Failed to fetch moisture data:', err);
    } finally {
      setDataLoading(false);
    }
  }, [lat, lng, moistureData, hasBoundary, boundary]);

  // Init map
  useEffect(() => {
    if (!mapRef.current || leafletMap.current) return;

    const map = L.map(mapRef.current, {
      center: [lat, lng],
      zoom: hasBoundary ? 16 : 8,
      zoomControl: true,
      attributionControl: true,
    });

    applyBaseLayer(map, 'satellite');
    moistureLayerRef.current = L.layerGroup().addTo(map);
    leafletMap.current = map;

    // Draw the farm boundary polygon (if available)
    if (hasBoundary) {
      const poly = L.polygon(boundary as [number, number][], {
        color: '#22c55e',
        weight: 3,
        fillOpacity: 0,
        dashArray: '6,4',
      }).addTo(map);
      poly.bindTooltip(farmName, { permanent: false, direction: 'top' });
      map.fitBounds(poly.getBounds(), { padding: [30, 30] });
    }

    // Farm marker
    const farmIcon = L.divIcon({
      className: 'custom-farm-marker',
      html: `<div style="
        background: hsl(142, 50%, 32%);
        color: white;
        border-radius: 50%;
        width: 36px;
        height: 36px;
        display: flex;
        align-items: center;
        justify-content: center;
        border: 3px solid white;
        box-shadow: 0 2px 10px rgba(0,0,0,0.4);
        font-size: 16px;
        z-index: 1000;
      ">🌾</div>`,
      iconSize: [36, 36],
      iconAnchor: [18, 18],
    });

    L.marker([lat, lng], { icon: farmIcon, zIndexOffset: 1000 })
      .addTo(map)
      .bindPopup(`<b>${farmName}</b><br/>Soil: ${soilType}<br/>📍 ${lat.toFixed(4)}, ${lng.toFixed(4)}`);

    setLoading(false);
    loadMoistureData('surface');

    return () => {
      map.remove();
      leafletMap.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lat, lng]);

  // Render moisture overlay when data changes
  useEffect(() => {
    if (!leafletMap.current || !moistureLayerRef.current) return;
    const data = moistureData[activeDepth];
    renderMoistureOverlay(data, opacity);
  }, [moistureData, activeDepth, opacity]);

  const renderMoistureOverlay = (data: MoisturePoint[], opacityVal: number) => {
    if (!moistureLayerRef.current) return;
    moistureLayerRef.current.clearLayers();

    data.forEach((pt) => {
      const color = getMoistureColor(pt.value);
      const label = getMoistureLabel(pt.value);
      const pct = (pt.value * 100).toFixed(1);

      const dLat = (pt.cellLat ?? 0.14) / 2;
      const dLng = (pt.cellLng ?? 0.14) / 2;

      const rect = L.rectangle(
        [
          [pt.lat - dLat, pt.lng - dLng],
          [pt.lat + dLat, pt.lng + dLng],
        ],
        {
          color: 'transparent',
          fillColor: color,
          fillOpacity: opacityVal / 100,
          weight: 0,
        }
      ).bindPopup(
        `<div style="font-family: system-ui; font-size: 13px;">
          <b>${label}</b><br/>
          Moisture: <b>${pct}%</b> (${pt.value.toFixed(3)} m³/m³)<br/>
          <span style="color: #888;">📍 ${pt.lat.toFixed(2)}, ${pt.lng.toFixed(2)}</span>
        </div>`
      );

      moistureLayerRef.current!.addLayer(rect);
    });
  };

  const applyBaseLayer = (map: L.Map, style: BaseMapStyle) => {
    if (baseLayerRef.current) map.removeLayer(baseLayerRef.current);
    if (labelsLayerRef.current) map.removeLayer(labelsLayerRef.current);

    const config = BASE_MAPS[style];
    baseLayerRef.current = L.tileLayer(config.url, {
      attribution: config.attribution,
      maxZoom: 18,
    }).addTo(map);

    if (style === 'satellite') {
      labelsLayerRef.current = L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
        { maxZoom: 18, opacity: 0.7 }
      ).addTo(map);
    }

    if (moistureLayerRef.current) {
      moistureLayerRef.current.eachLayer((l) => {
        if ('bringToFront' in l && typeof (l as any).bringToFront === 'function') {
          (l as any).bringToFront();
        }
      });
    }
  };

  const switchDepth = (depth: DepthLayer) => {
    setActiveDepth(depth);
    loadMoistureData(depth);
  };

  const handleOpacityChange = (val: number[]) => {
    setOpacity(val[0]);
  };

  const handleBaseMapChange = (style: BaseMapStyle) => {
    setBaseMap(style);
    if (leafletMap.current) {
      applyBaseLayer(leafletMap.current, style);
    }
  };

  const handleRefresh = () => {
    setMoistureData({ surface: [], shallow: [], deep: [] });
    loadMoistureData(activeDepth);
  };

  const centerOnFarm = () => {
    leafletMap.current?.setView([lat, lng], 8, { animate: true });
  };

  const depthConfig = DEPTH_LAYERS.find((d) => d.id === activeDepth)!;

  return (
    <div className="rounded-xl border border-border gradient-card shadow-card overflow-hidden">
      <div className="p-4 pb-2">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <Satellite className="w-5 h-5 text-primary" />
            <h3 className="font-display font-semibold text-foreground">Satellite Soil Moisture</h3>
          </div>
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="sm" onClick={handleRefresh} disabled={dataLoading}>
              <RefreshCw className={`w-4 h-4 ${dataLoading ? 'animate-spin' : ''}`} />
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setShowLegend(!showLegend)}>
              <Info className="w-4 h-4" />
            </Button>
            <Button variant="ghost" size="sm" onClick={centerOnFarm}>
              📍
            </Button>
          </div>
        </div>

        {/* Farm moisture reading */}
        {farmMoisture !== null && (
          <div className="flex items-center gap-2 mb-2 px-2 py-1.5 rounded-lg bg-accent/40">
            <div
              className="w-3 h-3 rounded-full border border-border"
              style={{ backgroundColor: getMoistureColor(farmMoisture) }}
            />
            <span className="text-xs font-medium text-foreground">
              Your farm: <b>{(farmMoisture * 100).toFixed(1)}%</b> ({getMoistureLabel(farmMoisture)})
            </span>
            <span className="text-[10px] text-muted-foreground ml-auto">{depthConfig.description}</span>
          </div>
        )}

        <p className="text-xs text-muted-foreground mb-3">
          Open-Meteo ERA5-Land reanalysis · {depthConfig.description}
        </p>

        {/* Depth toggle */}
        <div className="flex gap-1 mb-2">
          {DEPTH_LAYERS.map((layer) => (
            <button
              key={layer.id}
              onClick={() => switchDepth(layer.id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                activeDepth === layer.id
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-accent/50 text-muted-foreground hover:bg-accent'
              }`}
            >
              <Layers className="w-3 h-3" />
              {layer.label}
            </button>
          ))}
        </div>

        {/* Base map + opacity controls */}
        <div className="flex items-center gap-3 mb-2 flex-wrap">
          <div className="flex gap-1">
            {(Object.keys(BASE_MAPS) as BaseMapStyle[]).map((style) => (
              <button
                key={style}
                onClick={() => handleBaseMapChange(style)}
                className={`px-2 py-1 rounded text-[10px] font-medium transition-colors ${
                  baseMap === style
                    ? 'bg-foreground text-background'
                    : 'bg-muted text-muted-foreground hover:bg-accent'
                }`}
              >
                {BASE_MAPS[style].label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2 flex-1 min-w-[120px] max-w-[160px]">
            <Eye className="w-3 h-3 text-muted-foreground shrink-0" />
            <Slider
              value={[opacity]}
              onValueChange={handleOpacityChange}
              min={20}
              max={100}
              step={5}
              className="flex-1"
            />
            <span className="text-[10px] text-muted-foreground w-7 text-right">{opacity}%</span>
          </div>
        </div>
      </div>

      {/* Map container */}
      <div className="relative">
        {(loading || dataLoading) && (
          <div className="absolute inset-0 flex items-center justify-center bg-background/60 z-10">
            <div className="flex items-center gap-2 bg-background/90 rounded-lg px-3 py-2 shadow">
              <Loader2 className="w-4 h-4 animate-spin text-primary" />
              <span className="text-xs text-muted-foreground">
                {loading ? 'Loading map…' : 'Fetching moisture data…'}
              </span>
            </div>
          </div>
        )}
        <div ref={mapRef} className="h-[380px] w-full" style={{ zIndex: 0 }} />

        {/* Legend overlay */}
        {showLegend && (
          <div className="absolute bottom-3 left-3 bg-background/90 backdrop-blur-sm rounded-lg border border-border p-2.5 z-[1000]">
            <p className="text-[10px] font-semibold text-foreground mb-1.5">
              Soil Moisture (volumetric)
            </p>
            <div className="space-y-0.5">
              {MOISTURE_SCALE.map((item) => (
                <div key={item.label} className="flex items-center gap-1.5">
                  <div
                    className="w-3 h-2.5 rounded-sm"
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="text-[9px] text-muted-foreground">
                    {item.label} ({item.range})
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {!latitude && (
        <div className="p-3 bg-muted/50 text-xs text-muted-foreground text-center">
          Add GPS coordinates to your farm for accurate soil moisture data
        </div>
      )}
    </div>
  );
}
