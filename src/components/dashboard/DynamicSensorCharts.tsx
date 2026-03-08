import { useMemo } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';

interface Props {
  soilType: string;
  currentCrop: string;
  location: string;
  latitude: number | null;
  longitude: number | null;
}

function generateSoilMoistureData(soilType: string, currentCrop: string) {
  // Simulate based on soil type — clay retains more, sandy drains faster
  const baseByType: Record<string, number> = {
    'Red Soil': 35, 'Black Soil': 48, 'Alluvial': 42, 'Clay': 50, 'Sandy': 25, 'Loamy': 40,
  };
  const base = baseByType[soilType] ?? 38;
  // Crop affects water draw
  const cropDraw: Record<string, number> = {
    'Rice': 8, 'Wheat': 4, 'Cotton': 6, 'Sugarcane': 10, 'Groundnut': 3, 'Maize': 5,
  };
  const draw = cropDraw[currentCrop] ?? 4;

  const times = ['6AM', '9AM', '12PM', '3PM', '6PM', '9PM'];
  return times.map((time, i) => ({
    time,
    fieldA: Math.max(15, Math.round(base - i * draw * 0.6 + (Math.random() * 4 - 2))),
    fieldB: Math.max(15, Math.round(base - 3 - i * draw * 0.5 + (Math.random() * 4 - 2))),
    fieldC: Math.max(15, Math.round(base + 5 - i * draw * 0.4 + (Math.random() * 4 - 2))),
  }));
}

function generateTempHumidity(latitude: number | null) {
  // Use latitude to estimate temperature range — closer to equator = hotter
  const lat = latitude ?? 20;
  const baseTempMorning = Math.round(28 - Math.abs(lat - 15) * 0.3);
  const peakBoost = lat < 20 ? 14 : 12;
  
  const times = ['6AM', '9AM', '12PM', '3PM', '6PM', '9PM'];
  const tempPattern = [0, 0.4, 0.85, 1, 0.7, 0.3];
  const humidPattern = [1, 0.75, 0.45, 0.35, 0.55, 0.8];

  return times.map((time, i) => ({
    time,
    temp: Math.round(baseTempMorning + tempPattern[i] * peakBoost + (Math.random() * 2 - 1)),
    humidity: Math.round(85 * humidPattern[i] + (Math.random() * 5 - 2.5)),
  }));
}

export default function DynamicSensorCharts({ soilType, currentCrop, latitude }: Props) {
  const soilMoistureData = useMemo(() => generateSoilMoistureData(soilType, currentCrop), [soilType, currentCrop]);
  const tempData = useMemo(() => generateTempHumidity(latitude), [latitude]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      <div className="rounded-xl border border-border gradient-card shadow-card p-5">
        <h3 className="font-display font-semibold text-foreground mb-1">Soil Moisture (%)</h3>
        <p className="text-xs text-muted-foreground mb-4">Based on {soilType} soil · {currentCrop}</p>
        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={soilMoistureData}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(90,10%,85%)" />
              <XAxis dataKey="time" tick={{ fontSize: 11, fill: 'hsl(150,10%,45%)' }} />
              <YAxis tick={{ fontSize: 11, fill: 'hsl(150,10%,45%)' }} domain={[10, 60]} />
              <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid hsl(90,15%,85%)', fontSize: 12 }} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Line type="monotone" dataKey="fieldA" stroke="hsl(142,50%,32%)" strokeWidth={2} dot={{ r: 3 }} name="Field A" />
              <Line type="monotone" dataKey="fieldB" stroke="hsl(38,60%,55%)" strokeWidth={2} dot={{ r: 3 }} name="Field B" />
              <Line type="monotone" dataKey="fieldC" stroke="hsl(200,70%,50%)" strokeWidth={2} dot={{ r: 3 }} name="Field C" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="rounded-xl border border-border gradient-card shadow-card p-5">
        <h3 className="font-display font-semibold text-foreground mb-1">Temperature & Humidity</h3>
        <p className="text-xs text-muted-foreground mb-4">Estimated from GPS location</p>
        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={tempData}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(90,10%,85%)" />
              <XAxis dataKey="time" tick={{ fontSize: 11, fill: 'hsl(150,10%,45%)' }} />
              <YAxis tick={{ fontSize: 11, fill: 'hsl(150,10%,45%)' }} />
              <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid hsl(90,15%,85%)', fontSize: 12 }} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Line type="monotone" dataKey="temp" stroke="hsl(0,72%,51%)" strokeWidth={2} dot={{ r: 3 }} name="Temp (°C)" />
              <Line type="monotone" dataKey="humidity" stroke="hsl(200,70%,50%)" strokeWidth={2} dot={{ r: 3 }} name="Humidity (%)" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
