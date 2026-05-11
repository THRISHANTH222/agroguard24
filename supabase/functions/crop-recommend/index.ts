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
  if (!entry || now > entry.resetAt) {
    rateLimitMap.set(userId, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return true;
  }
  if (entry.count >= RATE_LIMIT) return false;
  entry.count++;
  return true;
}

const LANG_NAMES: Record<string, string> = {
  en: "English", hi: "Hindi", te: "Telugu", ta: "Tamil", kn: "Kannada",
  mr: "Marathi", bn: "Bengali", gu: "Gujarati", pa: "Punjabi", ml: "Malayalam", or: "Odia",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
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

    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const userId = user.id;

    if (!checkRateLimit(userId)) {
      return new Response(JSON.stringify({ error: "Too many requests. Please wait a minute." }), {
        status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { soilType, location, currentCrop, farmSize, language } = await req.json();

    // Validate input lengths to prevent AI token-cost abuse
    const tooLong = (v: unknown, max: number) => typeof v === "string" && v.length > max;
    if (
      tooLong(soilType, 200) ||
      tooLong(location, 200) ||
      tooLong(currentCrop, 100) ||
      tooLong(language, 10) ||
      tooLong(farmSize, 50)
    ) {
      return new Response(JSON.stringify({ error: "Input field too long" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const langName = LANG_NAMES[language] || "English";
    const langInstruction = language && language !== "en"
      ? `IMPORTANT: Respond with ALL text fields (name, reason, profitEstimate) in ${langName} language. Use the local script for ${langName}.`
      : "";

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          {
            role: "system",
            content: `You are an expert agricultural AI advisor specializing in climate-resilient crop recommendations for Indian farmers. Provide practical, data-driven recommendations. ${langInstruction}`
          },
          {
            role: "user",
            content: `Recommend 4 climate-resilient crops for a farm with these conditions:
- Soil Type: ${soilType || "Alluvial"}
- Location: ${location || "Punjab, India"}
- Current Crop: ${currentCrop || "Wheat"}
- Farm Size: ${farmSize || 25} acres

For each crop provide realistic data.`
          }
        ],
        tools: [{
          type: "function",
          function: {
            name: "provide_crop_recommendations",
            description: "Return 4 crop recommendations with detailed metrics",
            parameters: {
              type: "object",
              properties: {
                crops: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      name: { type: "string" },
                      score: { type: "number", description: "Suitability score 0-100" },
                      waterNeed: { type: "string", enum: ["Low", "Medium", "High"] },
                      marketDemand: { type: "string", enum: ["Low", "Medium", "High"] },
                      profitEstimate: { type: "string", description: "e.g. ₹45,000/ha" },
                      growthDays: { type: "number" },
                      climateResilience: { type: "number", description: "Percentage 0-100" },
                      reason: { type: "string" }
                    },
                    required: ["name", "score", "waterNeed", "marketDemand", "profitEstimate", "growthDays", "climateResilience", "reason"],
                    additionalProperties: false
                  }
                }
              },
              required: ["crops"],
              additionalProperties: false
            }
          }
        }],
        tool_choice: { type: "function", function: { name: "provide_crop_recommendations" } }
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limit exceeded, please try again later." }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "AI credits exhausted. Please add credits." }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const t = await response.text();
      console.error("AI gateway error:", response.status, t);
      throw new Error("AI gateway error");
    }

    const data = await response.json();
    const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];
    const crops = toolCall ? JSON.parse(toolCall.function.arguments) : { crops: [] };

    return new Response(JSON.stringify(crops), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("crop-recommend error:", e);
    return new Response(JSON.stringify({ error: "An unexpected error occurred" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
