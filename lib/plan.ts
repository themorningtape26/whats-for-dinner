import { uid } from "./store";
import { addDays, today } from "./dates";
import type { AppState, PantryItem, Plan, PlanResponse, Recipe, ShoppingItem } from "./types";

export function buildPlan(res: PlanResponse): Plan {
  const start = today();
  return {
    id: uid(),
    createdAt: new Date().toISOString(),
    nights: res.nights.map((n, i) => ({
      date: addDays(start, i),
      role: i === 0 ? "main" : n.role,
      uses: n.uses ?? [],
      recipe: { ...n.recipe, id: uid() },
    })),
  };
}

export function shoppingFromPlan(plan: Plan): ShoppingItem[] {
  const seen = new Map<string, ShoppingItem>();
  for (const night of plan.nights) {
    for (const ing of night.recipe.ingredients) {
      if (ing.source !== "buy") continue;
      const key = ing.name.trim().toLowerCase();
      if (!seen.has(key)) {
        seen.set(key, { id: uid(), name: ing.name, done: false, source: night.recipe.title });
      }
    }
  }
  return [...seen.values()];
}

export function mergeList(list: ShoppingItem[], add: ShoppingItem[]): ShoppingItem[] {
  const have = new Set(list.filter((i) => !i.done).map((i) => i.name.toLowerCase()));
  return [...list, ...add.filter((i) => !have.has(i.name.toLowerCase()))];
}

function matches(a: string, b: string) {
  const x = a.toLowerCase();
  const y = b.toLowerCase();
  return x.includes(y) || y.includes(x);
}

/**
 * Marking a recipe cooked closes the loop: leftovers it used come off the shelf,
 * and whatever it leaves behind goes on as a new leftover with a 4-day clock.
 */
export function markCooked(s: AppState, recipe: Recipe): AppState {
  const usedLeftovers = recipe.ingredients.filter((i) => i.source === "leftover");
  const pantry = s.pantry.filter(
    (p) => !(p.kind === "leftover" && usedLeftovers.some((u) => matches(p.name, u.name))),
  );
  const fresh: PantryItem[] = recipe.leftovers.map((name) => ({
    id: uid(),
    name,
    qty: "",
    kind: "leftover",
    addedAt: new Date().toISOString(),
    useBy: addDays(today(), 4),
  }));
  const plan = s.plan && {
    ...s.plan,
    nights: s.plan.nights.map((n) => (n.recipe.id === recipe.id ? { ...n, cooked: true } : n)),
  };
  return { ...s, pantry: [...fresh, ...pantry], plan };
}
