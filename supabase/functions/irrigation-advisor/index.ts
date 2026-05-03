import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const rateLimitMap = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT = 10;
const RATE_WINDOW_MS = 60_000;
function checkRateLimit(userId: string): boolean {
  const now = Date.now();
  const entry = rateLimitMap.get(userId);
  if (!entry || now > entry.resetAt) { rateLimitMap.set(userId, { count: 1, resetAt: now + RATE_WINDOW_MS }); return true; }
  if (entry.count >= RATE_LIMIT) return false;
  entry.count++; return true;
}

async function fetchOpenMeteo(lat: number, lng: number) {
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&daily=precipitation_sum,temperature_2m_max,temperature_2m_min,et0_fao_evapotranspiration,relative_humidity_2m_mean&past_days=7&forecast_days=7&timezone=auto`;
    const res = await fetch(url);
    if (!res.ok) return null;
    return await res.json();
  } catch { return null; }
}

async function fetchSoilGrids(lat: number, lng: number) {
  try {
    const url = `https://rest.isric.org/soilgrids/v2.0/properties/query?lon=${lng}&lat=${lat}&property=nitrogen&property=cec&property=soc&property=phh2o&property=clay&property=sand&depth=0-30cm&value=mean`;
    const res = await fetch(url);
    if (!res.ok) return null;
    return await res.json();
  } catch { return null; }
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: authHeader } } });
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    if (!checkRateLimit(user.id)) return new Response(JSON.stringify({ error: "Rate limit exceeded" }), { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } });

    const { farmId, language = "en" } = await req.json();
    if (!farmId) return new Response(JSON.stringify({ error: "farmId required" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });

    const { data: farm } = await supabase.from("farms").select("*").eq("id", farmId).eq("user_id", user.id).maybeSingle();
    if (!farm) return new Response(JSON.stringify({ error: "Farm not found" }), { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } });

    const { data: lastIrr } = await supabase.from("irrigation_logs").select("*").eq("farm_id", farmId).order("irrigation_date", { ascending: false }).limit(5);
    const { data: fert } = await supabase.from("fertilizer_applications").select("*").eq("farm_id", farmId).order("application_date", { ascending: false }).limit(3);

    const lat = Number(farm.latitude), lng = Number(farm.longitude);
    const [meteo, soil] = await Promise.all([
      isFinite(lat) && isFinite(lng) ? fetchOpenMeteo(lat, lng) : Promise.resolve(null),
      isFinite(lat) && isFinite(lng) ? fetchSoilGrids(lat, lng) : Promise.resolve(null),
    ]);

    // Summarize meteo
    let meteoSummary: any = null;
    if (meteo?.daily) {
      const d = meteo.daily;
      const today = new Date().toISOString().slice(0, 10);
      const idx = (d.time as string[]).findIndex(t => t === today);
      const past = idx > 0 ? { dates: d.time.slice(0, idx), precip: d.precipitation_sum.slice(0, idx), et0: d.et0_fao_evapotranspiration?.slice(0, idx) } : null;
      const future = idx >= 0 ? { dates: d.time.slice(idx), precip: d.precipitation_sum.slice(idx), tmax: d.temperature_2m_max.slice(idx), tmin: d.temperature_2m_min.slice(idx), humidity: d.relative_humidity_2m_mean?.slice(idx), et0: d.et0_fao_evapotranspiration?.slice(idx) } : null;
      meteoSummary = {
        past7dRainTotalMm: past ? Math.round(past.precip.reduce((a: number, b: number) => a + (b || 0), 0)) : null,
        past7dEt0TotalMm: past?.et0 ? Math.round(past.et0.reduce((a: number, b: number) => a + (b || 0), 0)) : null,
        forecast: future,
      };
    }

    // Soil chemistry summary
    let soilSummary: any = null;
    if (soil?.properties?.layers) {
      const get = (n: string) => {
        const l = soil.properties.layers.find((x: any) => x.name === n);
        const m = l?.depths?.[0]?.values?.mean;
        const f = l?.unit_measure?.d_factor ?? 1;
        return typeof m === "number" ? m / f : null;
      };
      soilSummary = { nitrogen: get("nitrogen"), cec: get("cec"), soc: get("soc"), phh2o: get("phh2o"), clayPct: get("clay"), sandPct: get("sand") };
    }

    const lastIrrInfo = lastIrr?.[0] ? { date: lastIrr[0].irrigation_date, amount_mm: lastIrr[0].amount_mm, method: lastIrr[0].method } : null;
    const daysSinceLastIrr = lastIrrInfo ? Math.floor((Date.now() - new Date(lastIrrInfo.date).getTime()) / 86400000) : null;

    const context = {
      farm: { name: farm.name, crop: farm.current_crop, soilType: farm.soil_type, sizeAcres: farm.farm_size, irrigationMethod: farm.irrigation_method, location: farm.location },
      lastIrrigation: lastIrrInfo, daysSinceLastIrrigation: daysSinceLastIrr,
      recentFertilizer: fert?.map(f => ({ name: f.fertilizer_name, date: f.application_date, qty: `${f.quantity}${f.unit}` })) || [],
      weather: meteoSummary, satelliteSoil: soilSummary,
    };

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");

    const langName: Record<string, string> = { en: "English", hi: "Hindi", te: "Telugu", ta: "Tamil", kn: "Kannada", mr: "Marathi", bn: "Bengali", gu: "Gujarati", pa: "Punjabi", ml: "Malayalam", or: "Odia" };
    const systemPrompt = `You are an expert agronomist creating optimized irrigation schedules. Analyze ALL inputs holistically: crop water needs, soil retention (texture/clay/sand), satellite soil chemistry, recent rainfall, ET0 evapotranspiration, forecast rain, humidity, temperature, last irrigation date. Skip irrigation if rain is expected within 48h or soil is saturated. Recommend deeper less-frequent watering for clay soils, frequent shallow for sandy. Respond in ${langName[language] || "English"}.`;

    const aiRes = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${LOVABLE_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [{ role: "system", content: systemPrompt }, { role: "user", content: `Build a 7-day optimized irrigation schedule for this farm.\n\nDATA:\n${JSON.stringify(context, null, 2)}` }],
        tools: [{
          type: "function",
          function: {
            name: "irrigation_plan",
            description: "Optimized irrigation plan",
            parameters: {
              type: "object",
              properties: {
                summary: { type: "string", description: "2-3 sentence rationale citing the key data points (rain, soil, crop, last irrigation)" },
                waterDeficitMm: { type: "number", description: "Estimated current root-zone water deficit in mm" },
                estimatedWaterSavedPct: { type: "number", description: "Percent water saved vs conventional fixed schedule" },
                nextIrrigation: { type: "string", description: "When to irrigate next, e.g. 'Tomorrow 6:00 AM' or 'Skip — rain expected'" },
                schedule: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      day: { type: "string", description: "Day label e.g. Today, Tue, Wed" },
                      date: { type: "string", description: "YYYY-MM-DD" },
                      action: { type: "string", enum: ["irrigate", "skip", "monitor"] },
                      amountMm: { type: "number" },
                      durationMin: { type: "number" },
                      time: { type: "string", description: "Recommended start time, e.g. '6:00 AM'" },
                      reason: { type: "string", description: "Why — cite the specific factor" }
                    },
                    required: ["day", "date", "action", "amountMm", "reason"]
                  }
                },
                factorsConsidered: { type: "array", items: { type: "string" } }
              },
              required: ["summary", "waterDeficitMm", "estimatedWaterSavedPct", "nextIrrigation", "schedule", "factorsConsidered"]
            }
          }
        }],
        tool_choice: { type: "function", function: { name: "irrigation_plan" } }
      }),
    });

    if (!aiRes.ok) {
      if (aiRes.status === 429) return new Response(JSON.stringify({ error: "AI rate limit. Try again shortly." }), { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      if (aiRes.status === 402) return new Response(JSON.stringify({ error: "AI credits exhausted." }), { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      throw new Error(`AI gateway ${aiRes.status}`);
    }
    const aiJson = await aiRes.json();
    const toolCall = aiJson.choices?.[0]?.message?.tool_calls?.[0];
    const plan = toolCall ? JSON.parse(toolCall.function.arguments) : null;
    if (!plan) throw new Error("No plan returned");

    return new Response(JSON.stringify({ plan, context }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (e) {
    console.error("irrigation-advisor error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});
