import { mockSensorData } from '@/data/mockData';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';

export default function SensorCharts() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      <div className="rounded-xl border border-border gradient-card shadow-card p-5">
        <h3 className="font-display font-semibold text-foreground mb-4">Soil Moisture (%)</h3>
        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={mockSensorData.soilMoisture}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(90,10%,85%)" />
              <XAxis dataKey="time" tick={{ fontSize: 11, fill: 'hsl(150,10%,45%)' }} />
              <YAxis tick={{ fontSize: 11, fill: 'hsl(150,10%,45%)' }} domain={[20, 60]} />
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
        <h3 className="font-display font-semibold text-foreground mb-4">Temperature & Humidity</h3>
        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={mockSensorData.temperature}>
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
