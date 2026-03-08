import { motion } from 'framer-motion';
import { AlertTriangle, Droplets, Bug, Leaf, CloudRain } from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';
import type { RiskAlert } from '@/data/mockData';

const icons: Record<string, typeof AlertTriangle> = {
  'Water Stress': Droplets,
  'Pest Threat': Bug,
  'Nutrient Deficiency': Leaf,
  'Weather Alert': CloudRain,
};

const severityColors = {
  low: 'border-l-risk-low bg-risk-low/5',
  medium: 'border-l-risk-medium bg-risk-medium/5',
  high: 'border-l-risk-high bg-risk-high/5',
  critical: 'border-l-risk-critical bg-risk-critical/5',
};

const severityBadge = {
  low: 'bg-risk-low/15 text-risk-low',
  medium: 'bg-risk-medium/15 text-risk-medium',
  high: 'bg-risk-high/15 text-risk-high',
  critical: 'bg-risk-critical/15 text-risk-critical',
};

interface Props {
  alert: RiskAlert;
  index: number;
  completed?: boolean;
  onToggleComplete?: (id: string) => void;
}

export default function RiskAlertCard({ alert, index, completed, onToggleComplete }: Props) {
  const Icon = icons[alert.type] || AlertTriangle;

  return (
    <motion.div
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.1 }}
      className={`border-l-4 rounded-lg p-4 ${severityColors[alert.severity]} ${completed ? 'opacity-50' : ''}`}
    >
      <div className="flex items-start gap-3">
        {onToggleComplete && (
          <Checkbox
            checked={completed}
            onCheckedChange={() => onToggleComplete(alert.id)}
            className="mt-1"
          />
        )}
        <Icon className="w-5 h-5 mt-0.5 text-muted-foreground" />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className={`font-display font-semibold text-sm text-foreground ${completed ? 'line-through' : ''}`}>{alert.type}</span>
            <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${severityBadge[alert.severity]}`}>
              {completed ? 'resolved' : alert.severity}
            </span>
            <span className="text-xs text-muted-foreground ml-auto">{alert.field}</span>
          </div>
          <p className={`text-sm text-muted-foreground mt-1 ${completed ? 'line-through' : ''}`}>{alert.message}</p>
          <p className="text-xs text-muted-foreground/60 mt-2">{alert.timestamp}</p>
        </div>
      </div>
    </motion.div>
  );
}
