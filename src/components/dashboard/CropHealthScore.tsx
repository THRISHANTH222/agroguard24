import { useMemo } from 'react';
import { cropDatabase } from '@/data/cropDatabase';
import type { WeatherData } from './WeatherWidget';

interface Args {
  soilType: string;
  currentCrop: string;
  location: string;
  farmSize: number;
  irrigationMethod: string | null;
  latitude: number | null;
  weather: WeatherData | null;
}

export interface CropHealthResult {
  score: number; // 0-100
  label: 'Excellent' | 'Good' | 'Fair' | 'Poor';
  variant: 'success' | 'info' | 'warning' | 'danger';
  trend: 'up' | 'down' | 'neutral';
  trendValue: string;
  factors: { name: string; impact: number; note: string }[];
}

function findCrop(name: string) {
  const n = name.toLowerCase();
  return cropDatabase.find(c => c.name.toLowerCase().includes(n) || n.includes(c.name.split(' ')[0].toLowerCase()));
}

export function computeCropHealth({ soilType, currentCrop, location, irrigationMethod, latitude, weather }: Args): CropHealthResult {
  const factors: CropHealthResult['factors'] = [];
  let score = 70; // baseline

  const crop = findCrop(currentCrop);

  // Soil suitability (max ±15)
  if (crop) {
    const soilMatch = crop.soilTypes.some(s => s.toLowerCase().includes(soilType.toLowerCase()) || soilType.toLowerCase().includes(s.toLowerCase()));
    const impact = soilMatch ? 12 : -10;
    score += impact;
    factors.push({ name: 'Soil Match', impact, note: soilMatch ? `${soilType} suits ${crop.name}` : `${soilType} not ideal for ${crop.name}` });
  } else {
    factors.push({ name: 'Soil Match', impact: 0, note: 'Crop data unavailable' });
  }

  // Region suitability (max ±8)
  if (crop) {
    const regionMatch = crop.regions.some(r => location.toLowerCase().includes(r.toLowerCase()));
    const impact = regionMatch ? 8 : -4;
    score += impact;
    factors.push({ name: 'Region Fit', impact, note: regionMatch ? `${location} is a known ${crop.name} region` : `${location} outside typical zone` });
  }

  // Irrigation vs water need (max ±10)
  if (crop) {
    const eff: Record<string, number> = { drip: 95, sprinkler: 80, center_pivot: 85, furrow: 60, flood: 45, rainfed: 55 };
    const e = eff[irrigationMethod || 'flood'] ?? 50;
    let impact = 0;
    if (crop.waterNeed === 'High') impact = e >= 80 ? 10 : e >= 60 ? 2 : -10;
    else if (crop.waterNeed === 'Medium') impact = e >= 60 ? 8 : -4;
    else impact = e >= 45 ? 6 : 0;
    score += impact;
    factors.push({ name: 'Water Supply', impact, note: `${crop.waterNeed} need vs ${irrigationMethod || 'flood'} (${e}% eff.)` });
  }

  // Weather conditions (max ±10)
  if (weather) {
    let impact = 0;
    const notes: string[] = [];
    if (weather.temperature > 38) { impact -= 8; notes.push(`heat ${weather.temperature}°C`); }
    else if (weather.temperature < 10) { impact -= 6; notes.push(`cold ${weather.temperature}°C`); }
    else { impact += 4; notes.push(`temp ${weather.temperature}°C OK`); }
    if (weather.humidity > 85) { impact -= 3; notes.push('high humidity (disease risk)'); }
    else if (weather.humidity < 25) { impact -= 3; notes.push('low humidity (stress)'); }
    else { impact += 2; }
    score += impact;
    factors.push({ name: 'Weather', impact, note: notes.join(', ') });
  }

  // Tropical bonus for tropical-adapted crops
  if (latitude !== null && latitude > 8 && latitude < 25 && crop?.season === 'Kharif') {
    score += 3;
    factors.push({ name: 'Climate Zone', impact: 3, note: 'Tropical zone favors Kharif' });
  }

  score = Math.max(15, Math.min(98, Math.round(score)));

  let label: CropHealthResult['label'] = 'Fair';
  let variant: CropHealthResult['variant'] = 'warning';
  if (score >= 85) { label = 'Excellent'; variant = 'success'; }
  else if (score >= 70) { label = 'Good'; variant = 'success'; }
  else if (score >= 55) { label = 'Fair'; variant = 'warning'; }
  else { label = 'Poor'; variant = 'danger'; }

  const totalImpact = factors.reduce((s, f) => s + f.impact, 0);
  const trend: CropHealthResult['trend'] = totalImpact > 3 ? 'up' : totalImpact < -3 ? 'down' : 'neutral';
  const trendValue = `${totalImpact >= 0 ? '+' : ''}${totalImpact}`;

  return { score, label, variant, trend, trendValue, factors };
}

export function useCropHealthScore(args: Args): CropHealthResult {
  return useMemo(() => computeCropHealth(args), [args.soilType, args.currentCrop, args.location, args.irrigationMethod, args.latitude, args.weather?.temperature, args.weather?.humidity]);
}
