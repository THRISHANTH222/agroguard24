import { useState } from 'react';
import { motion } from 'framer-motion';
import { Droplets, TrendingUp, Calendar, Shield, Loader2, Sparkles } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { mockCropRecommendations, type CropRecommendation } from '@/data/mockData';
import { toast } from 'sonner';

export default function CropAdvisor() {
  const [crops, setCrops] = useState<CropRecommendation[]>(mockCropRecommendations);
  const [loading, setLoading] = useState(false);
  const [isAI, setIsAI] = useState(false);

  const fetchAIRecommendations = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('crop-recommend', {
        body: { soilType: 'Alluvial', location: 'Punjab, India', currentCrop: 'Wheat', farmSize: 25 },
      });
      if (error) throw error;
      if (data?.crops?.length) {
        setCrops(data.crops);
        setIsAI(true);
        toast.success('AI recommendations generated!');
      } else {
        throw new Error('No recommendations returned');
      }
    } catch (err: any) {
      toast.error(err.message || 'Failed to get AI recommendations');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-display font-bold text-foreground">Crop Recommendation Engine</h1>
          <p className="text-sm text-muted-foreground mt-1">
            {isAI ? '✨ AI-generated recommendations based on your farm data' : 'Click below to get real AI-powered crop suggestions'}
          </p>
        </div>
        <button
          onClick={fetchAIRecommendations}
          disabled={loading}
          className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-primary text-primary-foreground font-medium text-sm hover:bg-primary/90 disabled:opacity-50 transition-colors shrink-0"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
          {loading ? 'Analyzing...' : 'Get AI Recommendations'}
        </button>
      </div>

      <div className="grid gap-4">
        {crops.map((crop, i) => (
          <motion.div
            key={crop.name}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="rounded-xl border border-border gradient-card shadow-card p-6 hover:shadow-elevated transition-shadow"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                  <h3 className="font-display font-bold text-lg text-foreground">{crop.name}</h3>
                  <div className="flex items-center gap-1 px-3 py-1 rounded-full bg-primary/10">
                    <span className="text-sm font-bold text-primary">{crop.score}</span>
                    <span className="text-xs text-primary/70">/100</span>
                  </div>
                  {isAI && <span className="text-xs px-2 py-0.5 rounded-full bg-success/10 text-success font-medium">AI</span>}
                </div>
                <p className="text-sm text-muted-foreground">{crop.reason}</p>

                <div className="flex flex-wrap gap-4 mt-4">
                  <div className="flex items-center gap-1.5 text-sm">
                    <Droplets className="w-4 h-4 text-info" />
                    <span className="text-muted-foreground">Water:</span>
                    <span className="font-medium text-foreground">{crop.waterNeed}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-sm">
                    <TrendingUp className="w-4 h-4 text-success" />
                    <span className="text-muted-foreground">Demand:</span>
                    <span className="font-medium text-foreground">{crop.marketDemand}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-sm">
                    <Calendar className="w-4 h-4 text-warning" />
                    <span className="text-muted-foreground">Growth:</span>
                    <span className="font-medium text-foreground">{crop.growthDays} days</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-sm">
                    <Shield className="w-4 h-4 text-primary" />
                    <span className="text-muted-foreground">Resilience:</span>
                    <span className="font-medium text-foreground">{crop.climateResilience}%</span>
                  </div>
                </div>
              </div>

              <div className="text-right shrink-0">
                <p className="text-2xl font-display font-bold text-success">{crop.profitEstimate}</p>
                <p className="text-xs text-muted-foreground">est. profit/ha</p>
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
