import { errorResponse, guard, structured } from "@/lib/claude";
import { recipeSchema } from "@/lib/recipeSchema";
import type { GeneratedRecipe, PlanResponse, Prefs } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 60;

type Body = {
  pantry: { name: string; qty: string; kind: string; daysLeft: number | null }[];
  prefs: Prefs;
  craving?: string;
  /** Saved recipes (e.g. imported from Instagram) the main should come from. */
  library?: GeneratedRecipe[];
};

const SYSTEM = `You plan home dinners around one idea: buy for one main recipe, then build the next few nights from what that recipe leaves behind, because store packages never match recipe amounts.

Rules:
- Night 1 is the MAIN: a satisfying recipe worth shopping for. It may need purchases.
- Every later night is RECONTEXTUALIZED, not reheated: turn the previous nights' leftover ingredients (half bunches, open packages, extra cooked rice or protein) into a different dish, ideally a different cuisine or format (bowl, tacos, frittata, soup, fried rice, pasta).
- Use what's in the pantry first, most urgent (fewest days left) first. Minimize new purchases after night 1; when one is needed, keep it small and say so via source "buy".
- Mark each ingredient's source: "pantry" (already on hand), "leftover" (left over from an earlier night in this plan, or a pantry item of kind leftover), or "buy".
- For each recipe, list in "leftovers" what realistically remains after cooking it (e.g. "1/2 bunch cilantro", "2 cups cooked rice").
- "uses" names the leftovers from earlier nights that this night consumes.
- Assume basic staples (salt, pepper, oil, butter, flour, sugar, common spices) unless the pantry suggests otherwise; mark them "pantry".
- Steps: concise, numbered-in-order, written for a home cook. Realistic times.`;

export async function POST(req: Request) {
  const denied = guard(req);
  if (denied) return denied;
  try {
    const body = (await req.json()) as Body;
    const p = body.prefs;
    const nights = Math.min(Math.max(Number(p?.nights) || 4, 2), 7);

    const pantryText = body.pantry?.length
      ? body.pantry
          .map((i) => `- ${i.name}${i.qty ? ` (${i.qty})` : ""}${i.kind === "leftover" ? " [leftover]" : ""}${i.daysLeft != null ? ` — ${i.daysLeft} days left` : ""}`)
          .join("\n")
      : "(empty — assume only basic staples)";

    const library = (body.library ?? []).slice(0, 25);
    const libraryText = library.length
      ? `\nOUR SAVED RECIPES. Night 1 (the main) MUST be one of these, copied faithfully (same title, ingredients, quantities and steps; only re-mark each ingredient's source against the pantry and fill in leftovers). Prefer one that uses up urgent pantry items${body.craving ? " and fits the craving" : ""}. Later nights may also use a saved recipe if it genuinely fits the leftovers.\n${JSON.stringify(
          library.map((r) => ({ title: r.title, cuisine: r.cuisine, minutes: r.minutes, servings: r.servings, ingredients: r.ingredients.map((i) => `${i.qty} ${i.name}`.trim()), steps: r.steps })),
        )}`
      : "";

    const request = [
      `Plan ${nights} dinners.`,
      `Servings per dinner: ${p.servings}.${p.lunches ? " Make enough of the main for one extra lunch portion." : ""}`,
      `Max active+cook time per dinner: ${p.maxMinutes} minutes.`,
      p.cuisines ? `Cuisines we like: ${p.cuisines}.` : "",
      p.diet ? `Dietary needs: ${p.diet}.` : "",
      body.craving ? `For the main, we're in the mood for: ${body.craving}.` : "",
      `\nPantry:\n${pantryText}`,
      libraryText,
    ]
      .filter(Boolean)
      .join("\n");

    const result = await structured<PlanResponse>({
      system: SYSTEM,
      content: request,
      tool: {
        name: "save_plan",
        description: "Save the dinner plan.",
        input_schema: {
          type: "object",
          properties: {
            nights: {
              type: "array",
              minItems: nights,
              maxItems: nights,
              items: {
                type: "object",
                properties: {
                  role: { type: "string", enum: ["main", "leftover"] },
                  uses: { type: "array", items: { type: "string" } },
                  recipe: recipeSchema,
                },
                required: ["role", "uses", "recipe"],
              },
            },
          },
          required: ["nights"],
        },
      },
      maxTokens: 12000,
    });

    if (!Array.isArray(result.nights) || result.nights.length === 0) {
      throw new Error("The plan came back empty. Try again.");
    }
    return Response.json(result);
  } catch (e) {
    return errorResponse(e);
  }
}
