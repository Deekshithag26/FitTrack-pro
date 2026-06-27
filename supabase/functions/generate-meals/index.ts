import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.39.8";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const mealDatabase = {
  vegetarian: {
    breakfast: [
      { name: "Greek Yogurt Parfait", calories: 350, protein_g: 20, carbs_g: 45, fat_g: 10, ingredients: ["Greek yogurt", "granola", "mixed berries", "honey"], instructions: "Layer yogurt, granola, berries. Drizzle honey." },
      { name: "Vegetable Omelette", calories: 320, protein_g: 22, carbs_g: 8, fat_g: 24, ingredients: ["eggs", "spinach", "bell peppers", "cheese"], instructions: "Beat eggs, cook with vegetables, fold when set." },
      { name: "Overnight Oats", calories: 380, protein_g: 15, carbs_g: 55, fat_g: 12, ingredients: ["rolled oats", "milk", "chia seeds", "banana"], instructions: "Mix oats with milk overnight, top with banana." },
      { name: "Avocado Toast with Eggs", calories: 420, protein_g: 18, carbs_g: 35, fat_g: 26, ingredients: ["whole grain bread", "avocado", "eggs", "tomatoes"], instructions: "Toast bread, mash avocado, top with eggs." },
    ],
    lunch: [
      { name: "Mediterranean Quinoa Bowl", calories: 480, protein_g: 18, carbs_g: 55, fat_g: 22, ingredients: ["quinoa", "chickpeas", "cucumber", "feta", "olives"], instructions: "Cook quinoa, combine with vegetables and chickpeas." },
      { name: "Caprese Salad with Grilled Cheese", calories: 520, protein_g: 20, carbs_g: 40, fat_g: 32, ingredients: ["mozzarella", "tomatoes", "basil", "bread"], instructions: "Grill cheese sandwich, serve with caprese." },
      { name: "Vegetable Stir Fry with Tofu", calories: 420, protein_g: 22, carbs_g: 45, fat_g: 18, ingredients: ["tofu", "broccoli", "carrots", "rice"], instructions: "Stir fry vegetables and tofu, serve over rice." },
    ],
    dinner: [
      { name: "Vegetable Curry with Rice", calories: 520, protein_g: 16, carbs_g: 70, fat_g: 18, ingredients: ["mixed vegetables", "coconut milk", "curry paste", "rice"], instructions: "Simmer vegetables in curry, serve with rice." },
      { name: "Eggplant Parmesan", calories: 480, protein_g: 22, carbs_g: 45, fat_g: 24, ingredients: ["eggplant", "marinara sauce", "mozzarella", "breadcrumbs"], instructions: "Bread and bake eggplant, layer with sauce and cheese." },
      { name: "Stuffed Bell Peppers", calories: 420, protein_g: 18, carbs_g: 50, fat_g: 16, ingredients: ["bell peppers", "quinoa", "black beans", "cheese"], instructions: "Stuff peppers with quinoa mixture, bake until tender." },
    ],
    snack: [
      { name: "Mixed Nuts", calories: 180, protein_g: 5, carbs_g: 8, fat_g: 16, ingredients: ["almonds", "walnuts", "cashews"], instructions: "Portion 1 oz mixed nuts." },
      { name: "Greek Yogurt with Honey", calories: 150, protein_g: 12, carbs_g: 20, fat_g: 4, ingredients: ["Greek yogurt", "honey"], instructions: "Top yogurt with honey." },
      { name: "Hummus with Vegetables", calories: 180, protein_g: 6, carbs_g: 22, fat_g: 8, ingredients: ["hummus", "carrot sticks", "celery"], instructions: "Serve hummus with vegetables." },
    ],
  },
  non_vegetarian: {
    breakfast: [
      { name: "Classic Eggs and Bacon", calories: 450, protein_g: 28, carbs_g: 5, fat_g: 35, ingredients: ["eggs", "bacon", "toast"], instructions: "Fry bacon, cook eggs to preference, serve with toast." },
      { name: "Protein Smoothie", calories: 380, protein_g: 35, carbs_g: 40, fat_g: 8, ingredients: ["protein powder", "banana", "milk", "oats"], instructions: "Blend all ingredients until smooth." },
      { name: "Chicken Breakfast Burrito", calories: 520, protein_g: 32, carbs_g: 45, fat_g: 22, ingredients: ["grilled chicken", "eggs", "beans", "tortilla"], instructions: "Scramble eggs with chicken, wrap in tortilla." },
      { name: "Steak and Eggs", calories: 580, protein_g: 45, carbs_g: 8, fat_g: 40, ingredients: ["sirloin steak", "eggs", "hash browns"], instructions: "Grill steak, fry eggs, serve with hash browns." },
    ],
    lunch: [
      { name: "Grilled Chicken Salad", calories: 420, protein_g: 38, carbs_g: 25, fat_g: 18, ingredients: ["grilled chicken", "mixed greens", "tomatoes", "feta"], instructions: "Grill chicken, slice over salad." },
      { name: "Tuna Sandwich", calories: 450, protein_g: 30, carbs_g: 40, fat_g: 18, ingredients: ["canned tuna", "bread", "celery", "lettuce"], instructions: "Mix tuna with mayo and celery, serve on bread." },
      { name: "Beef Stir Fry", calories: 520, protein_g: 35, carbs_g: 45, fat_g: 20, ingredients: ["beef strips", "broccoli", "rice", "soy sauce"], instructions: "Stir fry beef and vegetables, serve over rice." },
    ],
    dinner: [
      { name: "Baked Salmon with Vegetables", calories: 580, protein_g: 42, carbs_g: 30, fat_g: 28, ingredients: ["salmon fillet", "asparagus", "potatoes", "lemon"], instructions: "Bake salmon with vegetables at 400F for 20 mins." },
      { name: "Grilled Chicken Breast", calories: 520, protein_g: 45, carbs_g: 35, fat_g: 18, ingredients: ["chicken breast", "quinoa", "broccoli"], instructions: "Grill chicken, serve with quinoa and broccoli." },
      { name: "Lean Beef Tacos", calories: 550, protein_g: 38, carbs_g: 48, fat_g: 22, ingredients: ["lean ground beef", "taco shells", "lettuce", "tomato"], instructions: "Cook beef with spices, serve in shells." },
    ],
    snack: [
      { name: "Beef Jerky", calories: 150, protein_g: 15, carbs_g: 3, fat_g: 8, ingredients: ["beef jerky"], instructions: "Portion 1 oz beef jerky." },
      { name: "Hard Boiled Eggs", calories: 140, protein_g: 12, carbs_g: 2, fat_g: 10, ingredients: ["eggs"], instructions: "Boil eggs for 9-12 minutes." },
      { name: "Cottage Cheese with Fruit", calories: 180, protein_g: 18, carbs_g: 18, fat_g: 5, ingredients: ["cottage cheese", "pineapple"], instructions: "Top cottage cheese with fruit." },
    ],
  },
  vegan: {
    breakfast: [
      { name: "Chia Pudding", calories: 320, protein_g: 10, carbs_g: 45, fat_g: 14, ingredients: ["chia seeds", "almond milk", "maple syrup", "berries"], instructions: "Mix chia with milk, refrigerate overnight." },
      { name: "Avocado Toast", calories: 380, protein_g: 10, carbs_g: 40, fat_g: 20, ingredients: ["whole grain bread", "avocado", "tomato"], instructions: "Toast bread, top with mashed avocado and tomato." },
      { name: "Tofu Scramble", calories: 350, protein_g: 22, carbs_g: 15, fat_g: 24, ingredients: ["tofu", "turmeric", "vegetables"], instructions: "Crumble tofu, saute with vegetables." },
      { name: "Green Smoothie", calories: 280, protein_g: 8, carbs_g: 45, fat_g: 8, ingredients: ["spinach", "banana", "almond milk"], instructions: "Blend all ingredients until smooth." },
    ],
    lunch: [
      { name: "Buddha Bowl", calories: 520, protein_g: 18, carbs_g: 70, fat_g: 20, ingredients: ["brown rice", "chickpeas", "sweet potato", "kale", "tahini"], instructions: "Roast sweet potato, assemble bowl with tahini." },
      { name: "Vegan Wrap", calories: 450, protein_g: 15, carbs_g: 55, fat_g: 18, ingredients: ["tortilla", "hummus", "black beans", "quinoa"], instructions: "Spread hummus, add filling, roll." },
      { name: "Lentil Salad", calories: 380, protein_g: 22, carbs_g: 50, fat_g: 12, ingredients: ["lentils", "mixed greens", "lemon dressing"], instructions: "Combine lentils with greens, drizzle with dressing." },
    ],
    dinner: [
      { name: "Vegan Curry", calories: 480, protein_g: 16, carbs_g: 60, fat_g: 20, ingredients: ["coconut milk", "chickpeas", "spinach", "rice"], instructions: "Simmer chickpeas in curry, serve with rice." },
      { name: "Stuffed Sweet Potatoes", calories: 420, protein_g: 12, carbs_g: 65, fat_g: 14, ingredients: ["sweet potato", "black beans", "corn", "avocado"], instructions: "Bake sweet potato, top with beans." },
      { name: "Mushroom Stroganoff", calories: 480, protein_g: 14, carbs_g: 55, fat_g: 22, ingredients: ["mushrooms", "cashew cream", "pasta"], instructions: "Saute mushrooms, add cashew cream, serve over pasta." },
    ],
    snack: [
      { name: "Hummus and Veggies", calories: 150, protein_g: 5, carbs_g: 20, fat_g: 6, ingredients: ["hummus", "carrots", "celery"], instructions: "Serve hummus with vegetables." },
      { name: "Trail Mix", calories: 180, protein_g: 5, carbs_g: 18, fat_g: 12, ingredients: ["nuts", "seeds", "dried fruit"], instructions: "Mix 1 oz portions." },
      { name: "Edamame", calories: 150, protein_g: 14, carbs_g: 12, fat_g: 6, ingredients: ["edamame", "sea salt"], instructions: "Steam edamame, sprinkle with salt." },
    ],
  },
  eggetarian: {
    breakfast: [
      { name: "Eggs Benedict", calories: 480, protein_g: 26, carbs_g: 35, fat_g: 28, ingredients: ["eggs", "english muffin", "hollandaise", "spinach"], instructions: "Poach eggs, toast muffin, assemble." },
      { name: "Veggie Frittata", calories: 350, protein_g: 22, carbs_g: 10, fat_g: 26, ingredients: ["eggs", "vegetables", "cheese"], instructions: "Beat eggs with vegetables, bake until set." },
      { name: "Shakshuka", calories: 380, protein_g: 18, carbs_g: 25, fat_g: 22, ingredients: ["eggs", "tomatoes", "peppers", "spices", "bread"], instructions: "Simmer tomatoes, crack in eggs, serve with bread." },
    ],
    lunch: [
      { name: "Egg Salad Sandwich", calories: 420, protein_g: 20, carbs_g: 35, fat_g: 24, ingredients: ["eggs", "mayo", "celery", "bread", "lettuce"], instructions: "Mix eggs with mayo, serve on bread." },
      { name: "Vegetable Fried Rice with Egg", calories: 450, protein_g: 18, carbs_g: 60, fat_g: 14, ingredients: ["rice", "eggs", "vegetables", "soy sauce"], instructions: "Stir fry rice, add beaten egg." },
      { name: "Egg Curry with Rice", calories: 520, protein_g: 22, carbs_g: 55, fat_g: 22, ingredients: ["eggs", "tomato gravy", "spices", "rice"], instructions: "Make curry, add boiled eggs, serve with rice." },
    ],
    dinner: [
      { name: "Pasta Carbonara (Veggie)", calories: 580, protein_g: 24, carbs_g: 65, fat_g: 26, ingredients: ["pasta", "eggs", "parmesan", "peas"], instructions: "Toss hot pasta with egg mixture." },
      { name: "Stuffed Omelette", calories: 380, protein_g: 26, carbs_g: 12, fat_g: 28, ingredients: ["eggs", "cheese", "mushrooms", "spinach"], instructions: "Make omelette, fill with vegetables." },
    ],
    snack: [
      { name: "Deviled Eggs", calories: 140, protein_g: 10, carbs_g: 2, fat_g: 10, ingredients: ["eggs", "mayo", "mustard"], instructions: "Halve eggs, mix yolks with mayo, fill whites." },
      { name: "Boiled Eggs", calories: 140, protein_g: 12, carbs_g: 2, fat_g: 10, ingredients: ["eggs"], instructions: "Boil eggs for 9-12 minutes." },
    ],
  },
};

function generateMealPlan(
  profile: { daily_calorie_target?: number },
  dietPrefs: { diet_type?: string; food_allergies?: string[]; meals_per_day?: number }
): { days: unknown[]; daily_targets: { calories: number; protein: number } } {
  const dietType = dietPrefs.diet_type || "non_vegetarian";
  const mealsPerDay = dietPrefs.meals_per_day || 3;
  const calories = profile.daily_calorie_target || 2000;
  const protein = Math.round((calories * 0.25) / 4);

  const dietMeals = mealDatabase[dietType as keyof typeof mealDatabase] || mealDatabase.non_vegetarian;

  const days = [];
  const dayNames = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

  for (const day of dayNames) {
    const meals = [];
    let dailyCalories = 0;
    let dailyProtein = 0;

    const breakfast = dietMeals.breakfast[Math.floor(Math.random() * dietMeals.breakfast.length)];
    meals.push({ ...breakfast, meal_type: "breakfast" });
    dailyCalories += breakfast.calories;
    dailyProtein += breakfast.protein_g;

    const lunch = dietMeals.lunch[Math.floor(Math.random() * dietMeals.lunch.length)];
    meals.push({ ...lunch, meal_type: "lunch" });
    dailyCalories += lunch.calories;
    dailyProtein += lunch.protein_g;

    const dinner = dietMeals.dinner[Math.floor(Math.random() * dietMeals.dinner.length)];
    meals.push({ ...dinner, meal_type: "dinner" });
    dailyCalories += dinner.calories;
    dailyProtein += dinner.protein_g;

    if (mealsPerDay > 3) {
      const snackCount = mealsPerDay - 3;
      for (let i = 0; i < snackCount; i++) {
        const snack = dietMeals.snack[Math.floor(Math.random() * dietMeals.snack.length)];
        meals.push({ ...snack, meal_type: "snack" });
        dailyCalories += snack.calories;
        dailyProtein += snack.protein_g;
      }
    }

    days.push({ day, meals, total_calories: dailyCalories, total_protein: dailyProtein });
  }

  return { days, daily_targets: { calories, protein } };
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

    const { data: dietPrefs } = await supabase
      .from("diet_preferences")
      .select("*")
      .eq("user_id", user_id)
      .maybeSingle();

    const planData = generateMealPlan(profile || {}, dietPrefs || {});

    const now = new Date();
    const startOfYear = new Date(now.getFullYear(), 0, 1);
    const weekNumber = Math.ceil(((now.getTime() - startOfYear.getTime()) / 86400000 + startOfYear.getDay() + 1) / 7);

    if (update_existing) {
      await supabase
        .from("meal_plans")
        .update({ is_active: false })
        .eq("user_id", user_id);
    }

    const { data: mealPlan, error: insertError } = await supabase
      .from("meal_plans")
      .insert({
        user_id,
        name: `Week ${weekNumber} Meal Plan`,
        description: `Personalized ${dietPrefs?.diet_type || "balanced"} meal plan`,
        plan_data: planData,
        week_number: weekNumber,
        is_active: true,
      })
      .select()
      .single();

    if (insertError) throw insertError;

    return new Response(
      JSON.stringify({ success: true, plan: mealPlan, message: "Meal plan generated" }),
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
