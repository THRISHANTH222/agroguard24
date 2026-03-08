import { mockWeather } from '@/data/mockData';
import { Thermometer, Droplets, Wind, Sun } from 'lucide-react';

export default function WeatherWidget() {
  const { current, forecast } = mockWeather;

  return (
    <div className="rounded-xl border border-border gradient-card shadow-card p-5">
      <h3 className="font-display font-semibold text-foreground mb-4">Weather Forecast</h3>
      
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
            <Sun className="w-3.5 h-3.5 text-warning" /> UV {current.uv}
          </div>
          <div className="flex items-center gap-1.5 text-muted-foreground">
            <Thermometer className="w-3.5 h-3.5 text-destructive" /> Feels 34°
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
