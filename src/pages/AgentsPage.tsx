import { mockAgents } from '@/data/mockData';
import AgentCard from '@/components/agents/AgentCard';
import { motion } from 'framer-motion';

export default function AgentsPage() {
  const active = mockAgents.filter(a => a.status === 'active' || a.status === 'processing').length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-display font-bold text-foreground">Multi-Agent AI System</h1>
        <p className="text-sm text-muted-foreground mt-1">
          {active} of {mockAgents.length} agents actively processing · Autonomous farm management
        </p>
      </div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="rounded-xl gradient-hero p-5 text-primary-foreground"
      >
        <h2 className="font-display font-bold text-lg mb-2">Agent Pipeline</h2>
        <div className="flex items-center gap-2 text-xs overflow-x-auto pb-2">
          {mockAgents.map((agent, i) => (
            <div key={agent.id} className="flex items-center gap-2">
              <div className={`px-3 py-1.5 rounded-full border text-center whitespace-nowrap ${
                agent.status === 'active' ? 'border-success/50 bg-success/20' :
                agent.status === 'processing' ? 'border-info/50 bg-info/20' :
                agent.status === 'alert' ? 'border-destructive/50 bg-destructive/20' :
                'border-sidebar-border bg-sidebar-accent/30'
              }`}>
                {agent.icon} {agent.name.split(' ')[0]}
              </div>
              {i < mockAgents.length - 1 && <span className="text-sidebar-foreground/40">→</span>}
            </div>
          ))}
        </div>
      </motion.div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {mockAgents.map((agent, i) => (
          <AgentCard key={agent.id} agent={agent} index={i} />
        ))}
      </div>
    </div>
  );
}
