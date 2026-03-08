import { useMemo } from 'react';
import type { RiskAlert } from '@/data/mockData';

interface FarmInfo {
  soilType: string;
  currentCrop: string;
  location: string;
  farmSize: number;
  latitude: number | null;
  longitude: number | null;
}

export function generateRiskAlerts(farm: FarmInfo): RiskAlert[] {
  const alerts: RiskAlert[] = [];
  let id = 1;

  // Soil-based risks
  if (farm.soilType === 'Sandy' || farm.soilType === 'Red Soil') {
    alerts.push({
      id: `dr${id++}`,
      type: 'Water Stress',
      severity: 'high',
      message: `${farm.soilType} soil has low water retention. Soil moisture likely dropping below optimal for ${farm.currentCrop}.`,
      field: 'Field A',
      timestamp: '15 min ago',
    });
  }

  // Crop-specific risks
  const pestProneCrops = ['Rice', 'Cotton', 'Sugarcane', 'Groundnut'];
  if (pestProneCrops.includes(farm.currentCrop)) {
    alerts.push({
      id: `dr${id++}`,
      type: 'Pest Threat',
      severity: 'critical',
      message: `${farm.currentCrop} is susceptible to pest infestation in ${farm.location}. Monitor fields closely.`,
      field: 'Field B',
      timestamp: '30 min ago',
    });
  }

  // Nutrient deficiency based on soil
  if (['Red Soil', 'Sandy', 'Laterite'].includes(farm.soilType)) {
    alerts.push({
      id: `dr${id++}`,
      type: 'Nutrient Deficiency',
      severity: 'medium',
      message: `${farm.soilType} in ${farm.location} tends to be low in Nitrogen. Consider supplementing for ${farm.currentCrop}.`,
      field: 'Field A',
      timestamp: '1 hr ago',
    });
  }

  // Weather alert for tropical latitudes
  if (farm.latitude && farm.latitude < 25 && farm.latitude > 8) {
    alerts.push({
      id: `dr${id++}`,
      type: 'Weather Alert',
      severity: 'high',
      message: `Tropical location (${farm.location}) — monitor for sudden rainfall and adjust irrigation schedules.`,
      field: 'All Fields',
      timestamp: '2 hrs ago',
    });
  }

  // Large farm logistics
  if (farm.farmSize > 20) {
    alerts.push({
      id: `dr${id++}`,
      type: 'Water Stress',
      severity: 'medium',
      message: `Large farm (${farm.farmSize} acres) — ensure uniform irrigation coverage across all zones.`,
      field: 'All Fields',
      timestamp: '3 hrs ago',
    });
  }

  // Always at least one general alert
  if (alerts.length === 0) {
    alerts.push({
      id: `dr${id++}`,
      type: 'Weather Alert',
      severity: 'low',
      message: `No major risks detected for ${farm.currentCrop} in ${farm.location}. Continue monitoring.`,
      field: 'All Fields',
      timestamp: 'Just now',
    });
  }

  return alerts;
}

export function useGeneratedRiskAlerts(farm: FarmInfo): RiskAlert[] {
  return useMemo(() => generateRiskAlerts(farm), [farm.soilType, farm.currentCrop, farm.location, farm.farmSize, farm.latitude, farm.longitude]);
}
