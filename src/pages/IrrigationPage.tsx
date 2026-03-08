import { motion } from 'framer-motion';
import { Droplets, Clock, TrendingDown, CheckCircle2 } from 'lucide-react';
import MetricCard from '@/components/dashboard/MetricCard';

const schedule = [
  { field: 'Field A', time: 'Tomorrow, 6:00 AM', amount: '25mm', duration: '45 min', reason: 'Soil moisture at 28% (critical)', status: 'scheduled' },
  { field: 'Field B', time: 'Tomorrow, 7:30 AM', amount: '15mm', duration: '30 min', reason: 'Preventive irrigation before heat wave', status: 'scheduled' },
  { field: 'Field C', time: 'Day 3, 6:00 AM', amount: '20mm', duration: '35 min', reason: 'Post-rainfall moisture top-up', status: 'planned' },
  { field: 'Field D', time: 'Skipped', amount: '0mm', duration: '-', reason: 'Sufficient rainfall expected (45mm)', status: 'skipped' },
];

export default function IrrigationPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-display font-bold text-foreground">Irrigation Advisor</h1>
        <p className="text-sm text-muted-foreground mt-1">AI-optimized watering schedule using evapotranspiration models</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard icon={Droplets} label="Water Saved This Month" value="32%" variant="info" trend="up" trendValue="8%" />
        <MetricCard icon={TrendingDown} label="Cost Reduction" value="₹12,400" variant="success" subtext="vs conventional irrigation" />
        <MetricCard icon={Clock} label="Next Irrigation" value="6:00 AM" variant="default" subtext="Field A - Tomorrow" />
        <MetricCard icon={CheckCircle2} label="Efficiency Score" value="94%" variant="success" trend="up" trendValue="3%" />
      </div>

      <div className="rounded-xl border border-border gradient-card shadow-card p-5">
        <h3 className="font-display font-semibold text-foreground mb-4">Optimized Irrigation Schedule</h3>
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
