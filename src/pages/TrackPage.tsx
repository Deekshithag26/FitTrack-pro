import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { Loader2, Droplets, Scale, Plus, Minus, Flame, Dumbbell, X } from 'lucide-react';
import { format } from 'date-fns';

export default function TrackPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [waterData, setWaterData] = useState({ glasses: 0, target: 8 });
  const [currentWeight, setCurrentWeight] = useState<number | null>(null);
  const [showWeightModal, setShowWeightModal] = useState(false);
  const [newWeight, setNewWeight] = useState('');

  const [calorieLogs, setCalorieLogs] = useState<Array<{
    id: string;
    meal_type: string;
    food_name: string;
    calories: number;
  }>>([]);
  const [showCalorieModal, setShowCalorieModal] = useState(false);
  const [calorieForm, setCalorieForm] = useState({
    meal_type: 'breakfast' as const,
    food_name: '',
    calories: '',
  });
  const [totalCalories, setTotalCalories] = useState(0);
  const [calorieTarget, setCalorieTarget] = useState(2000);

  const [todayWorkout, setTodayWorkout] = useState<{
    id: string;
    completed: boolean;
    exercises: Array<{ name: string; sets: number; reps: string; completed: boolean }>;
  } | null>(null);
  const [workoutStreak, setWorkoutStreak] = useState(0);

  const today = new Date();
  const todayStr = format(today, 'yyyy-MM-dd');

  useEffect(() => {
    if (user) {
      fetchAllData();
    }
  }, [user]);

  const fetchAllData = async () => {
    setLoading(true);

    const { data: water } = await supabase
      .from('water_intake')
      .select('*')
      .eq('user_id', user!.id)
      .eq('intake_date', todayStr)
      .maybeSingle();

    if (water) {
      setWaterData({ glasses: water.glasses, target: water.target_glasses });
    }

    const { data: weightData } = await supabase
      .from('weight_progress')
      .select('*')
      .eq('user_id', user!.id)
      .order('weight_date', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (weightData) {
      setCurrentWeight(weightData.weight_kg);
    }

    const { data: calories } = await supabase
      .from('calorie_logs')
      .select('*')
      .eq('user_id', user!.id)
      .eq('log_date', todayStr);

    if (calories) {
      setCalorieLogs(calories);
      setTotalCalories(calories.reduce((sum: number, log: { calories: number }) => sum + log.calories, 0));
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('daily_calorie_target')
      .eq('user_id', user!.id)
      .maybeSingle();

    if (profile?.daily_calorie_target) {
      setCalorieTarget(profile.daily_calorie_target);
    }

    const { data: workout } = await supabase
      .from('daily_workouts')
      .select('*')
      .eq('user_id', user!.id)
      .eq('workout_date', todayStr)
      .maybeSingle();

    if (workout) {
      setTodayWorkout(workout as unknown as typeof todayWorkout);
    }

    const { data: streak } = await supabase
      .from('workout_streaks')
      .select('*')
      .eq('user_id', user!.id)
      .maybeSingle();

    if (streak) {
      setWorkoutStreak(streak.current_streak);
    }

    setLoading(false);
  };

  const updateWater = async (glasses: number) => {
    setSaving(true);

    const { data: existing } = await supabase
      .from('water_intake')
      .select('id')
      .eq('user_id', user!.id)
      .eq('intake_date', todayStr)
      .maybeSingle();

    if (existing) {
      await supabase
        .from('water_intake')
        .update({ glasses, updated_at: new Date().toISOString() })
        .eq('id', existing.id);
    } else {
      await supabase.from('water_intake').insert({
        user_id: user!.id,
        intake_date: todayStr,
        glasses,
        target_glasses: waterData.target,
      });
    }

    setWaterData({ ...waterData, glasses });
    setSaving(false);
  };

  const logWeight = async () => {
    if (!newWeight) return;

    const { data: existing } = await supabase
      .from('weight_progress')
      .select('id')
      .eq('user_id', user!.id)
      .eq('weight_date', todayStr)
      .maybeSingle();

    if (existing) {
      await supabase
        .from('weight_progress')
        .update({ weight_kg: parseFloat(newWeight) })
        .eq('id', existing.id);
    } else {
      await supabase.from('weight_progress').insert({
        user_id: user!.id,
        weight_date: todayStr,
        weight_kg: parseFloat(newWeight),
      });
    }

    await supabase
      .from('profiles')
      .update({ current_weight_kg: parseFloat(newWeight) })
      .eq('user_id', user!.id);

    setCurrentWeight(parseFloat(newWeight));
    setShowWeightModal(false);
    setNewWeight('');
  };

  const logCalories = async () => {
    if (!calorieForm.food_name || !calorieForm.calories) return;

    const { data } = await supabase
      .from('calorie_logs')
      .insert({
        user_id: user!.id,
        log_date: todayStr,
        meal_type: calorieForm.meal_type,
        food_name: calorieForm.food_name,
        calories: parseInt(calorieForm.calories),
      })
      .select()
      .single();

    if (data) {
      setCalorieLogs([...calorieLogs, data as unknown as typeof calorieLogs[0]]);
      setTotalCalories(totalCalories + data.calories);
    }

    setShowCalorieModal(false);
    setCalorieForm({ meal_type: 'breakfast', food_name: '', calories: '' });
  };

  const deleteCalorieLog = async (id: string, calories: number) => {
    await supabase.from('calorie_logs').delete().eq('id', id);
    setCalorieLogs(calorieLogs.filter((log) => log.id !== id));
    setTotalCalories(totalCalories - calories);
  };

  const toggleExercise = async (exerciseIndex: number) => {
    if (!todayWorkout) return;

    const updatedExercises = [...todayWorkout.exercises];
    updatedExercises[exerciseIndex] = {
      ...updatedExercises[exerciseIndex],
      completed: !updatedExercises[exerciseIndex].completed,
    };

    const allCompleted = updatedExercises.every((ex) => ex.completed);

    await supabase
      .from('daily_workouts')
      .update({ exercises: updatedExercises, completed: allCompleted })
      .eq('id', todayWorkout.id);

    setTodayWorkout({
      ...todayWorkout,
      exercises: updatedExercises,
      completed: allCompleted,
    });

    if (allCompleted && !todayWorkout.completed) {
      const { data: streak } = await supabase
        .from('workout_streaks')
        .select('*')
        .eq('user_id', user!.id)
        .maybeSingle();

      if (streak) {
        const newStreak = streak.current_streak + 1;
        await supabase
          .from('workout_streaks')
          .update({
            current_streak: newStreak,
            longest_streak: Math.max(newStreak, streak.longest_streak),
            last_workout_date: format(today, 'yyyy-MM-dd'),
          })
          .eq('id', streak.id);
        setWorkoutStreak(newStreak);
      } else {
        await supabase.from('workout_streaks').insert({
          user_id: user!.id,
          current_streak: 1,
          longest_streak: 1,
          last_workout_date: format(today, 'yyyy-MM-dd'),
        });
        setWorkoutStreak(1);
      }
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="h-10 w-10 animate-spin text-primary-500" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-800 dark:text-slate-100">Daily Tracking</h1>
        <p className="text-slate-600 dark:text-slate-400 mt-1">Track your daily progress</p>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {/* Water Intake */}
        <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <Droplets className="h-6 w-6 text-primary-500" />
              <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-100">Water Intake</h2>
            </div>
            <span className="text-sm text-slate-500 dark:text-slate-400">
              {waterData.glasses}/{waterData.target} glasses
            </span>
          </div>

          <div className="flex items-center justify-center gap-4 mb-4">
            <button
              onClick={() => updateWater(Math.max(0, waterData.glasses - 1))}
              disabled={saving || waterData.glasses <= 0}
              className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-600 dark:text-slate-200 flex items-center justify-center disabled:opacity-50"
            >
              <Minus className="h-5 w-5" />
            </button>
            <div className="text-center">
              <div className="text-4xl font-bold text-primary-600 dark:text-primary-400">{waterData.glasses}</div>
              <div className="text-sm text-slate-500 dark:text-slate-400">glasses</div>
            </div>
            <button
              onClick={() => updateWater(waterData.glasses + 1)}
              disabled={saving}
              className="w-12 h-12 rounded-full bg-primary-500 hover:bg-primary-600 text-white flex items-center justify-center"
            >
              <Plus className="h-5 w-5" />
            </button>
          </div>

          <div className="flex justify-center gap-2">
            {Array.from({ length: waterData.target }).map((_, i) => (
              <div
                key={i}
                className={`w-8 h-8 rounded-full transition-colors ${
                  i < waterData.glasses ? 'bg-primary-500' : 'bg-slate-200 dark:bg-slate-700'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Weight */}
        <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <Scale className="h-6 w-6 text-slate-500 dark:text-slate-400" />
              <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-100">Current Weight</h2>
            </div>
            <button
              onClick={() => setShowWeightModal(true)}
              className="text-sm text-primary-600 dark:text-primary-400 hover:text-primary-700 font-medium"
            >
              Update
            </button>
          </div>

          <div className="text-center py-4">
            <div className="text-5xl font-bold text-slate-800 dark:text-slate-100">
              {currentWeight ? currentWeight.toFixed(1) : '--'}
            </div>
            <div className="text-sm text-slate-500 dark:text-slate-400 mt-1">kg</div>
          </div>

          {!currentWeight && (
            <button
              onClick={() => setShowWeightModal(true)}
              className="w-full py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
            >
              Log your weight
            </button>
          )}
        </div>

        {/* Calories */}
        <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm p-6 md:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <Flame className="h-6 w-6 text-orange-500" />
              <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-100">Calories Today</h2>
            </div>
            <button
              onClick={() => setShowCalorieModal(true)}
              className="flex items-center gap-1 text-sm text-primary-600 dark:text-primary-400 hover:text-primary-700 font-medium"
            >
              <Plus className="h-4 w-4" />
              Add Food
            </button>
          </div>

          <div className="mb-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-slate-600 dark:text-slate-300">{totalCalories} / {calorieTarget} kcal</span>
              <span className="text-sm text-slate-500 dark:text-slate-400">
                {calorieTarget - totalCalories} remaining
              </span>
            </div>
            <div className="h-3 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
              <div
                className="h-full bg-orange-500 rounded-full transition-all"
                style={{ width: `${Math.min(100, (totalCalories / calorieTarget) * 100)}%` }}
              />
            </div>
          </div>

          {calorieLogs.length > 0 && (
            <div className="space-y-2">
              {calorieLogs.map((log) => (
                <div
                  key={log.id}
                  className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-700/50 rounded-lg"
                >
                  <div>
                    <span className="text-xs font-medium text-primary-600 dark:text-primary-400 uppercase">
                      {log.meal_type}
                    </span>
                    <p className="text-slate-800 dark:text-slate-100">{log.food_name}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-slate-600 dark:text-slate-300">{log.calories} kcal</span>
                    <button
                      onClick={() => deleteCalorieLog(log.id, log.calories)}
                      className="text-slate-400 hover:text-red-500"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Workout Streak */}
        <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <Dumbbell className="h-6 w-6 text-green-500" />
              <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-100">Workout Streak</h2>
            </div>
          </div>

          <div className="text-center py-4">
            <div className="text-5xl font-bold text-green-600 dark:text-green-400">{workoutStreak}</div>
            <div className="text-sm text-slate-500 dark:text-slate-400 mt-1">days</div>
          </div>
        </div>

        {/* Today's Workout */}
        <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-100">Today's Workout</h2>
            {todayWorkout?.completed && (
              <span className="px-2 py-1 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 text-xs font-medium rounded">
                Completed
              </span>
            )}
          </div>

          {todayWorkout?.exercises ? (
            <div className="space-y-2">
              {todayWorkout.exercises.map((exercise, index) => (
                <button
                  key={index}
                  onClick={() => toggleExercise(index)}
                  className={`w-full p-3 rounded-lg text-left transition-all ${
                    exercise.completed
                      ? 'bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800'
                      : 'bg-slate-50 dark:bg-slate-700/50 hover:bg-slate-100 dark:hover:bg-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className={exercise.completed ? 'text-green-700 dark:text-green-400 line-through' : 'text-slate-800 dark:text-slate-100'}>
                      {exercise.name}
                    </span>
                    <span className="text-sm text-slate-500 dark:text-slate-400">
                      {exercise.sets} x {exercise.reps}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <p className="text-slate-500 dark:text-slate-400 text-center py-4">No workout scheduled for today</p>
          )}
        </div>
      </div>

      {/* Weight Modal */}
      {showWeightModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 rounded-xl shadow-xl max-w-sm w-full p-6">
            <h3 className="text-xl font-semibold text-slate-800 dark:text-slate-100 mb-4">Log Your Weight</h3>
            <div className="mb-4">
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-2">Weight (kg)</label>
              <input
                type="number"
                step="0.1"
                value={newWeight}
                onChange={(e) => setNewWeight(e.target.value)}
                className="w-full px-4 py-3 border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:ring-2 focus:ring-primary-500"
                placeholder="70.5"
              />
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setShowWeightModal(false)}
                className="flex-1 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700"
              >
                Cancel
              </button>
              <button
                onClick={logWeight}
                className="flex-1 py-2 rounded-lg bg-primary-600 text-white hover:bg-primary-700"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Calorie Modal */}
      {showCalorieModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 rounded-xl shadow-xl max-w-sm w-full p-6">
            <h3 className="text-xl font-semibold text-slate-800 dark:text-slate-100 mb-4">Log Food</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-2">Meal</label>
                <select
                  value={calorieForm.meal_type}
                  onChange={(e) => setCalorieForm({ ...calorieForm, meal_type: e.target.value as typeof calorieForm.meal_type })}
                  className="w-full px-4 py-3 border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:ring-2 focus:ring-primary-500"
                >
                  <option value="breakfast">Breakfast</option>
                  <option value="lunch">Lunch</option>
                  <option value="dinner">Dinner</option>
                  <option value="snack">Snack</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-2">Food Name</label>
                <input
                  type="text"
                  value={calorieForm.food_name}
                  onChange={(e) => setCalorieForm({ ...calorieForm, food_name: e.target.value })}
                  className="w-full px-4 py-3 border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:ring-2 focus:ring-primary-500"
                  placeholder="Grilled Chicken Salad"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-2">Calories</label>
                <input
                  type="number"
                  value={calorieForm.calories}
                  onChange={(e) => setCalorieForm({ ...calorieForm, calories: e.target.value })}
                  className="w-full px-4 py-3 border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:ring-2 focus:ring-primary-500"
                  placeholder="350"
                />
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setShowCalorieModal(false)}
                className="flex-1 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700"
              >
                Cancel
              </button>
              <button
                onClick={logCalories}
                className="flex-1 py-2 rounded-lg bg-primary-600 text-white hover:bg-primary-700"
              >
                Add
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
