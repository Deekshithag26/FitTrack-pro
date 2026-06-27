import { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { supabase, WorkoutPlan, WorkoutPlanData } from '../../lib/supabase';
import { Loader2, RefreshCw, Dumbbell, Clock, Target, ChevronDown, ChevronUp } from 'lucide-react';

export default function WorkoutPlanPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [workoutPlan, setWorkoutPlan] = useState<WorkoutPlan | null>(null);
  const [expandedDay, setExpandedDay] = useState<string | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchWorkoutPlan();
  }, [user]);

  const fetchWorkoutPlan = async () => {
    if (!user) return;
    setLoading(true);

    const { data, error } = await supabase
      .from('workout_plans')
      .select('*')
      .eq('user_id', user.id)
      .eq('is_active', true)
      .order('created_at', { ascending: false })
      .maybeSingle();

    if (error) {
      console.error('Error fetching workout plan:', error);
    } else {
      setWorkoutPlan(data);
    }
    setLoading(false);
  };

  const generatePlan = async () => {
    if (!user) return;
    setGenerating(true);
    setError('');

    try {
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/generate-workout`,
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

      setWorkoutPlan(result.plan);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to generate workout plan');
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

  const planData = workoutPlan?.plan_data as WorkoutPlanData;

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-800 dark:text-slate-100">Your Workout Plan</h1>
          <p className="text-slate-600 dark:text-slate-400 mt-1">AI-generated personalized routine</p>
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

      {!workoutPlan ? (
        <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm p-12 text-center">
          <Dumbbell className="h-16 w-16 text-slate-300 dark:text-slate-600 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-100 mb-2">No Workout Plan Yet</h2>
          <p className="text-slate-600 dark:text-slate-400 mb-6">
            Generate a personalized workout plan based on your profile and preferences.
          </p>
          <button
            onClick={generatePlan}
            disabled={generating}
            className="px-6 py-3 bg-primary-600 hover:bg-primary-700 text-white font-medium rounded-lg transition-colors disabled:opacity-50"
          >
            {generating ? 'Generating...' : 'Generate Workout Plan'}
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm p-4 mb-6">
            <h2 className="font-semibold text-slate-800 dark:text-slate-100">{workoutPlan.name}</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">{workoutPlan.description}</p>
          </div>

          {planData?.days?.map((day, index) => (
            <div key={index} className="bg-white dark:bg-slate-800 rounded-xl shadow-sm overflow-hidden">
              <button
                onClick={() => toggleDay(day.day)}
                className="w-full px-6 py-4 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${
                    day.exercises.length > 0 ? 'bg-primary-100 dark:bg-primary-900/30 text-primary-600' : 'bg-slate-100 dark:bg-slate-700 text-slate-400'
                  }`}>
                    {day.exercises.length > 0 ? <Dumbbell className="h-6 w-6" /> : <Target className="h-6 w-6" />}
                  </div>
                  <div className="text-left">
                    <h3 className="font-semibold text-slate-800 dark:text-slate-100">{day.day}</h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                      {day.exercises.length > 0 ? `${day.exercises.length} exercises` : 'Rest Day'}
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
                  {day.notes && (
                    <p className="text-sm text-slate-500 dark:text-slate-400 italic py-3">{day.notes}</p>
                  )}
                  {day.exercises.length > 0 ? (
                    <div className="divide-y divide-slate-100 dark:divide-slate-700">
                      {day.exercises.map((exercise, exIndex) => (
                        <div key={exIndex} className="py-4">
                          <div className="flex items-start justify-between">
                            <div>
                              <h4 className="font-medium text-slate-800 dark:text-slate-100">{exercise.name}</h4>
                              <span className="text-sm text-primary-600 dark:text-primary-400">{exercise.muscle_group}</span>
                            </div>
                            <div className="flex items-center gap-4 text-sm text-slate-500 dark:text-slate-400">
                              <span className="flex items-center gap-1">
                                <Target className="h-4 w-4" />
                                {exercise.sets} sets
                              </span>
                              <span>{exercise.reps}</span>
                            </div>
                          </div>
                          <div className="mt-2 flex items-center gap-4 text-sm text-slate-500 dark:text-slate-400">
                            <span className="flex items-center gap-1">
                              <Clock className="h-4 w-4" />
                              {exercise.rest_seconds}s rest
                            </span>
                          </div>
                          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{exercise.instructions}</p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="py-8 text-center text-slate-500 dark:text-slate-400">
                      Rest and recovery day. Focus on light stretching and staying active.
                    </p>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
