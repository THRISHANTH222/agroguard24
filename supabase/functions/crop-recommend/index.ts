import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { soilType, location, currentCrop, farmSize } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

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
            content: `You are an expert agricultural AI advisor specializing in climate-resilient crop recommendations for Indian farmers. Provide practical, data-driven recommendations.`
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
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
