import { useState } from 'react';
import { motion } from 'framer-motion';
import { UserPlus, MapPin, Ruler, Layers, Wheat, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';

export default function FarmRegister() {
  const [submitted, setSubmitted] = useState(false);
  const [form, setForm] = useState({
    name: '', location: '', farmSize: '', soilType: '', currentCrop: '', cropHistory: '',
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    toast.success('Farm registered successfully! AI agents are now analyzing your farm data.');
  };

  const update = (field: string, value: string) => setForm(prev => ({ ...prev, [field]: value }));

  if (submitted) {
    return (
      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="flex flex-col items-center justify-center min-h-[60vh]">
        <div className="w-16 h-16 rounded-full bg-success/15 flex items-center justify-center mb-4">
          <CheckCircle2 className="w-8 h-8 text-success" />
        </div>
        <h2 className="font-display text-2xl font-bold text-foreground">Farm Registered!</h2>
        <p className="text-muted-foreground mt-2 text-center max-w-md">
          Your farm data has been ingested by the AI system. All 8 agents are now processing your farm conditions.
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
    { key: 'cropHistory', label: 'Crop History', icon: Wheat, placeholder: 'e.g., Wheat, Rice, Maize', type: 'text' },
  ];

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-display font-bold text-foreground">Farm Registration</h1>
        <p className="text-sm text-muted-foreground mt-1">Register your farm to activate the multi-agent AI system</p>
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
          className="w-full py-3 rounded-lg bg-primary text-primary-foreground font-display font-semibold text-sm hover:bg-primary/90 shadow-glow-primary transition-colors"
        >
          Register Farm & Activate AI Agents
        </button>
      </form>
    </div>
  );
}
