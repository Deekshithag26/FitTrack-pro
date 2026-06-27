import { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { supabase, MealPlan, MealPlanData } from '../../lib/supabase';
import { Loader2, RefreshCw, Utensils, Flame, ChevronDown, ChevronUp } from 'lucide-react';

export default function MealPlanPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [mealPlan, setMealPlan] = useState<MealPlan | null>(null);
  const [expandedDay, setExpandedDay] = useState<string | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchMealPlan();
  }, [user]);

  const fetchMealPlan = async () => {
    if (!user) return;
    setLoading(true);

    const { data, error } = await supabase
      .from('meal_plans')
      .select('*')
      .eq('user_id', user.id)
      .eq('is_active', true)
      .order('created_at', { ascending: false })
      .maybeSingle();

    if (error) {
      console.error('Error fetching meal plan:', error);
    } else {
      setMealPlan(data);
    }
    setLoading(false);
  };

  const generatePlan = async () => {
    if (!user) return;
    setGenerating(true);
    setError('');

    try {
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/generate-meals`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
          },
          body: JSON.stringify({ user_id: user.id, update_existing: true }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to generate plan');
      }

      setMealPlan(result.plan);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to generate meal plan');
    } finally {
      setGenerating(false);
    }
  };

  const toggleDay = (day: string) => {
    setExpandedDay(expandedDay === day ? null : day);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="h-10 w-10 animate-spin text-primary-500" />
      </div>
    );
  }

  const planData = mealPlan?.plan_data as MealPlanData & { daily_targets?: { calories: number; protein: number } };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-800 dark:text-slate-100">Your Meal Plan</h1>
          <p className="text-slate-600 dark:text-slate-400 mt-1">AI-generated personalized nutrition guide</p>
        </div>
        <button
          onClick={generatePlan}
          disabled={generating}
          className="flex items-center gap-2 px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white font-medium rounded-lg transition-colors disabled:opacity-50"
        >
          {generating ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin" />
              Generating...
            </>
          ) : (
            <>
              <RefreshCw className="h-5 w-5" />
              Generate New Plan
            </>
          )}
        </button>
      </div>

      {error && (
        <div className="mb-6 bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400 px-4 py-3 rounded-lg">
          {error}
        </div>
      )}

      {planData?.daily_targets && (
        <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm p-4 mb-6">
          <h3 className="font-semibold text-slate-800 dark:text-slate-100 mb-3">Daily Targets</h3>
          <div className="flex gap-6">
            <div className="flex items-center gap-2">
              <Flame className="h-5 w-5 text-orange-500" />
              <span className="text-slate-600 dark:text-slate-300">{planData.daily_targets.calories} kcal</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-primary-500 font-semibold">P:</span>
              <span className="text-slate-600 dark:text-slate-300">{planData.daily_targets.protein}g protein</span>
            </div>
          </div>
        </div>
      )}

      {!mealPlan ? (
        <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm p-12 text-center">
          <Utensils className="h-16 w-16 text-slate-300 dark:text-slate-600 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-100 mb-2">No Meal Plan Yet</h2>
          <p className="text-slate-600 dark:text-slate-400 mb-6">
            Generate a personalized meal plan based on your profile and diet preferences.
          </p>
          <button
            onClick={generatePlan}
            disabled={generating}
            className="px-6 py-3 bg-primary-600 hover:bg-primary-700 text-white font-medium rounded-lg transition-colors disabled:opacity-50"
          >
            {generating ? 'Generating...' : 'Generate Meal Plan'}
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm p-4">
            <h2 className="font-semibold text-slate-800 dark:text-slate-100">{mealPlan.name}</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">{mealPlan.description}</p>
          </div>

          {planData?.days?.map((day, index) => (
            <div key={index} className="bg-white dark:bg-slate-800 rounded-xl shadow-sm overflow-hidden">
              <button
                onClick={() => toggleDay(day.day)}
                className="w-full px-6 py-4 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-lg bg-green-100 dark:bg-green-900/30 text-green-600 flex items-center justify-center">
                    <Utensils className="h-6 w-6" />
                  </div>
                  <div className="text-left">
                    <h3 className="font-semibold text-slate-800 dark:text-slate-100">{day.day}</h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                      {day.meals?.length || 0} meals - {day.total_calories} kcal
                    </p>
                  </div>
                </div>
                {expandedDay === day.day ? (
                  <ChevronUp className="h-5 w-5 text-slate-400" />
                ) : (
                  <ChevronDown className="h-5 w-5 text-slate-400" />
                )}
              </button>

              {expandedDay === day.day && (
                <div className="px-6 pb-4 border-t border-slate-100 dark:border-slate-700">
                  <div className="grid gap-4 py-4">
                    {day.meals?.map((meal, mealIndex) => (
                      <div
                        key={mealIndex}
                        className="border border-slate-200 dark:border-slate-700 rounded-lg p-4 hover:border-primary-200 dark:hover:border-primary-700 transition-colors"
                      >
                        <div className="flex items-start justify-between mb-2">
                          <div>
                            <span className="text-xs font-medium text-primary-600 dark:text-primary-400 uppercase tracking-wide">
                              {meal.meal_type}
                            </span>
                            <h4 className="font-medium text-slate-800 dark:text-slate-100">{meal.name}</h4>
                          </div>
                          <div className="text-right">
                            <span className="flex items-center gap-1 text-sm text-orange-600 dark:text-orange-400 font-medium">
                              <Flame className="h-4 w-4" />
                              {meal.calories} kcal
                            </span>
                          </div>
                        </div>

                        <div className="flex gap-4 text-sm text-slate-500 dark:text-slate-400 mb-3">
                          <span>P: {meal.protein_g}g</span>
                          <span>C: {meal.carbs_g}g</span>
                          <span>F: {meal.fat_g}g</span>
                        </div>

                        <div className="mb-3">
                          <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">Ingredients:</p>
                          <p className="text-sm text-slate-600 dark:text-slate-300">{meal.ingredients?.join(', ')}</p>
                        </div>

                        <p className="text-sm text-slate-600 dark:text-slate-300">{meal.instructions}</p>
                      </div>
                    ))}
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-slate-200 dark:border-slate-700">
                    <span className="text-sm font-medium text-slate-600 dark:text-slate-300">Daily Total</span>
                    <div className="flex gap-4 text-sm">
                      <span className="text-orange-600 dark:text-orange-400 font-medium">{day.total_calories} kcal</span>
                      <span className="text-primary-600 dark:text-primary-400">{day.total_protein}g protein</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
