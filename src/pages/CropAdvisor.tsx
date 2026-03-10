import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Droplets, TrendingUp, Calendar, Shield, Loader2, Sparkles, Leaf, ChevronDown } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { mockCropRecommendations, type CropRecommendation } from '@/data/mockData';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

interface FarmRow {
  id: string;
  name: string;
  location: string;
  farm_size: number;
  soil_type: string;
  current_crop: string;
  latitude: number | null;
  longitude: number | null;
}

export default function CropAdvisor() {
  const { user } = useAuth();
  const [farms, setFarms] = useState<FarmRow[]>([]);
  const [selectedFarm, setSelectedFarm] = useState<FarmRow | null>(null);
  const [crops, setCrops] = useState<CropRecommendation[]>([]);
  const [loading, setLoading] = useState(false);
  const [farmLoading, setFarmLoading] = useState(true);
  const [isAI, setIsAI] = useState(false);

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      const { data } = await supabase
        .from('farms')
        .select('*')
        .eq('user_id', user.id)
        .order('updated_at', { ascending: false });
      if (data && data.length > 0) {
        const farmData = data as FarmRow[];
        setFarms(farmData);
        setSelectedFarm(farmData[0]);
      }
      setFarmLoading(false);
    };
    load();
  }, [user]);

  const fetchAIRecommendations = async () => {
    if (!selectedFarm) return;
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('crop-recommend', {
        body: {
          soilType: selectedFarm.soil_type,
          location: selectedFarm.location,
          currentCrop: selectedFarm.current_crop,
          farmSize: selectedFarm.farm_size,
        },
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

  // Reset recommendations when farm changes
  useEffect(() => {
    setIsAI(false);
    setCrops([]);
  }, [selectedFarm?.id]);

  if (farmLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold text-foreground">Crop Recommendation Engine</h1>
          <p className="text-sm text-muted-foreground mt-1">
            {isAI
              ? `✨ AI recommendations for ${selectedFarm?.name} — ${selectedFarm?.soil_type}, ${selectedFarm?.location}`
              : selectedFarm
              ? `Showing defaults for ${selectedFarm.name} · Click below for AI-powered suggestions`
              : 'Register a farm to get personalized recommendations'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {farms.length > 1 && selectedFarm && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" className="gap-2">
                  <Leaf className="w-4 h-4 text-primary" />
                  {selectedFarm.name}
                  <ChevronDown className="w-4 h-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                {farms.map((farm) => (
                  <DropdownMenuItem key={farm.id} onClick={() => setSelectedFarm(farm)} className="flex items-center gap-2">
                    <Leaf className={`w-4 h-4 ${farm.id === selectedFarm.id ? 'text-primary' : 'text-muted-foreground'}`} />
                    <div className="flex-1">
                      <p className="font-medium">{farm.name}</p>
                      <p className="text-xs text-muted-foreground">{farm.location}</p>
                    </div>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
          <button
            onClick={fetchAIRecommendations}
            disabled={loading || !selectedFarm}
            className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-primary text-primary-foreground font-medium text-sm hover:bg-primary/90 disabled:opacity-50 transition-colors shrink-0"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            {loading ? 'Analyzing...' : 'Get AI Recommendations'}
          </button>
        </div>
      </div>

      {/* Farm context card */}
      {selectedFarm && (
        <div className="rounded-lg border border-border bg-accent/30 p-3 flex items-center gap-4 text-sm flex-wrap">
          <span className="text-muted-foreground">Farm:</span>
          <span className="font-medium text-foreground">{selectedFarm.name}</span>
          <span className="text-muted-foreground">·</span>
          <span className="text-muted-foreground">{selectedFarm.soil_type} soil</span>
          <span className="text-muted-foreground">·</span>
          <span className="text-muted-foreground">{selectedFarm.current_crop}</span>
          <span className="text-muted-foreground">·</span>
          <span className="text-muted-foreground">{selectedFarm.farm_size} acres</span>
          <span className="text-muted-foreground">·</span>
          <span className="text-muted-foreground">{selectedFarm.location}</span>
        </div>
      )}

      {crops.length === 0 ? (
        <div className="text-center py-16 rounded-xl border border-border gradient-card shadow-card">
          <Sparkles className="w-12 h-12 mx-auto mb-4 text-primary/30" />
          <p className="text-lg font-display font-semibold text-foreground mb-2">No recommendations yet</p>
          <p className="text-sm text-muted-foreground mb-6">
            Click "Get AI Recommendations" above to get personalized crop suggestions for your farm
          </p>
        </div>
      ) : (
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
      )}
    </div>
  );
}
