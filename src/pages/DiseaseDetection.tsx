import { useState } from 'react';
import { motion } from 'framer-motion';
import { Upload, Camera, AlertTriangle, CheckCircle2, Loader2, Sparkles } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface DetectionResult {
  disease: string;
  confidence: number;
  severity: 'Low' | 'Moderate' | 'High';
  treatment: string;
  prevention: string;
}

export default function DiseaseDetection() {
  const [image, setImage] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [imageName, setImageName] = useState<string>('');
  const [analyzing, setAnalyzing] = useState(false);
  const [results, setResults] = useState<DetectionResult[] | null>(null);

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const url = URL.createObjectURL(file);
      setImage(url);
      setImageName(file.name);
      setResults(null);

      const reader = new FileReader();
      reader.onloadend = () => {
        const base64 = (reader.result as string).split(',')[1];
        setImageBase64(base64);
      };
      reader.readAsDataURL(file);
    }
  };

  const analyze = async () => {
    setAnalyzing(true);
    try {
      const { data, error } = await supabase.functions.invoke('disease-detect', {
        body: { imageBase64, imageName },
      });
      if (error) throw error;
      if (data?.results?.length) {
        setResults(data.results);
        toast.success('AI diagnosis complete!');
      } else {
        throw new Error('No diagnosis returned');
      }
    } catch (err: any) {
      toast.error(err.message || 'Analysis failed');
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-display font-bold text-foreground">Disease Detection</h1>
        <p className="text-sm text-muted-foreground mt-1">Upload a crop image for AI-powered disease diagnosis using Lovable AI</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-border gradient-card shadow-card p-6">
          {!image ? (
            <label className="flex flex-col items-center justify-center h-64 border-2 border-dashed border-border rounded-xl cursor-pointer hover:border-primary/50 transition-colors">
              <Upload className="w-10 h-10 text-muted-foreground mb-3" />
              <p className="font-display font-medium text-foreground">Upload Crop Image</p>
              <p className="text-sm text-muted-foreground mt-1">Click or drag & drop</p>
              <div className="flex items-center gap-2 mt-3 text-xs text-muted-foreground">
                <Camera className="w-3.5 h-3.5" /> JPG, PNG up to 10MB
              </div>
              <input type="file" accept="image/*" onChange={handleUpload} className="hidden" />
            </label>
          ) : (
            <div className="space-y-4">
              <img src={image} alt="Uploaded crop" className="w-full h-64 object-cover rounded-lg" />
              <div className="flex gap-3">
                <button
                  onClick={analyze}
                  disabled={analyzing}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-primary text-primary-foreground font-medium text-sm hover:bg-primary/90 disabled:opacity-50 transition-colors"
                >
                  {analyzing ? <><Loader2 className="w-4 h-4 animate-spin" /> AI Analyzing...</> : <><Sparkles className="w-4 h-4" /> Analyze with AI</>}
                </button>
                <button
                  onClick={() => { setImage(null); setImageBase64(null); setResults(null); }}
                  className="px-4 py-2.5 rounded-lg bg-muted text-muted-foreground font-medium text-sm hover:bg-accent transition-colors"
                >
                  Reset
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="rounded-xl border border-border gradient-card shadow-card p-6">
          <h3 className="font-display font-semibold text-foreground mb-4">Diagnosis Results</h3>
          {!results && !analyzing && (
            <div className="flex flex-col items-center justify-center h-48 text-muted-foreground">
              <Camera className="w-8 h-8 mb-2 opacity-40" />
              <p className="text-sm">Upload and analyze an image to see results</p>
            </div>
          )}
          {analyzing && (
            <div className="flex flex-col items-center justify-center h-48">
              <Loader2 className="w-8 h-8 animate-spin text-primary mb-3" />
              <p className="text-sm text-muted-foreground">Running AI vision analysis...</p>
              <p className="text-xs text-muted-foreground/60 mt-1">Powered by Lovable AI</p>
            </div>
          )}
          {results && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
              {results.map((r) => (
                <div key={r.disease} className="space-y-3">
                  <div className="flex items-start gap-3 p-3 rounded-lg bg-warning/10 border border-warning/20">
                    <AlertTriangle className="w-5 h-5 text-warning mt-0.5" />
                    <div>
                      <p className="font-display font-bold text-foreground">{r.disease}</p>
                      <div className="flex gap-3 mt-1 text-xs">
                        <span className="text-muted-foreground">Confidence: <strong className="text-foreground">{r.confidence}%</strong></span>
                        <span className="text-muted-foreground">Severity: <strong className="text-warning">{r.severity}</strong></span>
                      </div>
                    </div>
                  </div>
                  <div className="p-3 rounded-lg bg-success/5 border border-success/20">
                    <p className="text-xs font-semibold text-success mb-1 flex items-center gap-1"><CheckCircle2 className="w-3 h-3" /> Recommended Treatment</p>
                    <p className="text-sm text-foreground">{r.treatment}</p>
                  </div>
                  <div className="p-3 rounded-lg bg-info/5 border border-info/20">
                    <p className="text-xs font-semibold text-info mb-1">Prevention</p>
                    <p className="text-sm text-foreground">{r.prevention}</p>
                  </div>
                </div>
              ))}
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
}
