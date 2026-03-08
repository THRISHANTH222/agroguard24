-- Add coordinates to farms table
ALTER TABLE public.farms ADD COLUMN IF NOT EXISTS latitude numeric;
ALTER TABLE public.farms ADD COLUMN IF NOT EXISTS longitude numeric;

-- Create fertilizer_applications table
CREATE TABLE IF NOT EXISTS public.fertilizer_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  farm_id uuid NOT NULL REFERENCES public.farms(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  fertilizer_name text NOT NULL,
  quantity numeric NOT NULL,
  unit text NOT NULL DEFAULT 'kg',
  application_date date NOT NULL,
  notes text,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS on fertilizer_applications
ALTER TABLE public.fertilizer_applications ENABLE ROW LEVEL SECURITY;

-- RLS policies for fertilizer_applications
CREATE POLICY "Users can read own fertilizer applications"
  ON public.fertilizer_applications FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own fertilizer applications"
  ON public.fertilizer_applications FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own fertilizer applications"
  ON public.fertilizer_applications FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own fertilizer applications"
  ON public.fertilizer_applications FOR DELETE
  USING (auth.uid() = user_id);

-- Create farm_images table
CREATE TABLE IF NOT EXISTS public.farm_images (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  farm_id uuid NOT NULL REFERENCES public.farms(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  image_url text NOT NULL,
  upload_date date NOT NULL DEFAULT CURRENT_DATE,
  ai_review text,
  ai_suggestions text[],
  quality_score integer,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS on farm_images
ALTER TABLE public.farm_images ENABLE ROW LEVEL SECURITY;

-- RLS policies for farm_images
CREATE POLICY "Users can read own farm images"
  ON public.farm_images FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own farm images"
  ON public.farm_images FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own farm images"
  ON public.farm_images FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own farm images"
  ON public.farm_images FOR DELETE
  USING (auth.uid() = user_id);

-- Create storage bucket for farm images
INSERT INTO storage.buckets (id, name, public)
VALUES ('farm-images', 'farm-images', true)
ON CONFLICT (id) DO NOTHING;

-- Storage policies for farm-images bucket
CREATE POLICY "Users can upload farm images"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'farm-images' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Anyone can view farm images"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'farm-images');

CREATE POLICY "Users can delete own farm images"
  ON storage.objects FOR DELETE
  USING (bucket_id = 'farm-images' AND auth.uid()::text = (storage.foldername(name))[1]);