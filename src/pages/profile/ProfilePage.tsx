import { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { supabase, Profile } from '../../lib/supabase';
import { Loader2, Save, User, Scale, Ruler, Activity, Heart } from 'lucide-react';

const activityLevels = [
  { value: 'sedentary', label: 'Sedentary', description: 'Little or no exercise' },
  { value: 'lightly_active', label: 'Lightly Active', description: 'Light exercise 1-3 days/week' },
  { value: 'moderately_active', label: 'Moderately Active', description: 'Moderate exercise 3-5 days/week' },
  { value: 'very_active', label: 'Very Active', description: 'Hard exercise 6-7 days/week' },
  { value: 'extremely_active', label: 'Extremely Active', description: 'Very hard exercise & physical job' },
];

const fitnessGoals = [
  { value: 'lose_weight', label: 'Lose Weight', description: 'Reduce body fat and get leaner' },
  { value: 'gain_muscle', label: 'Gain Muscle', description: 'Build strength and muscle mass' },
  { value: 'maintain', label: 'Maintain Weight', description: 'Keep current physique' },
  { value: 'improve_endurance', label: 'Improve Endurance', description: 'Build stamina and cardiovascular health' },
  { value: 'general_fitness', label: 'General Fitness', description: 'Overall health and wellness' },
];

const experienceLevels = [
  { value: 'beginner', label: 'Beginner', description: 'New to working out' },
  { value: 'intermediate', label: 'Intermediate', description: 'Some experience with exercise' },
  { value: 'advanced', label: 'Advanced', description: 'Experienced with workout routines' },
];

type ProfileFormData = {
  name: string;
  age: string;
  gender: 'male' | 'female' | 'other' | 'prefer_not_to_say';
  height_cm: string;
  current_weight_kg: string;
  target_weight_kg: string;
  activity_level: 'sedentary' | 'lightly_active' | 'moderately_active' | 'very_active' | 'extremely_active';
  fitness_goal: 'lose_weight' | 'gain_muscle' | 'maintain' | 'improve_endurance' | 'general_fitness';
  workout_experience: 'beginner' | 'intermediate' | 'advanced';
  medical_restrictions: string;
};

export default function ProfilePage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [formData, setFormData] = useState<ProfileFormData>({
    name: '',
    age: '',
    gender: 'prefer_not_to_say',
    height_cm: '',
    current_weight_kg: '',
    target_weight_kg: '',
    activity_level: 'sedentary',
    fitness_goal: 'general_fitness',
    workout_experience: 'beginner',
    medical_restrictions: '',
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    fetchProfile();
  }, [user]);

  const fetchProfile = async () => {
    if (!user) return;

    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('user_id', user.id)
      .maybeSingle();

    if (error) {
      console.error('Error fetching profile:', error);
    } else if (data) {
      setProfile(data);
      setFormData({
        name: data.name || '',
        age: data.age?.toString() || '',
        gender: (data.gender || 'prefer_not_to_say') as ProfileFormData['gender'],
        height_cm: data.height_cm?.toString() || '',
        current_weight_kg: data.current_weight_kg?.toString() || '',
        target_weight_kg: data.target_weight_kg?.toString() || '',
        activity_level: (data.activity_level || 'sedentary') as ProfileFormData['activity_level'],
        fitness_goal: (data.fitness_goal || 'general_fitness') as ProfileFormData['fitness_goal'],
        workout_experience: (data.workout_experience || 'beginner') as ProfileFormData['workout_experience'],
        medical_restrictions: data.medical_restrictions?.join(', ') || '',
      });
    }
    setLoading(false);
  };

  const calculateBMI = (weight: number, height: number): number => {
    const heightM = height / 100;
    return weight / (heightM * heightM);
  };

  const calculateCalories = (
    weight: number,
    height: number,
    age: number,
    gender: string,
    activityLevel: string,
    goal: string
  ): number => {
    let bmr: number;
    if (gender === 'male') {
      bmr = 10 * weight + 6.25 * height - 5 * age + 5;
    } else if (gender === 'female') {
      bmr = 10 * weight + 6.25 * height - 5 * age - 161;
    } else {
      bmr = 10 * weight + 6.25 * height - 5 * age;
    }

    const activityMultipliers: Record<string, number> = {
      sedentary: 1.2,
      lightly_active: 1.375,
      moderately_active: 1.55,
      very_active: 1.725,
      extremely_active: 1.9,
    };

    const maintenance = bmr * (activityMultipliers[activityLevel] || 1.2);

    if (goal === 'lose_weight') {
      return Math.round(maintenance - 500);
    } else if (goal === 'gain_muscle') {
      return Math.round(maintenance + 300);
    }
    return Math.round(maintenance);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess(false);
    setSaving(true);

    try {
      const height = formData.height_cm ? parseFloat(formData.height_cm) : null;
      const weight = formData.current_weight_kg ? parseFloat(formData.current_weight_kg) : null;
      const age = formData.age ? parseInt(formData.age) : null;

      const bmi = height && weight ? calculateBMI(weight, height) : null;
      const calories = height && weight && age
        ? calculateCalories(weight, height, age, formData.gender, formData.activity_level, formData.fitness_goal)
        : null;

      const profileData = {
        name: formData.name,
        age,
        gender: formData.gender,
        height_cm: height,
        current_weight_kg: weight,
        target_weight_kg: formData.target_weight_kg ? parseFloat(formData.target_weight_kg) : null,
        activity_level: formData.activity_level,
        fitness_goal: formData.fitness_goal,
        workout_experience: formData.workout_experience,
        medical_restrictions: formData.medical_restrictions
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        bmi,
        daily_calorie_target: calories,
        updated_at: new Date().toISOString(),
      };

      if (profile) {
        const { error } = await supabase
          .from('profiles')
          .update(profileData)
          .eq('id', profile.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('profiles')
          .insert({ ...profileData, user_id: user!.id });
        if (error) throw error;
      }

      setSuccess(true);
      fetchProfile();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save profile');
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
        <h1 className="text-3xl font-bold text-slate-800 dark:text-slate-100">Your Profile</h1>
        <p className="text-slate-600 dark:text-slate-400 mt-1">Update your personal information to get personalized plans</p>
      </div>

      {success && (
        <div className="mb-6 bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400 px-4 py-3 rounded-lg">
          Profile saved successfully!
        </div>
      )}

      {error && (
        <div className="mb-6 bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400 px-4 py-3 rounded-lg">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="grid gap-6">
          {/* Basic Information */}
          <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm p-6">
            <div className="flex items-center gap-3 mb-6">
              <User className="h-6 w-6 text-primary-500" />
              <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-100">Basic Information</h2>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-2">Name</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-4 py-3 border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:ring-2 focus:ring-primary-500"
                  placeholder="Your full name"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-2">Age</label>
                <input
                  type="number"
                  value={formData.age}
                  onChange={(e) => setFormData({ ...formData, age: e.target.value })}
                  className="w-full px-4 py-3 border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:ring-2 focus:ring-primary-500"
                  placeholder="25"
                  min="10"
                  max="100"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-2">Gender</label>
                <select
                  value={formData.gender}
                  onChange={(e) => setFormData({ ...formData, gender: (e.target.value || 'prefer_not_to_say') as ProfileFormData['gender'] })}
                  className="w-full px-4 py-3 border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:ring-2 focus:ring-primary-500"
                >
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                  <option value="prefer_not_to_say">Prefer not to say</option>
                </select>
              </div>
            </div>
          </div>

          {/* Body Measurements */}
          <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm p-6">
            <div className="flex items-center gap-3 mb-6">
              <Scale className="h-6 w-6 text-primary-500" />
              <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-100">Body Measurements</h2>
            </div>

            <div className="grid md:grid-cols-3 gap-6">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-2">Height (cm)</label>
                <div className="relative">
                  <Ruler className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
                  <input
                    type="number"
                    value={formData.height_cm}
                    onChange={(e) => setFormData({ ...formData, height_cm: e.target.value })}
                    className="w-full pl-10 pr-4 py-3 border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:ring-2 focus:ring-primary-500"
                    placeholder="175"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-2">Current Weight (kg)</label>
                <input
                  type="number"
                  step="0.1"
                  value={formData.current_weight_kg}
                  onChange={(e) => setFormData({ ...formData, current_weight_kg: e.target.value })}
                  className="w-full px-4 py-3 border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:ring-2 focus:ring-primary-500"
                  placeholder="70"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-2">Target Weight (kg)</label>
                <input
                  type="number"
                  step="0.1"
                  value={formData.target_weight_kg}
                  onChange={(e) => setFormData({ ...formData, target_weight_kg: e.target.value })}
                  className="w-full px-4 py-3 border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:ring-2 focus:ring-primary-500"
                  placeholder="65"
                />
              </div>
            </div>

            {profile?.bmi && (
              <div className="mt-6 p-4 bg-slate-50 dark:bg-slate-900 rounded-lg">
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  Your BMI: <span className="font-semibold text-slate-800 dark:text-slate-100">{profile.bmi.toFixed(1)}</span>
                </p>
                {profile.daily_calorie_target && (
                  <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
                    Daily calorie target: <span className="font-semibold text-slate-800 dark:text-slate-100">{profile.daily_calorie_target} kcal</span>
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Activity & Goals */}
          <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm p-6">
            <div className="flex items-center gap-3 mb-6">
              <Activity className="h-6 w-6 text-primary-500" />
              <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-100">Activity & Goals</h2>
            </div>

            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-3">Activity Level</label>
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {activityLevels.map((level) => (
                    <button
                      key={level.value}
                      type="button"
                      onClick={() => setFormData({ ...formData, activity_level: level.value as ProfileFormData['activity_level'] })}
                      className={`p-4 rounded-lg border-2 text-left transition-all ${
                        formData.activity_level === level.value
                          ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
                          : 'border-slate-200 dark:border-slate-700 hover:border-primary-300'
                      }`}
                    >
                      <p className="font-medium text-slate-800 dark:text-slate-100">{level.label}</p>
                      <p className="text-sm text-slate-500 dark:text-slate-400">{level.description}</p>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-3">Fitness Goal</label>
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {fitnessGoals.map((goal) => (
                    <button
                      key={goal.value}
                      type="button"
                      onClick={() => setFormData({ ...formData, fitness_goal: goal.value as ProfileFormData['fitness_goal'] })}
                      className={`p-4 rounded-lg border-2 text-left transition-all ${
                        formData.fitness_goal === goal.value
                          ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
                          : 'border-slate-200 dark:border-slate-700 hover:border-primary-300'
                      }`}
                    >
                      <p className="font-medium text-slate-800 dark:text-slate-100">{goal.label}</p>
                      <p className="text-sm text-slate-500 dark:text-slate-400">{goal.description}</p>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-3">Workout Experience</label>
                <div className="grid md:grid-cols-3 gap-3">
                  {experienceLevels.map((level) => (
                    <button
                      key={level.value}
                      type="button"
                      onClick={() => setFormData({ ...formData, workout_experience: level.value as ProfileFormData['workout_experience'] })}
                      className={`p-4 rounded-lg border-2 text-left transition-all ${
                        formData.workout_experience === level.value
                          ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
                          : 'border-slate-200 dark:border-slate-700 hover:border-primary-300'
                      }`}
                    >
                      <p className="font-medium text-slate-800 dark:text-slate-100">{level.label}</p>
                      <p className="text-sm text-slate-500 dark:text-slate-400">{level.description}</p>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Medical Restrictions */}
          <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm p-6">
            <div className="flex items-center gap-3 mb-6">
              <Heart className="h-6 w-6 text-primary-500" />
              <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-100">Medical Restrictions</h2>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-2">
                Medical Conditions or Restrictions
              </label>
              <textarea
                value={formData.medical_restrictions}
                onChange={(e) => setFormData({ ...formData, medical_restrictions: e.target.value })}
                className="w-full px-4 py-3 border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:ring-2 focus:ring-primary-500 min-h-[100px]"
                placeholder="List any medical conditions, injuries, or restrictions (comma-separated)"
              />
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-2">
                This information helps us customize your workout plans safely.
              </p>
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
                Save Profile
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
