import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { UserPlus, MapPin, Ruler, Layers, Wheat, CheckCircle2, Loader2, Navigation, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';

interface Farm {
  id: string;
  name: string;
  location: string;
  farm_size: number;
  soil_type: string;
  current_crop: string;
  crop_history: string[] | null;
  latitude: number | null;
  longitude: number | null;
}

export default function FarmRegister() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [farms, setFarms] = useState<Farm[]>([]);
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(true);
  const [gettingLocation, setGettingLocation] = useState(false);
  const [form, setForm] = useState({
    name: '', location: '', farmSize: '', soilType: '', currentCrop: '', cropHistory: '',
    latitude: null as number | null, longitude: null as number | null,
  });

  useEffect(() => {
    if (!user) return;
    loadFarms();
  }, [user]);

  const loadFarms = async () => {
    if (!user) return;
    
    try {
      const { data, error } = await supabase
        .from('farms')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setFarms((data || []) as Farm[]);
    } catch (err: any) {
      toast.error('Failed to load farms');
    } finally {
      setChecking(false);
    }
  };

  const getLocation = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported by your browser');
      return;
    }

    setGettingLocation(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setForm(prev => ({
          ...prev,
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        }));
        toast.success('Location captured successfully!');
        setGettingLocation(false);
      },
      (error) => {
        console.error('Geolocation error:', error);
        toast.error('Failed to get location. Please enable location access.');
        setGettingLocation(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    const farmSize = parseFloat(form.farmSize);
    if (!Number.isFinite(farmSize) || farmSize <= 0) {
      toast.error('Farm size must be greater than 0');
      return;
    }

    if (!form.latitude || !form.longitude) {
      toast.error('Please capture farm location using GPS');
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
        latitude: form.latitude,
        longitude: form.longitude,
      };

      const { error } = await supabase.from('farms').insert(payload);
      if (error) throw error;

      toast.success('Farm added successfully!');
      setForm({ name: '', location: '', farmSize: '', soilType: '', currentCrop: '', cropHistory: '', latitude: null, longitude: null });
      loadFarms();
    } catch (err: any) {
      toast.error(err.message || 'Failed to save farm');
    } finally {
      setLoading(false);
    }
  };

  const deleteFarm = async (farmId: string) => {
    if (!confirm('Are you sure you want to delete this farm?')) return;
    
    try {
      const { error } = await supabase.from('farms').delete().eq('id', farmId).eq('user_id', user?.id);
      if (error) throw error;
      toast.success('Farm deleted');
      loadFarms();
    } catch (err: any) {
      toast.error('Failed to delete farm');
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

  const fields = [
    { key: 'name', label: 'Farm Name', icon: UserPlus, placeholder: 'e.g., Green Valley Farm', type: 'text' },
    { key: 'location', label: 'Location', icon: MapPin, placeholder: 'e.g., Punjab, India', type: 'text' },
    { key: 'farmSize', label: 'Farm Size (acres)', icon: Ruler, placeholder: 'e.g., 25', type: 'number' },
    { key: 'soilType', label: 'Soil Type', icon: Layers, placeholder: 'e.g., Alluvial, Clay, Sandy', type: 'text' },
    { key: 'currentCrop', label: 'Current Crop', icon: Wheat, placeholder: 'e.g., Wheat', type: 'text' },
    { key: 'cropHistory', label: 'Crop History (comma separated)', icon: Wheat, placeholder: 'e.g., Wheat, Rice, Maize', type: 'text' },
  ];

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-display font-bold text-foreground">Farm Management</h1>
          <p className="text-sm text-muted-foreground mt-1">Add and manage your farms with GPS location</p>
        </div>
        {farms.length > 0 && (
          <Button onClick={() => navigate('/dashboard')} className="gap-2">
            <CheckCircle2 className="w-4 h-4" /> Go to Dashboard
          </Button>
        )}
      </div>

      {/* Existing Farms List */}
      {farms.length > 0 && (
        <div className="rounded-xl border border-border gradient-card shadow-card p-5">
          <h3 className="font-display font-semibold text-foreground mb-4">Your Farms ({farms.length})</h3>
          <div className="grid gap-3">
            {farms.map((farm) => (
              <div key={farm.id} className="flex items-center justify-between p-4 rounded-lg bg-accent/50">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-full bg-primary/15 flex items-center justify-center">
                    <Wheat className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <p className="font-medium text-foreground">{farm.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {farm.location} · {farm.farm_size} acres · {farm.current_crop}
                    </p>
                    {farm.latitude && farm.longitude && (
                      <p className="text-xs text-muted-foreground/70">
                        📍 {farm.latitude.toFixed(4)}, {farm.longitude.toFixed(4)}
                      </p>
                    )}
                  </div>
                </div>
                <Button variant="ghost" size="icon" onClick={() => deleteFarm(farm.id)} className="text-destructive hover:text-destructive">
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Add New Farm Form */}
      <form onSubmit={handleSubmit} className="rounded-xl border border-border gradient-card shadow-card p-6 space-y-5">
        <div className="flex items-center gap-2">
          <Plus className="w-5 h-5 text-primary" />
          <h3 className="font-display font-semibold text-foreground">Add New Farm</h3>
        </div>

        {fields.map((f, i) => (
          <motion.div key={f.key} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
            <label className="flex items-center gap-2 text-sm font-medium text-foreground mb-2">
              <f.icon className="w-4 h-4 text-primary" /> {f.label}
            </label>
            <input
              type={f.type}
              placeholder={f.placeholder}
              value={form[f.key as keyof typeof form] as string}
              onChange={(e) => update(f.key, e.target.value)}
              required
              className="w-full px-4 py-2.5 rounded-lg border border-input bg-background text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-ring text-sm"
            />
          </motion.div>
        ))}

        {/* GPS Location */}
        <div>
          <label className="flex items-center gap-2 text-sm font-medium text-foreground mb-2">
            <Navigation className="w-4 h-4 text-primary" /> GPS Location
          </label>
          <div className="flex gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={getLocation}
              disabled={gettingLocation}
              className="gap-2"
            >
              {gettingLocation ? (
                <><Loader2 className="w-4 h-4 animate-spin" /> Getting Location...</>
              ) : (
                <><Navigation className="w-4 h-4" /> Capture Location</>
              )}
            </Button>
            {form.latitude && form.longitude && (
              <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-success/15 text-success text-sm">
                <CheckCircle2 className="w-4 h-4" />
                {form.latitude.toFixed(4)}, {form.longitude.toFixed(4)}
              </div>
            )}
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-3 rounded-lg bg-primary text-primary-foreground font-display font-semibold text-sm hover:bg-primary/90 shadow-glow-primary transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
        >
          {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Saving...</> : 'Add Farm'}
        </button>
      </form>
    </div>
  );
}
