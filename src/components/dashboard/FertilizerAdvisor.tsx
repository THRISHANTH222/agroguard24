import { useState } from 'react';
import { Sparkles, Loader2, FlaskConical, AlertTriangle, CloudRain, CheckCircle2, Calendar } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useLanguage } from '@/contexts/LanguageContext';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { format } from 'date-fns';

interface Props { farmId: string; }

interface Product { name: string; quantityKg: number; method: string; timing: string; rationale: string; }
interface ScheduleItem { date: string; action: 'apply' | 'skip' | 'monitor'; product?: string; reason: string; }
interface Plan {
  summary: string;
  applyNow: boolean;
  rainfallAlert: { level: 'none' | 'caution' | 'high'; message: string };
  npkRecommendation: { nitrogenKgPerAcre: number; phosphorusKgPerAcre: number; potassiumKgPerAcre: number };
  products: Product[];
  schedule: ScheduleItem[];
  factorsConsidered: string[];
}

export default function FertilizerAdvisor({ farmId }: Props) {
  const { language } = useLanguage();
  const [loading, setLoading] = useState(false);
  const [plan, setPlan] = useState<Plan | null>(null);

  const generate = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('fertilizer-advisor', { body: { farmId, language } });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      setPlan(data.plan);
    } catch (e: any) {
      toast.error(e?.message || 'Failed to generate fertilizer plan');
    } finally {
      setLoading(false);
    }
  };

  const alertStyle = plan?.rainfallAlert.level === 'high'
    ? 'bg-destructive/10 border-destructive/30 text-destructive'
    : plan?.rainfallAlert.level === 'caution'
    ? 'bg-warning/10 border-warning/30 text-warning'
    : 'bg-success/10 border-success/30 text-success';

  return (
    <div className="rounded-xl border border-border gradient-card shadow-card p-5">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <FlaskConical className="w-5 h-5 text-primary" />
          <h3 className="font-display font-semibold text-foreground">Fertilizer Advisor</h3>
        </div>
        <Button size="sm" onClick={generate} disabled={loading} className="gap-1">
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
          {plan ? 'Refresh' : 'Generate'}
        </Button>
      </div>

      {!plan && !loading && (
        <p className="text-sm text-muted-foreground py-2">
          Get an AI-optimized fertilizer dosage based on your crop, soil nutrients, satellite data, weather, and rainfall forecast.
        </p>
      )}

      {plan && (
        <div className="space-y-4">
          <div className={`flex gap-2 p-3 rounded-lg border ${alertStyle}`}>
            {plan.rainfallAlert.level === 'high' ? <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
              : plan.rainfallAlert.level === 'caution' ? <CloudRain className="w-5 h-5 shrink-0 mt-0.5" />
              : <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />}
            <div className="text-xs">
              <p className="font-semibold uppercase tracking-wide mb-0.5">
                {plan.rainfallAlert.level === 'high' ? 'Heavy Rain Warning' : plan.rainfallAlert.level === 'caution' ? 'Rain Caution' : 'Safe to Apply'}
              </p>
              <p className="text-foreground/90">{plan.rainfallAlert.message}</p>
            </div>
          </div>

          <p className="text-sm text-foreground/90">{plan.summary}</p>

          <div className="grid grid-cols-3 gap-2">
            {[
              { label: 'N', value: plan.npkRecommendation.nitrogenKgPerAcre, color: 'bg-primary/10 text-primary' },
              { label: 'P', value: plan.npkRecommendation.phosphorusKgPerAcre, color: 'bg-info/10 text-info' },
              { label: 'K', value: plan.npkRecommendation.potassiumKgPerAcre, color: 'bg-secondary/20 text-secondary-foreground' },
            ].map((n) => (
              <div key={n.label} className={`rounded-lg p-3 text-center ${n.color}`}>
                <p className="text-[10px] font-medium uppercase tracking-wide">{n.label} kg/acre</p>
                <p className="text-xl font-display font-bold mt-1">{n.value}</p>
              </div>
            ))}
          </div>

          <div>
            <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Recommended Products</h4>
            <div className="space-y-2">
              {plan.products.map((p, i) => (
                <div key={i} className="p-3 rounded-lg bg-accent/40">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <p className="text-sm font-semibold text-foreground">{p.name}</p>
                    <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-primary/15 text-primary">{p.quantityKg} kg</span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">{p.method} · {p.timing}</p>
                  <p className="text-xs text-foreground/80 mt-1">{p.rationale}</p>
                </div>
              ))}
            </div>
          </div>

          {plan.schedule.length > 0 && (
            <div>
              <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" /> 7-Day Schedule
              </h4>
              <div className="space-y-1.5">
                {plan.schedule.map((s, i) => (
                  <div key={i} className="flex items-start gap-2 p-2 rounded-md bg-muted/40 text-xs">
                    <span className={`px-2 py-0.5 rounded font-semibold uppercase text-[10px] shrink-0 ${
                      s.action === 'apply' ? 'bg-success/20 text-success' :
                      s.action === 'skip' ? 'bg-destructive/20 text-destructive' :
                      'bg-warning/20 text-warning'
                    }`}>{s.action}</span>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-foreground">
                        {(() => { try { return format(new Date(s.date), 'EEE, MMM d'); } catch { return s.date; } })()}
                        {s.product ? ` · ${s.product}` : ''}
                      </p>
                      <p className="text-muted-foreground">{s.reason}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <details className="text-xs">
            <summary className="cursor-pointer text-muted-foreground hover:text-foreground">Factors considered</summary>
            <ul className="list-disc list-inside mt-2 space-y-0.5 text-muted-foreground">
              {plan.factorsConsidered.map((f, i) => <li key={i}>{f}</li>)}
            </ul>
          </details>
        </div>
      )}
    </div>
  );
}
