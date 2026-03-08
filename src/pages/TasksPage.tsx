import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { mockTasks, type Task } from '@/data/mockData';
import { Droplets, FlaskConical, Bug, Wheat, Search, CheckCircle2, Clock, AlertCircle, Plus, Leaf, ChevronDown, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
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

function generateFarmTasks(farm: FarmRow): Task[] {
  const tasks: Task[] = [];
  let id = 1;

  // Irrigation task based on soil
  const drysoils = ['Sandy', 'Red Soil', 'Laterite'];
  if (drysoils.includes(farm.soil_type)) {
    tasks.push({
      id: `ft-${id++}`,
      title: `Irrigate ${farm.name} fields`,
      description: `${farm.soil_type} soil drains fast. Apply supplemental irrigation for ${farm.current_crop}.`,
      field: 'Field A',
      priority: 'high',
      status: 'pending',
      dueDate: 'Tomorrow, 6:00 AM',
      agent: 'Irrigation Optimizer',
      type: 'irrigation',
    });
  } else {
    tasks.push({
      id: `ft-${id++}`,
      title: `Check soil moisture levels`,
      description: `Routine check for ${farm.current_crop} on ${farm.soil_type} in ${farm.location}.`,
      field: 'Field A',
      priority: 'medium',
      status: 'pending',
      dueDate: 'Tomorrow',
      agent: 'Irrigation Optimizer',
      type: 'irrigation',
    });
  }

  // Fertilizer task
  tasks.push({
    id: `ft-${id++}`,
    title: `Apply fertilizer for ${farm.current_crop}`,
    description: `Based on ${farm.soil_type} nutrient profile, supplement NPK for optimal ${farm.current_crop} growth.`,
    field: 'Field B',
    priority: 'medium',
    status: 'pending',
    dueDate: 'In 2 days',
    agent: 'Fertilizer Optimizer',
    type: 'fertilizer',
  });

  // Pest inspection for susceptible crops
  const pestCrops = ['Rice', 'Cotton', 'Sugarcane', 'Groundnut'];
  if (pestCrops.includes(farm.current_crop)) {
    tasks.push({
      id: `ft-${id++}`,
      title: `Inspect for pests on ${farm.current_crop}`,
      description: `${farm.current_crop} in ${farm.location} is susceptible to seasonal pests. Inspect all fields.`,
      field: 'All Fields',
      priority: 'critical',
      status: 'in-progress',
      dueDate: 'Today',
      agent: 'Risk Detection',
      type: 'pest',
    });
  }

  // Harvest planning
  tasks.push({
    id: `ft-${id++}`,
    title: `Plan ${farm.current_crop} harvest schedule`,
    description: `Review crop maturity index for ${farm.farm_size} acres and plan harvest logistics.`,
    field: 'All Fields',
    priority: 'low',
    status: 'pending',
    dueDate: 'Next week',
    agent: 'Crop Intelligence',
    type: 'harvest',
  });

  // General inspection
  tasks.push({
    id: `ft-${id++}`,
    title: `Field inspection — ${farm.name}`,
    description: `Walk-through inspection of irrigation lines, drainage, and crop health across ${farm.farm_size} acres.`,
    field: 'All Fields',
    priority: 'low',
    status: 'pending',
    dueDate: 'In 3 days',
    agent: 'Monitoring Agent',
    type: 'inspection',
  });

  return tasks;
}

const defaultNewTask = {
  title: '',
  description: '',
  field: '',
  priority: 'medium' as Task['priority'],
  type: 'inspection' as Task['type'],
  dueDate: '',
};

export default function TasksPage() {
  const { user } = useAuth();
  const [farms, setFarms] = useState<FarmRow[]>([]);
  const [selectedFarm, setSelectedFarm] = useState<FarmRow | null>(null);
  const [tasks, setTasks] = useState<Task[]>(mockTasks);
  const [filter, setFilter] = useState<string>('all');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [newTask, setNewTask] = useState(defaultNewTask);
  const [farmLoading, setFarmLoading] = useState(true);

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
      setFarmLoading(false);
    };
    load();
  }, [user]);

  // Generate tasks when farm changes
  useEffect(() => {
    if (selectedFarm) {
      setTasks(generateFarmTasks(selectedFarm));
    }
  }, [selectedFarm?.id]);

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

  if (farmLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-display font-bold text-foreground">Farm Tasks</h1>
          <p className="text-sm text-muted-foreground mt-1">
            {selectedFarm
              ? `Tasks for ${selectedFarm.name} · ${selectedFarm.current_crop} on ${selectedFarm.soil_type}`
              : 'Register a farm to get personalized tasks'}
          </p>
        </div>
        <div className="flex items-center gap-2">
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
      </div>

      {/* Farm context */}
      {selectedFarm && (
        <div className="rounded-lg border border-border bg-accent/30 p-3 flex items-center gap-4 text-sm flex-wrap">
          <span className="text-muted-foreground">Farm:</span>
          <span className="font-medium text-foreground">{selectedFarm.name}</span>
          <span className="text-muted-foreground">·</span>
          <span className="text-muted-foreground">{selectedFarm.soil_type}</span>
          <span className="text-muted-foreground">·</span>
          <span className="text-muted-foreground">{selectedFarm.current_crop}</span>
          <span className="text-muted-foreground">·</span>
          <span className="text-muted-foreground">{selectedFarm.location}</span>
        </div>
      )}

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
