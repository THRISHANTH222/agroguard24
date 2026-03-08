import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { imageUrl, farmDetails } = await req.json();
    
    if (!imageUrl) {
      return new Response(JSON.stringify({ error: "Image URL required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          {
            role: "system",
            content: `You are an expert agricultural analyst who reviews farm images to assess crop health, soil conditions, and provide actionable recommendations. Be specific and practical.`
          },
          {
            role: "user",
            content: [
              {
                type: "text",
                text: `Analyze this farm image and provide a quality assessment. Farm details: ${JSON.stringify(farmDetails || {})}

Assess:
1. Overall crop health (visual appearance, color, growth patterns)
2. Signs of pests, diseases, or nutrient deficiencies
3. Soil condition (if visible)
4. Irrigation effectiveness
5. Any immediate concerns

Provide a quality score from 1-100 and actionable suggestions.`
              },
              {
                type: "image_url",
                image_url: { url: imageUrl }
              }
            ]
          }
        ],
        tools: [{
          type: "function",
          function: {
            name: "provide_farm_review",
            description: "Return farm quality review with score and suggestions",
            parameters: {
              type: "object",
              properties: {
                qualityScore: { type: "number", description: "Quality score 0-100" },
                review: { type: "string", description: "Detailed review of the farm condition" },
                suggestions: {
                  type: "array",
                  items: { type: "string" },
                  description: "List of actionable suggestions"
                },
                healthIndicators: {
                  type: "object",
                  properties: {
                    cropHealth: { type: "string", enum: ["Poor", "Fair", "Good", "Excellent"] },
                    soilCondition: { type: "string", enum: ["Poor", "Fair", "Good", "Excellent"] },
                    irrigationStatus: { type: "string", enum: ["Insufficient", "Adequate", "Excessive"] },
                    pestRisk: { type: "string", enum: ["Low", "Medium", "High"] }
                  },
                  required: ["cropHealth", "soilCondition", "irrigationStatus", "pestRisk"],
                  additionalProperties: false
                }
              },
              required: ["qualityScore", "review", "suggestions", "healthIndicators"],
              additionalProperties: false
            }
          }
        }],
        tool_choice: { type: "function", function: { name: "provide_farm_review" } }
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
    const result = toolCall ? JSON.parse(toolCall.function.arguments) : null;

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("farm-review error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
