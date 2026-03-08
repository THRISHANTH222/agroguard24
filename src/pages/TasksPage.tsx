import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { mockTasks, type Task } from '@/data/mockData';
import { Droplets, FlaskConical, Bug, Wheat, Search, CheckCircle2, Clock, AlertCircle, Plus, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';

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

const defaultNewTask = {
  title: '',
  description: '',
  field: '',
  priority: 'medium' as Task['priority'],
  type: 'inspection' as Task['type'],
  dueDate: '',
};

export default function TasksPage() {
  const [tasks, setTasks] = useState<Task[]>(mockTasks);
  const [filter, setFilter] = useState<string>('all');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [newTask, setNewTask] = useState(defaultNewTask);

  const filtered = filter === 'all' ? tasks : tasks.filter(t => t.status === filter);

  const completeTask = (id: string) => {
    setTasks(prev => prev.map(t => t.id === id ? { ...t, status: 'completed' as const } : t));
  };

  const reopenTask = (id: string) => {
    setTasks(prev => prev.map(t => t.id === id ? { ...t, status: 'pending' as const } : t));
  };

  const addTask = () => {
    if (!newTask.title.trim()) return;
    const task: Task = {
      id: `t-${Date.now()}`,
      title: newTask.title,
      description: newTask.description || 'No description provided.',
      field: newTask.field || 'General',
      priority: newTask.priority,
      status: 'pending',
      dueDate: newTask.dueDate || 'No due date',
      agent: 'Manual',
      type: newTask.type,
    };
    setTasks(prev => [task, ...prev]);
    setNewTask(defaultNewTask);
    setDialogOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-display font-bold text-foreground">Farm Tasks</h1>
          <p className="text-sm text-muted-foreground mt-1">AI-generated action items for your farm</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <Plus className="w-4 h-4" /> Add Task
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Add New Task</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 pt-2">
              <div>
                <Label htmlFor="task-title">Title *</Label>
                <Input id="task-title" placeholder="e.g. Irrigate Field A" value={newTask.title} onChange={e => setNewTask(p => ({ ...p, title: e.target.value }))} />
              </div>
              <div>
                <Label htmlFor="task-desc">Description</Label>
                <Textarea id="task-desc" placeholder="Details about the task..." value={newTask.description} onChange={e => setNewTask(p => ({ ...p, description: e.target.value }))} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Type</Label>
                  <Select value={newTask.type} onValueChange={v => setNewTask(p => ({ ...p, type: v as Task['type'] }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="irrigation">Irrigation</SelectItem>
                      <SelectItem value="fertilizer">Fertilizer</SelectItem>
                      <SelectItem value="pest">Pest Control</SelectItem>
                      <SelectItem value="harvest">Harvest</SelectItem>
                      <SelectItem value="inspection">Inspection</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Priority</Label>
                  <Select value={newTask.priority} onValueChange={v => setNewTask(p => ({ ...p, priority: v as Task['priority'] }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="low">Low</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="high">High</SelectItem>
                      <SelectItem value="critical">Critical</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="task-field">Field</Label>
                  <Input id="task-field" placeholder="e.g. Field A" value={newTask.field} onChange={e => setNewTask(p => ({ ...p, field: e.target.value }))} />
                </div>
                <div>
                  <Label htmlFor="task-due">Due Date</Label>
                  <Input id="task-due" placeholder="e.g. Tomorrow" value={newTask.dueDate} onChange={e => setNewTask(p => ({ ...p, dueDate: e.target.value }))} />
                </div>
              </div>
              <Button onClick={addTask} className="w-full" disabled={!newTask.title.trim()}>Create Task</Button>
            </div>
          </DialogContent>
        </Dialog>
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
                  <div className="flex gap-2">
                    {task.status === 'completed' ? (
                      <button
                        onClick={() => reopenTask(task.id)}
                        className="px-3 py-1.5 text-xs font-medium rounded-lg bg-muted text-muted-foreground hover:bg-accent transition-colors"
                      >
                        Reopen
                      </button>
                    ) : (
                      <button
                        onClick={() => completeTask(task.id)}
                        className="px-3 py-1.5 text-xs font-medium rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
                      >
                        Complete
                      </button>
                    )}
                  </div>
                </div>
              </motion.div>
            );
          })}
          {filtered.length === 0 && (
            <div className="text-center py-12 text-muted-foreground">
              <p className="text-sm">No tasks found for this filter.</p>
            </div>
          )}
        </div>
      </AnimatePresence>
    </div>
  );
}
