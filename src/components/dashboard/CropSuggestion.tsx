import { useState, useEffect } from 'react';
import { Sprout, Loader2, RefreshCw, Droplets, TrendingUp, Clock, Shield } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/contexts/LanguageContext';

interface Crop {
  name: string;
  score: number;
  waterNeed: 'Low' | 'Medium' | 'High';
  marketDemand: 'Low' | 'Medium' | 'High';
  profitEstimate: string;
  growthDays: number;
  climateResilience: number;
  reason: string;
}

interface Props {
  farmDetails: {
    soil_type: string;
    location: string;
    current_crop: string;
    farm_size: number;
  };
  weatherData?: {
    alerts: Array<{ type: string; message: string }>;
    current: { temp: number; humidity: number };
  } | null;
}

export default function CropSuggestion({ farmDetails, weatherData }: Props) {
  const [crops, setCrops] = useState<Crop[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { t, language } = useLanguage();

  const fetchRecommendations = async () => {
    setLoading(true);
    setError(null);

    try {
      const { data, error: fnError } = await supabase.functions.invoke('crop-recommend', {
        body: {
          soilType: farmDetails.soil_type,
          location: farmDetails.location,
          currentCrop: farmDetails.current_crop,
          farmSize: farmDetails.farm_size,
          language,
        },
      });

      if (fnError) throw new Error(fnError.message);
      if (data.error) throw new Error(data.error);

      setCrops(data.crops || []);
    } catch (err: any) {
      console.error('Crop recommendation error:', err);
      setError(err.message || 'Failed to get recommendations');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRecommendations();
  }, [farmDetails.soil_type, farmDetails.location, language]);

  const waterColors: Record<string, string> = {
    Low: 'text-success',
    Medium: 'text-warning',
    High: 'text-info',
  };

  const demandColors: Record<string, string> = {
    Low: 'text-muted-foreground',
    Medium: 'text-warning',
    High: 'text-success',
  };

  return (
    <div className="rounded-xl border border-border gradient-card shadow-card p-5">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Sprout className="w-5 h-5 text-primary" />
          <h3 className="font-display font-semibold text-foreground">{t('aiCropSuggestions')}</h3>
        </div>
        <Button variant="ghost" size="sm" onClick={fetchRecommendations} disabled={loading}>
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </Button>
      </div>

      {weatherData?.alerts && weatherData.alerts.length > 0 && (
        <p className="text-xs text-muted-foreground mb-3">
          {t('basedOnConditions')}
        </p>
      )}

      {loading && crops.length === 0 ? (
        <div className="flex items-center justify-center py-8">
          <Loader2 className="w-6 h-6 animate-spin text-primary" />
        </div>
      ) : error ? (
        <div className="text-sm text-destructive text-center py-4">{error}</div>
      ) : crops.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-4">{t('noRecommendationsAvailable')}</p>
      ) : (
        <div className="space-y-3">
          {crops.slice(0, 4).map((crop, i) => (
            <div key={i} className="p-3 rounded-lg bg-accent/30 hover:bg-accent/50 transition-colors">
              <div className="flex items-center justify-between mb-2">
                <span className="font-medium text-foreground">{crop.name}</span>
                <span className="text-xs font-bold text-primary bg-primary/10 px-2 py-0.5 rounded-full">
                  {crop.score}%
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs mb-2">
                <div className="flex items-center gap-1">
                  <Droplets className={`w-3 h-3 ${waterColors[crop.waterNeed]}`} />
                  <span className="text-muted-foreground">{t('water')}: {crop.waterNeed}</span>
                </div>
                <div className="flex items-center gap-1">
                  <TrendingUp className={`w-3 h-3 ${demandColors[crop.marketDemand]}`} />
                  <span className="text-muted-foreground">{t('demand')}: {crop.marketDemand}</span>
                </div>
                <div className="flex items-center gap-1">
                  <Clock className="w-3 h-3 text-muted-foreground" />
                  <span className="text-muted-foreground">{crop.growthDays} {t('daysUnit')}</span>
                </div>
                <div className="flex items-center gap-1">
                  <Shield className="w-3 h-3 text-success" />
                  <span className="text-muted-foreground">{t('resilience')}: {crop.climateResilience}%</span>
                </div>
              </div>
              <p className="text-xs text-muted-foreground">{crop.reason}</p>
              <p className="text-xs font-medium text-success mt-1">{t('estProfit')}: {crop.profitEstimate}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
