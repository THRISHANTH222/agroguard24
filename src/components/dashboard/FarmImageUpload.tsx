import { useState, useRef, useEffect } from 'react';
import { Camera, Loader2, Star, CheckCircle2, AlertCircle, Upload } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { format } from 'date-fns';

interface FarmImage {
  id: string;
  image_url: string;
  upload_date: string;
  ai_review: string | null;
  ai_suggestions: string[] | null;
  quality_score: number | null;
}

interface Props {
  farmId: string;
  farmDetails: {
    name: string;
    soil_type: string;
    current_crop: string;
  };
}

export default function FarmImageUpload({ farmId, farmDetails }: Props) {
  const { user } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [images, setImages] = useState<FarmImage[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [selectedImage, setSelectedImage] = useState<FarmImage | null>(null);

  useEffect(() => {
    loadImages();
  }, [farmId]);

  const loadImages = async () => {
    try {
      const { data, error } = await supabase
        .from('farm_images')
        .select('*')
        .eq('farm_id', farmId)
        .order('upload_date', { ascending: false })
        .limit(6);

      if (error) throw error;
      setImages(data || []);
    } catch (err) {
      console.error('Failed to load images:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;

    if (!file.type.startsWith('image/')) {
      toast.error('Please upload an image file');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image must be less than 5MB');
      return;
    }

    setUploading(true);
    try {
      // Upload to storage
      const fileName = `${user.id}/${farmId}/${Date.now()}_${file.name}`;
      const { error: uploadError } = await supabase.storage
        .from('farm-images')
        .upload(fileName, file);

      if (uploadError) throw uploadError;

      // Get signed URL (bucket is private)
      const { data: signedUrlData, error: signedUrlError } = await supabase.storage
        .from('farm-images')
        .createSignedUrl(fileName, 60 * 60 * 24 * 365); // 1 year expiry for storage in DB
      if (signedUrlError || !signedUrlData?.signedUrl) throw signedUrlError || new Error('Failed to get signed URL');
      const imageUrl = signedUrlData.signedUrl;

      // Create database record
      const { data: imageRecord, error: dbError } = await supabase
        .from('farm_images')
        .insert({
          farm_id: farmId,
          user_id: user.id,
          image_url: imageUrl,
        })
        .select()
        .single();

      if (dbError) throw dbError;

      toast.success('Image uploaded! Analyzing...');
      loadImages();

      // Trigger AI analysis
      setAnalyzing(true);
      const { data: analysis, error: analysisError } = await supabase.functions.invoke('farm-review', {
        body: { imageUrl, farmDetails },
      });

      if (analysisError || analysis.error) {
        console.error('Analysis error:', analysisError || analysis.error);
        toast.error('Image uploaded but analysis failed');
      } else {
        // Update record with AI analysis
        await supabase
          .from('farm_images')
          .update({
            ai_review: analysis.review,
            ai_suggestions: analysis.suggestions,
            quality_score: analysis.qualityScore,
          })
          .eq('id', imageRecord.id);

        toast.success('Analysis complete!');
        loadImages();
      }
    } catch (err: any) {
      console.error('Upload error:', err);
      toast.error(err.message || 'Failed to upload image');
    } finally {
      setUploading(false);
      setAnalyzing(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className="rounded-xl border border-border gradient-card shadow-card p-5">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Camera className="w-5 h-5 text-primary" />
          <h3 className="font-display font-semibold text-foreground">Monthly Farm Review</h3>
        </div>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleUpload}
          className="hidden"
        />
        <Button
          variant="outline"
          size="sm"
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading || analyzing}
          className="gap-1"
        >
          {uploading ? (
            <><Loader2 className="w-4 h-4 animate-spin" /> Uploading...</>
          ) : analyzing ? (
            <><Loader2 className="w-4 h-4 animate-spin" /> Analyzing...</>
          ) : (
            <><Upload className="w-4 h-4" /> Upload Photo</>
          )}
        </Button>
      </div>

      <p className="text-xs text-muted-foreground mb-4">
        Upload a photo of your farm monthly for AI quality analysis and recommendations.
      </p>

      {loading ? (
        <div className="flex justify-center py-6">
          <Loader2 className="w-5 h-5 animate-spin text-primary" />
        </div>
      ) : images.length === 0 ? (
        <div className="text-center py-8 border-2 border-dashed border-border rounded-lg">
          <Camera className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
          <p className="text-sm text-muted-foreground">No farm photos yet</p>
          <p className="text-xs text-muted-foreground">Upload your first photo to get an AI review</p>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="grid grid-cols-3 gap-2">
            {images.slice(0, 6).map((img) => (
              <div
                key={img.id}
                onClick={() => setSelectedImage(img)}
                className="relative aspect-square rounded-lg overflow-hidden cursor-pointer hover:ring-2 hover:ring-primary transition-all"
              >
                <img src={img.image_url} alt="Farm" className="w-full h-full object-cover" />
                {img.quality_score && (
                  <div className="absolute bottom-1 right-1 bg-background/90 px-1.5 py-0.5 rounded text-xs font-medium flex items-center gap-0.5">
                    <Star className="w-3 h-3 text-warning fill-warning" />
                    {img.quality_score}
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Selected Image Review */}
          {selectedImage && selectedImage.ai_review && (
            <div className="p-4 rounded-lg bg-accent/50 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground">
                  {format(new Date(selectedImage.upload_date), 'MMM d, yyyy')}
                </span>
                {selectedImage.quality_score && (
                  <div className="flex items-center gap-1 text-sm font-medium">
                    <Star className="w-4 h-4 text-warning fill-warning" />
                    Quality Score: {selectedImage.quality_score}/100
                  </div>
                )}
              </div>
              <p className="text-sm text-foreground">{selectedImage.ai_review}</p>
              {selectedImage.ai_suggestions && selectedImage.ai_suggestions.length > 0 && (
                <div>
                  <p className="text-xs font-medium text-muted-foreground mb-2">Suggestions:</p>
                  <ul className="space-y-1">
                    {selectedImage.ai_suggestions.map((suggestion, i) => (
                      <li key={i} className="flex items-start gap-2 text-xs text-foreground">
                        <CheckCircle2 className="w-3.5 h-3.5 text-success mt-0.5 shrink-0" />
                        {suggestion}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <Button variant="ghost" size="sm" onClick={() => setSelectedImage(null)}>
                Close
              </Button>
            </div>
          )}

          {selectedImage && !selectedImage.ai_review && (
            <div className="p-4 rounded-lg bg-accent/50 flex items-center gap-2 text-sm text-muted-foreground">
              <AlertCircle className="w-4 h-4" />
              Analysis pending or unavailable for this image.
              <Button variant="ghost" size="sm" onClick={() => setSelectedImage(null)}>
                Close
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
