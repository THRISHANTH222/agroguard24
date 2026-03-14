import { Droplets, TrendingUp, TrendingDown, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';

interface Props {
  irrigationMethod: string;
  soilType: string;
  currentCrop: string;
  farmSize: number;
}

const IRRIGATION_DATA: Record<string, { efficiency: number; wastage: number; color: string }> = {
  drip: { efficiency: 95, wastage: 5, color: 'text-success' },
  sprinkler: { efficiency: 80, wastage: 20, color: 'text-info' },
  center_pivot: { efficiency: 85, wastage: 15, color: 'text-info' },
  furrow: { efficiency: 60, wastage: 40, color: 'text-warning' },
  flood: { efficiency: 45, wastage: 55, color: 'text-destructive' },
  rainfed: { efficiency: 70, wastage: 30, color: 'text-muted-foreground' },
};

function getRecommendation(method: string, soilType: string, crop: string, t: (key: any) => string): string {
  const soil = soilType.toLowerCase();
  const cropLower = crop.toLowerCase();

  if (method === 'flood') {
    if (cropLower === 'rice' || cropLower === 'paddy') {
      return 'Flood irrigation is acceptable for rice/paddy, but consider Alternate Wetting and Drying (AWD) to save 20-30% water.';
    }
    return 'Switch to drip or sprinkler irrigation to save up to 50% water. Flood irrigation wastes significant water through runoff and evaporation.';
  }
  if (method === 'furrow') {
    if (soil.includes('clay') || soil.includes('black')) {
      return 'Furrow works reasonably on clay/black soil due to low percolation. Consider surge irrigation to improve efficiency by 10-15%.';
    }
    return 'Furrow irrigation on ' + soilType + ' soil causes high seepage losses. Consider upgrading to drip irrigation for row crops.';
  }
  if (method === 'sprinkler') {
    if (soil.includes('sandy')) {
      return 'Good choice for sandy soil! Sprinklers distribute water evenly. Consider scheduling irrigation during early morning to reduce evaporation losses.';
    }
    return 'Sprinkler irrigation provides good coverage. Ensure nozzles are properly maintained for optimal droplet size.';
  }
  if (method === 'drip') {
    return 'Excellent choice! Drip irrigation provides the highest water efficiency. Ensure emitters are cleaned regularly and fertigation is used for maximum benefit.';
  }
  if (method === 'center_pivot') {
    return 'Center pivot is efficient for large farms. Consider adding LEPA (Low Energy Precision Application) nozzles to further reduce evaporation.';
  }
  if (method === 'rainfed') {
    return 'Rainfed farming relies on rainfall patterns. Consider rainwater harvesting, mulching, and drought-resistant crop varieties to improve water retention.';
  }
  return 'Select an irrigation method to get personalized water efficiency recommendations.';
}

export default function WaterEfficiencyReview({ irrigationMethod, soilType, currentCrop, farmSize }: Props) {
  const { t } = useLanguage();
  const method = irrigationMethod || 'flood';
  const data = IRRIGATION_DATA[method] || IRRIGATION_DATA.flood;
  const recommendation = getRecommendation(method, soilType, currentCrop, t);

  const irrigMethodLabels: Record<string, string> = {
    flood: t('irrigFlood'), drip: t('irrigDrip'), sprinkler: t('irrigSprinkler'),
    furrow: t('irrigFurrow'), rainfed: t('irrigRainfed'), center_pivot: t('irrigCenterPivot'),
  };

  const StatusIcon = data.efficiency >= 80 ? CheckCircle2 : data.efficiency >= 60 ? TrendingUp : AlertTriangle;

  return (
    <div className="rounded-xl border border-border gradient-card shadow-card p-5">
      <div className="flex items-center gap-2 mb-4">
        <Droplets className="w-5 h-5 text-info" />
        <h3 className="font-display font-semibold text-foreground">{t('waterEfficiencyReview')}</h3>
      </div>

      <div className="flex items-center gap-3 mb-4 p-3 rounded-lg bg-accent/50">
        <StatusIcon className={`w-6 h-6 ${data.color}`} />
        <div className="flex-1">
          <p className="text-sm font-medium text-foreground">{irrigMethodLabels[method]}</p>
          <div className="flex items-center gap-4 mt-1">
            <span className="text-xs text-muted-foreground">{t('efficiencyScore')}: <span className={`font-bold ${data.color}`}>{data.efficiency}%</span></span>
            <span className="text-xs text-muted-foreground">{t('waterWastage')}: <span className="font-bold text-destructive">{data.wastage}%</span></span>
          </div>
        </div>
      </div>

      <div className="mb-3">
        <div className="flex justify-between text-xs mb-1">
          <span className="text-muted-foreground">{t('waterEfficiency')}</span>
          <span className={`font-medium ${data.color}`}>{data.efficiency}%</span>
        </div>
        <div className="h-2.5 rounded-full bg-muted">
          <div
            className={`h-2.5 rounded-full transition-all ${data.efficiency >= 80 ? 'bg-success' : data.efficiency >= 60 ? 'bg-warning' : 'bg-destructive'}`}
            style={{ width: `${data.efficiency}%` }}
          />
        </div>
      </div>

      <div className="p-3 rounded-lg bg-primary/5 border border-primary/10">
        <p className="text-xs font-medium text-primary mb-1">{t('recommendation')}</p>
        <p className="text-xs text-muted-foreground leading-relaxed">{recommendation}</p>
      </div>
    </div>
  );
}
