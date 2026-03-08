import { Droplets, Leaf, Shield, TrendingUp, Activity, AlertTriangle } from 'lucide-react';
import MetricCard from '@/components/dashboard/MetricCard';
import RiskAlertCard from '@/components/dashboard/RiskAlertCard';
import WeatherWidget from '@/components/dashboard/WeatherWidget';
import SensorCharts from '@/components/dashboard/SensorCharts';
import { mockRisks, mockFarm, mockSensorData } from '@/data/mockData';

export default function Dashboard() {
  const { nutrients } = mockSensorData;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-display font-bold text-foreground">Farm Dashboard</h1>
        <p className="text-sm text-muted-foreground mt-1">
          {mockFarm.name} · {mockFarm.location} · {mockFarm.farmSize} acres · {mockFarm.currentCrop}
        </p>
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
