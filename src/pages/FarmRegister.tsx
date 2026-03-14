import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { UserPlus, MapPin, Ruler, Layers, Wheat, CheckCircle2, Loader2, Navigation, Plus, Trash2, Droplets } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';

interface Farm {
  id: string; name: string; location: string; farm_size: number; soil_type: string;
  current_crop: string; crop_history: string[] | null; latitude: number | null; longitude: number | null;
  irrigation_method: string | null;
}

const IRRIGATION_METHODS = [
  { value: 'flood', labelKey: 'irrigFlood' as const },
  { value: 'drip', labelKey: 'irrigDrip' as const },
  { value: 'sprinkler', labelKey: 'irrigSprinkler' as const },
  { value: 'furrow', labelKey: 'irrigFurrow' as const },
  { value: 'rainfed', labelKey: 'irrigRainfed' as const },
  { value: 'center_pivot', labelKey: 'irrigCenterPivot' as const },
];

export default function FarmRegister() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [farms, setFarms] = useState<Farm[]>([]);
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(true);
  const [gettingLocation, setGettingLocation] = useState(false);
  const [form, setForm] = useState({
    name: '', location: '', farmSize: '', soilType: '', currentCrop: '', cropHistory: '',
    latitude: null as number | null, longitude: null as number | null,
    irrigationMethod: 'flood',
  });

  useEffect(() => { if (!user) return; loadFarms(); }, [user]);

  const loadFarms = async () => {
    if (!user) return;
    try {
      const { data, error } = await supabase.from('farms').select('*').eq('user_id', user.id).order('created_at', { ascending: false });
      if (error) throw error;
      setFarms((data || []) as Farm[]);
    } catch { toast.error('Failed to load farms'); }
    finally { setChecking(false); }
  };

  const getLocation = () => {
    if (!navigator.geolocation) { toast.error('Geolocation is not supported by your browser'); return; }
    setGettingLocation(true);
    navigator.geolocation.getCurrentPosition(
      (position) => { setForm(prev => ({ ...prev, latitude: position.coords.latitude, longitude: position.coords.longitude })); toast.success(t('locationCaptured')); setGettingLocation(false); },
      () => { toast.error('Failed to get location. Please enable location access.'); setGettingLocation(false); },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const farmSize = parseFloat(form.farmSize);
    if (!Number.isFinite(farmSize) || farmSize <= 0) { toast.error('Farm size must be greater than 0'); return; }
    if (!form.latitude || !form.longitude) { toast.error('Please capture farm location using GPS'); return; }
    setLoading(true);
    try {
      const { error } = await supabase.from('farms').insert({
        name: form.name.trim(), location: form.location.trim(), farm_size: farmSize,
        soil_type: form.soilType.trim(), current_crop: form.currentCrop.trim(),
        crop_history: form.cropHistory.split(',').map(c => c.trim()).filter(Boolean),
        user_id: user.id, latitude: form.latitude, longitude: form.longitude,
        irrigation_method: form.irrigationMethod,
      });
      if (error) throw error;
      toast.success(t('farmAddedSuccess'));
      setForm({ name: '', location: '', farmSize: '', soilType: '', currentCrop: '', cropHistory: '', latitude: null, longitude: null, irrigationMethod: 'flood' });
      loadFarms();
    } catch (err: any) { toast.error(err.message || 'Failed to save farm'); }
    finally { setLoading(false); }
  };

  const deleteFarm = async (farmId: string) => {
    if (!confirm(t('confirmDeleteFarm'))) return;
    try {
      const { error } = await supabase.from('farms').delete().eq('id', farmId).eq('user_id', user?.id);
      if (error) throw error;
      toast.success(t('farmDeleted'));
      loadFarms();
    } catch { toast.error('Failed to delete farm'); }
  };

  const update = (field: string, value: string) => setForm(prev => ({ ...prev, [field]: value }));

  if (checking) return <div className="flex items-center justify-center min-h-[60vh]"><div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" /></div>;

  const fields = [
    { key: 'name', label: t('farmName'), icon: UserPlus, placeholder: 'e.g., Green Valley Farm', type: 'text' },
    { key: 'location', label: t('location'), icon: MapPin, placeholder: 'e.g., Punjab, India', type: 'text' },
    { key: 'farmSize', label: t('farmSize'), icon: Ruler, placeholder: 'e.g., 25', type: 'number' },
    { key: 'soilType', label: t('soilType'), icon: Layers, placeholder: 'e.g., Alluvial, Clay, Sandy', type: 'text' },
    { key: 'currentCrop', label: t('currentCrop'), icon: Wheat, placeholder: 'e.g., Wheat', type: 'text' },
    { key: 'cropHistory', label: t('cropHistory'), icon: Wheat, placeholder: t('cropHistoryPlaceholder'), type: 'text' },
  ];

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-display font-bold text-foreground">{t('farmManagement')}</h1>
          <p className="text-sm text-muted-foreground mt-1">{t('addAndManageFarms')}</p>
        </div>
        {farms.length > 0 && (
          <Button onClick={() => navigate('/dashboard')} className="gap-2">
            <CheckCircle2 className="w-4 h-4" /> {t('goToDashboard')}
          </Button>
        )}
      </div>

      {farms.length > 0 && (
        <div className="rounded-xl border border-border gradient-card shadow-card p-5">
          <h3 className="font-display font-semibold text-foreground mb-4">{t('yourFarms')} ({farms.length})</h3>
          <div className="grid gap-3">
            {farms.map((farm) => (
              <div key={farm.id} className="flex items-center justify-between p-4 rounded-lg bg-accent/50">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-full bg-primary/15 flex items-center justify-center"><Wheat className="w-5 h-5 text-primary" /></div>
                  <div>
                    <p className="font-medium text-foreground">{farm.name}</p>
                    <p className="text-sm text-muted-foreground">{farm.location} · {farm.farm_size} {t('acres')} · {farm.current_crop} · {t((IRRIGATION_METHODS.find(m => m.value === farm.irrigation_method)?.labelKey || 'irrigFlood') as any)}</p>
                    {farm.latitude && farm.longitude && <p className="text-xs text-muted-foreground/70">📍 {farm.latitude.toFixed(4)}, {farm.longitude.toFixed(4)}</p>}
                  </div>
                </div>
                <Button variant="ghost" size="icon" onClick={() => deleteFarm(farm.id)} className="text-destructive hover:text-destructive"><Trash2 className="w-4 h-4" /></Button>
              </div>
        ))}
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: fields.length * 0.04 }}>
          <label className="flex items-center gap-2 text-sm font-medium text-foreground mb-2"><Droplets className="w-4 h-4 text-primary" /> {t('irrigationMethod')}</label>
          <select value={form.irrigationMethod} onChange={(e) => update('irrigationMethod', e.target.value)} className="w-full px-4 py-2.5 rounded-lg border border-input bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring">
            {IRRIGATION_METHODS.map(m => <option key={m.value} value={m.value}>{t(m.labelKey as any)}</option>)}
          </select>
        </motion.div>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="rounded-xl border border-border gradient-card shadow-card p-6 space-y-5">
        <div className="flex items-center gap-2"><Plus className="w-5 h-5 text-primary" /><h3 className="font-display font-semibold text-foreground">{t('addNewFarm')}</h3></div>
        {fields.map((f, i) => (
          <motion.div key={f.key} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
            <label className="flex items-center gap-2 text-sm font-medium text-foreground mb-2"><f.icon className="w-4 h-4 text-primary" /> {f.label}</label>
            <input type={f.type} placeholder={f.placeholder} value={form[f.key as keyof typeof form] as string} onChange={(e) => update(f.key, e.target.value)} required className="w-full px-4 py-2.5 rounded-lg border border-input bg-background text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-ring text-sm" />
          </motion.div>
        ))}
        <div>
          <label className="flex items-center gap-2 text-sm font-medium text-foreground mb-2"><Navigation className="w-4 h-4 text-primary" /> {t('gpsLocation')}</label>
          <div className="flex gap-3">
            <Button type="button" variant="outline" onClick={getLocation} disabled={gettingLocation} className="gap-2">
              {gettingLocation ? <><Loader2 className="w-4 h-4 animate-spin" /> {t('gettingLocation')}</> : <><Navigation className="w-4 h-4" /> {t('captureLocation')}</>}
            </Button>
            {form.latitude && form.longitude && <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-success/15 text-success text-sm"><CheckCircle2 className="w-4 h-4" />{form.latitude.toFixed(4)}, {form.longitude.toFixed(4)}</div>}
          </div>
        </div>
        <button type="submit" disabled={loading} className="w-full py-3 rounded-lg bg-primary text-primary-foreground font-display font-semibold text-sm hover:bg-primary/90 shadow-glow-primary transition-colors disabled:opacity-50 flex items-center justify-center gap-2">
          {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> {t('saving')}</> : t('addFarm')}
        </button>
      </form>
    </div>
  );
}
