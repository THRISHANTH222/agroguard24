import { useEffect, useRef, useState } from 'react';
import { Satellite, Loader2, Layers, Info, Eye } from 'lucide-react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';

interface Props {
  latitude: number | null;
  longitude: number | null;
  farmName: string;
  soilType: string;
}

const GIBS_BASE = 'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best';

function getDateStr(daysAgo: number = 1) {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return d.toISOString().split('T')[0];
}

const SMAP_LAYERS = [
  {
    id: 'surface',
    label: 'Surface Moisture (SMAP)',
    layer: 'SMAP_L4_Analyzed_Surface_Soil_Moisture',
    tilematrixset: 'GoogleMapsCompatible_Level6',
    description: '0-5cm depth · NASA SMAP L4 satellite',
  },
  {
    id: 'rootzone',
    label: 'Root Zone Moisture (SMAP)',
    layer: 'SMAP_L4_Analyzed_Root_Zone_Soil_Moisture',
    tilematrixset: 'GoogleMapsCompatible_Level6',
    description: '0-100cm depth · NASA SMAP L4 satellite',
  },
];

const MOISTURE_SCALE = [
  { color: '#8B4513', label: 'Very Dry', range: '0-10%' },
  { color: '#D2691E', label: 'Dry', range: '10-20%' },
  { color: '#DAA520', label: 'Moderate', range: '20-30%' },
  { color: '#228B22', label: 'Moist', range: '30-40%' },
  { color: '#006400', label: 'Wet', range: '40-50%' },
  { color: '#00008B', label: 'Very Wet', range: '50%+' },
];

type BaseMapStyle = 'satellite' | 'light' | 'dark';

const BASE_MAPS: Record<BaseMapStyle, { url: string; attribution: string; label: string }> = {
  satellite: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: '© Esri',
    label: '🛰 Satellite',
  },
  light: {
    url: 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png',
    attribution: '© CartoDB',
    label: '🗺 Light',
  },
  dark: {
    url: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
    attribution: '© CartoDB',
    label: '🌙 Dark',
  },
};

export default function SatelliteSoilMoisture({ latitude, longitude, farmName, soilType }: Props) {
  const mapRef = useRef<HTMLDivElement>(null);
  const leafletMap = useRef<L.Map | null>(null);
  const smapLayerRef = useRef<L.TileLayer | null>(null);
  const baseLayerRef = useRef<L.TileLayer | null>(null);
  const labelsLayerRef = useRef<L.TileLayer | null>(null);
  const [activeLayer, setActiveLayer] = useState(0);
  const [loading, setLoading] = useState(true);
  const [showLegend, setShowLegend] = useState(true);
  const [opacity, setOpacity] = useState(85);
  const [baseMap, setBaseMap] = useState<BaseMapStyle>('dark');

  const lat = latitude ?? 20.5;
  const lng = longitude ?? 78.9;

  useEffect(() => {
    if (!mapRef.current || leafletMap.current) return;

    const map = L.map(mapRef.current, {
      center: [lat, lng],
      zoom: 7,
      zoomControl: true,
      attributionControl: true,
    });

    applyBaseLayer(map, 'dark');
    leafletMap.current = map;

    const farmIcon = L.divIcon({
      className: 'custom-farm-marker',
      html: `<div style="
        background: hsl(142, 50%, 32%);
        color: white;
        border-radius: 50%;
        width: 32px;
        height: 32px;
        display: flex;
        align-items: center;
        justify-content: center;
        border: 3px solid white;
        box-shadow: 0 2px 8px rgba(0,0,0,0.3);
        font-size: 14px;
      ">🌾</div>`,
      iconSize: [32, 32],
      iconAnchor: [16, 16],
    });

    L.marker([lat, lng], { icon: farmIcon })
      .addTo(map)
      .bindPopup(`<b>${farmName}</b><br/>Soil: ${soilType}<br/>📍 ${lat.toFixed(4)}, ${lng.toFixed(4)}`);

    addSmapLayer(map, 0, 85);
    setLoading(false);

    return () => {
      map.remove();
      leafletMap.current = null;
    };
  }, [lat, lng]);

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

    if (smapLayerRef.current) smapLayerRef.current.bringToFront();
  };

  const addSmapLayer = (map: L.Map, layerIndex: number, opacityVal: number) => {
    if (smapLayerRef.current) map.removeLayer(smapLayerRef.current);

    const smapConfig = SMAP_LAYERS[layerIndex];
    const dateStr = getDateStr(2);

    const smapLayer = L.tileLayer(
      `${GIBS_BASE}/${smapConfig.layer}/default/${dateStr}/${smapConfig.tilematrixset}/{z}/{y}/{x}.png`,
      {
        maxZoom: 6,
        minZoom: 1,
        opacity: opacityVal / 100,
        attribution: '© NASA SMAP',
        errorTileUrl: '',
      }
    );

    smapLayer.addTo(map);
    smapLayerRef.current = smapLayer;
  };

  const switchLayer = (index: number) => {
    setActiveLayer(index);
    if (leafletMap.current) addSmapLayer(leafletMap.current, index, opacity);
  };

  const handleOpacityChange = (val: number[]) => {
    const v = val[0];
    setOpacity(v);
    if (smapLayerRef.current) smapLayerRef.current.setOpacity(v / 100);
  };

  const handleBaseMapChange = (style: BaseMapStyle) => {
    setBaseMap(style);
    if (leafletMap.current) {
      applyBaseLayer(leafletMap.current, style);
      if (smapLayerRef.current) {
        smapLayerRef.current.remove();
        addSmapLayer(leafletMap.current, activeLayer, opacity);
      }
    }
  };

  const centerOnFarm = () => {
    leafletMap.current?.setView([lat, lng], 7, { animate: true });
  };

  return (
    <div className="rounded-xl border border-border gradient-card shadow-card overflow-hidden">
      <div className="p-4 pb-2">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <Satellite className="w-5 h-5 text-primary" />
            <h3 className="font-display font-semibold text-foreground">Satellite Soil Moisture</h3>
          </div>
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="sm" onClick={() => setShowLegend(!showLegend)}>
              <Info className="w-4 h-4" />
            </Button>
            <Button variant="ghost" size="sm" onClick={centerOnFarm}>
              📍
            </Button>
          </div>
        </div>
        <p className="text-xs text-muted-foreground mb-3">
          NASA SMAP satellite · {SMAP_LAYERS[activeLayer].description}
        </p>

        {/* Layer toggle */}
        <div className="flex gap-1 mb-2">
          {SMAP_LAYERS.map((layer, i) => (
            <button
              key={layer.id}
              onClick={() => switchLayer(i)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                activeLayer === i
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-accent/50 text-muted-foreground hover:bg-accent'
              }`}
            >
              <Layers className="w-3 h-3" />
              {layer.id === 'surface' ? 'Surface' : 'Root Zone'}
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
        {loading && (
          <div className="absolute inset-0 flex items-center justify-center bg-background/80 z-10">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
          </div>
        )}
        <div ref={mapRef} className="h-[350px] w-full" style={{ zIndex: 0 }} />

        {/* Legend overlay */}
        {showLegend && (
          <div className="absolute bottom-3 left-3 bg-background/90 backdrop-blur-sm rounded-lg border border-border p-2.5 z-[1000]">
            <p className="text-[10px] font-semibold text-foreground mb-1.5">Soil Moisture</p>
            <div className="space-y-0.5">
              {MOISTURE_SCALE.map((item) => (
                <div key={item.label} className="flex items-center gap-1.5">
                  <div
                    className="w-3 h-2 rounded-sm"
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
          Add GPS coordinates to your farm for accurate satellite coverage
        </div>
      )}
    </div>
  );
}
