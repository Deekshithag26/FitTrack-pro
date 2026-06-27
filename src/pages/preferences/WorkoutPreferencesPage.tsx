import { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { supabase, WorkoutPreferences } from '../../lib/supabase';
import { Loader2, Save, Dumbbell, Home, Building2, Clock, Calendar } from 'lucide-react';

const equipmentOptions = [
  'Dumbbells', 'Barbells', 'Resistance Bands', 'Pull-up Bar', 'Kettlebells',
  'Treadmill', 'Exercise Bike', 'Rowing Machine', 'Yoga Mat', 'Foam Roller',
  'Bench', 'Cable Machine', 'Smith Machine', 'Leg Press', 'No Equipment',
];

const workoutTypes = [
  { value: 'strength', label: 'Strength Training', description: 'Build muscle and increase strength' },
  { value: 'cardio', label: 'Cardio', description: 'Improve cardiovascular health' },
  { value: 'hiit', label: 'HIIT', description: 'High-intensity interval training' },
  { value: 'flexibility', label: 'Flexibility & Mobility', description: 'Yoga and stretching' },
  { value: 'full_body', label: 'Full Body', description: 'Complete body workouts' },
  { value: 'upper_body', label: 'Upper Body Focus', description: 'Arms, chest, back, shoulders' },
  { value: 'lower_body', label: 'Lower Body Focus', description: 'Legs and glutes' },
  { value: 'core', label: 'Core & Abs', description: 'Abdominal and core strength' },
];

type WorkoutPrefsFormData = {
  workout_location: 'home' | 'gym' | 'both';
  equipment_available: string[];
  days_per_week: number;
  workout_duration_minutes: number;
  preferred_workout_types: string[];
};

export default function WorkoutPreferencesPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [preferences, setPreferences] = useState<WorkoutPreferences | null>(null);
  const [formData, setFormData] = useState<WorkoutPrefsFormData>({
    workout_location: 'home',
    equipment_available: [],
    days_per_week: 3,
    workout_duration_minutes: 30,
    preferred_workout_types: [],
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    fetchPreferences();
  }, [user]);

  const fetchPreferences = async () => {
    if (!user) return;

    const { data, error } = await supabase
      .from('workout_preferences')
      .select('*')
      .eq('user_id', user.id)
      .maybeSingle();

    if (error) {
      console.error('Error fetching preferences:', error);
    } else if (data) {
      setPreferences(data);
      setFormData({
        workout_location: (data.workout_location || 'home') as WorkoutPrefsFormData['workout_location'],
        equipment_available: data.equipment_available || [],
        days_per_week: data.days_per_week || 3,
        workout_duration_minutes: data.workout_duration_minutes || 30,
        preferred_workout_types: data.preferred_workout_types || [],
      });
    }
    setLoading(false);
  };

  const toggleEquipment = (item: string) => {
    setFormData((prev) => ({
      ...prev,
      equipment_available: prev.equipment_available.includes(item)
        ? prev.equipment_available.filter((i) => i !== item)
        : [...prev.equipment_available, item],
    }));
  };

  const toggleWorkoutType = (type: string) => {
    setFormData((prev) => ({
      ...prev,
      preferred_workout_types: prev.preferred_workout_types.includes(type)
        ? prev.preferred_workout_types.filter((t) => t !== type)
        : [...prev.preferred_workout_types, type],
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess(false);
    setSaving(true);

    try {
      const preferencesData = {
        workout_location: formData.workout_location,
        equipment_available: formData.equipment_available,
        days_per_week: formData.days_per_week,
        workout_duration_minutes: formData.workout_duration_minutes,
        preferred_workout_types: formData.preferred_workout_types,
        updated_at: new Date().toISOString(),
      };

      if (preferences) {
        const { error } = await supabase
          .from('workout_preferences')
          .update(preferencesData)
          .eq('id', preferences.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('workout_preferences')
          .insert({ ...preferencesData, user_id: user!.id });
        if (error) throw error;
      }

      setSuccess(true);
      fetchPreferences();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save preferences');
    } finally {
      setSaving(false);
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
        <h1 className="text-3xl font-bold text-slate-800 dark:text-slate-100">Workout Preferences</h1>
        <p className="text-slate-600 dark:text-slate-400 mt-1">Customize your workout settings for personalized plans</p>
      </div>

      {success && (
        <div className="mb-6 bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400 px-4 py-3 rounded-lg">
          Preferences saved successfully!
        </div>
      )}

      {error && (
        <div className="mb-6 bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400 px-4 py-3 rounded-lg">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="grid gap-6">
          {/* Workout Location */}
          <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm p-6">
            <div className="flex items-center gap-3 mb-6">
              <Dumbbell className="h-6 w-6 text-primary-500" />
              <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-100">Workout Location</h2>
            </div>

            <div className="grid md:grid-cols-3 gap-4">
              {[
                { value: 'home', label: 'Home', icon: Home },
                { value: 'gym', label: 'Gym', icon: Building2 },
                { value: 'both', label: 'Both', icon: Dumbbell },
              ].map(({ value, label, icon: Icon }) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setFormData({ ...formData, workout_location: value as WorkoutPrefsFormData['workout_location'] })}
                  className={`p-6 rounded-lg border-2 text-center transition-all ${
                    formData.workout_location === value
                      ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
                      : 'border-slate-200 dark:border-slate-700 hover:border-primary-300'
                  }`}
                >
                  <Icon className="h-8 w-8 mx-auto mb-2 text-primary-500" />
                  <p className="font-medium text-slate-800 dark:text-slate-100">{label}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Equipment Available */}
          <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm p-6">
            <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-100 mb-6">Equipment Available</h2>
            <div className="flex flex-wrap gap-3">
              {equipmentOptions.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => toggleEquipment(item)}
                  className={`px-4 py-2 rounded-full border-2 transition-all ${
                    formData.equipment_available.includes(item)
                      ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-300'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-primary-300'
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          {/* Workout Schedule */}
          <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm p-6">
            <div className="flex items-center gap-3 mb-6">
              <Calendar className="h-6 w-6 text-primary-500" />
              <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-100">Workout Schedule</h2>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-3">Days per Week</label>
                <div className="flex gap-2">
                  {[1, 2, 3, 4, 5, 6, 7].map((day) => (
                    <button
                      key={day}
                      type="button"
                      onClick={() => setFormData({ ...formData, days_per_week: day })}
                      className={`w-12 h-12 rounded-lg font-medium transition-all ${
                        formData.days_per_week === day
                          ? 'bg-primary-500 text-white'
                          : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-primary-100'
                      }`}
                    >
                      {day}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-3">Workout Duration (minutes)</label>
                <div className="flex items-center gap-4">
                  <input
                    type="range"
                    min="15"
                    max="120"
                    step="5"
                    value={formData.workout_duration_minutes}
                    onChange={(e) => setFormData({ ...formData, workout_duration_minutes: parseInt(e.target.value) })}
                    className="flex-1"
                  />
                  <div className="flex items-center gap-2 bg-slate-100 dark:bg-slate-700 px-4 py-2 rounded-lg">
                    <Clock className="h-4 w-4 text-slate-500 dark:text-slate-400" />
                    <span className="font-medium text-slate-800 dark:text-slate-100">{formData.workout_duration_minutes} min</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Preferred Workout Types */}
          <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm p-6">
            <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-100 mb-6">Preferred Workout Types</h2>
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-3">
              {workoutTypes.map((type) => (
                <button
                  key={type.value}
                  type="button"
                  onClick={() => toggleWorkoutType(type.value)}
                  className={`p-4 rounded-lg border-2 text-left transition-all ${
                    formData.preferred_workout_types.includes(type.value)
                      ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
                      : 'border-slate-200 dark:border-slate-700 hover:border-primary-300'
                  }`}
                >
                  <p className="font-medium text-slate-800 dark:text-slate-100">{type.label}</p>
                  <p className="text-sm text-slate-500 dark:text-slate-400">{type.description}</p>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Submit Button */}
        <div className="mt-8 flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-3 bg-primary-600 hover:bg-primary-700 text-white font-medium rounded-lg transition-colors flex items-center gap-2 disabled:opacity-50"
          >
            {saving ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="h-5 w-5" />
                Save Preferences
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
