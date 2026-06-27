import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Types
export type Profile = {
  id: string;
  user_id: string;
  name: string | null;
  age: number | null;
  gender: 'male' | 'female' | 'other' | 'prefer_not_to_say' | null;
  height_cm: number | null;
  current_weight_kg: number | null;
  target_weight_kg: number | null;
  activity_level: 'sedentary' | 'lightly_active' | 'moderately_active' | 'very_active' | 'extremely_active' | null;
  fitness_goal: 'lose_weight' | 'gain_muscle' | 'maintain' | 'improve_endurance' | 'general_fitness' | null;
  workout_experience: 'beginner' | 'intermediate' | 'advanced' | null;
  medical_restrictions: string[] | null;
  bmi: number | null;
  daily_calorie_target: number | null;
  created_at: string;
  updated_at: string;
};

export type WorkoutPreferences = {
  id: string;
  user_id: string;
  workout_location: 'home' | 'gym' | 'both' | null;
  equipment_available: string[] | null;
  days_per_week: number | null;
  workout_duration_minutes: number | null;
  preferred_workout_types: string[] | null;
  created_at: string;
  updated_at: string;
};

export type DietPreferences = {
  id: string;
  user_id: string;
  diet_type: 'vegetarian' | 'non_vegetarian' | 'vegan' | 'eggetarian' | null;
  food_allergies: string[] | null;
  preferred_cuisines: string[] | null;
  meals_per_day: number | null;
  budget_preference: 'low' | 'medium' | 'high' | null;
  created_at: string;
  updated_at: string;
};

export type WorkoutPlan = {
  id: string;
  user_id: string;
  name: string | null;
  description: string | null;
  plan_data: WorkoutPlanData;
  week_number: number | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type WorkoutPlanData = {
  days: {
    day: string;
    exercises: {
      name: string;
      sets: number;
      reps: string;
      rest_seconds: number;
      muscle_group: string;
      instructions: string;
      completed?: boolean;
    }[];
    notes?: string;
  }[];
};

export type MealPlan = {
  id: string;
  user_id: string;
  name: string | null;
  description: string | null;
  plan_data: MealPlanData;
  week_number: number | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type MealPlanData = {
  days: {
    day: string;
    meals: {
      meal_type: string;
      name: string;
      calories: number;
      protein_g: number;
      carbs_g: number;
      fat_g: number;
      ingredients: string[];
      instructions: string;
    }[];
    total_calories: number;
    total_protein: number;
  }[];
  daily_targets?: {
    calories: number;
    protein: number;
    carbs?: number;
    fat?: number;
  };
};

export type DailyWorkout = {
  id: string;
  user_id: string;
  workout_plan_id: string | null;
  workout_date: string;
  exercises: {
    name: string;
    sets: number;
    reps: string;
    completed: boolean;
  }[];
  completed: boolean;
  duration_minutes: number | null;
  notes: string | null;
  created_at: string;
};

export type WaterIntake = {
  id: string;
  user_id: string;
  intake_date: string;
  glasses: number;
  target_glasses: number;
  created_at: string;
  updated_at: string;
};

export type WeightProgress = {
  id: string;
  user_id: string;
  weight_date: string;
  weight_kg: number;
  notes: string | null;
  created_at: string;
};

export type CalorieLog = {
  id: string;
  user_id: string;
  log_date: string;
  meal_type: 'breakfast' | 'lunch' | 'dinner' | 'snack';
  food_name: string;
  calories: number;
  protein_g: number | null;
  carbs_g: number | null;
  fat_g: number | null;
  created_at: string;
};

export type WorkoutStreak = {
  id: string;
  user_id: string;
  current_streak: number;
  longest_streak: number;
  last_workout_date: string | null;
  created_at: string;
  updated_at: string;
};
