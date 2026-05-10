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
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&daily=precipitation_sum,temperature_2m_max,temperature_2m_min,relative_humidity_2m_mean&hourly=precipitation,precipitation_probability&forecast_days=7&past_days=3&timezone=auto`;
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

    const { data: fert } = await supabase.from("fertilizer_applications").select("*").eq("farm_id", farmId).order("application_date", { ascending: false }).limit(5);

    const lat = Number(farm.latitude), lng = Number(farm.longitude);
    const [meteo, soil] = await Promise.all([
      isFinite(lat) && isFinite(lng) ? fetchOpenMeteo(lat, lng) : Promise.resolve(null),
      isFinite(lat) && isFinite(lng) ? fetchSoilGrids(lat, lng) : Promise.resolve(null),
    ]);

    // Rainfall analysis — total + max-day rain in next 72h, and any heavy day in 7d
    let rainfallWarning: { level: "none" | "caution" | "high"; message: string; next72hMm: number; maxDayMm: number; heavyDays: { date: string; mm: number }[] } = { level: "none", message: "", next72hMm: 0, maxDayMm: 0, heavyDays: [] };
    let meteoSummary: any = null;
    if (meteo?.daily) {
      const d = meteo.daily;
      const today = new Date().toISOString().slice(0, 10);
      const idx = (d.time as string[]).findIndex(t => t === today);
      const start = idx >= 0 ? idx : 0;
      const futureDates: string[] = d.time.slice(start);
      const futurePrecip: number[] = d.precipitation_sum.slice(start);
      const next3 = futurePrecip.slice(0, 3);
      const next72hMm = Math.round(next3.reduce((a, b) => a + (b || 0), 0));
      const maxDayMm = Math.round(Math.max(...futurePrecip.slice(0, 7).map(v => v || 0)));
      const heavyDays = futureDates.slice(0, 7).map((dt, i) => ({ date: dt, mm: Math.round(futurePrecip[i] || 0) })).filter(x => x.mm >= 10);
      let level: "none" | "caution" | "high" = "none";
      let message = "Low rainfall risk — fertilizer application is safe.";
      if (maxDayMm >= 25 || next72hMm >= 30) {
        level = "high";
        message = `Heavy rainfall expected (${maxDayMm}mm peak day, ${next72hMm}mm in next 72h). DO NOT apply fertilizer — high risk of nutrient leaching and runoff loss.`;
      } else if (maxDayMm >= 10 || next72hMm >= 15) {
        level = "caution";
        message = `Moderate rain expected (${maxDayMm}mm peak, ${next72hMm}mm in 72h). Delay application by 24-48h or use a split-dose approach.`;
      }
      rainfallWarning = { level, message, next72hMm, maxDayMm, heavyDays };
      meteoSummary = {
        next7DaysRainMm: futurePrecip.slice(0, 7).map(v => Math.round(v || 0)),
        next7DaysDates: futureDates.slice(0, 7),
        avgTempMaxC: Math.round((d.temperature_2m_max.slice(start, start + 7).reduce((a: number, b: number) => a + (b || 0), 0)) / 7),
        avgTempMinC: Math.round((d.temperature_2m_min.slice(start, start + 7).reduce((a: number, b: number) => a + (b || 0), 0)) / 7),
        avgHumidityPct: d.relative_humidity_2m_mean ? Math.round((d.relative_humidity_2m_mean.slice(start, start + 7).reduce((a: number, b: number) => a + (b || 0), 0)) / 7) : null,
      };
    }

    // Soil chemistry summary + nutrient % proxy
    let soilSummary: any = null;
    if (soil?.properties?.layers) {
      const get = (n: string) => {
        const l = soil.properties.layers.find((x: any) => x.name === n);
        const m = l?.depths?.[0]?.values?.mean;
        const f = l?.unit_measure?.d_factor ?? 1;
        return typeof m === "number" ? m / f : null;
      };
      const nitrogen = get("nitrogen"), cec = get("cec"), soc = get("soc"), ph = get("phh2o");
      const scale = (v: number | null, min: number, max: number) => v == null ? null : Math.max(5, Math.min(98, Math.round(((v - min) / (max - min)) * 100)));
      soilSummary = {
        nitrogenGkg: nitrogen, cecMmolKg: cec, socGkg: soc, phh2o: ph, clayPct: get("clay"), sandPct: get("sand"),
        nutrientLevelPctOptimal: { N: scale(nitrogen, 0.3, 4), P_proxy: scale((soc || 10) * (ph ? Math.max(0, 1 - Math.abs(ph - 6.5) / 3) : 0.7), 2, 30), K_proxy: scale(cec, 50, 400) },
      };
    }

    const recentFert = fert?.map(f => ({ name: f.fertilizer_name, date: f.application_date, qty: `${f.quantity}${f.unit}`, daysAgo: Math.floor((Date.now() - new Date(f.application_date).getTime()) / 86400000) })) || [];

    const context = {
      farm: { name: farm.name, crop: farm.current_crop, soilType: farm.soil_type, sizeAcres: farm.farm_size, location: farm.location, irrigationMethod: farm.irrigation_method },
      satelliteSoil: soilSummary,
      weather: meteoSummary,
      rainfallRisk: rainfallWarning,
      recentApplications: recentFert,
    };

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");

    const langName: Record<string, string> = { en: "English", hi: "Hindi", te: "Telugu", ta: "Tamil", kn: "Kannada", mr: "Marathi", bn: "Bengali", gu: "Gujarati", pa: "Punjabi", ml: "Malayalam", or: "Odia" };
    const systemPrompt = `You are an expert agronomist optimizing fertilizer dosage for Indian farms. Analyze ALL inputs holistically: crop nutrient demand, soil type, satellite-derived NPK levels, soil pH, CEC, clay/sand %, current temperature & humidity, and the 7-day rainfall forecast. Recommendations must:
- Quantify N, P, K dosage in kg/acre based on crop demand and current soil deficits.
- Suggest specific fertilizer products (Urea, DAP, MOP, NPK complex) with quantities for the farm size.
- If rainfallRisk.level is 'high', explicitly RECOMMEND DELAYING all fertilizer application and explain nutrient leaching risk.
- If 'caution', suggest split application or wait 24-48h.
- Use split doses for sandy/leaching-prone soils.
- Account for recent applications to avoid over-fertilization.
Respond in ${langName[language] || "English"}.`;

    const aiRes = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${LOVABLE_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [{ role: "system", content: systemPrompt }, { role: "user", content: `Generate an optimized fertilizer plan for this farm.\n\nDATA:\n${JSON.stringify(context, null, 2)}` }],
        tools: [{
          type: "function",
          function: {
            name: "fertilizer_plan",
            description: "Optimized fertilizer dosage plan",
            parameters: {
              type: "object",
              properties: {
                summary: { type: "string", description: "2-3 sentence rationale citing soil NPK levels, crop stage, and weather" },
                applyNow: { type: "boolean", description: "Whether to apply fertilizer in the next 48h" },
                rainfallAlert: {
                  type: "object",
                  properties: {
                    level: { type: "string", enum: ["none", "caution", "high"] },
                    message: { type: "string" },
                  },
                  required: ["level", "message"],
                },
                npkRecommendation: {
                  type: "object",
                  properties: {
                    nitrogenKgPerAcre: { type: "number" },
                    phosphorusKgPerAcre: { type: "number" },
                    potassiumKgPerAcre: { type: "number" },
                  },
                  required: ["nitrogenKgPerAcre", "phosphorusKgPerAcre", "potassiumKgPerAcre"],
                },
                products: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      name: { type: "string", description: "e.g., Urea, DAP, MOP, 10-26-26" },
                      quantityKg: { type: "number", description: "Total quantity for the whole farm in kg" },
                      method: { type: "string", description: "e.g., Broadcast + light irrigation, Side-dress, Foliar spray" },
                      timing: { type: "string", description: "When to apply, e.g. 'Within 48h', 'Wait 5 days', 'Split: 50% now, 50% in 14 days'" },
                      rationale: { type: "string" },
                    },
                    required: ["name", "quantityKg", "method", "timing", "rationale"],
                  },
                },
                schedule: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      date: { type: "string", description: "YYYY-MM-DD" },
                      action: { type: "string", enum: ["apply", "skip", "monitor"] },
                      product: { type: "string" },
                      reason: { type: "string" },
                    },
                    required: ["date", "action", "reason"],
                  },
                },
                factorsConsidered: { type: "array", items: { type: "string" } },
              },
              required: ["summary", "applyNow", "rainfallAlert", "npkRecommendation", "products", "schedule", "factorsConsidered"],
            },
          },
        }],
        tool_choice: { type: "function", function: { name: "fertilizer_plan" } },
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
    console.error("fertilizer-advisor error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});
