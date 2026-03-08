import { motion } from 'framer-motion';
import type { AgentStatus } from '@/data/mockData';

const statusColors = {
  active: 'bg-success',
  idle: 'bg-muted-foreground/40',
  processing: 'bg-info',
  alert: 'bg-destructive',
};

const statusBg = {
  active: 'border-success/20',
  idle: 'border-border',
  processing: 'border-info/20',
  alert: 'border-destructive/20',
};

export default function AgentCard({ agent, index }: { agent: AgentStatus; index: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
      className={`rounded-xl border gradient-card shadow-card p-5 hover:shadow-elevated transition-shadow ${statusBg[agent.status]}`}
    >
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-3">
          <span className="text-2xl">{agent.icon}</span>
          <div>
            <h3 className="font-display font-semibold text-sm text-foreground">{agent.name}</h3>
            <div className="flex items-center gap-1.5 mt-1">
              <span className={`w-2 h-2 rounded-full ${statusColors[agent.status]} ${agent.status === 'active' || agent.status === 'processing' ? 'animate-pulse-dot' : ''}`} />
              <span className="text-xs text-muted-foreground capitalize">{agent.status}</span>
            </div>
          </div>
        </div>
      </div>

      <p className="text-xs text-muted-foreground mb-3">{agent.lastAction}</p>
      <p className="text-[10px] text-muted-foreground/60 mb-3">{agent.lastActionTime}</p>

      {agent.metrics && (
        <div className="flex gap-3 pt-3 border-t border-border">
          {agent.metrics.map((m) => (
            <div key={m.label}>
              <p className="text-sm font-display font-bold text-foreground">{m.value}</p>
              <p className="text-[10px] text-muted-foreground">{m.label}</p>
            </div>
          ))}
        </div>
      )}
    </motion.div>
  );
}
