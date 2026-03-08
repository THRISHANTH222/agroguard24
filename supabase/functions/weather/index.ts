import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { latitude, longitude } = await req.json();
    
    if (!latitude || !longitude) {
      return new Response(JSON.stringify({ error: "Latitude and longitude required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const API_KEY = Deno.env.get("OPENWEATHERMAP_API_KEY");
    if (!API_KEY) {
      throw new Error("OPENWEATHERMAP_API_KEY is not configured");
    }

    // Fetch current weather
    const currentRes = await fetch(
      `https://api.openweathermap.org/data/2.5/weather?lat=${latitude}&lon=${longitude}&units=metric&appid=${API_KEY}`
    );
    
    if (!currentRes.ok) {
      const errText = await currentRes.text();
      console.error("OpenWeatherMap current error:", currentRes.status, errText);
      throw new Error("Failed to fetch current weather");
    }
    
    const currentData = await currentRes.json();

    // Fetch 5-day forecast
    const forecastRes = await fetch(
      `https://api.openweathermap.org/data/2.5/forecast?lat=${latitude}&lon=${longitude}&units=metric&appid=${API_KEY}`
    );
    
    if (!forecastRes.ok) {
      const errText = await forecastRes.text();
      console.error("OpenWeatherMap forecast error:", forecastRes.status, errText);
      throw new Error("Failed to fetch forecast");
    }
    
    const forecastData = await forecastRes.json();

    // Process current weather
    const current = {
      temp: Math.round(currentData.main.temp),
      feelsLike: Math.round(currentData.main.feels_like),
      humidity: currentData.main.humidity,
      windSpeed: Math.round(currentData.wind.speed * 3.6), // m/s to km/h
      condition: currentData.weather[0].main,
      description: currentData.weather[0].description,
      icon: currentData.weather[0].icon,
      uv: 0, // Not available in free API
    };

    // Process forecast - get daily summaries
    const dailyMap = new Map<string, any[]>();
    
    for (const item of forecastData.list) {
      const date = new Date(item.dt * 1000).toDateString();
      if (!dailyMap.has(date)) {
        dailyMap.set(date, []);
      }
      dailyMap.get(date)!.push(item);
    }

    const forecast: any[] = [];
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    let count = 0;
    
    for (const [date, items] of dailyMap) {
      if (count >= 5) break;
      
      const temps = items.map(i => i.main.temp);
      const rainProbs = items.map(i => (i.pop || 0) * 100);
      const mainWeather = items[Math.floor(items.length / 2)].weather[0];
      
      forecast.push({
        day: days[new Date(date).getDay()],
        high: Math.round(Math.max(...temps)),
        low: Math.round(Math.min(...temps)),
        rain: Math.round(Math.max(...rainProbs)),
        condition: getWeatherEmoji(mainWeather.main),
        description: mainWeather.description,
      });
      count++;
    }

    // Generate climate alerts
    const alerts: any[] = [];
    
    // Check for extreme temperatures
    if (current.temp > 40) {
      alerts.push({
        type: "heat",
        severity: "high",
        message: "Extreme heat warning - risk of crop stress",
      });
    } else if (current.temp > 35) {
      alerts.push({
        type: "heat",
        severity: "medium",
        message: "High temperature alert - increase irrigation",
      });
    }
    
    if (current.temp < 5) {
      alerts.push({
        type: "frost",
        severity: "high",
        message: "Frost risk - protect sensitive crops",
      });
    }

    // Check for heavy rain in forecast
    const maxRain = Math.max(...forecast.map(f => f.rain));
    if (maxRain > 80) {
      alerts.push({
        type: "rain",
        severity: "high",
        message: "Heavy rainfall expected - prepare for waterlogging",
      });
    } else if (maxRain > 50) {
      alerts.push({
        type: "rain",
        severity: "medium",
        message: "Moderate rainfall expected - adjust irrigation",
      });
    }

    // Check for drought conditions
    if (current.humidity < 30 && maxRain < 20) {
      alerts.push({
        type: "drought",
        severity: "medium",
        message: "Low humidity, minimal rain expected - drought risk",
      });
    }

    // Strong winds
    if (current.windSpeed > 50) {
      alerts.push({
        type: "wind",
        severity: "high",
        message: "Strong winds expected - secure crops and equipment",
      });
    }

    return new Response(JSON.stringify({ current, forecast, alerts }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("weather error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});

function getWeatherEmoji(condition: string): string {
  const map: Record<string, string> = {
    Clear: "☀️",
    Clouds: "☁️",
    Rain: "🌧️",
    Drizzle: "🌦️",
    Thunderstorm: "⛈️",
    Snow: "❄️",
    Mist: "🌫️",
    Fog: "🌫️",
    Haze: "🌫️",
  };
  return map[condition] || "🌤️";
}
