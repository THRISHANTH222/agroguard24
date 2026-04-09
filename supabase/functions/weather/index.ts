import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// In-memory rate limiter: 30 requests per minute per user
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT = 30;
const RATE_WINDOW_MS = 60_000;

function checkRateLimit(userId: string): boolean {
  const now = Date.now();
  const entry = rateLimitMap.get(userId);
  if (!entry || now > entry.resetAt) {
    rateLimitMap.set(userId, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return true;
  }
  if (entry.count >= RATE_LIMIT) return false;
  entry.count++;
  return true;
}

type WeatherResponse = {
  current: {
    temp: number;
    feelsLike: number;
    humidity: number;
    windSpeed: number;
    condition: string;
    description: string;
    icon?: string;
    uv?: number;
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
    severity: "low" | "medium" | "high";
    message: string;
  }>;
  source?: "live" | "fallback";
  warning?: string;
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    // Auth check
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } }
    );

    const token = authHeader.replace("Bearer ", "");
    const { data: claimsData, error: claimsError } = await supabase.auth.getClaims(token);
    if (claimsError || !claimsData?.claims) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const userId = claimsData.claims.sub as string;

    // Rate limit check
    if (!checkRateLimit(userId)) {
      return new Response(JSON.stringify({ error: "Too many requests. Please wait a minute." }), {
        status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = await req.json();
    const latitude = Number(body?.latitude);
    const longitude = Number(body?.longitude);

    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
      return json({ error: "Latitude and longitude required" }, 400);
    }

    const API_KEY = Deno.env.get("OPENWEATHERMAP_API_KEY");
    if (!API_KEY) {
      return json(
        buildFallbackWeather("Weather API key is missing. Showing fallback weather data."),
      );
    }

    const currentRes = await fetch(
      `https://api.openweathermap.org/data/2.5/weather?lat=${latitude}&lon=${longitude}&units=metric&appid=${API_KEY}`,
    );

    if (!currentRes.ok) {
      const errText = await currentRes.text();
      console.error("OpenWeatherMap current error:", currentRes.status, errText);
      return json(
        buildFallbackWeather("Weather service unavailable. Showing fallback weather data."),
      );
    }

    const currentData = await currentRes.json();

    const forecastRes = await fetch(
      `https://api.openweathermap.org/data/2.5/forecast?lat=${latitude}&lon=${longitude}&units=metric&appid=${API_KEY}`,
    );

    if (!forecastRes.ok) {
      const errText = await forecastRes.text();
      console.error("OpenWeatherMap forecast error:", forecastRes.status, errText);
      return json(
        buildFallbackWeather("Forecast unavailable. Showing fallback weather data."),
      );
    }

    const forecastData = await forecastRes.json();

    const current = {
      temp: Math.round(currentData.main.temp),
      feelsLike: Math.round(currentData.main.feels_like),
      humidity: currentData.main.humidity,
      windSpeed: Math.round(currentData.wind.speed * 3.6),
      condition: currentData.weather[0].main,
      description: currentData.weather[0].description,
      icon: currentData.weather[0].icon,
      uv: 0,
    };

    const dailyMap = new Map<string, any[]>();
    for (const item of forecastData.list) {
      const date = new Date(item.dt * 1000).toDateString();
      if (!dailyMap.has(date)) dailyMap.set(date, []);
      dailyMap.get(date)!.push(item);
    }

    const forecast: WeatherResponse["forecast"] = [];
    const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    let count = 0;

    for (const [date, items] of dailyMap) {
      if (count >= 5) break;
      const temps = items.map((i) => i.main.temp);
      const rainProbs = items.map((i) => (i.pop || 0) * 100);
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

    const alerts: WeatherResponse["alerts"] = [];

    if (current.temp > 40) {
      alerts.push({ type: "heat", severity: "high", message: "🔥 Heatwave Alert — Extreme heat risk, crops under severe stress. Increase irrigation immediately." });
    } else if (current.temp > 35) {
      alerts.push({ type: "heat", severity: "medium", message: "🌡️ High Temperature — Consider increasing irrigation frequency to prevent wilting." });
    }

    if (current.temp < 5) {
      alerts.push({ type: "frost", severity: "high", message: "❄️ Frost Risk — Protect sensitive crops with covers or mulching." });
    }

    const maxRain = Math.max(...forecast.map((f) => f.rain), 0);
    if (maxRain > 80) {
      alerts.push({ type: "rain", severity: "high", message: "🌧️ Heavy Rain Warning — Waterlogging risk, ensure proper field drainage." });
    } else if (maxRain > 50) {
      alerts.push({ type: "rain", severity: "medium", message: "🌦️ Moderate Rain Expected — Adjust irrigation schedules accordingly." });
    }

    if (current.humidity < 30 && maxRain < 20) {
      alerts.push({ type: "drought", severity: "medium", message: "🏜️ Drought Risk — Low humidity with minimal rain expected. Conserve water." });
    }

    if (current.windSpeed > 60) {
      alerts.push({ type: "wind", severity: "high", message: "🌪️ Storm Alert — Dangerous winds expected. Secure equipment and protect crops." });
    } else if (current.windSpeed > 50) {
      alerts.push({ type: "wind", severity: "medium", message: "💨 Strong Wind Advisory — Monitor fields and secure lightweight structures." });
    }

    return json({ current, forecast, alerts, source: "live" });
  } catch (e) {
    console.error("weather error:", e);
    return json(buildFallbackWeather("Unexpected error. Showing fallback weather data."));
  }
});

function json(payload: unknown, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function buildFallbackWeather(warning: string): WeatherResponse {
  return {
    source: "fallback",
    warning,
    current: {
      temp: 32,
      feelsLike: 34,
      humidity: 45,
      windSpeed: 12,
      condition: "Partly Cloudy",
      description: "partly cloudy",
      uv: 0,
    },
    forecast: [
      { day: "Today", high: 35, low: 22, rain: 10, condition: "⛅", description: "partly cloudy" },
      { day: "Tomorrow", high: 33, low: 21, rain: 15, condition: "⛅", description: "light clouds" },
      { day: "Day 3", high: 30, low: 20, rain: 55, condition: "🌧️", description: "rain likely" },
      { day: "Day 4", high: 29, low: 19, rain: 70, condition: "🌧️", description: "moderate rain" },
      { day: "Day 5", high: 31, low: 20, rain: 20, condition: "⛅", description: "partly cloudy" },
    ],
    alerts: [
      { type: "rain", severity: "medium", message: "Possible rainfall in coming days - monitor field drainage." },
    ],
  };
}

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
