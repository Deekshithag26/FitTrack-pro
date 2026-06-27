import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.39.8";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const exerciseDatabase = {
  home: {
    beginner: {
      strength: [
        { name: "Push-ups", sets: 3, reps: "8-12", muscle_group: "chest", rest_seconds: 60 },
        { name: "Bodyweight Squats", sets: 3, reps: "10-15", muscle_group: "legs", rest_seconds: 60 },
        { name: "Lunges", sets: 3, reps: "8-10 each leg", muscle_group: "legs", rest_seconds: 60 },
        { name: "Plank", sets: 3, reps: "20-30 seconds", muscle_group: "core", rest_seconds: 45 },
        { name: "Glute Bridges", sets: 3, reps: "12-15", muscle_group: "glutes", rest_seconds: 45 },
        { name: "Wall Push-ups", sets: 3, reps: "10-15", muscle_group: "chest", rest_seconds: 45 },
        { name: "Chair Dips", sets: 3, reps: "8-12", muscle_group: "triceps", rest_seconds: 60 },
        { name: "Mountain Climbers", sets: 3, reps: "20-30", muscle_group: "cardio", rest_seconds: 30 },
      ],
      cardio: [
        { name: "Jumping Jacks", sets: 3, reps: "30 seconds", muscle_group: "cardio", rest_seconds: 30 },
        { name: "High Knees", sets: 3, reps: "30 seconds", muscle_group: "cardio", rest_seconds: 30 },
        { name: "Burpees (modified)", sets: 3, reps: "8-10", muscle_group: "full body", rest_seconds: 45 },
      ],
    },
    intermediate: {
      strength: [
        { name: "Diamond Push-ups", sets: 4, reps: "8-12", muscle_group: "triceps", rest_seconds: 60 },
        { name: "Pistol Squat Progression", sets: 3, reps: "6-8 each leg", muscle_group: "legs", rest_seconds: 60 },
        { name: "Pike Push-ups", sets: 3, reps: "8-12", muscle_group: "shoulders", rest_seconds: 60 },
        { name: "Leg Raises", sets: 3, reps: "12-15", muscle_group: "core", rest_seconds: 45 },
        { name: "Bulgarian Split Squats", sets: 3, reps: "10-12 each leg", muscle_group: "legs", rest_seconds: 60 },
      ],
      hiit: [
        { name: "Burpees", sets: 4, reps: "10-12", muscle_group: "full body", rest_seconds: 45 },
        { name: "Tuck Jumps", sets: 3, reps: "8-10", muscle_group: "legs", rest_seconds: 45 },
      ],
    },
    advanced: {
      strength: [
        { name: "Pistol Squats", sets: 4, reps: "5-8 each leg", muscle_group: "legs", rest_seconds: 90 },
        { name: "Clap Push-ups", sets: 4, reps: "8-10", muscle_group: "chest", rest_seconds: 60 },
        { name: "Handstand Push-ups", sets: 3, reps: "5-10", muscle_group: "shoulders", rest_seconds: 90 },
        { name: "L-sit Hold", sets: 3, reps: "15-20 seconds", muscle_group: "core", rest_seconds: 60 },
      ],
      hiit: [
        { name: "Box Jumps", sets: 4, reps: "10-12", muscle_group: "legs", rest_seconds: 45 },
        { name: "Burpee Box Jumps", sets: 3, reps: "8-10", muscle_group: "full body", rest_seconds: 60 },
      ],
    },
  },
  gym: {
    beginner: {
      strength: [
        { name: "Chest Press Machine", sets: 3, reps: "10-12", muscle_group: "chest", rest_seconds: 60 },
        { name: "Lat Pulldown", sets: 3, reps: "10-12", muscle_group: "back", rest_seconds: 60 },
        { name: "Leg Press", sets: 3, reps: "10-12", muscle_group: "legs", rest_seconds: 60 },
        { name: "Shoulder Press Machine", sets: 3, reps: "10-12", muscle_group: "shoulders", rest_seconds: 60 },
        { name: "Seated Cable Row", sets: 3, reps: "10-12", muscle_group: "back", rest_seconds: 60 },
        { name: "Bicep Curl Machine", sets: 3, reps: "12-15", muscle_group: "biceps", rest_seconds: 45 },
        { name: "Tricep Pushdown", sets: 3, reps: "12-15", muscle_group: "triceps", rest_seconds: 45 },
      ],
    },
    intermediate: {
      strength: [
        { name: "Barbell Bench Press", sets: 4, reps: "8-10", muscle_group: "chest", rest_seconds: 90 },
        { name: "Barbell Back Squat", sets: 4, reps: "8-10", muscle_group: "legs", rest_seconds: 90 },
        { name: "Deadlift", sets: 4, reps: "6-8", muscle_group: "back", rest_seconds: 120 },
        { name: "Overhead Press", sets: 3, reps: "8-10", muscle_group: "shoulders", rest_seconds: 60 },
        { name: "Barbell Rows", sets: 4, reps: "8-10", muscle_group: "back", rest_seconds: 60 },
        { name: "Dumbbell Lunges", sets: 3, reps: "10-12 each leg", muscle_group: "legs", rest_seconds: 60 },
      ],
    },
    advanced: {
      strength: [
        { name: "Barbell Bench Press", sets: 5, reps: "5-6", muscle_group: "chest", rest_seconds: 120 },
        { name: "Back Squat", sets: 5, reps: "5-6", muscle_group: "legs", rest_seconds: 120 },
        { name: "Deadlift", sets: 5, reps: "3-5", muscle_group: "back", rest_seconds: 180 },
        { name: "Weighted Pull-ups", sets: 4, reps: "6-8", muscle_group: "back", rest_seconds: 90 },
        { name: "Incline Dumbbell Press", sets: 4, reps: "8-10", muscle_group: "chest", rest_seconds: 60 },
      ],
    },
  },
};

function getInstructions(exerciseName: string): string {
  const instructions: Record<string, string> = {
    "Push-ups": "Keep your core tight, lower chest to ground, push up explosively.",
    "Bodyweight Squats": "Feet shoulder-width apart, sit back and down, keep chest up.",
    "Lunges": "Step forward, lower until both knees are at 90 degrees, push back to start.",
    "Plank": "Keep body in straight line, engage core, don't let hips sag.",
    "Barbell Bench Press": "Retract scapula, grip just outside shoulders, lower to chest, press up.",
    "Barbell Back Squat": "Bar on upper back, feet shoulder-width, sit back and down.",
    "Deadlift": "Hinge at hips, keep back flat, drive through heels to stand.",
  };
  return instructions[exerciseName] || "Maintain proper form throughout. Control the tempo.";
}

function generateWorkoutPlan(
  profile: { workout_experience?: string; medical_restrictions?: string[] },
  preferences: { workout_location?: string; days_per_week?: number; workout_duration_minutes?: number; preferred_workout_types?: string[] }
): { days: unknown[] } {
  const location = preferences.workout_location || "home";
  const experience = profile.workout_experience || "beginner";
  const daysPerWeek = preferences.days_per_week || 3;
  const durationMinutes = preferences.workout_duration_minutes || 30;
  const workoutTypes = preferences.preferred_workout_types || ["strength"];

  const locationKey = location === "both" ? "home" : location;
  const exercisePool = exerciseDatabase[locationKey as keyof typeof exerciseDatabase]?.[experience as keyof typeof exerciseDatabase["beginner"]] || exerciseDatabase.home.beginner;

  const days = [];
  const dayNames = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

  const workoutDays = [];
  const spacing = Math.floor(7 / daysPerWeek);
  for (let i = 0; i < daysPerWeek; i++) {
    workoutDays.push(i * spacing + 1);
  }

  for (let day = 1; day <= 7; day++) {
    if (workoutDays.includes(day)) {
      const typeKey = workoutTypes[0] || "strength";
      const typeExercises = exercisePool[typeKey as keyof typeof exercisePool] || exercisePool.strength || [];

      const exercisesPerWorkout = Math.floor(durationMinutes / 4);
      const selectedExercises = [];

      for (let i = 0; i < Math.min(exercisesPerWorkout, 8, typeExercises.length); i++) {
        const ex = typeExercises[i % typeExercises.length];
        selectedExercises.push({
          name: ex.name,
          sets: ex.sets,
          reps: ex.reps,
          rest_seconds: ex.rest_seconds,
          muscle_group: ex.muscle_group,
          instructions: getInstructions(ex.name),
          completed: false,
        });
      }

      days.push({
        day: dayNames[day - 1],
        exercises: selectedExercises,
        notes: profile.medical_restrictions?.length
          ? `Note: Be mindful of ${profile.medical_restrictions.join(", ")}`
          : undefined,
      });
    } else {
      days.push({
        day: dayNames[day - 1],
        exercises: [],
        notes: "Rest day - focus on recovery and light activity",
      });
    }
  }

  return { days };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!supabaseUrl || !supabaseServiceKey) {
      throw new Error("Missing environment variables");
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);
    const { user_id, update_existing } = await req.json();

    if (!user_id) {
      throw new Error("User ID is required");
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("*")
      .eq("user_id", user_id)
      .maybeSingle();

    const { data: workoutPrefs } = await supabase
      .from("workout_preferences")
      .select("*")
      .eq("user_id", user_id)
      .maybeSingle();

    const planData = generateWorkoutPlan(profile || {}, workoutPrefs || {});

    const now = new Date();
    const startOfYear = new Date(now.getFullYear(), 0, 1);
    const weekNumber = Math.ceil(((now.getTime() - startOfYear.getTime()) / 86400000 + startOfYear.getDay() + 1) / 7);

    if (update_existing) {
      await supabase
        .from("workout_plans")
        .update({ is_active: false })
        .eq("user_id", user_id);
    }

    const { data: workoutPlan, error: insertError } = await supabase
      .from("workout_plans")
      .insert({
        user_id,
        name: `Week ${weekNumber} Workout Plan`,
        description: `Personalized ${profile?.workout_experience || "beginner"} level plan`,
        plan_data: planData,
        week_number: weekNumber,
        is_active: true,
      })
      .select()
      .single();

    if (insertError) throw insertError;

    return new Response(
      JSON.stringify({ success: true, plan: workoutPlan, message: "Workout plan generated" }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : "Unknown error";
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
