import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, CloudRain, Sun, Leaf, Droplets, Sprout, Loader2, Bell } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { cropDatabase } from '@/data/cropDatabase';
import type { WeatherData } from './WeatherWidget';

type Severity = 'low' | 'medium' | 'high' | 'critical';
interface RTAlert {
  id: string;
  category: 'rainfall' | 'drought' | 'nutrients' | 'irrigation' | 'fertilizer';
  title: string;
  message: string;
  severity: Severity;
  ago: string;
}

interface Props {
  farmId: string;
  latitude: number | null;
  longitude: number | null;
  soilType: string;
  currentCrop: string;
  irrigationMethod: string | null;
  weather: WeatherData | null;
}

const sevColor: Record<Severity, string> = {
  low: 'border-l-risk-low bg-risk-low/5',
  medium: 'border-l-risk-medium bg-risk-medium/5',
  high: 'border-l-risk-high bg-risk-high/5',
  critical: 'border-l-risk-critical bg-risk-critical/5',
};
const sevBadge: Record<Severity, string> = {
  low: 'bg-risk-low/15 text-risk-low',
  medium: 'bg-risk-medium/15 text-risk-medium',
  high: 'bg-risk-high/15 text-risk-high',
  critical: 'bg-risk-critical/15 text-risk-critical',
};
const catIcon = {
  rainfall: CloudRain,
  drought: Sun,
  nutrients: Leaf,
  irrigation: Droplets,
  fertilizer: Sprout,
};

async function fetchMeteo(lat: number, lng: number) {
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&daily=precipitation_sum,temperature_2m_max,et0_fao_evapotranspiration&forecast_days=7&past_days=14&timezone=auto`;
    const r = await fetch(url);
    if (!r.ok) return null;
    return await r.json();
  } catch { return null; }
}

async function fetchSoil(lat: number, lng: number) {
  try {
    const url = `https://rest.isric.org/soilgrids/v2.0/properties/query?lon=${lng}&lat=${lat}&property=nitrogen&property=cec&property=phh2o&property=soc&depth=0-30cm&value=mean`;
    const r = await fetch(url);
    if (!r.ok) return null;
    return await r.json();
  } catch { return null; }
}

export default function RealTimeAlerts({ farmId, latitude, longitude, soilType, currentCrop, irrigationMethod, weather }: Props) {
  const [alerts, setAlerts] = useState<RTAlert[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);

  useEffect(() => {
    let cancel = false;
    const run = async () => {
      setLoading(true);
      const out: RTAlert[] = [];
      const now = Date.now();
      const ago = (mins: number) => mins < 60 ? `${mins} min ago` : `${Math.floor(mins / 60)} hr ago`;

      const lat = latitude, lng = longitude;
      const [meteo, soil, irrigationRes, fertRes] = await Promise.all([
        lat && lng ? fetchMeteo(Number(lat), Number(lng)) : Promise.resolve(null),
        lat && lng ? fetchSoil(Number(lat), Number(lng)) : Promise.resolve(null),
        supabase.from('irrigation_logs').select('*').eq('farm_id', farmId).order('irrigation_date', { ascending: false }).limit(1),
        supabase.from('fertilizer_applications').select('*').eq('farm_id', farmId).order('application_date', { ascending: false }).limit(1),
      ]);

      // ---- Rainfall (meteo first, fallback to weather widget forecast) ----
      let next72Mm = 0, peakDayMm = 0, peakDay = '', past14Mm = 0, dryStreak = 0, etoSum7 = 0, hotDays = 0;
      if (meteo?.daily) {
        const d = meteo.daily;
        const today = new Date().toISOString().slice(0, 10);
        const idx = Math.max(0, (d.time as string[]).findIndex((t: string) => t === today));
        const past = (d.precipitation_sum as number[]).slice(0, idx);
        const future = (d.precipitation_sum as number[]).slice(idx, idx + 7);
        const futureDates = (d.time as string[]).slice(idx, idx + 7);
        next72Mm = Math.round(future.slice(0, 3).reduce((a, b) => a + (b || 0), 0));
        const peakIdx = future.reduce((p, v, i, a) => (v || 0) > (a[p] || 0) ? i : p, 0);
        peakDayMm = Math.round(future[peakIdx] || 0);
        peakDay = futureDates[peakIdx] || '';
        past14Mm = Math.round(past.slice(-14).reduce((a, b) => a + (b || 0), 0));
        // dry streak: consecutive past+future days <2mm
        const series = [...past.slice(-14), ...future];
        for (let i = series.length - 1; i >= 0; i--) {
          if ((series[i] || 0) < 2) dryStreak++; else break;
        }
        etoSum7 = Math.round((d.et0_fao_evapotranspiration as number[]).slice(idx, idx + 7).reduce((a, b) => a + (b || 0), 0));
        hotDays = (d.temperature_2m_max as number[]).slice(idx, idx + 7).filter((v: number) => v >= 38).length;
      } else if (weather?.forecast) {
        const high = weather.forecast.filter(f => f.rain >= 70).length;
        if (high >= 2) {
          out.push({ id: 'rain1', category: 'rainfall', severity: 'high', title: 'Heavy Rain Expected', message: `${high} day(s) with >70% rain probability in the forecast. Secure crops and delay fertilizer.`, ago: 'Just now' });
        }
      }

      if (peakDayMm >= 50 || next72Mm >= 60) {
        out.push({ id: 'rain-c', category: 'rainfall', severity: 'critical', title: 'Severe Rainfall Warning', message: `${peakDayMm}mm peak (${peakDay}), ${next72Mm}mm in next 72h. Risk of waterlogging, soil erosion, and crop damage.`, ago: ago(2) });
      } else if (peakDayMm >= 25 || next72Mm >= 30) {
        out.push({ id: 'rain-h', category: 'rainfall', severity: 'high', title: 'Heavy Rainfall Alert', message: `${peakDayMm}mm expected on ${peakDay}. Postpone fertilizer application and ensure drainage.`, ago: ago(5) });
      } else if (peakDayMm >= 10) {
        out.push({ id: 'rain-m', category: 'rainfall', severity: 'medium', title: 'Moderate Rain Forecast', message: `${peakDayMm}mm on ${peakDay}. Skip planned irrigation to save water.`, ago: ago(10) });
      }

      // ---- Drought ----
      if (meteo?.daily) {
        const water = past14Mm; // mm of rain in last 14d
        if (water < 5 && dryStreak >= 10) {
          out.push({ id: 'dr-c', category: 'drought', severity: 'critical', title: 'Severe Drought Risk', message: `Only ${water}mm rain in past 14 days, dry streak of ${dryStreak} days, ET₀ ${etoSum7}mm/week. Crop stress imminent.`, ago: ago(3) });
        } else if (water < 15 && (dryStreak >= 7 || hotDays >= 3)) {
          out.push({ id: 'dr-h', category: 'drought', severity: 'high', title: 'Drought Conditions Building', message: `${water}mm in 14d, ${hotDays} days ≥38°C ahead. Increase irrigation frequency.`, ago: ago(8) });
        } else if (water < 30 && etoSum7 > 35) {
          out.push({ id: 'dr-m', category: 'drought', severity: 'medium', title: 'High Evapotranspiration', message: `ET₀ ${etoSum7}mm/week vs ${water}mm rain. Monitor soil moisture closely.`, ago: ago(15) });
        }
      }

      // ---- Soil Nutrients ----
      if (soil?.properties?.layers) {
        const get = (n: string) => {
          const l = soil.properties.layers.find((x: any) => x.name === n);
          const m = l?.depths?.[0]?.values?.mean;
          const f = l?.unit_measure?.d_factor ?? 1;
          return typeof m === 'number' ? m / f : null;
        };
        const N = get('nitrogen'), cec = get('cec'), ph = get('phh2o'), soc = get('soc');
        if (N != null && N < 1.0) {
          out.push({ id: 'n-h', category: 'nutrients', severity: N < 0.6 ? 'high' : 'medium', title: 'Low Nitrogen Detected', message: `Satellite soil nitrogen at ${N.toFixed(2)} g/kg (optimal >1.5). Apply Urea or organic compost for ${currentCrop}.`, ago: ago(20) });
        }
        if (cec != null && cec < 100) {
          out.push({ id: 'cec', category: 'nutrients', severity: 'medium', title: 'Low Nutrient Holding Capacity', message: `CEC ${Math.round(cec)} mmol/kg — soil leaches nutrients fast. Use split fertilizer doses.`, ago: ago(25) });
        }
        if (ph != null && (ph < 5.5 || ph > 8.0)) {
          out.push({ id: 'ph', category: 'nutrients', severity: 'medium', title: ph < 5.5 ? 'Acidic Soil pH' : 'Alkaline Soil pH', message: `pH ${ph.toFixed(1)} limits nutrient availability for ${currentCrop}. ${ph < 5.5 ? 'Apply lime.' : 'Apply gypsum or sulfur.'}`, ago: ago(30) });
        }
        if (soc != null && soc < 8) {
          out.push({ id: 'soc', category: 'nutrients', severity: 'low', title: 'Low Organic Carbon', message: `SOC ${soc.toFixed(1)} g/kg — add compost / FYM to rebuild soil health.`, ago: ago(40) });
        }
      } else if (['Red Soil', 'Sandy', 'Laterite'].includes(soilType)) {
        out.push({ id: 'n-fb', category: 'nutrients', severity: 'medium', title: 'Likely Nutrient Deficiency', message: `${soilType} typically low in N & K. Schedule a soil test and supplement nutrients for ${currentCrop}.`, ago: ago(30) });
      }

      // ---- Irrigation scheduling ----
      const lastIrr = irrigationRes.data?.[0];
      const crop = cropDatabase.find(c => c.name.toLowerCase() === currentCrop.toLowerCase());
      const waterNeed = crop?.waterNeed || 'Medium';
      const cycleDays = waterNeed === 'High' ? 3 : waterNeed === 'Low' ? 10 : 6;
      const daysSince = lastIrr ? Math.floor((now - new Date(lastIrr.irrigation_date).getTime()) / 86400000) : 999;
      const rainSoon = next72Mm >= 15 || (weather?.forecast?.slice(0, 3).some(f => f.rain >= 70) ?? false);

      if (rainSoon && daysSince < cycleDays + 2) {
        out.push({ id: 'ir-skip', category: 'irrigation', severity: 'low', title: 'Skip Irrigation Today', message: `${next72Mm || 'Significant'}mm rain expected within 72h. Save water — postpone scheduled irrigation.`, ago: ago(5) });
      } else if (daysSince >= cycleDays) {
        const sev: Severity = daysSince >= cycleDays * 2 ? 'high' : 'medium';
        out.push({ id: 'ir-due', category: 'irrigation', severity: sev, title: 'Irrigation Due', message: `Last irrigation ${lastIrr ? daysSince + ' days ago' : 'not logged'}. ${currentCrop} (${waterNeed} water need) requires watering ~every ${cycleDays} days. Method: ${irrigationMethod || 'flood'}.`, ago: ago(12) });
      } else if (!lastIrr) {
        out.push({ id: 'ir-log', category: 'irrigation', severity: 'low', title: 'No Irrigation Logged', message: `Log your watering events to enable smart irrigation scheduling.`, ago: 'Just now' });
      }

      // ---- Fertilizer ----
      const lastFert = fertRes.data?.[0];
      const fertDays = lastFert ? Math.floor((now - new Date(lastFert.application_date).getTime()) / 86400000) : 999;

      if (peakDayMm >= 25 || next72Mm >= 30) {
        out.push({ id: 'fz-rain', category: 'fertilizer', severity: 'critical', title: '⚠ Do Not Apply Fertilizer', message: `Heavy rain (${peakDayMm}mm) coming. Application now will cause nutrient leaching, runoff loss, and wasted expense. Wait until 48h after rain.`, ago: ago(2) });
      } else if (peakDayMm >= 10 || next72Mm >= 15) {
        out.push({ id: 'fz-cau', category: 'fertilizer', severity: 'medium', title: 'Delay Fertilizer 24-48h', message: `Moderate rain (${peakDayMm}mm) forecast. Use split-dose or wait until rain passes to maximize uptake.`, ago: ago(8) });
      } else if (fertDays > 30 && peakDayMm < 10) {
        out.push({ id: 'fz-ok', category: 'fertilizer', severity: 'low', title: 'Good Window for Fertilizer', message: `${fertDays} days since last application & dry forecast. Safe window to apply ${currentCrop} top-dressing.`, ago: ago(15) });
      }

      if (!cancel) {
        // sort by severity
        const order: Severity[] = ['critical', 'high', 'medium', 'low'];
        out.sort((a, b) => order.indexOf(a.severity) - order.indexOf(b.severity));
        setAlerts(out);
        setUpdatedAt(new Date());
        setLoading(false);
      }
    };
    run();
    const id = setInterval(run, 5 * 60 * 1000); // refresh every 5 min
    return () => { cancel = true; clearInterval(id); };
  }, [farmId, latitude, longitude, soilType, currentCrop, irrigationMethod, weather]);

  return (
    <div className="rounded-xl border border-border gradient-card shadow-card p-5">
      <div className="flex items-center gap-2 mb-4 flex-wrap">
        <Bell className="w-5 h-5 text-warning" />
        <h3 className="font-display font-semibold text-foreground">Real-Time Alerts</h3>
        <span className="ml-auto text-xs text-muted-foreground">
          {updatedAt ? `Updated ${updatedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : ''}
        </span>
        <span className="text-xs bg-destructive/15 text-destructive px-2 py-0.5 rounded-full font-medium">
          {alerts.length} active
        </span>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-8"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
      ) : alerts.length === 0 ? (
        <div className="text-center py-6 text-sm text-muted-foreground">
          <AlertTriangle className="w-8 h-8 mx-auto mb-2 opacity-30" />
          No active alerts. Conditions look favorable.
        </div>
      ) : (
        <div className="space-y-3">
          {alerts.map((a, i) => {
            const Icon = catIcon[a.category];
            return (
              <motion.div
                key={a.id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.05 }}
                className={`border-l-4 rounded-lg p-4 ${sevColor[a.severity]}`}
              >
                <div className="flex items-start gap-3">
                  <Icon className="w-5 h-5 mt-0.5 text-muted-foreground shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-display font-semibold text-sm text-foreground">{a.title}</span>
                      <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${sevBadge[a.severity]}`}>{a.severity}</span>
                      <span className="text-xs text-muted-foreground capitalize ml-auto">{a.category}</span>
                    </div>
                    <p className="text-sm text-muted-foreground mt-1">{a.message}</p>
                    <p className="text-xs text-muted-foreground/60 mt-2">{a.ago}</p>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
