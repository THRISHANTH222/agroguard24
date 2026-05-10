import { useEffect, useState, useCallback } from 'react';
import { Droplets, Leaf, Shield, TrendingUp, Activity, AlertTriangle, Loader2, ChevronDown, MapPin } from 'lucide-react';
import MetricCard from '@/components/dashboard/MetricCard';
import RiskAlertCard from '@/components/dashboard/RiskAlertCard';
import WeatherWidget, { type WeatherData } from '@/components/dashboard/WeatherWidget';
import DynamicSensorCharts from '@/components/dashboard/DynamicSensorCharts';
import FertilizerTracker from '@/components/dashboard/FertilizerTracker';
import FertilizerAdvisor from '@/components/dashboard/FertilizerAdvisor';
import FarmImageUpload from '@/components/dashboard/FarmImageUpload';
import CropSuggestion from '@/components/dashboard/CropSuggestion';
import WaterEfficiencyReview from '@/components/dashboard/WaterEfficiencyReview';
import SatelliteSoilMoisture from '@/components/dashboard/SatelliteSoilMoisture';
import SoilNutrients from '@/components/dashboard/SoilNutrients';
import RealTimeAlerts from '@/components/dashboard/RealTimeAlerts';
import { useGeneratedRiskAlerts } from '@/components/dashboard/DynamicRiskAlerts';
import { useCropHealthScore } from '@/components/dashboard/CropHealthScore';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';

interface FarmRow { id: string; name: string; location: string; farm_size: number; soil_type: string; current_crop: string; crop_history: string[] | null; latitude: number | null; longitude: number | null; irrigation_method: string | null; boundary: [number, number][] | null; }

export default function Dashboard() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [farms, setFarms] = useState<FarmRow[]>([]);
  const [selectedFarm, setSelectedFarm] = useState<FarmRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [completedAlerts, setCompletedAlerts] = useState<Set<string>>(new Set());
  const [weatherData, setWeatherData] = useState<WeatherData | null>(null);
  const handleWeatherLoaded = useCallback((data: WeatherData) => setWeatherData(data), []);

  useEffect(() => {
    if (!user) return;
    const loadFarms = async () => {
      try {
        const { data, error } = await supabase.from('farms').select('*').eq('user_id', user.id).order('updated_at', { ascending: false });
        if (error) throw error;
        if (!data || data.length === 0) { navigate('/', { replace: true }); return; }
        const farmData = data as unknown as FarmRow[];
        setFarms(farmData); setSelectedFarm(farmData[0]);
      } catch { navigate('/', { replace: true }); }
      finally { setLoading(false); }
    };
    loadFarms();
  }, [user, navigate]);

  if (loading) return <div className="flex items-center justify-center min-h-[60vh]"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;
  if (!selectedFarm) return null;



  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold text-foreground">{t('farmDashboard')}</h1>
          <p className="text-sm text-muted-foreground mt-1">{selectedFarm.location} · {selectedFarm.farm_size} {t('acres')} · {selectedFarm.current_crop}</p>
        </div>
        {farms.length > 1 && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild><Button variant="outline" className="gap-2"><Leaf className="w-4 h-4 text-primary" />{selectedFarm.name}<ChevronDown className="w-4 h-4" /></Button></DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              {farms.map((farm) => (
                <DropdownMenuItem key={farm.id} onClick={() => setSelectedFarm(farm)} className="flex items-center gap-2">
                  <Leaf className={`w-4 h-4 ${farm.id === selectedFarm.id ? 'text-primary' : 'text-muted-foreground'}`} />
                  <div className="flex-1"><p className="font-medium">{farm.name}</p><p className="text-xs text-muted-foreground">{farm.location}</p></div>
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>

      <div className="rounded-xl border border-border gradient-card shadow-card p-5">
        <div className="flex items-center gap-2 mb-3"><Leaf className="w-5 h-5 text-primary" /><h3 className="font-display font-semibold text-foreground">{selectedFarm.name}</h3></div>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 text-sm">
          <div><span className="text-muted-foreground">{t('location')}</span><p className="font-medium text-foreground">{selectedFarm.location}</p></div>
          <div><span className="text-muted-foreground">{t('farmSize')}</span><p className="font-medium text-foreground">{selectedFarm.farm_size} {t('acres')}</p></div>
          <div><span className="text-muted-foreground">{t('soilType')}</span><p className="font-medium text-foreground">{selectedFarm.soil_type}</p></div>
          <div><span className="text-muted-foreground">{t('currentCrop')}</span><p className="font-medium text-foreground">{selectedFarm.current_crop}</p></div>
          <div><span className="text-muted-foreground">{t('gps')}</span>{selectedFarm.latitude && selectedFarm.longitude ? <p className="font-medium text-foreground flex items-center gap-1"><MapPin className="w-3 h-3" />{selectedFarm.latitude.toFixed(2)}, {selectedFarm.longitude.toFixed(2)}</p> : <p className="text-muted-foreground/70">{t('notSet')}</p>}</div>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <CropHealthMetric farm={selectedFarm} weather={weatherData} t={t} />
        <MetricCard icon={Shield} label={t('climateRiskScore')} value={t('medium')} variant="warning" subtext={`3 ${t('activeRisksDetected')}`} />
        <MetricCard icon={Droplets} label={t('waterEfficiency')} value={`${({drip:95,sprinkler:80,center_pivot:85,furrow:60,flood:45,rainfed:70} as Record<string,number>)[selectedFarm.irrigation_method||'flood']||45}%`} variant={((selectedFarm.irrigation_method||'flood')==='drip'||(selectedFarm.irrigation_method||'flood')==='center_pivot'||(selectedFarm.irrigation_method||'flood')==='sprinkler')?'info':'warning'} />
        <MetricCard icon={TrendingUp} label={t('yieldForecast')} value="+18%" variant="success" subtext={t('vsLastSeason')} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 space-y-5">
          <DynamicSensorCharts soilType={selectedFarm.soil_type} currentCrop={selectedFarm.current_crop} location={selectedFarm.location} latitude={selectedFarm.latitude} longitude={selectedFarm.longitude} weatherData={weatherData} />
          <SatelliteSoilMoisture latitude={selectedFarm.latitude} longitude={selectedFarm.longitude} farmName={selectedFarm.name} soilType={selectedFarm.soil_type} boundary={selectedFarm.boundary} />
          <CropSuggestion farmDetails={{ soil_type: selectedFarm.soil_type, location: selectedFarm.location, current_crop: selectedFarm.current_crop, farm_size: selectedFarm.farm_size }} />
        </div>
        <div className="space-y-5">
          <WeatherWidget latitude={selectedFarm.latitude} longitude={selectedFarm.longitude} onWeatherLoaded={handleWeatherLoaded} />
          <WaterEfficiencyReview irrigationMethod={selectedFarm.irrigation_method || 'flood'} soilType={selectedFarm.soil_type} currentCrop={selectedFarm.current_crop} farmSize={selectedFarm.farm_size} />
          <FertilizerAdvisor farmId={selectedFarm.id} />
          <FertilizerTracker farmId={selectedFarm.id} />
          <FarmImageUpload farmId={selectedFarm.id} farmDetails={{ name: selectedFarm.name, soil_type: selectedFarm.soil_type, current_crop: selectedFarm.current_crop }} />
          <SoilNutrients latitude={selectedFarm.latitude} longitude={selectedFarm.longitude} soilType={selectedFarm.soil_type} />
        </div>
      </div>

      <RealTimeAlerts
        farmId={selectedFarm.id}
        latitude={selectedFarm.latitude}
        longitude={selectedFarm.longitude}
        soilType={selectedFarm.soil_type}
        currentCrop={selectedFarm.current_crop}
        irrigationMethod={selectedFarm.irrigation_method}
        weather={weatherData}
      />

      <RiskAlertsSection selectedFarm={selectedFarm} completedAlerts={completedAlerts} onToggleComplete={(id) => setCompletedAlerts(prev => { const next = new Set(prev); next.has(id) ? next.delete(id) : next.add(id); return next; })} t={t} />
    </div>
  );
}

function RiskAlertsSection({ selectedFarm, completedAlerts, onToggleComplete, t }: { selectedFarm: FarmRow; completedAlerts: Set<string>; onToggleComplete: (id: string) => void; t: (key: any) => string }) {
  const risks = useGeneratedRiskAlerts({ soilType: selectedFarm.soil_type, currentCrop: selectedFarm.current_crop, location: selectedFarm.location, farmSize: selectedFarm.farm_size, latitude: selectedFarm.latitude, longitude: selectedFarm.longitude });
  const activeCount = risks.filter(r => !completedAlerts.has(r.id)).length;
  return (
    <div className="rounded-xl border border-border gradient-card shadow-card p-5">
      <div className="flex items-center gap-2 mb-4">
        <AlertTriangle className="w-5 h-5 text-warning" /><h3 className="font-display font-semibold text-foreground">{t('activeRiskAlerts')}</h3>
        <span className="ml-auto text-xs bg-destructive/15 text-destructive px-2 py-0.5 rounded-full font-medium">{activeCount} {t('active')}</span>
      </div>
      <div className="space-y-3">{risks.map((alert, i) => <RiskAlertCard key={alert.id} alert={alert} index={i} completed={completedAlerts.has(alert.id)} onToggleComplete={onToggleComplete} />)}</div>
    </div>
  );
}

function CropHealthMetric({ farm, weather, t }: { farm: FarmRow; weather: WeatherData | null; t: (key: any) => string }) {
  const result = useCropHealthScore({
    soilType: farm.soil_type,
    currentCrop: farm.current_crop,
    location: farm.location,
    farmSize: farm.farm_size,
    irrigationMethod: farm.irrigation_method,
    latitude: farm.latitude,
    weather,
  });
  return (
    <TooltipProvider delayDuration={150}>
      <Tooltip>
        <TooltipTrigger asChild>
          <div className="cursor-help">
            <MetricCard
              icon={Activity}
              label={t('cropHealthScore')}
              value={`${result.score}/100`}
              variant={result.variant === 'danger' ? 'danger' : result.variant}
              trend={result.trend}
              trendValue={result.trendValue}
              subtext={`${result.label} · ${farm.current_crop}`}
            />
          </div>
        </TooltipTrigger>
        <TooltipContent side="bottom" className="max-w-xs">
          <p className="font-semibold mb-1">Score breakdown</p>
          <ul className="space-y-1 text-xs">
            {result.factors.map((f, i) => (
              <li key={i} className="flex justify-between gap-3">
                <span>{f.name}: <span className="text-muted-foreground">{f.note}</span></span>
                <span className={f.impact >= 0 ? 'text-success' : 'text-destructive'}>{f.impact >= 0 ? '+' : ''}{f.impact}</span>
              </li>
            ))}
          </ul>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

