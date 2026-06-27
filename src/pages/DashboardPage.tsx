import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase, Profile, WaterIntake, WeightProgress, WorkoutStreak } from '../lib/supabase';
import { Loader2, Dumbbell, Utensils, Droplets, Scale, Flame, Target, TrendingUp, Trophy, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';
import { format, subDays } from 'date-fns';

export default function DashboardPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);

  const [profile, setProfile] = useState<Profile | null>(null);
  const [todayMeals, setTodayMeals] = useState<Array<{ meal_type: string; food_name: string; calories: number }>>([]);
  const [waterIntake, setWaterIntake] = useState<WaterIntake | null>(null);
  const [weightHistory, setWeightHistory] = useState<WeightProgress[]>([]);
  const [calorieHistory, setCalorieHistory] = useState<Array<{ date: string; calories: number }>>([]);
  const [streak, setStreak] = useState<WorkoutStreak | null>(null);
  const [todayWorkout, setTodayWorkout] = useState<{ completed: boolean; exercises: Array<{ name: string; completed: boolean }> } | null>(null);
  const [goalProgress, setGoalProgress] = useState(0);

  const today = new Date();
  const todayStr = format(today, 'yyyy-MM-dd');

  useEffect(() => {
    if (user) {
      fetchDashboardData();
    }
  }, [user]);

  const fetchDashboardData = async () => {
    setLoading(true);

    const { data: profileData } = await supabase
      .from('profiles')
      .select('*')
      .eq('user_id', user!.id)
      .maybeSingle();
    setProfile(profileData);

    // Calculate goal progress
    if (profileData?.current_weight_kg && profileData?.target_weight_kg) {
      const startWeight = profileData.current_weight_kg;
      const targetWeight = profileData.target_weight_kg;
      const diff = Math.abs(startWeight - targetWeight);
      if (diff > 0) {
        const progress = Math.min(100, Math.max(0, (1 - Math.abs(profileData.current_weight_kg - profileData.target_weight_kg) / diff) * 100));
        setGoalProgress(progress);
      }
    }

    const { data: mealsData } = await supabase
      .from('calorie_logs')
      .select('meal_type, food_name, calories')
      .eq('user_id', user!.id)
      .eq('log_date', todayStr);
    setTodayMeals(mealsData || []);

    const { data: waterData } = await supabase
      .from('water_intake')
      .select('*')
      .eq('user_id', user!.id)
      .eq('intake_date', todayStr)
      .maybeSingle();
    setWaterIntake(waterData);

    const thirtyDaysAgo = format(subDays(today, 30), 'yyyy-MM-dd');
    const { data: weightData } = await supabase
      .from('weight_progress')
      .select('*')
      .eq('user_id', user!.id)
      .gte('weight_date', thirtyDaysAgo)
      .order('weight_date', { ascending: true });
    setWeightHistory(weightData || []);

    const sevenDaysAgo = format(subDays(today, 7), 'yyyy-MM-dd');
    const { data: calorieData } = await supabase
      .from('calorie_logs')
      .select('log_date, calories')
      .eq('user_id', user!.id)
      .gte('log_date', sevenDaysAgo);

    const caloriesByDate: Record<string, number> = {};
    (calorieData || []).forEach((log: { log_date: string; calories: number }) => {
      caloriesByDate[log.log_date] = (caloriesByDate[log.log_date] || 0) + log.calories;
    });

    const calorieChartData = Object.entries(caloriesByDate).map(([date, calories]) => ({
      date: format(new Date(date), 'MMM dd'),
      calories,
    }));
    setCalorieHistory(calorieChartData);

    const { data: streakData } = await supabase
      .from('workout_streaks')
      .select('*')
      .eq('user_id', user!.id)
      .maybeSingle();
    setStreak(streakData);

    const { data: workout } = await supabase
      .from('daily_workouts')
      .select('*')
      .eq('user_id', user!.id)
      .eq('workout_date', todayStr)
      .maybeSingle();

    if (workout) {
      setTodayWorkout(workout as unknown as typeof todayWorkout);
    }

    setLoading(false);
  };

  const totalCaloriesToday = todayMeals.reduce((sum, meal) => sum + meal.calories, 0);

  const weightChartData = weightHistory.map((w) => {
    return {
      date: format(new Date(w.weight_date), 'MMM dd'),
      weight: w.weight_kg,
    };
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="h-10 w-10 animate-spin text-primary-500" />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto">
      {/* Welcome Section */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-800 dark:text-slate-100">
          Welcome back, {profile?.name || 'there'}!
        </h1>
        <p className="text-slate-600 dark:text-slate-400 mt-1">Here's your fitness overview for today</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm p-4 lg:p-6">
          <div className="flex items-center gap-3 mb-3">
            <div className="p-2 bg-primary-100 dark:bg-primary-900/30 rounded-lg">
              <Target className="h-5 w-5 text-primary-600 dark:text-primary-400" />
            </div>
            <span className="text-sm text-slate-500 dark:text-slate-400">Current Weight</span>
          </div>
          <div className="text-2xl lg:text-3xl font-bold text-slate-800 dark:text-slate-100">
            {profile?.current_weight_kg ? `${profile.current_weight_kg.toFixed(1)} kg` : '--'}
          </div>
          {profile?.target_weight_kg && profile?.current_weight_kg && (
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Target: {profile.target_weight_kg} kg
            </p>
          )}
        </div>

        <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm p-4 lg:p-6">
          <div className="flex items-center gap-3 mb-3">
            <div className="p-2 bg-green-100 dark:bg-green-900/30 rounded-lg">
              <Trophy className="h-5 w-5 text-green-600 dark:text-green-400" />
            </div>
            <span className="text-sm text-slate-500 dark:text-slate-400">Workout Streak</span>
          </div>
          <div className="text-2xl lg:text-3xl font-bold text-slate-800 dark:text-slate-100">
            {streak?.current_streak || 0} days
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Best: {streak?.longest_streak || 0} days
          </p>
        </div>

        <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm p-4 lg:p-6">
          <div className="flex items-center gap-3 mb-3">
            <div className="p-2 bg-orange-100 dark:bg-orange-900/30 rounded-lg">
              <Flame className="h-5 w-5 text-orange-600 dark:text-orange-400" />
            </div>
            <span className="text-sm text-slate-500 dark:text-slate-400">Calories Today</span>
          </div>
          <div className="text-2xl lg:text-3xl font-bold text-slate-800 dark:text-slate-100">
            {totalCaloriesToday}
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Target: {profile?.daily_calorie_target || 2000}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm p-4 lg:p-6">
          <div className="flex items-center gap-3 mb-3">
            <div className="p-2 bg-primary-100 dark:bg-primary-900/30 rounded-lg">
              <Droplets className="h-5 w-5 text-primary-600 dark:text-primary-400" />
            </div>
            <span className="text-sm text-slate-500 dark:text-slate-400">Water Today</span>
          </div>
          <div className="text-2xl lg:text-3xl font-bold text-slate-800 dark:text-slate-100">
            {waterIntake?.glasses || 0}/{waterIntake?.target_glasses || 8}
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">glasses</p>
        </div>
      </div>

      {/* Goal Progress */}
      {profile?.target_weight_kg && profile?.current_weight_kg && (
        <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm p-6 mb-8">
          <div className="flex items-center gap-3 mb-4">
            <TrendingUp className="h-5 w-5 text-primary-500" />
            <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-100">Goal Progress</h2>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex-1">
              <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                <div
                  className="h-full bg-primary-500 rounded-full transition-all"
                  style={{ width: `${goalProgress}%` }}
                />
              </div>
            </div>
            <span className="text-lg font-bold text-primary-600 dark:text-primary-400">{goalProgress.toFixed(0)}%</span>
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-2">
            {profile.fitness_goal === 'lose_weight'
              ? `Lose ${(profile.current_weight_kg - profile.target_weight_kg).toFixed(1)} kg to reach your goal`
              : profile.fitness_goal === 'gain_muscle'
              ? `Gain ${(profile.target_weight_kg - profile.current_weight_kg).toFixed(1)} kg to reach your goal`
              : 'Keep maintaining your current weight!'}
          </p>
        </div>
      )}

      {/* Today's Summary */}
      <div className="grid lg:grid-cols-2 gap-6 mb-8">
        {/* Today's Workout */}
        <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-2">
              <Dumbbell className="h-5 w-5 text-primary-500" />
              Today's Workout
            </h2>
            <Link to="/workout-plan" className="text-primary-600 dark:text-primary-400 text-sm flex items-center gap-1 hover:underline">
              View Plan <ChevronRight className="h-4 w-4" />
            </Link>
          </div>

          {todayWorkout && todayWorkout.exercises?.length > 0 ? (
            <div className="space-y-3">
              {todayWorkout.exercises.slice(0, 4).map((exercise, index) => (
                <div key={index} className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-700/50 rounded-lg">
                  <span className={exercise.completed ? 'text-green-600 dark:text-green-400 line-through' : 'text-slate-700 dark:text-slate-200'}>
                    {exercise.name}
                  </span>
                  <span className="text-sm text-slate-500 dark:text-slate-400">{exercise.completed ? 'Done' : 'Pending'}</span>
                </div>
              ))}
              {todayWorkout.exercises.length > 4 && (
                <p className="text-sm text-slate-500 dark:text-slate-400 text-center">
                  +{todayWorkout.exercises.length - 4} more exercises
                </p>
              )}
            </div>
          ) : (
            <div className="text-center py-8">
              <Dumbbell className="h-12 w-12 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
              <p className="text-slate-500 dark:text-slate-400">No workout scheduled for today</p>
              <Link to="/workout-plan" className="text-primary-600 dark:text-primary-400 text-sm hover:underline mt-2 inline-block">
                Generate a workout plan
              </Link>
            </div>
          )}
        </div>

        {/* Today's Meals */}
        <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-2">
              <Utensils className="h-5 w-5 text-green-500" />
              Today's Meals
            </h2>
            <Link to="/meal-plan" className="text-primary-600 dark:text-primary-400 text-sm flex items-center gap-1 hover:underline">
              View Plan <ChevronRight className="h-4 w-4" />
            </Link>
          </div>

          {todayMeals.length > 0 ? (
            <div className="space-y-3">
              {todayMeals.map((meal, index) => (
                <div key={index} className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-700/50 rounded-lg">
                  <div>
                    <span className="text-xs font-medium text-primary-600 dark:text-primary-400 uppercase">
                      {meal.meal_type}
                    </span>
                    <p className="text-slate-700 dark:text-slate-200">{meal.food_name}</p>
                  </div>
                  <span className="text-sm text-slate-500 dark:text-slate-400">{meal.calories} kcal</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <Utensils className="h-12 w-12 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
              <p className="text-slate-500 dark:text-slate-400">No meals logged today</p>
              <Link to="/track" className="text-primary-600 dark:text-primary-400 text-sm hover:underline mt-2 inline-block">
                Start tracking your meals
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Progress Charts */}
      <div className="grid lg:grid-cols-2 gap-6 mb-8">
        {/* Weight Progress */}
        <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-2">
              <Scale className="h-5 w-5 text-slate-500 dark:text-slate-400" />
              Weight Progress
            </h2>
            <Link to="/track" className="text-primary-600 dark:text-primary-400 text-sm hover:underline">
              Update Weight
            </Link>
          </div>

          {weightChartData.length > 1 ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={weightChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="date" stroke="#94a3b8" tick={{ fontSize: 12 }} />
                  <YAxis stroke="#94a3b8" tick={{ fontSize: 12 }} domain={['dataMin - 1', 'dataMax + 1']} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#fff',
                      border: '1px solid #e2e8f0',
                      borderRadius: '8px',
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="weight"
                    stroke="#3b82f6"
                    strokeWidth={2}
                    dot={{ fill: '#3b82f6', strokeWidth: 2 }}
                    activeDot={{ r: 6 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-64 flex items-center justify-center text-slate-500 dark:text-slate-400">
              <div className="text-center">
                <Scale className="h-12 w-12 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
                <p>Track your weight to see progress</p>
              </div>
            </div>
          )}
        </div>

        {/* Calorie History */}
        <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-2">
              <Flame className="h-5 w-5 text-orange-500" />
              Weekly Calories
            </h2>
          </div>

          {calorieHistory.length > 0 ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={calorieHistory}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="date" stroke="#94a3b8" tick={{ fontSize: 12 }} />
                  <YAxis stroke="#94a3b8" tick={{ fontSize: 12 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#fff',
                      border: '1px solid #e2e8f0',
                      borderRadius: '8px',
                    }}
                  />
                  <Bar dataKey="calories" fill="#f97316" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-64 flex items-center justify-center text-slate-500 dark:text-slate-400">
              <div className="text-center">
                <Flame className="h-12 w-12 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
                <p>Log your meals to see weekly stats</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* BMI & Goals */}
      {profile?.bmi && (
        <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm p-6">
          <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-100 mb-4 flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-primary-500" />
            Health Metrics
          </h2>

          <div className="grid md:grid-cols-3 gap-6">
            <div>
              <p className="text-sm text-slate-500 dark:text-slate-400 mb-1">BMI</p>
              <p className="text-2xl font-bold text-slate-800 dark:text-slate-100">{profile.bmi.toFixed(1)}</p>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {profile.bmi < 18.5
                  ? 'Underweight'
                  : profile.bmi < 25
                  ? 'Normal'
                  : profile.bmi < 30
                  ? 'Overweight'
                  : 'Obese'}
              </p>
            </div>

            <div>
              <p className="text-sm text-slate-500 dark:text-slate-400 mb-1">Fitness Goal</p>
              <p className="text-xl font-semibold text-slate-800 dark:text-slate-100 capitalize">
                {profile.fitness_goal?.replace('_', ' ') || 'Not set'}
              </p>
            </div>

            <div>
              <p className="text-sm text-slate-500 dark:text-slate-400 mb-1">Activity Level</p>
              <p className="text-xl font-semibold text-slate-800 dark:text-slate-100 capitalize">
                {profile.activity_level?.replace('_', ' ') || 'Not set'}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Quick Setup Prompt */}
      {!profile?.name && (
        <div className="bg-gradient-to-r from-primary-500 to-primary-600 rounded-xl shadow-lg p-6 text-white mt-8">
          <h2 className="text-xl font-bold mb-2">Complete Your Profile</h2>
          <p className="opacity-90 mb-4">
            Set up your profile to get personalized workout and meal plans.
          </p>
          <Link
            to="/profile"
            className="inline-block px-6 py-2 bg-white text-primary-600 font-medium rounded-lg hover:bg-primary-50 transition-colors"
          >
            Set Up Profile
          </Link>
        </div>
      )}
    </div>
  );
}
