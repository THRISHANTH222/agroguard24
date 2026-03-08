import { useEffect, useState } from 'react';
import { Droplets, Leaf, Shield, TrendingUp, Activity, AlertTriangle, Loader2, ChevronDown, MapPin } from 'lucide-react';
import MetricCard from '@/components/dashboard/MetricCard';
import RiskAlertCard from '@/components/dashboard/RiskAlertCard';
import WeatherWidget from '@/components/dashboard/WeatherWidget';
import DynamicSensorCharts from '@/components/dashboard/DynamicSensorCharts';
import FertilizerTracker from '@/components/dashboard/FertilizerTracker';
import FarmImageUpload from '@/components/dashboard/FarmImageUpload';
import CropSuggestion from '@/components/dashboard/CropSuggestion';
import { mockSensorData } from '@/data/mockData';
import { useGeneratedRiskAlerts } from '@/components/dashboard/DynamicRiskAlerts';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

interface FarmRow {
  id: string;
  name: string;
  location: string;
  farm_size: number;
  soil_type: string;
  current_crop: string;
  crop_history: string[] | null;
  latitude: number | null;
  longitude: number | null;
}

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [farms, setFarms] = useState<FarmRow[]>([]);
  const [selectedFarm, setSelectedFarm] = useState<FarmRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [completedAlerts, setCompletedAlerts] = useState<Set<string>>(new Set());
  const { nutrients } = mockSensorData;

  useEffect(() => {
    if (!user) return;

    const loadFarms = async () => {
      try {
        const { data, error } = await supabase
          .from('farms')
          .select('*')
          .eq('user_id', user.id)
          .order('updated_at', { ascending: false });

        if (error) throw error;

        if (!data || data.length === 0) {
          navigate('/', { replace: true });
          return;
        }

        const farmData = data as FarmRow[];
        setFarms(farmData);
        setSelectedFarm(farmData[0]);
      } catch {
        navigate('/', { replace: true });
      } finally {
        setLoading(false);
      }
    };

    loadFarms();
  }, [user, navigate]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!selectedFarm) return null;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold text-foreground">Farm Dashboard</h1>
          <p className="text-sm text-muted-foreground mt-1">
            {selectedFarm.location} · {selectedFarm.farm_size} acres · {selectedFarm.current_crop}
          </p>
        </div>

        {/* Farm Switcher */}
        {farms.length > 1 && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="gap-2">
                <Leaf className="w-4 h-4 text-primary" />
                {selectedFarm.name}
                <ChevronDown className="w-4 h-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              {farms.map((farm) => (
                <DropdownMenuItem
                  key={farm.id}
                  onClick={() => setSelectedFarm(farm)}
                  className="flex items-center gap-2"
                >
                  <Leaf className={`w-4 h-4 ${farm.id === selectedFarm.id ? 'text-primary' : 'text-muted-foreground'}`} />
                  <div className="flex-1">
                    <p className="font-medium">{farm.name}</p>
                    <p className="text-xs text-muted-foreground">{farm.location}</p>
                  </div>
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>

      {/* Farm Details Card */}
      <div className="rounded-xl border border-border gradient-card shadow-card p-5">
        <div className="flex items-center gap-2 mb-3">
          <Leaf className="w-5 h-5 text-primary" />
          <h3 className="font-display font-semibold text-foreground">{selectedFarm.name}</h3>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 text-sm">
          <div>
            <span className="text-muted-foreground">Location</span>
            <p className="font-medium text-foreground">{selectedFarm.location}</p>
          </div>
          <div>
            <span className="text-muted-foreground">Farm Size</span>
            <p className="font-medium text-foreground">{selectedFarm.farm_size} acres</p>
          </div>
          <div>
            <span className="text-muted-foreground">Soil Type</span>
            <p className="font-medium text-foreground">{selectedFarm.soil_type}</p>
          </div>
          <div>
            <span className="text-muted-foreground">Current Crop</span>
            <p className="font-medium text-foreground">{selectedFarm.current_crop}</p>
          </div>
          <div>
            <span className="text-muted-foreground">GPS</span>
            {selectedFarm.latitude && selectedFarm.longitude ? (
              <p className="font-medium text-foreground flex items-center gap-1">
                <MapPin className="w-3 h-3" />
                {selectedFarm.latitude.toFixed(2)}, {selectedFarm.longitude.toFixed(2)}
              </p>
            ) : (
              <p className="text-muted-foreground/70">Not set</p>
            )}
          </div>
        </div>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard icon={Activity} label="Crop Health Score" value="78/100" variant="success" trend="up" trendValue="4%" />
        <MetricCard icon={Shield} label="Climate Risk Score" value="Medium" variant="warning" subtext="3 active risks detected" />
        <MetricCard icon={Droplets} label="Water Efficiency" value="94%" variant="info" trend="up" trendValue="12%" />
        <MetricCard icon={TrendingUp} label="Yield Forecast" value="+18%" variant="success" subtext="vs last season" />
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 space-y-5">
          <DynamicSensorCharts
            soilType={selectedFarm.soil_type}
            currentCrop={selectedFarm.current_crop}
            location={selectedFarm.location}
            latitude={selectedFarm.latitude}
            longitude={selectedFarm.longitude}
          />
          
          {/* Crop Suggestions based on weather + farm */}
          <CropSuggestion
            farmDetails={{
              soil_type: selectedFarm.soil_type,
              location: selectedFarm.location,
              current_crop: selectedFarm.current_crop,
              farm_size: selectedFarm.farm_size,
            }}
          />
        </div>
        <div className="space-y-5">
          {/* Live Weather */}
          <WeatherWidget
            latitude={selectedFarm.latitude}
            longitude={selectedFarm.longitude}
          />
          
          {/* Fertilizer Tracking */}
          <FertilizerTracker farmId={selectedFarm.id} />
          
          {/* Farm Image Upload */}
          <FarmImageUpload
            farmId={selectedFarm.id}
            farmDetails={{
              name: selectedFarm.name,
              soil_type: selectedFarm.soil_type,
              current_crop: selectedFarm.current_crop,
            }}
          />
          
          {/* Soil Nutrients */}
          <div className="rounded-xl border border-border gradient-card shadow-card p-5">
            <h3 className="font-display font-semibold text-foreground mb-2">Soil Nutrients (NPK)</h3>
            <div className="space-y-3">
              {[
                { label: 'Nitrogen (N)', value: nutrients.nitrogen, color: 'bg-primary' },
                { label: 'Phosphorus (P)', value: nutrients.phosphorus, color: 'bg-info' },
                { label: 'Potassium (K)', value: nutrients.potassium, color: 'bg-secondary' },
              ].map((n) => (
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
            </div>
          </div>
        </div>
      </div>

      {/* Risk Alerts */}
      <RiskAlertsSection
        selectedFarm={selectedFarm}
        completedAlerts={completedAlerts}
        onToggleComplete={(id) => setCompletedAlerts(prev => {
          const next = new Set(prev);
          next.has(id) ? next.delete(id) : next.add(id);
          return next;
        })}
      />
    </div>
  );
}

function RiskAlertsSection({ selectedFarm, completedAlerts, onToggleComplete }: {
  selectedFarm: FarmRow;
  completedAlerts: Set<string>;
  onToggleComplete: (id: string) => void;
}) {
  const risks = useGeneratedRiskAlerts({
    soilType: selectedFarm.soil_type,
    currentCrop: selectedFarm.current_crop,
    location: selectedFarm.location,
    farmSize: selectedFarm.farm_size,
    latitude: selectedFarm.latitude,
    longitude: selectedFarm.longitude,
  });

  const activeCount = risks.filter(r => !completedAlerts.has(r.id)).length;

  return (
    <div className="rounded-xl border border-border gradient-card shadow-card p-5">
      <div className="flex items-center gap-2 mb-4">
        <AlertTriangle className="w-5 h-5 text-warning" />
        <h3 className="font-display font-semibold text-foreground">Active Risk Alerts</h3>
        <span className="ml-auto text-xs bg-destructive/15 text-destructive px-2 py-0.5 rounded-full font-medium">
          {activeCount} active
        </span>
      </div>
      <div className="space-y-3">
        {risks.map((alert, i) => (
          <RiskAlertCard
            key={alert.id}
            alert={alert}
            index={i}
            completed={completedAlerts.has(alert.id)}
            onToggleComplete={onToggleComplete}
          />
        ))}
      </div>
    </div>
  );
}
