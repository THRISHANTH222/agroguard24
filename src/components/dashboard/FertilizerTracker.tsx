import { useState, useEffect } from 'react';
import { Plus, Loader2, Trash2, Calendar, FlaskConical } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar as CalendarComponent } from '@/components/ui/calendar';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';

interface FertilizerApplication {
  id: string;
  fertilizer_name: string;
  quantity: number;
  unit: string;
  application_date: string;
  notes: string | null;
}

interface Props {
  farmId: string;
}

export default function FertilizerTracker({ farmId }: Props) {
  const { user } = useAuth();
  const [applications, setApplications] = useState<FertilizerApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [date, setDate] = useState<Date>(new Date());
  const [form, setForm] = useState({
    fertilizerName: '',
    quantity: '',
    unit: 'kg',
    notes: '',
  });

  useEffect(() => {
    loadApplications();
  }, [farmId]);

  const loadApplications = async () => {
    try {
      const { data, error } = await supabase
        .from('fertilizer_applications')
        .select('*')
        .eq('farm_id', farmId)
        .order('application_date', { ascending: false })
        .limit(10);

      if (error) throw error;
      setApplications(data || []);
    } catch (err) {
      console.error('Failed to load fertilizer applications:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    const quantity = parseFloat(form.quantity);
    if (!Number.isFinite(quantity) || quantity <= 0) {
      toast.error('Please enter a valid quantity');
      return;
    }

    setSaving(true);
    try {
      const { error } = await supabase.from('fertilizer_applications').insert({
        farm_id: farmId,
        user_id: user.id,
        fertilizer_name: form.fertilizerName.trim(),
        quantity,
        unit: form.unit,
        application_date: format(date, 'yyyy-MM-dd'),
        notes: form.notes.trim() || null,
      });

      if (error) throw error;

      toast.success('Fertilizer application logged');
      setForm({ fertilizerName: '', quantity: '', unit: 'kg', notes: '' });
      setDate(new Date());
      setShowForm(false);
      loadApplications();
    } catch (err: any) {
      toast.error(err.message || 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  const deleteApplication = async (id: string) => {
    try {
      const { error } = await supabase.from('fertilizer_applications').delete().eq('id', id);
      if (error) throw error;
      toast.success('Entry deleted');
      loadApplications();
    } catch (err) {
      toast.error('Failed to delete');
    }
  };

  return (
    <div className="rounded-xl border border-border gradient-card shadow-card p-5">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <FlaskConical className="w-5 h-5 text-primary" />
          <h3 className="font-display font-semibold text-foreground">Fertilizer Tracker</h3>
        </div>
        <Button variant="outline" size="sm" onClick={() => setShowForm(!showForm)} className="gap-1">
          <Plus className="w-4 h-4" /> Add
        </Button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="mb-4 p-4 rounded-lg bg-accent/50 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Fertilizer Name</label>
              <input
                type="text"
                placeholder="e.g., Urea, DAP"
                value={form.fertilizerName}
                onChange={(e) => setForm(prev => ({ ...prev, fertilizerName: e.target.value }))}
                required
                className="w-full px-3 py-2 rounded-lg border border-input bg-background text-foreground text-sm"
              />
            </div>
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Date</label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" className={cn("w-full justify-start text-left font-normal", !date && "text-muted-foreground")}>
                    <Calendar className="mr-2 h-4 w-4" />
                    {format(date, "PPP")}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <CalendarComponent
                    mode="single"
                    selected={date}
                    onSelect={(d) => d && setDate(d)}
                    initialFocus
                    className="p-3 pointer-events-auto"
                  />
                </PopoverContent>
              </Popover>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Quantity</label>
              <input
                type="number"
                placeholder="e.g., 50"
                value={form.quantity}
                onChange={(e) => setForm(prev => ({ ...prev, quantity: e.target.value }))}
                required
                className="w-full px-3 py-2 rounded-lg border border-input bg-background text-foreground text-sm"
              />
            </div>
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Unit</label>
              <select
                value={form.unit}
                onChange={(e) => setForm(prev => ({ ...prev, unit: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border border-input bg-background text-foreground text-sm"
              >
                <option value="kg">kg</option>
                <option value="bags">bags</option>
                <option value="liters">liters</option>
              </select>
            </div>
          </div>
          <div>
            <label className="text-xs text-muted-foreground mb-1 block">Notes (optional)</label>
            <input
              type="text"
              placeholder="e.g., Applied to Field A"
              value={form.notes}
              onChange={(e) => setForm(prev => ({ ...prev, notes: e.target.value }))}
              className="w-full px-3 py-2 rounded-lg border border-input bg-background text-foreground text-sm"
            />
          </div>
          <Button type="submit" disabled={saving} className="w-full gap-2">
            {saving ? <><Loader2 className="w-4 h-4 animate-spin" /> Saving...</> : 'Log Application'}
          </Button>
        </form>
      )}

      {loading ? (
        <div className="flex justify-center py-4">
          <Loader2 className="w-5 h-5 animate-spin text-primary" />
        </div>
      ) : applications.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-4">No fertilizer applications logged yet.</p>
      ) : (
        <div className="space-y-2">
          {applications.map((app) => (
            <div key={app.id} className="flex items-center justify-between p-3 rounded-lg bg-accent/30">
              <div>
                <p className="text-sm font-medium text-foreground">{app.fertilizer_name}</p>
                <p className="text-xs text-muted-foreground">
                  {app.quantity} {app.unit} · {format(new Date(app.application_date), 'MMM d, yyyy')}
                </p>
                {app.notes && <p className="text-xs text-muted-foreground/70 mt-0.5">{app.notes}</p>}
              </div>
              <Button variant="ghost" size="icon" onClick={() => deleteApplication(app.id)} className="h-8 w-8">
                <Trash2 className="w-3.5 h-3.5 text-muted-foreground hover:text-destructive" />
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
