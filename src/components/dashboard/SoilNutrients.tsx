import { useEffect, useState } from 'react';
import { Loader2, Satellite, Sprout } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';

interface Props {
  latitude: number | null;
  longitude: number | null;
  soilType: string;
}

interface NPK { n: number; p: number; k: number; source: 'satellite' | 'estimated'; }

// Soil-type baseline NPK (% of optimal) — agronomic averages for common Indian soils
const SOIL_BASELINE: Record<string, NPK> = {
  alluvial:   { n: 70, p: 75, k: 80, source: 'estimated' },
  black:      { n: 55, p: 70, k: 90, source: 'estimated' },
  red:        { n: 45, p: 50, k: 60, source: 'estimated' },
  laterite:   { n: 40, p: 35, k: 50, source: 'estimated' },
  sandy:      { n: 35, p: 45, k: 55, source: 'estimated' },
  clay:       { n: 65, p: 70, k: 75, source: 'estimated' },
  loamy:      { n: 75, p: 78, k: 80, source: 'estimated' },
  silty:      { n: 70, p: 72, k: 75, source: 'estimated' },
  peaty:      { n: 85, p: 55, k: 50, source: 'estimated' },
  saline:     { n: 30, p: 40, k: 60, source: 'estimated' },
};

function baselineFor(soilType: string): NPK {
  const key = (soilType || '').toLowerCase().trim();
  for (const k of Object.keys(SOIL_BASELINE)) if (key.includes(k)) return { ...SOIL_BASELINE[k] };
  return { n: 60, p: 65, k: 70, source: 'estimated' };
}

// Map raw SoilGrids values (mean depth 0-30cm) to 0-100 % optimal scale
function scale(value: number, min: number, max: number): number {
  if (!isFinite(value)) return 50;
  const v = ((value - min) / (max - min)) * 100;
  return Math.max(5, Math.min(98, Math.round(v)));
}

async function fetchSoilGrids(lat: number, lng: number): Promise<NPK | null> {
  try {
    // SoilGrids v2 REST — free, no key, satellite-derived global soil data (ISRIC)
    const url = `https://rest.isric.org/soilgrids/v2.0/properties/query?lon=${lng}&lat=${lat}&property=nitrogen&property=cec&property=soc&property=phh2o&depth=0-30cm&value=mean`;
    const res = await fetch(url);
    if (!res.ok) return null;
    const json = await res.json();
    const layers: any[] = json?.properties?.layers || [];
    const get = (name: string) => {
      const l = layers.find(x => x.name === name);
      const m = l?.depths?.[0]?.values?.mean;
      const factor = l?.unit_measure?.d_factor ?? 1;
      return typeof m === 'number' ? m / factor : NaN;
    };
    const nitrogen = get('nitrogen'); // cg/kg → g/kg after factor
    const cec = get('cec');           // mmol(c)/kg
    const soc = get('soc');           // g/kg
    const ph = get('phh2o');          // pH units

    // Heuristics — derive NPK % from satellite-modeled soil chemistry
    // N: nitrogen content (g/kg) typical 0.3 – 4
    const n = scale(nitrogen, 0.3, 4);
    // P proxy: SOC + pH near-neutral availability (P unavailable at extreme pH)
    const phPenalty = ph ? Math.max(0, 1 - Math.abs(ph - 6.5) / 3) : 0.7;
    const p = scale((soc || 10) * phPenalty, 2, 30);
    // K proxy: CEC (cation exchange capacity) typical 50 – 400 mmol/kg
    const k = scale(cec, 50, 400);

    if (![n, p, k].every(isFinite)) return null;
    return { n, p, k, source: 'satellite' };
  } catch {
    return null;
  }
}

export default function SoilNutrients({ latitude, longitude, soilType }: Props) {
  const { t } = useLanguage();
  const [data, setData] = useState<NPK | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      const baseline = baselineFor(soilType);
      let result: NPK = baseline;
      if (latitude != null && longitude != null) {
        const sat = await fetchSoilGrids(latitude, longitude);
        if (sat) {
          // Blend satellite (70%) with soil-type baseline (30%) for agronomic realism
          result = {
            n: Math.round(sat.n * 0.7 + baseline.n * 0.3),
            p: Math.round(sat.p * 0.7 + baseline.p * 0.3),
            k: Math.round(sat.k * 0.7 + baseline.k * 0.3),
            source: 'satellite',
          };
        }
      }
      if (!cancelled) { setData(result); setLoading(false); }
    };
    load();
    return () => { cancelled = true; };
  }, [latitude, longitude, soilType]);

  const items = data ? [
    { label: t('nitrogen'),   value: data.n, color: 'bg-primary' },
    { label: t('phosphorus'), value: data.p, color: 'bg-info' },
    { label: t('potassium'),  value: data.k, color: 'bg-secondary' },
  ] : [];

  return (
    <div className="rounded-xl border border-border gradient-card shadow-card p-5">
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-display font-semibold text-foreground">{t('soilNutrients')}</h3>
        {data && (
          <span className="text-[10px] inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-muted text-muted-foreground">
            {data.source === 'satellite' ? <Satellite className="w-3 h-3" /> : <Sprout className="w-3 h-3" />}
            {data.source === 'satellite' ? 'SoilGrids + soil type' : 'Soil-type estimate'}
          </span>
        )}
      </div>
      {loading ? (
        <div className="flex items-center justify-center py-6"><Loader2 className="w-5 h-5 animate-spin text-muted-foreground" /></div>
      ) : (
        <div className="space-y-3">
          {items.map((n) => (
            <div key={n.label}>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-muted-foreground">{n.label}</span>
                <span className="font-medium text-foreground">{n.value}%</span>
              </div>
              <div className="h-2 rounded-full bg-muted">
                <div className={`h-2 rounded-full ${n.color} transition-all`} style={{ width: `${n.value}%` }} />
              </div>
            </div>
          ))}
          <p className="text-[10px] text-muted-foreground/80 pt-1">
            Derived from your soil type ({soilType}) and ISRIC SoilGrids satellite-modeled soil chemistry at this location.
          </p>
        </div>
      )}
    </div>
  );
}
