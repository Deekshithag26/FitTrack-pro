/*
# Fitness Tracker Database Schema

1. New Tables
- `profiles`: User profile information
- `workout_preferences`: User workout preferences
- `diet_preferences`: User dietary preferences
- `workout_plans`: AI-generated workout plans
- `meal_plans`: AI-generated meal plans
- `daily_workouts`: Daily workout tracking
- `water_intake`: Water intake tracking
- `weight_progress`: Weight tracking
- `calorie_logs`: Calorie consumption logging
- `workout_streaks`: Workout streak tracking

2. Security
- RLS enabled on all tables
- All tables have user_id with DEFAULT auth.uid()
- Policies restrict access to own data only
*/

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Profiles table
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
  name text,
  age integer,
  gender text CHECK (gender IN ('male', 'female', 'other', 'prefer_not_to_say')),
  height_cm decimal,
  current_weight_kg decimal,
  target_weight_kg decimal,
  activity_level text CHECK (activity_level IN ('sedentary', 'lightly_active', 'moderately_active', 'very_active', 'extremely_active')),
  fitness_goal text CHECK (fitness_goal IN ('lose_weight', 'gain_muscle', 'maintain', 'improve_endurance', 'general_fitness')),
  workout_experience text CHECK (workout_experience IN ('beginner', 'intermediate', 'advanced')),
  medical_restrictions text[],
  bmi decimal,
  daily_calorie_target integer,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Workout preferences table
CREATE TABLE IF NOT EXISTS workout_preferences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
  workout_location text CHECK (workout_location IN ('home', 'gym', 'both')),
  equipment_available text[],
  days_per_week integer CHECK (days_per_week BETWEEN 1 AND 7),
  workout_duration_minutes integer,
  preferred_workout_types text[],
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Diet preferences table
CREATE TABLE IF NOT EXISTS diet_preferences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
  diet_type text CHECK (diet_type IN ('vegetarian', 'non_vegetarian', 'vegan', 'eggetarian')),
  food_allergies text[],
  preferred_cuisines text[],
  meals_per_day integer CHECK (meals_per_day BETWEEN 1 AND 6),
  budget_preference text CHECK (budget_preference IN ('low', 'medium', 'high')),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Workout plans table
CREATE TABLE IF NOT EXISTS workout_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  name text,
  description text,
  plan_data jsonb NOT NULL,
  week_number integer,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Meal plans table
CREATE TABLE IF NOT EXISTS meal_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  name text,
  description text,
  plan_data jsonb NOT NULL,
  week_number integer,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Daily workout tracking
CREATE TABLE IF NOT EXISTS daily_workouts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  workout_plan_id uuid REFERENCES workout_plans(id) ON DELETE SET NULL,
  workout_date date NOT NULL DEFAULT CURRENT_DATE,
  exercises jsonb NOT NULL DEFAULT '[]',
  completed boolean DEFAULT false,
  duration_minutes integer,
  notes text,
  created_at timestamptz DEFAULT now(),
  UNIQUE(user_id, workout_date)
);

-- Water intake tracking
CREATE TABLE IF NOT EXISTS water_intake (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  intake_date date NOT NULL DEFAULT CURRENT_DATE,
  glasses integer DEFAULT 0,
  target_glasses integer DEFAULT 8,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(user_id, intake_date)
);

-- Weight progress tracking
CREATE TABLE IF NOT EXISTS weight_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  weight_date date NOT NULL DEFAULT CURRENT_DATE,
  weight_kg decimal NOT NULL,
  notes text,
  created_at timestamptz DEFAULT now(),
  UNIQUE(user_id, weight_date)
);

-- Calorie tracking
CREATE TABLE IF NOT EXISTS calorie_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  log_date date NOT NULL DEFAULT CURRENT_DATE,
  meal_type text CHECK (meal_type IN ('breakfast', 'lunch', 'dinner', 'snack')),
  food_name text NOT NULL,
  calories integer NOT NULL,
  protein_g decimal,
  carbs_g decimal,
  fat_g decimal,
  created_at timestamptz DEFAULT now()
);

-- Workout streaks
CREATE TABLE IF NOT EXISTS workout_streaks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
  current_streak integer DEFAULT 0,
  longest_streak integer DEFAULT 0,
  last_workout_date date,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_workout_plans_user_id ON workout_plans(user_id);
CREATE INDEX IF NOT EXISTS idx_meal_plans_user_id ON meal_plans(user_id);
CREATE INDEX IF NOT EXISTS idx_daily_workouts_user_date ON daily_workouts(user_id, workout_date);
CREATE INDEX IF NOT EXISTS idx_water_intake_user_date ON water_intake(user_id, intake_date);
CREATE INDEX IF NOT EXISTS idx_weight_progress_user_date ON weight_progress(user_id, weight_date);
CREATE INDEX IF NOT EXISTS idx_calorie_logs_user_date ON calorie_logs(user_id, log_date);

-- Enable RLS on all tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE workout_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE diet_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE workout_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE meal_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_workouts ENABLE ROW LEVEL SECURITY;
ALTER TABLE water_intake ENABLE ROW LEVEL SECURITY;
ALTER TABLE weight_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE calorie_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE workout_streaks ENABLE ROW LEVEL SECURITY;

-- Profiles policies
DROP POLICY IF EXISTS "select_own_profiles" ON profiles;
CREATE POLICY "select_own_profiles" ON profiles FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_profiles" ON profiles;
CREATE POLICY "insert_own_profiles" ON profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_profiles" ON profiles;
CREATE POLICY "update_own_profiles" ON profiles FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_profiles" ON profiles;
CREATE POLICY "delete_own_profiles" ON profiles FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- Workout preferences policies
DROP POLICY IF EXISTS "select_own_workout_preferences" ON workout_preferences;
CREATE POLICY "select_own_workout_preferences" ON workout_preferences FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_workout_preferences" ON workout_preferences;
CREATE POLICY "insert_own_workout_preferences" ON workout_preferences FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_workout_preferences" ON workout_preferences;
CREATE POLICY "update_own_workout_preferences" ON workout_preferences FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_workout_preferences" ON workout_preferences;
CREATE POLICY "delete_own_workout_preferences" ON workout_preferences FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- Diet preferences policies
DROP POLICY IF EXISTS "select_own_diet_preferences" ON diet_preferences;
CREATE POLICY "select_own_diet_preferences" ON diet_preferences FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_diet_preferences" ON diet_preferences;
CREATE POLICY "insert_own_diet_preferences" ON diet_preferences FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_diet_preferences" ON diet_preferences;
CREATE POLICY "update_own_diet_preferences" ON diet_preferences FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_diet_preferences" ON diet_preferences;
CREATE POLICY "delete_own_diet_preferences" ON diet_preferences FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- Workout plans policies
DROP POLICY IF EXISTS "select_own_workout_plans" ON workout_plans;
CREATE POLICY "select_own_workout_plans" ON workout_plans FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_workout_plans" ON workout_plans;
CREATE POLICY "insert_own_workout_plans" ON workout_plans FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_workout_plans" ON workout_plans;
CREATE POLICY "update_own_workout_plans" ON workout_plans FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_workout_plans" ON workout_plans;
CREATE POLICY "delete_own_workout_plans" ON workout_plans FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- Meal plans policies
DROP POLICY IF EXISTS "select_own_meal_plans" ON meal_plans;
CREATE POLICY "select_own_meal_plans" ON meal_plans FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_meal_plans" ON meal_plans;
CREATE POLICY "insert_own_meal_plans" ON meal_plans FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_meal_plans" ON meal_plans;
CREATE POLICY "update_own_meal_plans" ON meal_plans FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_meal_plans" ON meal_plans;
CREATE POLICY "delete_own_meal_plans" ON meal_plans FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- Daily workouts policies
DROP POLICY IF EXISTS "select_own_daily_workouts" ON daily_workouts;
CREATE POLICY "select_own_daily_workouts" ON daily_workouts FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_daily_workouts" ON daily_workouts;
CREATE POLICY "insert_own_daily_workouts" ON daily_workouts FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_daily_workouts" ON daily_workouts;
CREATE POLICY "update_own_daily_workouts" ON daily_workouts FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_daily_workouts" ON daily_workouts;
CREATE POLICY "delete_own_daily_workouts" ON daily_workouts FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- Water intake policies
DROP POLICY IF EXISTS "select_own_water_intake" ON water_intake;
CREATE POLICY "select_own_water_intake" ON water_intake FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_water_intake" ON water_intake;
CREATE POLICY "insert_own_water_intake" ON water_intake FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_water_intake" ON water_intake;
CREATE POLICY "update_own_water_intake" ON water_intake FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_water_intake" ON water_intake;
CREATE POLICY "delete_own_water_intake" ON water_intake FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- Weight progress policies
DROP POLICY IF EXISTS "select_own_weight_progress" ON weight_progress;
CREATE POLICY "select_own_weight_progress" ON weight_progress FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_weight_progress" ON weight_progress;
CREATE POLICY "insert_own_weight_progress" ON weight_progress FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_weight_progress" ON weight_progress;
CREATE POLICY "update_own_weight_progress" ON weight_progress FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_weight_progress" ON weight_progress;
CREATE POLICY "delete_own_weight_progress" ON weight_progress FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- Calorie logs policies
DROP POLICY IF EXISTS "select_own_calorie_logs" ON calorie_logs;
CREATE POLICY "select_own_calorie_logs" ON calorie_logs FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_calorie_logs" ON calorie_logs;
CREATE POLICY "insert_own_calorie_logs" ON calorie_logs FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_calorie_logs" ON calorie_logs;
CREATE POLICY "update_own_calorie_logs" ON calorie_logs FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_calorie_logs" ON calorie_logs;
CREATE POLICY "delete_own_calorie_logs" ON calorie_logs FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- Workout streaks policies
DROP POLICY IF EXISTS "select_own_workout_streaks" ON workout_streaks;
CREATE POLICY "select_own_workout_streaks" ON workout_streaks FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_workout_streaks" ON workout_streaks;
CREATE POLICY "insert_own_workout_streaks" ON workout_streaks FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_workout_streaks" ON workout_streaks;
CREATE POLICY "update_own_workout_streaks" ON workout_streaks FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_workout_streaks" ON workout_streaks;
CREATE POLICY "delete_own_workout_streaks" ON workout_streaks FOR DELETE TO authenticated USING (auth.uid() = user_id);