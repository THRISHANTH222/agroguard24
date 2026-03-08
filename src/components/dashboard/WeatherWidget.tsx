import { useState, useEffect } from 'react';
import { Thermometer, Droplets, Wind, Sun, AlertTriangle, Loader2, RefreshCw } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';

interface WeatherData {
  current: {
    temp: number;
    feelsLike: number;
    humidity: number;
    windSpeed: number;
    condition: string;
    description: string;
  };
  forecast: Array<{
    day: string;
    high: number;
    low: number;
    rain: number;
    condition: string;
    description: string;
  }>;
  alerts: Array<{
    type: string;
    severity: string;
    message: string;
  }>;
}

interface Props {
  latitude: number | null;
  longitude: number | null;
}

export default function WeatherWidget({ latitude, longitude }: Props) {
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchWeather = async () => {
    if (!latitude || !longitude) return;
    
    setLoading(true);
    setError(null);
    
    try {
      const { data, error: fnError } = await supabase.functions.invoke('weather', {
        body: { latitude, longitude },
      });
      
      if (fnError) throw new Error(fnError.message);
      if (data.error) throw new Error(data.error);
      
      setWeather(data);
    } catch (err: any) {
      console.error('Weather fetch error:', err);
      setError(err.message || 'Failed to fetch weather');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWeather();
  }, [latitude, longitude]);

  if (!latitude || !longitude) {
    return (
      <div className="rounded-xl border border-border gradient-card shadow-card p-5">
        <h3 className="font-display font-semibold text-foreground mb-4">Weather Forecast</h3>
        <p className="text-sm text-muted-foreground">Add GPS location to your farm to see weather data.</p>
      </div>
    );
  }

  if (loading && !weather) {
    return (
      <div className="rounded-xl border border-border gradient-card shadow-card p-5">
        <h3 className="font-display font-semibold text-foreground mb-4">Weather Forecast</h3>
        <div className="flex items-center justify-center py-8">
          <Loader2 className="w-6 h-6 animate-spin text-primary" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-border gradient-card shadow-card p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-display font-semibold text-foreground">Weather Forecast</h3>
          <Button variant="ghost" size="sm" onClick={fetchWeather} disabled={loading}>
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </Button>
        </div>
        <p className="text-sm text-destructive">{error}</p>
      </div>
    );
  }

  if (!weather) return null;

  const { current, forecast, alerts } = weather;

  return (
    <div className="rounded-xl border border-border gradient-card shadow-card p-5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-display font-semibold text-foreground">Weather Forecast</h3>
        <Button variant="ghost" size="sm" onClick={fetchWeather} disabled={loading}>
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </Button>
      </div>
      
      {/* Climate Alerts */}
      {alerts.length > 0 && (
        <div className="mb-4 space-y-2">
          {alerts.map((alert, i) => (
            <div
              key={i}
              className={`flex items-start gap-2 p-2 rounded-lg text-xs ${
                alert.severity === 'high' ? 'bg-destructive/15 text-destructive' :
                alert.severity === 'medium' ? 'bg-warning/15 text-warning' :
                'bg-info/15 text-info'
              }`}
            >
              <AlertTriangle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
              <span>{alert.message}</span>
            </div>
          ))}
        </div>
      )}
      
      <div className="flex items-center gap-6 mb-5 pb-5 border-b border-border">
        <div>
          <p className="text-4xl font-display font-bold text-foreground">{current.temp}°C</p>
          <p className="text-sm text-muted-foreground">{current.condition}</p>
        </div>
        <div className="grid grid-cols-2 gap-3 text-sm">
          <div className="flex items-center gap-1.5 text-muted-foreground">
            <Droplets className="w-3.5 h-3.5 text-info" /> {current.humidity}%
          </div>
          <div className="flex items-center gap-1.5 text-muted-foreground">
            <Wind className="w-3.5 h-3.5 text-muted-foreground" /> {current.windSpeed} km/h
          </div>
          <div className="flex items-center gap-1.5 text-muted-foreground">
            <Sun className="w-3.5 h-3.5 text-warning" /> UV Index
          </div>
          <div className="flex items-center gap-1.5 text-muted-foreground">
            <Thermometer className="w-3.5 h-3.5 text-destructive" /> Feels {current.feelsLike}°
          </div>
        </div>
      </div>

      <div className="flex gap-2">
        {forecast.map((day) => (
          <div key={day.day} className="flex-1 text-center p-2 rounded-lg hover:bg-accent/50 transition-colors">
            <p className="text-xs text-muted-foreground mb-1">{day.day}</p>
            <p className="text-lg mb-1">{day.condition}</p>
            <p className="text-xs font-medium text-foreground">{day.high}°</p>
            <p className="text-xs text-muted-foreground">{day.low}°</p>
            {day.rain > 0 && (
              <p className="text-[10px] text-info mt-1">{day.rain}% 🌧</p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
