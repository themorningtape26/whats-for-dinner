export type IngredientSource = "pantry" | "leftover" | "buy";

export type Ingredient = {
  name: string;
  qty: string;
  source: IngredientSource;
};

export type GeneratedRecipe = {
  title: string;
  cuisine: string;
  minutes: number;
  servings: number;
  summary: string;
  ingredients: Ingredient[];
  steps: string[];
  /** What this meal leaves behind for later nights. */
  leftovers: string[];
};

export type Recipe = GeneratedRecipe & {
  id: string;
  /** Where it came from, e.g. "Instagram screenshot". */
  origin?: string;
};

export type PlanNight = {
  date: string; // YYYY-MM-DD
  role: "main" | "leftover";
  uses: string[];
  recipe: Recipe;
  cooked?: boolean;
};

export type Plan = {
  id: string;
  createdAt: string;
  nights: PlanNight[];
};

export type PlanResponse = {
  nights: { role: "main" | "leftover"; uses: string[]; recipe: GeneratedRecipe }[];
};

export type ScannedItem = {
  name: string;
  qty: string;
  category: string;
  shelfLifeDays: number;
};

export type PantryItem = {
  id: string;
  name: string;
  qty: string;
  kind: "grocery" | "leftover";
  addedAt: string;
  useBy?: string; // YYYY-MM-DD
};

export type ShoppingItem = {
  id: string;
  name: string;
  done: boolean;
  source?: string;
};

export type Prefs = {
  nights: number;
  servings: number;
  maxMinutes: number;
  lunches: boolean;
  cuisines: string;
  diet: string;
};

export type AppState = {
  pantry: PantryItem[];
  plan: Plan | null;
  list: ShoppingItem[];
  saved: Recipe[];
  prefs: Prefs;
  passcode: string;
};
