-- Add user_id column to farms table
ALTER TABLE public.farms ADD COLUMN user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;

-- Drop old permissive policies
DROP POLICY IF EXISTS "Anyone can insert farms" ON public.farms;
DROP POLICY IF EXISTS "Anyone can read farms" ON public.farms;

-- New RLS policies scoped to authenticated users
CREATE POLICY "Users can insert own farms"
ON public.farms FOR INSERT TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can read own farms"
ON public.farms FOR SELECT TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Users can update own farms"
ON public.farms FOR UPDATE TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);