import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { mockTasks, type Task } from '@/data/mockData';
import { Droplets, FlaskConical, Bug, Wheat, Search, CheckCircle2, Clock, AlertCircle } from 'lucide-react';

const typeIcons = {
  irrigation: Droplets,
  fertilizer: FlaskConical,
  pest: Bug,
  harvest: Wheat,
  inspection: Search,
};

const priorityStyles = {
  low: 'bg-muted text-muted-foreground',
  medium: 'bg-warning/15 text-warning',
  high: 'bg-destructive/15 text-destructive',
  critical: 'bg-destructive/25 text-destructive font-bold',
};

const statusIcons = {
  pending: Clock,
  'in-progress': AlertCircle,
  completed: CheckCircle2,
};

export default function TasksPage() {
  const [tasks, setTasks] = useState<Task[]>(mockTasks);
  const [filter, setFilter] = useState<string>('all');

  const filtered = filter === 'all' ? tasks : tasks.filter(t => t.status === filter);

  const completeTask = (id: string) => {
    setTasks(prev => prev.map(t => t.id === id ? { ...t, status: 'completed' as const } : t));
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-display font-bold text-foreground">Farm Tasks</h1>
        <p className="text-sm text-muted-foreground mt-1">AI-generated action items for your farm</p>
      </div>

      <div className="flex gap-2">
        {['all', 'pending', 'in-progress', 'completed'].map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              filter === f
                ? 'bg-primary text-primary-foreground'
                : 'bg-card text-muted-foreground hover:bg-accent'
            }`}
          >
            {f === 'all' ? 'All' : f.charAt(0).toUpperCase() + f.slice(1)}
          </button>
        ))}
      </div>

      <AnimatePresence mode="popLayout">
        <div className="space-y-3">
          {filtered.map((task, i) => {
            const TypeIcon = typeIcons[task.type];
            const StatusIcon = statusIcons[task.status];
            return (
              <motion.div
                key={task.id}
                layout
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ delay: i * 0.05 }}
                className={`rounded-xl border gradient-card shadow-card p-5 ${
                  task.status === 'completed' ? 'opacity-60' : ''
                }`}
              >
                <div className="flex items-start gap-4">
                  <div className={`p-2.5 rounded-lg ${
                    task.type === 'irrigation' ? 'bg-info/10 text-info' :
                    task.type === 'fertilizer' ? 'bg-success/10 text-success' :
                    task.type === 'pest' ? 'bg-destructive/10 text-destructive' :
                    task.type === 'harvest' ? 'bg-warning/10 text-warning' :
                    'bg-muted text-muted-foreground'
                  }`}>
                    <TypeIcon className="w-5 h-5" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className={`font-display font-semibold text-foreground ${task.status === 'completed' ? 'line-through' : ''}`}>
                        {task.title}
                      </h3>
                      <span className={`text-[10px] uppercase px-2 py-0.5 rounded-full ${priorityStyles[task.priority]}`}>
                        {task.priority}
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground mt-1">{task.description}</p>
                    <div className="flex items-center gap-4 mt-3 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1"><StatusIcon className="w-3 h-3" /> {task.status}</span>
                      <span>📍 {task.field}</span>
                      <span>⏰ {task.dueDate}</span>
                      <span>🤖 {task.agent}</span>
                    </div>
                  </div>
                  {task.status !== 'completed' && (
                    <button
                      onClick={() => completeTask(task.id)}
                      className="px-3 py-1.5 text-xs font-medium rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
                    >
                      Complete
                    </button>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      </AnimatePresence>
    </div>
  );
}
