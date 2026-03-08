import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Droplets, Clock, TrendingDown, CheckCircle2, Loader2, Leaf, ChevronDown } from 'lucide-react';
import MetricCard from '@/components/dashboard/MetricCard';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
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

interface IrrigationItem {
  field: string;
  time: string;
  amount: string;
  duration: string;
  reason: string;
  status: 'scheduled' | 'planned' | 'skipped';
}

function generateSchedule(farm: FarmRow): IrrigationItem[] {
  const waterNeed: Record<string, number> = {
    'Rice': 40, 'Sugarcane': 35, 'Cotton': 25, 'Wheat': 20, 'Maize': 22, 'Groundnut': 18,
  };
  const soilRetention: Record<string, number> = {
    'Black Soil': 0.7, 'Clay': 0.75, 'Alluvial': 0.6, 'Loamy': 0.55, 'Red Soil': 0.4, 'Sandy': 0.3,
  };

  const need = waterNeed[farm.current_crop] ?? 20;
  const retention = soilRetention[farm.soil_type] ?? 0.5;
  const adjustedNeed = Math.round(need * (1 - retention * 0.5));

  const fields = farm.farm_size > 15
    ? ['Field A', 'Field B', 'Field C', 'Field D']
    : farm.farm_size > 5
    ? ['Field A', 'Field B', 'Field C']
    : ['Field A', 'Field B'];

  return fields.map((field, i) => {
    if (i === fields.length - 1 && retention > 0.6) {
      return {
        field,
        time: 'Skipped',
        amount: '0mm',
        duration: '-',
        reason: `${farm.soil_type} retains enough moisture for ${farm.current_crop}`,
        status: 'skipped' as const,
      };
    }
    const amount = Math.round(adjustedNeed + (i * 3));
    const duration = Math.round(amount * 1.8);
    return {
      field,
      time: i === 0 ? 'Tomorrow, 6:00 AM' : i === 1 ? 'Tomorrow, 7:30 AM' : `Day ${i + 1}, 6:00 AM`,
      amount: `${amount}mm`,
      duration: `${duration} min`,
      reason: i === 0
        ? `${farm.current_crop} on ${farm.soil_type} — soil moisture dropping`
        : `Scheduled maintenance irrigation for ${farm.current_crop}`,
      status: i < 2 ? 'scheduled' as const : 'planned' as const,
    };
  });
}

export default function IrrigationPage() {
  const { user } = useAuth();
  const [farms, setFarms] = useState<FarmRow[]>([]);
  const [selectedFarm, setSelectedFarm] = useState<FarmRow | null>(null);
  const [loading, setLoading] = useState(true);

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

  if (!selectedFarm) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-display font-bold text-foreground">Irrigation Advisor</h1>
        <p className="text-muted-foreground">No farms registered. Please register a farm first.</p>
      </div>
    );
  }

  const schedule = generateSchedule(selectedFarm);
  const scheduledCount = schedule.filter(s => s.status === 'scheduled').length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold text-foreground">Irrigation Advisor</h1>
          <p className="text-sm text-muted-foreground mt-1">
            AI-optimized schedule for <span className="font-medium text-foreground">{selectedFarm.name}</span> · {selectedFarm.current_crop} on {selectedFarm.soil_type}
          </p>
        </div>
        {farms.length > 1 && (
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

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard icon={Droplets} label="Water Saved This Month" value="32%" variant="info" trend="up" trendValue="8%" />
        <MetricCard icon={TrendingDown} label="Cost Reduction" value="₹12,400" variant="success" subtext="vs conventional irrigation" />
        <MetricCard icon={Clock} label="Next Irrigation" value={schedule.find(s => s.status === 'scheduled')?.time.split(',')[1]?.trim() || 'N/A'} variant="default" subtext={`${schedule[0]?.field} - ${schedule[0]?.time.split(',')[0]}`} />
        <MetricCard icon={CheckCircle2} label="Scheduled Tasks" value={`${scheduledCount}`} variant="success" subtext={`of ${schedule.length} fields`} />
      </div>

      <div className="rounded-xl border border-border gradient-card shadow-card p-5">
        <h3 className="font-display font-semibold text-foreground mb-1">Optimized Irrigation Schedule</h3>
        <p className="text-xs text-muted-foreground mb-4">{selectedFarm.farm_size} acres · {selectedFarm.soil_type} · {selectedFarm.location}</p>
        <div className="space-y-3">
          {schedule.map((s, i) => (
            <motion.div
              key={s.field}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              className={`flex items-center gap-4 p-4 rounded-lg border ${
                s.status === 'scheduled' ? 'border-info/20 bg-info/5' :
                s.status === 'skipped' ? 'border-muted bg-muted/30 opacity-60' :
                'border-border bg-card'
              }`}
            >
              <Droplets className={`w-5 h-5 ${s.status === 'skipped' ? 'text-muted-foreground' : 'text-info'}`} />
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-display font-semibold text-foreground">{s.field}</span>
                  <span className={`text-[10px] uppercase px-2 py-0.5 rounded-full font-medium ${
                    s.status === 'scheduled' ? 'bg-info/15 text-info' :
                    s.status === 'skipped' ? 'bg-muted text-muted-foreground' :
                    'bg-primary/10 text-primary'
                  }`}>{s.status}</span>
                </div>
                <p className="text-sm text-muted-foreground mt-0.5">{s.reason}</p>
              </div>
              <div className="text-right text-sm">
                <p className="font-medium text-foreground">{s.amount}</p>
                <p className="text-xs text-muted-foreground">{s.time}</p>
                <p className="text-xs text-muted-foreground">{s.duration}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}
