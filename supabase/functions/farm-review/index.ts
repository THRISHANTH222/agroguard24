import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// In-memory rate limiter: 5 requests per minute per user (image analysis is expensive)
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT = 5;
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

    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const userId = user.id;

    // Rate limit check
    if (!checkRateLimit(userId)) {
      return new Response(JSON.stringify({ error: "Too many requests. Please wait a minute." }), {
        status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { imageUrl, farmDetails } = await req.json();

    if (!imageUrl || typeof imageUrl !== "string") {
      return new Response(JSON.stringify({ error: "Image URL required" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Validate URL: must be HTTPS and from the project's Supabase storage host
    let parsedUrl: URL;
    try {
      parsedUrl = new URL(imageUrl);
    } catch {
      return new Response(JSON.stringify({ error: "Invalid image URL" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const supabaseHost = new URL(Deno.env.get("SUPABASE_URL")!).hostname;
    if (
      parsedUrl.protocol !== "https:" ||
      (parsedUrl.hostname !== supabaseHost && !parsedUrl.hostname.endsWith(".supabase.co"))
    ) {
      return new Response(JSON.stringify({ error: "Image URL must be a Supabase storage URL" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (!parsedUrl.pathname.includes("/storage/v1/object/")) {
      return new Response(JSON.stringify({ error: "Image URL must be a Supabase storage object URL" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Cap farmDetails serialised size to prevent AI token-cost abuse
    const farmDetailsStr = JSON.stringify(farmDetails || {});
    if (farmDetailsStr.length > 2000) {
      return new Response(JSON.stringify({ error: "farmDetails too large" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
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
    return new Response(JSON.stringify({ error: "An unexpected error occurred" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
