import { useMemo } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import type { WeatherData } from './WeatherWidget';

interface Props {
  soilType: string;
  currentCrop: string;
  location: string;
  latitude: number | null;
  longitude: number | null;
  weatherData?: WeatherData | null;
}

/**
 * Compute soil moisture from weather conditions + soil/crop properties.
 * 
 * Model: soil moisture is driven by:
 * - Soil field capacity (how much water the soil can hold)
 * - Current humidity (atmospheric moisture replenishment)
 * - Temperature (evapotranspiration loss — higher temp = faster drying)
 * - Rainfall probability (upcoming rain adds moisture)
 * - Crop water draw (different crops extract water at different rates)
 * - Wind speed (increases evaporation)
 */
function computeSoilMoisture(
  soilType: string,
  currentCrop: string,
  weather: WeatherData
) {
  // Soil field capacity (max moisture %)
  const fieldCapacity: Record<string, number> = {
    'Red Soil': 38, 'Black Soil': 52, 'Alluvial': 45, 'Clay': 55, 'Sandy': 22, 'Loamy': 42,
  };
  const capacity = fieldCapacity[soilType] ?? 40;

  // Soil drainage rate (% lost per time step from drainage alone)
  const drainageRate: Record<string, number> = {
    'Red Soil': 2.5, 'Black Soil': 1.2, 'Alluvial': 1.8, 'Clay': 0.8, 'Sandy': 4.0, 'Loamy': 2.0,
  };
  const drainage = drainageRate[soilType] ?? 2.0;

  // Crop transpiration rate (% drawn per time step)
  const cropDraw: Record<string, number> = {
    'Rice': 3.5, 'Wheat': 1.8, 'Cotton': 2.5, 'Sugarcane': 4.0, 'Groundnut': 1.5,
    'Maize': 2.2, 'Banana': 3.0, 'Soybean': 2.0, 'Millet': 1.2, 'Sorghum': 1.5,
  };
  const transpiration = cropDraw[currentCrop] ?? 2.0;

  const { temp, humidity, windSpeed } = weather.current;
  const todayRain = weather.forecast?.[0]?.rain ?? 0;

  // Evapotranspiration factor: higher temp & wind = more loss
  const etFactor = (temp > 35 ? 1.4 : temp > 30 ? 1.1 : temp > 25 ? 0.9 : 0.7)
    * (windSpeed > 20 ? 1.3 : windSpeed > 10 ? 1.1 : 1.0);

  // Humidity replenishment: high humidity slows moisture loss
  const humidityBoost = humidity > 70 ? 3 : humidity > 50 ? 1.5 : 0;

  // Rain contribution to soil moisture
  const rainBoost = todayRain > 70 ? 12 : todayRain > 40 ? 7 : todayRain > 20 ? 3 : todayRain > 5 ? 1 : 0;

  // Starting moisture (morning) — field capacity adjusted by overnight humidity & rain
  const morningMoisture = Math.min(capacity, capacity * 0.85 + humidityBoost + rainBoost);

  const times = ['6AM', '9AM', '12PM', '3PM', '6PM', '9PM'];
  // Sun intensity pattern through the day (affects evapotranspiration)
  const sunIntensity = [0.3, 0.6, 1.0, 0.95, 0.5, 0.15];

  const data = times.map((time, i) => {
    // Cumulative moisture loss over time
    const cumulativeLoss = sunIntensity.slice(0, i + 1).reduce((sum, s) => {
      return sum + (drainage + transpiration) * etFactor * s;
    }, 0);

    // Each field has slightly different conditions (micro-variation)
    const fieldA = Math.max(8, Math.round(morningMoisture - cumulativeLoss));
    const fieldB = Math.max(8, Math.round((morningMoisture - 4) - cumulativeLoss * 1.1));
    const fieldC = Math.max(8, Math.round((morningMoisture + 2) - cumulativeLoss * 0.85));

    return { time, fieldA, fieldB, fieldC };
  });

  return data;
}

function generateTempHumidityFromWeather(weather: WeatherData) {
  const { temp: currentTemp, humidity: currentHumidity } = weather.current;
  const todayForecast = weather.forecast?.[0];
  const high = todayForecast?.high ?? currentTemp + 3;
  const low = todayForecast?.low ?? currentTemp - 8;

  const times = ['6AM', '9AM', '12PM', '3PM', '6PM', '9PM'];
  // Temperature rises from morning low to afternoon high, then drops
  const tempPattern = [0, 0.4, 0.85, 1, 0.7, 0.3];
  // Humidity inversely correlated with temperature
  const humidPattern = [1, 0.78, 0.5, 0.4, 0.6, 0.85];

  return times.map((time, i) => ({
    time,
    temp: Math.round(low + tempPattern[i] * (high - low)),
    humidity: Math.round(currentHumidity * humidPattern[i]),
  }));
}

// Fallback when no weather data is available
function generateFallbackSoilMoisture(soilType: string, currentCrop: string) {
  const baseByType: Record<string, number> = {
    'Red Soil': 35, 'Black Soil': 48, 'Alluvial': 42, 'Clay': 50, 'Sandy': 25, 'Loamy': 40,
  };
  const base = baseByType[soilType] ?? 38;
  const cropDraw: Record<string, number> = {
    'Rice': 8, 'Wheat': 4, 'Cotton': 6, 'Sugarcane': 10, 'Groundnut': 3, 'Maize': 5,
  };
  const draw = cropDraw[currentCrop] ?? 4;

  const times = ['6AM', '9AM', '12PM', '3PM', '6PM', '9PM'];
  return times.map((time, i) => ({
    time,
    fieldA: Math.max(15, Math.round(base - i * draw * 0.6)),
    fieldB: Math.max(15, Math.round(base - 3 - i * draw * 0.5)),
    fieldC: Math.max(15, Math.round(base + 5 - i * draw * 0.4)),
  }));
}

function generateFallbackTempHumidity(latitude: number | null) {
  const lat = latitude ?? 20;
  const baseTempMorning = Math.round(28 - Math.abs(lat - 15) * 0.3);
  const peakBoost = lat < 20 ? 14 : 12;
  const times = ['6AM', '9AM', '12PM', '3PM', '6PM', '9PM'];
  const tempPattern = [0, 0.4, 0.85, 1, 0.7, 0.3];
  const humidPattern = [1, 0.75, 0.45, 0.35, 0.55, 0.8];
  return times.map((time, i) => ({
    time,
    temp: Math.round(baseTempMorning + tempPattern[i] * peakBoost),
    humidity: Math.round(85 * humidPattern[i]),
  }));
}

export default function DynamicSensorCharts({ soilType, currentCrop, latitude, weatherData }: Props) {
  const hasWeather = !!weatherData;

  const soilMoistureData = useMemo(() => {
    if (weatherData) return computeSoilMoisture(soilType, currentCrop, weatherData);
    return generateFallbackSoilMoisture(soilType, currentCrop);
  }, [soilType, currentCrop, weatherData]);

  const tempData = useMemo(() => {
    if (weatherData) return generateTempHumidityFromWeather(weatherData);
    return generateFallbackTempHumidity(latitude);
  }, [latitude, weatherData]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      <div className="rounded-xl border border-border gradient-card shadow-card p-5">
        <h3 className="font-display font-semibold text-foreground mb-1">Soil Moisture (%)</h3>
        <p className="text-xs text-muted-foreground mb-4">
          {hasWeather
            ? `Live estimate · ${weatherData.current.temp}°C · ${weatherData.current.humidity}% humidity · ${soilType} soil`
            : `Based on ${soilType} soil · ${currentCrop}`}
        </p>
        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={soilMoistureData}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(90,10%,85%)" />
              <XAxis dataKey="time" tick={{ fontSize: 11, fill: 'hsl(150,10%,45%)' }} />
              <YAxis tick={{ fontSize: 11, fill: 'hsl(150,10%,45%)' }} domain={[0, 60]} />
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
        <p className="text-xs text-muted-foreground mb-4">
          {hasWeather ? `From weather data · ${weatherData.current.condition}` : 'Estimated from GPS location'}
        </p>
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
