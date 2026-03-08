import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { UserPlus, MapPin, Ruler, Layers, Wheat, CheckCircle2, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useNavigate } from 'react-router-dom';

export default function FarmRegister() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(true);
  const [form, setForm] = useState({
    name: '', location: '', farmSize: '', soilType: '', currentCrop: '', cropHistory: '',
  });

  useEffect(() => {
    if (!user) return;

    const checkExistingFarm = async () => {
      const { data, error } = await supabase
        .from('farms')
        .select('id')
        .eq('user_id', user.id)
        .order('updated_at', { ascending: false })
        .limit(1);

      if (error) {
        toast.error('Failed to check existing farm profile');
        setChecking(false);
        return;
      }

      if (data && data.length > 0) {
        navigate('/dashboard', { replace: true });
        return;
      }

      setChecking(false);
    };

    checkExistingFarm();
  }, [user, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    const farmSize = parseFloat(form.farmSize);
    if (!Number.isFinite(farmSize) || farmSize <= 0) {
      toast.error('Farm size must be greater than 0');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        name: form.name.trim(),
        location: form.location.trim(),
        farm_size: farmSize,
        soil_type: form.soilType.trim(),
        current_crop: form.currentCrop.trim(),
        crop_history: form.cropHistory.split(',').map(c => c.trim()).filter(Boolean),
        user_id: user.id,
      };

      const { data: existing, error: existingError } = await supabase
        .from('farms')
        .select('id')
        .eq('user_id', user.id)
        .order('updated_at', { ascending: false })
        .limit(1);

      if (existingError) throw existingError;

      if (existing && existing.length > 0) {
        const { error } = await supabase
          .from('farms')
          .update(payload)
          .eq('id', existing[0].id)
          .eq('user_id', user.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('farms').insert(payload);
        if (error) throw error;
      }

      setSubmitted(true);
      toast.success('Farm profile saved successfully!');
      setTimeout(() => navigate('/dashboard'), 1000);
    } catch (err: any) {
      toast.error(err.message || 'Failed to save farm profile');
    } finally {
      setLoading(false);
    }
  };

  const update = (field: string, value: string) => setForm(prev => ({ ...prev, [field]: value }));

  if (checking) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (submitted) {
    return (
      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="flex flex-col items-center justify-center min-h-[60vh]">
        <div className="w-16 h-16 rounded-full bg-success/15 flex items-center justify-center mb-4">
          <CheckCircle2 className="w-8 h-8 text-success" />
        </div>
        <h2 className="font-display text-2xl font-bold text-foreground">Farm Registered!</h2>
        <p className="text-muted-foreground mt-2 text-center max-w-md">
          Redirecting to your dashboard...
        </p>
      </motion.div>
    );
  }

  const fields = [
    { key: 'name', label: 'Farmer Name', icon: UserPlus, placeholder: 'Enter your full name', type: 'text' },
    { key: 'location', label: 'Location', icon: MapPin, placeholder: 'e.g., Punjab, India', type: 'text' },
    { key: 'farmSize', label: 'Farm Size (acres)', icon: Ruler, placeholder: 'e.g., 25', type: 'number' },
    { key: 'soilType', label: 'Soil Type', icon: Layers, placeholder: 'e.g., Alluvial, Clay, Sandy', type: 'text' },
    { key: 'currentCrop', label: 'Current Crop', icon: Wheat, placeholder: 'e.g., Wheat', type: 'text' },
    { key: 'cropHistory', label: 'Crop History (comma separated)', icon: Wheat, placeholder: 'e.g., Wheat, Rice, Maize', type: 'text' },
  ];

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-display font-bold text-foreground">Welcome! Set Up Your Farm</h1>
        <p className="text-sm text-muted-foreground mt-1">Register your farm to activate the AI-powered dashboard</p>
      </div>

      <form onSubmit={handleSubmit} className="rounded-xl border border-border gradient-card shadow-card p-6 space-y-5">
        {fields.map((f, i) => (
          <motion.div key={f.key} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}>
            <label className="flex items-center gap-2 text-sm font-medium text-foreground mb-2">
              <f.icon className="w-4 h-4 text-primary" /> {f.label}
            </label>
            <input
              type={f.type}
              placeholder={f.placeholder}
              value={form[f.key as keyof typeof form]}
              onChange={(e) => update(f.key, e.target.value)}
              required
              className="w-full px-4 py-2.5 rounded-lg border border-input bg-background text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-ring text-sm"
            />
          </motion.div>
        ))}
        <button
          type="submit"
          disabled={loading}
          className="w-full py-3 rounded-lg bg-primary text-primary-foreground font-display font-semibold text-sm hover:bg-primary/90 shadow-glow-primary transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
        >
          {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Saving...</> : 'Register Farm & Go to Dashboard'}
        </button>
      </form>
    </div>
  );
}
