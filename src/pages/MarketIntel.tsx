import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Leaf, Droplets, Calendar, MapPin, ChevronDown, Loader2, Sprout } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { filterCropsByLocation, groupCropsBySoilType, type CropInfo } from '@/data/cropDatabase';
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
  soil_type: string;
}

const seasonColors: Record<string, string> = {
  'Kharif': 'bg-success/15 text-success',
  'Rabi': 'bg-info/15 text-info',
  'Zaid': 'bg-warning/15 text-warning',
  'Year-round': 'bg-primary/15 text-primary',
};

const waterColors: Record<string, string> = {
  'Low': 'text-success',
  'Medium': 'text-warning',
  'High': 'text-info',
};

export default function MarketIntel() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [farms, setFarms] = useState<FarmRow[]>([]);
  const [selectedFarm, setSelectedFarm] = useState<FarmRow | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      const { data } = await supabase
        .from('farms')
        .select('id, name, location, soil_type')
        .eq('user_id', user.id)
        .order('updated_at', { ascending: false });
      if (data && data.length > 0) {
        setFarms(data);
        setSelectedFarm(data[0]);
      }
      setLoading(false);
    };
    load();
  }, [user]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  const filteredCrops = selectedFarm ? filterCropsByLocation(selectedFarm.location) : [];
  const grouped = groupCropsBySoilType(filteredCrops);

  // Sort soil types to show user's soil type first
  const soilOrder = Object.keys(grouped).sort((a, b) => {
    if (selectedFarm && a.toLowerCase() === selectedFarm.soil_type.toLowerCase()) return -1;
    if (selectedFarm && b.toLowerCase() === selectedFarm.soil_type.toLowerCase()) return 1;
    return a.localeCompare(b);
  });

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold text-foreground">{t('marketIntelligence')}</h1>
          <p className="text-sm text-muted-foreground mt-1">
            {selectedFarm
              ? `Crops suitable for ${selectedFarm.location} · Grouped by soil type`
              : 'Register a farm to see location-specific crops'}
          </p>
        </div>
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
      </div>

      {selectedFarm && (
        <div className="rounded-lg border border-border bg-accent/30 p-3 flex items-center gap-4 text-sm flex-wrap">
          <MapPin className="w-4 h-4 text-primary" />
          <span className="font-medium text-foreground">{selectedFarm.location}</span>
          <span className="text-muted-foreground">·</span>
          <span className="text-muted-foreground">Your soil: <span className="font-medium text-foreground">{selectedFarm.soil_type}</span></span>
          <span className="text-muted-foreground">·</span>
          <span className="text-muted-foreground">{filteredCrops.length} crops available</span>
        </div>
      )}

      {soilOrder.map((soilType, si) => {
        const crops = grouped[soilType];
        const isUserSoil = selectedFarm && soilType.toLowerCase() === selectedFarm.soil_type.toLowerCase();
        
        return (
          <motion.div
            key={soilType}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: si * 0.08 }}
          >
            <div className="flex items-center gap-3 mb-3">
              <Sprout className={`w-5 h-5 ${isUserSoil ? 'text-primary' : 'text-muted-foreground'}`} />
              <h2 className="text-lg font-display font-bold text-foreground">{soilType} Soil</h2>
              {isUserSoil && (
                <span className="text-xs px-2 py-0.5 rounded-full bg-primary/15 text-primary font-medium">
                  Your soil type
                </span>
              )}
              <span className="text-xs text-muted-foreground">{crops.length} crops</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 mb-6">
              {crops.map((crop, ci) => (
                <CropCard key={crop.name + soilType} crop={crop} index={ci} />
              ))}
            </div>
          </motion.div>
        );
      })}

      {!selectedFarm && (
        <div className="text-center py-16 text-muted-foreground">
          <Sprout className="w-12 h-12 mx-auto mb-4 opacity-30" />
          <p className="text-lg font-display">Register a farm to see location-specific crop data</p>
        </div>
      )}
    </div>
  );
}

function CropCard({ crop, index }: { crop: CropInfo; index: number }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ delay: index * 0.04 }}
      className="rounded-xl border border-border gradient-card shadow-card p-5 hover:shadow-elevated transition-shadow"
    >
      <div className="flex items-start justify-between mb-2">
        <h3 className="font-display font-bold text-foreground text-sm">{crop.name}</h3>
        <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${seasonColors[crop.season]}`}>
          {crop.season}
        </span>
      </div>
      <p className="text-xs text-muted-foreground mb-3">{crop.description}</p>
      
      <div className="grid grid-cols-2 gap-2 text-xs">
        <div className="flex items-center gap-1.5">
          <Droplets className={`w-3 h-3 ${waterColors[crop.waterNeed]}`} />
          <span className="text-muted-foreground">Water:</span>
          <span className="font-medium text-foreground">{crop.waterNeed}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <Calendar className="w-3 h-3 text-warning" />
          <span className="text-muted-foreground">Growth:</span>
          <span className="font-medium text-foreground">{crop.growthDays}</span>
        </div>
        <div>
          <span className="text-muted-foreground">Yield:</span>
          <span className="font-medium text-foreground ml-1">{crop.expectedYield}</span>
        </div>
        <div>
          <span className="text-muted-foreground">Profit:</span>
          <span className="font-medium text-success ml-1">{crop.profitRange}</span>
        </div>
      </div>
    </motion.div>
  );
}
