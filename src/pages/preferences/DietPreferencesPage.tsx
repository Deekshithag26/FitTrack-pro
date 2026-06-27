import { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { supabase, DietPreferences } from '../../lib/supabase';
import { Loader2, Save, Utensils, AlertTriangle, DollarSign } from 'lucide-react';

const dietTypes = [
  { value: 'non_vegetarian', label: 'Non-Veg', description: 'All foods including meat, fish, and eggs' },
  { value: 'vegetarian', label: 'Veg', description: 'No meat or fish, includes dairy and eggs' },
  { value: 'vegan', label: 'Vegan', description: 'No animal products at all' },
  { value: 'eggetarian', label: 'Eggetarian', description: 'Vegetarian with eggs, no meat or fish' },
];

const commonAllergies = [
  'Gluten', 'Dairy', 'Lactose', 'Peanuts', 'Tree Nuts',
  'Shellfish', 'Soy', 'Eggs', 'Fish', 'Sesame',
];

const cuisines = [
  'Indian', 'Italian', 'Mexican', 'Chinese', 'Japanese',
  'Mediterranean', 'Thai', 'American', 'Middle Eastern', 'Korean',
];

const budgetOptions = [
  { value: 'low', label: 'Budget-Friendly', description: 'Affordable ingredients and simple meals' },
  { value: 'medium', label: 'Moderate', description: 'Balance between cost and variety' },
  { value: 'high', label: 'Premium', description: 'Premium ingredients and gourmet options' },
];

type DietPrefsFormData = {
  diet_type: 'vegetarian' | 'non_vegetarian' | 'vegan' | 'eggetarian';
  food_allergies: string[];
  preferred_cuisines: string[];
  meals_per_day: number;
  budget_preference: 'low' | 'medium' | 'high';
};

export default function DietPreferencesPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [preferences, setPreferences] = useState<DietPreferences | null>(null);
  const [formData, setFormData] = useState<DietPrefsFormData>({
    diet_type: 'non_vegetarian',
    food_allergies: [],
    preferred_cuisines: [],
    meals_per_day: 3,
    budget_preference: 'medium',
  });
  const [customAllergy, setCustomAllergy] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    fetchPreferences();
  }, [user]);

  const fetchPreferences = async () => {
    if (!user) return;

    const { data, error } = await supabase
      .from('diet_preferences')
      .select('*')
      .eq('user_id', user.id)
      .maybeSingle();

    if (error) {
      console.error('Error fetching preferences:', error);
    } else if (data) {
      setPreferences(data);
      setFormData({
        diet_type: (data.diet_type || 'non_vegetarian') as DietPrefsFormData['diet_type'],
        food_allergies: data.food_allergies || [],
        preferred_cuisines: data.preferred_cuisines || [],
        meals_per_day: data.meals_per_day || 3,
        budget_preference: (data.budget_preference || 'medium') as DietPrefsFormData['budget_preference'],
      });
    }
    setLoading(false);
  };

  const toggleAllergy = (item: string) => {
    setFormData((prev) => ({
      ...prev,
      food_allergies: prev.food_allergies.includes(item)
        ? prev.food_allergies.filter((i) => i !== item)
        : [...prev.food_allergies, item],
    }));
  };

  const toggleCuisine = (cuisine: string) => {
    setFormData((prev) => ({
      ...prev,
      preferred_cuisines: prev.preferred_cuisines.includes(cuisine)
        ? prev.preferred_cuisines.filter((c) => c !== cuisine)
        : [...prev.preferred_cuisines, cuisine],
    }));
  };

  const addCustomAllergy = () => {
    if (customAllergy.trim() && !formData.food_allergies.includes(customAllergy.trim())) {
      setFormData((prev) => ({
        ...prev,
        food_allergies: [...prev.food_allergies, customAllergy.trim()],
      }));
      setCustomAllergy('');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess(false);
    setSaving(true);

    try {
      const preferencesData = {
        diet_type: formData.diet_type,
        food_allergies: formData.food_allergies,
        preferred_cuisines: formData.preferred_cuisines,
        meals_per_day: formData.meals_per_day,
        budget_preference: formData.budget_preference,
        updated_at: new Date().toISOString(),
      };

      if (preferences) {
        const { error } = await supabase
          .from('diet_preferences')
          .update(preferencesData)
          .eq('id', preferences.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('diet_preferences')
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
        <h1 className="text-3xl font-bold text-slate-800 dark:text-slate-100">Diet Preferences</h1>
        <p className="text-slate-600 dark:text-slate-400 mt-1">Customize your diet settings for personalized meal plans</p>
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
          {/* Diet Type */}
          <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm p-6">
            <div className="flex items-center gap-3 mb-6">
              <Utensils className="h-6 w-6 text-primary-500" />
              <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-100">Diet Type</h2>
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              {dietTypes.map((type) => (
                <button
                  key={type.value}
                  type="button"
                  onClick={() => setFormData({ ...formData, diet_type: type.value as DietPrefsFormData['diet_type'] })}
                  className={`p-4 rounded-lg border-2 text-left transition-all ${
                    formData.diet_type === type.value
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

          {/* Food Allergies */}
          <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm p-6">
            <div className="flex items-center gap-3 mb-6">
              <AlertTriangle className="h-6 w-6 text-amber-500" />
              <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-100">Food Allergies & Restrictions</h2>
            </div>

            <div className="space-y-4">
              <div className="flex flex-wrap gap-3">
                {commonAllergies.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => toggleAllergy(item)}
                    className={`px-4 py-2 rounded-full border-2 transition-all ${
                      formData.food_allergies.includes(item)
                        ? 'border-red-500 bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-slate-300'
                    }`}
                  >
                    {item}
                  </button>
                ))}
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={customAllergy}
                  onChange={(e) => setCustomAllergy(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addCustomAllergy())}
                  className="flex-1 px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:ring-2 focus:ring-primary-500"
                  placeholder="Add another allergy..."
                />
                <button
                  type="button"
                  onClick={addCustomAllergy}
                  className="px-4 py-2 bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-lg transition-colors hover:bg-slate-200 dark:hover:bg-slate-600"
                >
                  Add
                </button>
              </div>

              {formData.food_allergies.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {formData.food_allergies.map((allergy) => (
                    <span
                      key={allergy}
                      className="px-3 py-1 bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400 rounded-full text-sm flex items-center gap-2"
                    >
                      {allergy}
                      <button
                        type="button"
                        onClick={() => toggleAllergy(allergy)}
                        className="hover:text-red-900 dark:hover:text-red-300"
                      >
                        &times;
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Preferred Cuisines */}
          <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm p-6">
            <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-100 mb-6">Preferred Cuisines</h2>
            <div className="flex flex-wrap gap-3">
              {cuisines.map((cuisine) => (
                <button
                  key={cuisine}
                  type="button"
                  onClick={() => toggleCuisine(cuisine)}
                  className={`px-4 py-2 rounded-full border-2 transition-all ${
                    formData.preferred_cuisines.includes(cuisine)
                      ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-300'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-primary-300'
                  }`}
                >
                  {cuisine}
                </button>
              ))}
            </div>
          </div>

          {/* Meals Per Day & Budget */}
          <div className="grid md:grid-cols-2 gap-6">
            <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm p-6">
              <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-100 mb-6">Meals Per Day</h2>
              <div className="flex gap-3">
                {[1, 2, 3, 4, 5, 6].map((meal) => (
                  <button
                    key={meal}
                    type="button"
                    onClick={() => setFormData({ ...formData, meals_per_day: meal })}
                    className={`w-12 h-12 rounded-lg font-medium transition-all ${
                      formData.meals_per_day === meal
                        ? 'bg-primary-500 text-white'
                        : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-primary-100'
                    }`}
                  >
                    {meal}
                  </button>
                ))}
              </div>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-3">
                Recommended: 3 main meals with optional snacks
              </p>
            </div>

            <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm p-6">
              <div className="flex items-center gap-3 mb-6">
                <DollarSign className="h-6 w-6 text-primary-500" />
                <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-100">Budget Preference</h2>
              </div>
              <div className="space-y-3">
                {budgetOptions.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setFormData({ ...formData, budget_preference: option.value as DietPrefsFormData['budget_preference'] })}
                    className={`w-full p-4 rounded-lg border-2 text-left transition-all ${
                      formData.budget_preference === option.value
                        ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
                        : 'border-slate-200 dark:border-slate-700 hover:border-primary-300'
                    }`}
                  >
                    <p className="font-medium text-slate-800 dark:text-slate-100">{option.label}</p>
                    <p className="text-sm text-slate-500 dark:text-slate-400">{option.description}</p>
                  </button>
                ))}
              </div>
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
