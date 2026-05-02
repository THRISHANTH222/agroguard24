import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { UserPlus, MapPin, Ruler, Layers, Wheat, CheckCircle2, Loader2, Navigation, Plus, Trash2, Droplets, Locate, Keyboard, Map as MapIcon, Pencil } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import FarmAreaMap from '@/components/farm/FarmAreaMap';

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
  const [locationMode, setLocationMode] = useState<'gps' | 'manual'>('gps');
  const [form, setForm] = useState({
    name: '', location: '', farmSize: '', soilType: '', currentCrop: '', cropHistory: '',
    latitude: null as number | null, longitude: null as number | null,
    irrigationMethod: 'flood',
  });
  const [polygon, setPolygon] = useState<[number, number][]>([]);
  const [showMap, setShowMap] = useState(false);

  useEffect(() => { if (!user) return; loadFarms(); }, [user]);

  // When user types location manually, debounce and forward-geocode to recenter the map
  useEffect(() => {
    if (locationMode !== 'manual') return;
    const query = form.location.trim();
    if (query.length < 3) return;
    const handle = setTimeout(async () => {
      const coords = await forwardGeocode(query);
      if (coords) {
        setForm(prev => {
          if (prev.latitude !== null && prev.longitude !== null &&
              Math.abs(prev.latitude - coords.lat) < 0.0005 &&
              Math.abs(prev.longitude - coords.lon) < 0.0005) {
            return prev;
          }
          return { ...prev, latitude: coords.lat, longitude: coords.lon };
        });
      }
    }, 800);
    return () => clearTimeout(handle);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.location, locationMode]);

  const loadFarms = async () => {
    if (!user) return;
    try {
      const { data, error } = await supabase.from('farms').select('*').eq('user_id', user.id).order('created_at', { ascending: false });
      if (error) throw error;
      setFarms((data || []) as Farm[]);
    } catch { toast.error('Failed to load farms'); }
    finally { setChecking(false); }
  };

  const reverseGeocode = async (lat: number, lng: number): Promise<string> => {
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json&zoom=10`);
      const data = await res.json();
      if (data?.address) {
        const { state_district, county, state, country } = data.address;
        const parts = [state_district || county, state, country].filter(Boolean);
        return parts.join(', ') || data.display_name || '';
      }
      return data?.display_name || '';
    } catch {
      return '';
    }
  };

  const getLocation = () => {
    if (!navigator.geolocation) { toast.error('Geolocation is not supported by your browser'); return; }
    setGettingLocation(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        setForm(prev => ({ ...prev, latitude: lat, longitude: lng }));
        const locationName = await reverseGeocode(lat, lng);
        if (locationName) {
          setForm(prev => ({ ...prev, location: locationName }));
        }
        toast.success(t('locationCaptured'));
        setGettingLocation(false);
      },
      () => { toast.error('Failed to get location. Please enable location access.'); setGettingLocation(false); },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const forwardGeocode = async (query: string): Promise<{ lat: number; lon: number } | null> => {
    // Try progressively simpler versions of the query
    const attempts = [query];
    const parts = query.split(',').map(p => p.trim()).filter(Boolean);
    if (parts.length > 1) {
      // Try last N parts (e.g., "JNTU Anantapur" then "Anantapur")
      for (let i = 1; i < parts.length; i++) {
        attempts.push(parts.slice(i).join(', '));
      }
      // Try just the last part
      const lastPart = parts[parts.length - 1];
      if (!attempts.includes(lastPart)) attempts.push(lastPart);
    }
    // Also try individual words that look like place names (3+ chars)
    const words = query.split(/[\s,]+/).filter(w => w.length >= 3);
    const lastWord = words[words.length - 1];
    if (lastWord && !attempts.includes(lastWord)) attempts.push(lastWord);

    for (const attempt of attempts) {
      try {
        const res = await fetch(`https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(attempt)}&format=json&limit=1`);
        const data = await res.json();
        if (data?.[0]) {
          return { lat: parseFloat(data[0].lat), lon: parseFloat(data[0].lon) };
        }
      } catch {
        continue;
      }
    }
    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const farmSize = parseFloat(form.farmSize);
    if (!Number.isFinite(farmSize) || farmSize <= 0) { toast.error('Farm size must be greater than 0'); return; }
    if (!form.location.trim()) { toast.error('Please provide a farm location'); return; }

    setLoading(true);
    let lat = form.latitude;
    let lng = form.longitude;

    // If manual mode and no coords, try forward geocoding
    if (locationMode === 'manual' && (lat === null || lng === null)) {
      const coords = await forwardGeocode(form.location.trim());
      if (coords) {
        lat = coords.lat;
        lng = coords.lon;
      } else {
        toast.warning('Could not detect GPS coordinates from the location name. Weather data may not be available for this farm.');
      }
    }

    try {
      const { error } = await supabase.from('farms').insert({
        name: form.name.trim(), location: form.location.trim(), farm_size: farmSize,
        soil_type: form.soilType.trim(), current_crop: form.currentCrop.trim(),
        crop_history: form.cropHistory.split(',').map(c => c.trim()).filter(Boolean),
        user_id: user.id, latitude: lat, longitude: lng,
        irrigation_method: form.irrigationMethod,
        boundary: polygon.length >= 3 ? polygon : null,
      });
      if (error) throw error;
      toast.success(t('farmAddedSuccess'));
      setForm({ name: '', location: '', farmSize: '', soilType: '', currentCrop: '', cropHistory: '', latitude: null, longitude: null, irrigationMethod: 'flood' });
      setLocationMode('gps');
      setPolygon([]);
      setShowMap(false);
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

        {/* Unified Farm Location */}
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: fields.length * 0.04 }}>
          <label className="flex items-center gap-2 text-sm font-medium text-foreground mb-3">
            <MapPin className="w-4 h-4 text-primary" /> {t('farmLocation')}
          </label>
          
          {/* Mode toggle */}
          <div className="flex gap-2 mb-3">
            <button
              type="button"
              onClick={() => setLocationMode('gps')}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-sm font-medium transition-all ${
                locationMode === 'gps'
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'bg-accent/50 text-muted-foreground hover:bg-accent'
              }`}
            >
              <Locate className="w-4 h-4" /> {t('useGPS')}
            </button>
            <button
              type="button"
              onClick={() => setLocationMode('manual')}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-sm font-medium transition-all ${
                locationMode === 'manual'
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'bg-accent/50 text-muted-foreground hover:bg-accent'
              }`}
            >
              <Keyboard className="w-4 h-4" /> {t('typeManually')}
            </button>
          </div>

          {/* GPS mode */}
          {locationMode === 'gps' && (
            <div className="space-y-3">
              <Button type="button" variant="outline" onClick={getLocation} disabled={gettingLocation} className="w-full gap-2">
                {gettingLocation
                  ? <><Loader2 className="w-4 h-4 animate-spin" /> {t('gettingLocation')}</>
                  : <><Navigation className="w-4 h-4" /> {t('captureLocation')}</>
                }
              </Button>
              {form.latitude !== null && form.longitude !== null && (
                <div className="p-3 rounded-lg bg-success/15 border border-success/20 space-y-1">
                  <div className="flex items-center gap-2 text-success text-sm font-medium">
                    <CheckCircle2 className="w-4 h-4" /> {t('locationDetected')}
                  </div>
                  <p className="text-xs text-muted-foreground">📍 {form.latitude.toFixed(4)}, {form.longitude.toFixed(4)}</p>
                  {form.location && <p className="text-sm text-foreground">{form.location}</p>}
                </div>
              )}
            </div>
          )}

          {/* Manual mode */}
          {locationMode === 'manual' && (
            <div className="space-y-2">
              <input
                type="text"
                placeholder={t('typeLocationPlaceholder')}
                value={form.location}
                onChange={(e) => update('location', e.target.value)}
                required
                className="w-full px-4 py-2.5 rounded-lg border border-input bg-background text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-ring text-sm"
              />
              <p className="text-xs text-muted-foreground">
                GPS coordinates will be auto-detected from the location name
              </p>
            </div>
          )}
        </motion.div>

        {/* Satellite map area selection */}
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: (fields.length + 0.5) * 0.04 }}>
          <label className="flex items-center gap-2 text-sm font-medium text-foreground mb-2">
            <MapIcon className="w-4 h-4 text-primary" /> Select Farm Area on Satellite Map
          </label>
          <p className="text-xs text-muted-foreground mb-3">
            Draw your farm boundary on the satellite view. Farm size and GPS will be auto-filled.
          </p>

          {!showMap && (
            <Button type="button" variant="outline" onClick={() => setShowMap(true)} className="w-full gap-2">
              <Pencil className="w-4 h-4" /> Open Satellite Map to Draw Farm Area
            </Button>
          )}

          {showMap && (
            <div className="space-y-2">
              <FarmAreaMap
                center={[form.latitude ?? 20.5937, form.longitude ?? 78.9629]}
                initialPolygon={polygon.length >= 3 ? polygon : null}
                onAreaChange={(poly, acres, centroid) => {
                  setPolygon(poly);
                  if (poly.length >= 3) {
                    setForm(prev => ({
                      ...prev,
                      farmSize: acres.toFixed(2),
                      latitude: centroid[0],
                      longitude: centroid[1],
                    }));
                    // Auto-fill location from centroid via reverse geocoding
                    reverseGeocode(centroid[0], centroid[1]).then((name) => {
                      if (name) {
                        setForm(prev => ({ ...prev, location: prev.location?.trim() ? prev.location : name }));
                      }
                    });
                  }
                }}
              />
              <p className="text-xs text-muted-foreground">
                👉 Use the polygon or rectangle tool (top-right) to draw your farm boundary. Use the edit tool to adjust.
              </p>
              {polygon.length >= 3 && form.farmSize && (
                <div className="p-3 rounded-lg bg-success/15 border border-success/20 flex items-center gap-2 text-sm">
                  <CheckCircle2 className="w-4 h-4 text-success" />
                  <span className="text-foreground">Farm area selected: <strong>{form.farmSize} acres</strong></span>
                </div>
              )}
            </div>
          )}
        </motion.div>

        {/* Irrigation method */}
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: (fields.length + 1) * 0.04 }}>
          <label className="flex items-center gap-2 text-sm font-medium text-foreground mb-2"><Droplets className="w-4 h-4 text-primary" /> {t('irrigationMethod')}</label>
          <select value={form.irrigationMethod} onChange={(e) => update('irrigationMethod', e.target.value)} className="w-full px-4 py-2.5 rounded-lg border border-input bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring">
            {IRRIGATION_METHODS.map(m => <option key={m.value} value={m.value}>{t(m.labelKey as any)}</option>)}
          </select>
        </motion.div>

        <button type="submit" disabled={loading} className="w-full py-3 rounded-lg bg-primary text-primary-foreground font-display font-semibold text-sm hover:bg-primary/90 shadow-glow-primary transition-colors disabled:opacity-50 flex items-center justify-center gap-2">
          {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> {t('saving')}</> : t('addFarm')}
        </button>
      </form>
    </div>
  );
}
