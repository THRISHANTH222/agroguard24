import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Droplets, Clock, TrendingDown, CheckCircle2, Loader2, Leaf, ChevronDown, Sparkles, RefreshCw, Plus } from 'lucide-react';
import MetricCard from '@/components/dashboard/MetricCard';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { toast } from 'sonner';

interface FarmRow { id: string; name: string; location: string; farm_size: number; soil_type: string; current_crop: string; latitude: number | null; longitude: number | null; irrigation_method: string | null; }
interface ScheduleItem { day: string; date: string; action: 'irrigate' | 'skip' | 'monitor'; amountMm: number; durationMin?: number; time?: string; reason: string; }
interface Plan { summary: string; waterDeficitMm: number; estimatedWaterSavedPct: number; nextIrrigation: string; schedule: ScheduleItem[]; factorsConsidered: string[]; }

export default function IrrigationPage() {
  const { user } = useAuth();
  const { t, language } = useLanguage();
  const [farms, setFarms] = useState<FarmRow[]>([]);
  const [selectedFarm, setSelectedFarm] = useState<FarmRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [planLoading, setPlanLoading] = useState(false);
  const [planError, setPlanError] = useState<string | null>(null);
  const [logOpen, setLogOpen] = useState(false);
  const [logAmount, setLogAmount] = useState('');
  const [logDate, setLogDate] = useState(new Date().toISOString().slice(0, 10));

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data } = await supabase.from('farms').select('*').eq('user_id', user.id).order('updated_at', { ascending: false });
      if (data && data.length > 0) { const fd = data as FarmRow[]; setFarms(fd); setSelectedFarm(fd[0]); }
      setLoading(false);
    })();
  }, [user]);

  const generatePlan = async () => {
    if (!selectedFarm) return;
    setPlanLoading(true); setPlanError(null);
    try {
      const { data, error } = await supabase.functions.invoke('irrigation-advisor', { body: { farmId: selectedFarm.id, language } });
      if (error) throw new Error(error.message);
      if (data?.error) throw new Error(data.error);
      setPlan(data.plan);
    } catch (e: any) {
      setPlanError(e.message || 'Failed to generate plan');
      toast.error(e.message || 'Failed to generate plan');
    } finally { setPlanLoading(false); }
  };

  useEffect(() => { if (selectedFarm) { setPlan(null); generatePlan(); } /* eslint-disable-next-line */ }, [selectedFarm?.id]);

  const logIrrigation = async () => {
    if (!selectedFarm || !user) return;
    const amt = parseFloat(logAmount);
    if (!isFinite(amt) || amt <= 0) { toast.error('Enter a valid amount in mm'); return; }
    const { error } = await supabase.from('irrigation_logs').insert({ farm_id: selectedFarm.id, user_id: user.id, irrigation_date: logDate, amount_mm: amt, method: selectedFarm.irrigation_method });
    if (error) { toast.error(error.message); return; }
    toast.success('Irrigation logged');
    setLogOpen(false); setLogAmount('');
    generatePlan();
  };

  if (loading) return <div className="flex items-center justify-center min-h-[60vh]"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;
  if (!selectedFarm) return <div className="space-y-6"><h1 className="text-2xl font-display font-bold text-foreground">{t('irrigationAdvisor')}</h1><p className="text-muted-foreground">{t('noFarmsRegistered')} {t('registerFarmFirst')}</p></div>;

  const scheduledCount = plan?.schedule.filter(s => s.action === 'irrigate').length ?? 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold text-foreground">{t('irrigationAdvisor')}</h1>
          <p className="text-sm text-muted-foreground mt-1">AI-optimized using crop, soil, weather & irrigation history · <span className="font-medium text-foreground">{selectedFarm.name}</span> · {selectedFarm.current_crop}</p>
        </div>
        <div className="flex items-center gap-2">
          <Dialog open={logOpen} onOpenChange={setLogOpen}>
            <DialogTrigger asChild><Button variant="outline" size="sm" className="gap-2"><Plus className="w-4 h-4" /> Log irrigation</Button></DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Log irrigation event</DialogTitle></DialogHeader>
              <div className="space-y-3">
                <div><Label>Date</Label><Input type="date" value={logDate} onChange={e => setLogDate(e.target.value)} /></div>
                <div><Label>Amount (mm)</Label><Input type="number" step="0.1" placeholder="e.g. 25" value={logAmount} onChange={e => setLogAmount(e.target.value)} /></div>
              </div>
              <DialogFooter><Button onClick={logIrrigation}>Save</Button></DialogFooter>
            </DialogContent>
          </Dialog>
          <Button variant="outline" size="sm" onClick={generatePlan} disabled={planLoading} className="gap-2">
            <RefreshCw className={`w-4 h-4 ${planLoading ? 'animate-spin' : ''}`} /> Re-analyze
          </Button>
          {farms.length > 1 && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild><Button variant="outline" className="gap-2"><Leaf className="w-4 h-4 text-primary" />{selectedFarm.name}<ChevronDown className="w-4 h-4" /></Button></DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                {farms.map((farm) => (
                  <DropdownMenuItem key={farm.id} onClick={() => setSelectedFarm(farm)} className="flex items-center gap-2">
                    <Leaf className={`w-4 h-4 ${farm.id === selectedFarm.id ? 'text-primary' : 'text-muted-foreground'}`} />
                    <div className="flex-1"><p className="font-medium">{farm.name}</p><p className="text-xs text-muted-foreground">{farm.location}</p></div>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </div>

      {planLoading && !plan && (
        <div className="rounded-xl border border-border gradient-card shadow-card p-10 flex flex-col items-center gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
          <p className="text-sm text-muted-foreground">Analyzing crop, soil, satellite data, rainfall & irrigation history…</p>
        </div>
      )}

      {planError && !plan && (
        <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-5 text-sm text-destructive">{planError}</div>
      )}

      {plan && (
        <>
          <div className="rounded-xl border border-primary/20 bg-primary/5 p-4 flex gap-3">
            <Sparkles className="w-5 h-5 text-primary shrink-0 mt-0.5" />
            <div className="text-sm text-foreground"><p className="font-medium mb-1">AI rationale</p><p className="text-muted-foreground">{plan.summary}</p></div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <MetricCard icon={Droplets} label="Water deficit" value={`${plan.waterDeficitMm}mm`} variant="info" subtext="root zone" />
            <MetricCard icon={TrendingDown} label="Water saved" value={`${plan.estimatedWaterSavedPct}%`} variant="success" subtext="vs conventional" />
            <MetricCard icon={Clock} label={t('nextIrrigation')} value={plan.nextIrrigation.split('—')[0].trim().slice(0, 18)} variant="default" subtext={plan.nextIrrigation.includes('—') ? plan.nextIrrigation.split('—')[1].trim() : ''} />
            <MetricCard icon={CheckCircle2} label={t('scheduledTasks')} value={`${scheduledCount}`} variant="success" subtext={`of ${plan.schedule.length} days`} />
          </div>

          <div className="rounded-xl border border-border gradient-card shadow-card p-5">
            <h3 className="font-display font-semibold text-foreground mb-1">7-Day Optimized Schedule</h3>
            <p className="text-xs text-muted-foreground mb-4">{selectedFarm.farm_size} {t('acres')} · {selectedFarm.soil_type} · {selectedFarm.location} · {selectedFarm.irrigation_method || 'Flood'}</p>
            <div className="space-y-3">
              {plan.schedule.map((s, i) => (
                <motion.div key={s.date} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
                  className={`flex items-center gap-4 p-4 rounded-lg border ${s.action === 'irrigate' ? 'border-info/20 bg-info/5' : s.action === 'skip' ? 'border-muted bg-muted/30 opacity-70' : 'border-warning/20 bg-warning/5'}`}>
                  <Droplets className={`w-5 h-5 ${s.action === 'skip' ? 'text-muted-foreground' : s.action === 'monitor' ? 'text-warning' : 'text-info'}`} />
                  <div className="flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-display font-semibold text-foreground">{s.day}</span>
                      <span className="text-xs text-muted-foreground">{s.date}</span>
                      <span className={`text-[10px] uppercase px-2 py-0.5 rounded-full font-medium ${s.action === 'irrigate' ? 'bg-info/15 text-info' : s.action === 'skip' ? 'bg-muted text-muted-foreground' : 'bg-warning/15 text-warning'}`}>{s.action}</span>
                    </div>
                    <p className="text-sm text-muted-foreground mt-0.5">{s.reason}</p>
                  </div>
                  <div className="text-right text-sm">
                    <p className="font-medium text-foreground">{s.action === 'skip' ? '—' : `${s.amountMm}mm`}</p>
                    {s.time && <p className="text-xs text-muted-foreground">{s.time}</p>}
                    {s.durationMin && <p className="text-xs text-muted-foreground">{s.durationMin} min</p>}
                  </div>
                </motion.div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-border gradient-card shadow-card p-5">
            <h3 className="font-display font-semibold text-foreground mb-3">Factors considered</h3>
            <div className="flex flex-wrap gap-2">
              {plan.factorsConsidered.map((f, i) => (
                <span key={i} className="text-xs px-3 py-1 rounded-full bg-muted text-muted-foreground">{f}</span>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
