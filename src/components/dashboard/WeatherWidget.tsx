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

// Mock weather data as fallback
const getMockWeather = (): WeatherData => ({
  current: {
    temp: 32,
    feelsLike: 34,
    humidity: 45,
    windSpeed: 12,
    condition: 'Partly Cloudy',
    description: 'partly cloudy',
  },
  forecast: [
    { day: 'Today', high: 35, low: 22, rain: 0, condition: '☀️', description: 'sunny' },
    { day: 'Tue', high: 33, low: 20, rain: 10, condition: '⛅', description: 'partly cloudy' },
    { day: 'Wed', high: 28, low: 18, rain: 75, condition: '🌧️', description: 'rain' },
    { day: 'Thu', high: 26, low: 17, rain: 85, condition: '🌧️', description: 'rain' },
    { day: 'Fri', high: 30, low: 19, rain: 20, condition: '⛅', description: 'partly cloudy' },
  ],
  alerts: [],
});

export default function WeatherWidget({ latitude, longitude }: Props) {
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [usingMock, setUsingMock] = useState(false);

  const hasCoords = latitude !== null && latitude !== undefined && longitude !== null && longitude !== undefined;

  const fetchWeather = async () => {
    if (!hasCoords) return;
    
    setLoading(true);
    setError(null);
    
    try {
      console.log('Fetching weather for:', latitude, longitude);
      const { data, error: fnError } = await supabase.functions.invoke('weather', {
        body: { latitude: Number(latitude), longitude: Number(longitude) },
      });
      
      console.log('Weather response:', data, 'Error:', fnError);
      
      if (fnError) throw new Error(fnError.message);
      if (!data) throw new Error('No data returned');
      if (data.error) throw new Error(data.error);
      
      setWeather(data);
      if (data.source === 'fallback') {
        setUsingMock(true);
        setError(data.warning || 'Using demo data');
      } else {
        setUsingMock(false);
        setError(null);
      }
    } catch (err: any) {
      console.error('Weather fetch error:', err);
      setWeather(getMockWeather());
      setUsingMock(true);
      setError('Using demo data - could not reach weather service');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (hasCoords) {
      fetchWeather();
    } else {
      setWeather(getMockWeather());
      setUsingMock(true);
    }
  }, [latitude, longitude]);

  if (!weather && loading) {
    return (
      <div className="rounded-xl border border-border gradient-card shadow-card p-5">
        <h3 className="font-display font-semibold text-foreground mb-4">Weather Forecast</h3>
        <div className="flex items-center justify-center py-8">
          <Loader2 className="w-6 h-6 animate-spin text-primary" />
        </div>
      </div>
    );
  }

  if (!weather) {
    return (
      <div className="rounded-xl border border-border gradient-card shadow-card p-5">
        <h3 className="font-display font-semibold text-foreground mb-4">Weather Forecast</h3>
        <p className="text-sm text-muted-foreground">Loading weather data...</p>
      </div>
    );
  }

  const { current, forecast, alerts } = weather;

  return (
    <div className="rounded-xl border border-border gradient-card shadow-card p-5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-display font-semibold text-foreground">Weather Forecast</h3>
        <Button variant="ghost" size="sm" onClick={fetchWeather} disabled={loading}>
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </Button>
      </div>
      
      {/* Demo data notice */}
      {usingMock && (
        <div className="mb-3 p-2 rounded-lg bg-muted/50 text-xs text-muted-foreground flex items-center gap-2">
          <AlertTriangle className="w-3.5 h-3.5" />
          {hasCoords 
            ? `Using demo data - Weather API key activating... (${latitude?.toFixed(2)}, ${longitude?.toFixed(2)})`
            : 'Add GPS location to your farm for real weather data'}
        </div>
      )}
      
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
