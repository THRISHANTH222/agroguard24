
DROP POLICY "Users can read own fertilizer applications" ON public.fertilizer_applications;
DROP POLICY "Users can insert own fertilizer applications" ON public.fertilizer_applications;
DROP POLICY "Users can update own fertilizer applications" ON public.fertilizer_applications;
DROP POLICY "Users can delete own fertilizer applications" ON public.fertilizer_applications;

CREATE POLICY "Users can read own fertilizer applications" ON public.fertilizer_applications FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own fertilizer applications" ON public.fertilizer_applications FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own fertilizer applications" ON public.fertilizer_applications FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own fertilizer applications" ON public.fertilizer_applications FOR DELETE TO authenticated USING (auth.uid() = user_id);
