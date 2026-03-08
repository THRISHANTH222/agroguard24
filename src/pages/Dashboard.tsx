import { useEffect, useState } from 'react';
import { Droplets, Leaf, Shield, TrendingUp, Activity, AlertTriangle, Loader2 } from 'lucide-react';
import MetricCard from '@/components/dashboard/MetricCard';
import RiskAlertCard from '@/components/dashboard/RiskAlertCard';
import WeatherWidget from '@/components/dashboard/WeatherWidget';
import SensorCharts from '@/components/dashboard/SensorCharts';
import { mockRisks, mockSensorData } from '@/data/mockData';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useNavigate } from 'react-router-dom';

interface FarmRow {
  id: string;
  name: string;
  location: string;
  farm_size: number;
  soil_type: string;
  current_crop: string;
  crop_history: string[] | null;
}

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [farm, setFarm] = useState<FarmRow | null>(null);
  const [loading, setLoading] = useState(true);
  const { nutrients } = mockSensorData;

  useEffect(() => {
    if (!user) return;

    const loadFarm = async () => {
      try {
        const { data, error } = await supabase
          .from('farms')
          .select('*')
          .eq('user_id', user.id)
          .order('updated_at', { ascending: false })
          .limit(1);

        if (error) throw error;

        if (!data || data.length === 0) {
          navigate('/', { replace: true });
          return;
        }

        setFarm(data[0] as FarmRow);
      } catch {
        navigate('/', { replace: true });
      } finally {
        setLoading(false);
      }
    };

    loadFarm();
  }, [user, navigate]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!farm) return null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-display font-bold text-foreground">Farm Dashboard</h1>
        <p className="text-sm text-muted-foreground mt-1">
          {farm.name} · {farm.location} · {farm.farm_size} acres · {farm.current_crop}
        </p>
      </div>

      <div className="rounded-xl border border-border gradient-card shadow-card p-5">
        <div className="flex items-center gap-2 mb-3">
          <Leaf className="w-5 h-5 text-primary" />
          <h3 className="font-display font-semibold text-foreground">Your Farm Details</h3>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
          <div>
            <span className="text-muted-foreground">Location</span>
            <p className="font-medium text-foreground">{farm.location}</p>
          </div>
          <div>
            <span className="text-muted-foreground">Farm Size</span>
            <p className="font-medium text-foreground">{farm.farm_size} acres</p>
          </div>
          <div>
            <span className="text-muted-foreground">Soil Type</span>
            <p className="font-medium text-foreground">{farm.soil_type}</p>
          </div>
          <div>
            <span className="text-muted-foreground">Crop History</span>
            <p className="font-medium text-foreground">{farm.crop_history?.join(', ') || '—'}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard icon={Activity} label="Crop Health Score" value="78/100" variant="success" trend="up" trendValue="4%" />
        <MetricCard icon={Shield} label="Climate Risk Score" value="Medium" variant="warning" subtext="3 active risks detected" />
        <MetricCard icon={Droplets} label="Water Efficiency" value="94%" variant="info" trend="up" trendValue="12%" />
        <MetricCard icon={TrendingUp} label="Yield Forecast" value="+18%" variant="success" subtext="vs last season" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 space-y-5">
          <SensorCharts />
        </div>
        <div className="space-y-5">
          <WeatherWidget />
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

      <div className="rounded-xl border border-border gradient-card shadow-card p-5">
        <div className="flex items-center gap-2 mb-4">
          <AlertTriangle className="w-5 h-5 text-warning" />
          <h3 className="font-display font-semibold text-foreground">Active Risk Alerts</h3>
          <span className="ml-auto text-xs bg-destructive/15 text-destructive px-2 py-0.5 rounded-full font-medium">
            {mockRisks.length} active
          </span>
        </div>
        <div className="space-y-3">
          {mockRisks.map((alert, i) => (
            <RiskAlertCard key={alert.id} alert={alert} index={i} />
          ))}
        </div>
      </div>
    </div>
  );
}
