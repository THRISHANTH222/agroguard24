CREATE TABLE public.irrigation_logs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  farm_id UUID NOT NULL,
  user_id UUID NOT NULL,
  irrigation_date DATE NOT NULL DEFAULT CURRENT_DATE,
  amount_mm NUMERIC NOT NULL DEFAULT 0,
  method TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.irrigation_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can read own irrigation logs" ON public.irrigation_logs FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own irrigation logs" ON public.irrigation_logs FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own irrigation logs" ON public.irrigation_logs FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own irrigation logs" ON public.irrigation_logs FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE INDEX idx_irrigation_logs_farm_date ON public.irrigation_logs(farm_id, irrigation_date DESC);