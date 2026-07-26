-- Create profiles table
CREATE TABLE public.profiles (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own profile" ON public.profiles FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own profile" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own profile" ON public.profiles FOR UPDATE USING (auth.uid() = user_id);

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (user_id, display_name)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'display_name', NEW.email));
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Create stress predictions table
CREATE TABLE public.stress_predictions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  sdnn NUMERIC NOT NULL,
  rmssd NUMERIC NOT NULL,
  mean_rr NUMERIC NOT NULL,
  sleep_hours NUMERIC NOT NULL,
  caffeine_mg NUMERIC NOT NULL,
  exercise_min NUMERIC NOT NULL,
  screen_hours NUMERIC NOT NULL,
  water_liters NUMERIC NOT NULL,
  social_score NUMERIC NOT NULL,
  prediction TEXT NOT NULL,
  stress_percentage NUMERIC NOT NULL,
  confidence_score NUMERIC NOT NULL,
  hidden_stress BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.stress_predictions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own predictions" ON public.stress_predictions FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own predictions" ON public.stress_predictions FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete their own predictions" ON public.stress_predictions FOR DELETE USING (auth.uid() = user_id);

CREATE INDEX idx_predictions_user_date ON public.stress_predictions(user_id, created_at DESC);