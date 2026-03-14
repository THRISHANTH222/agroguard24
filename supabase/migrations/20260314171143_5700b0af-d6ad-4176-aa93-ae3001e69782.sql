
DROP POLICY "Users can read own farm images" ON public.farm_images;
DROP POLICY "Users can insert own farm images" ON public.farm_images;
DROP POLICY "Users can update own farm images" ON public.farm_images;
DROP POLICY "Users can delete own farm images" ON public.farm_images;

CREATE POLICY "Users can read own farm images" ON public.farm_images FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own farm images" ON public.farm_images FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own farm images" ON public.farm_images FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own farm images" ON public.farm_images FOR DELETE TO authenticated USING (auth.uid() = user_id);
