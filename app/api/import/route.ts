import type Anthropic from "@anthropic-ai/sdk";
import { errorResponse, guard, structured } from "@/lib/claude";
import { recipeSchema } from "@/lib/recipeSchema";
import type { GeneratedRecipe } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 60;

const ALLOWED = ["image/jpeg", "image/png", "image/webp", "image/gif"] as const;
type Media = (typeof ALLOWED)[number];

type Body = { images?: string[]; text?: string; pantry?: string[] };

const SYSTEM = `You turn recipe screenshots (usually Instagram posts, captions and carousel slides) and pasted captions into one clean, structured recipe.

- All images and text belong to the SAME recipe; merge them and drop duplicates.
- Ignore hashtags, emojis, "link in bio", likes, comments, usernames and app chrome.
- If there is no real title, write a short descriptive one from the main ingredients and method (e.g. "Yogurt-Herb Chicken Thighs with Potatoes & Feta").
- Fix obvious typos ("chicken things" means chicken thighs) but never change quantities.
- Keep sub-recipes by prefixing the ingredient name, e.g. "Marinade: olive oil".
- Split prose into clear, ordered steps. Keep temperatures and times exactly as written.
- If servings or time aren't stated, estimate realistically.
- source: "pantry" if the item is in the user's pantry list or is a basic staple (salt, pepper, oil, butter, flour, sugar, common dried spices); otherwise "buy".
- leftovers: what a home cook would realistically have left after buying normal store sizes for this recipe (e.g. "most of a jar of castelvetrano olives", "1/2 bunch parsley", "2/3 block feta", "2 green onions"). Only list things worth reusing.
- If the input isn't a recipe at all, set title to "NOT_A_RECIPE" and leave the lists empty.`;

export async function POST(req: Request) {
  const denied = guard(req);
  if (denied) return denied;
  try {
    const { images = [], text = "", pantry = [] } = (await req.json()) as Body;
    if (!images.length && !text.trim()) {
      return Response.json({ error: "Add a screenshot or paste the caption." }, { status: 400 });
    }
    if (images.length > 6) {
      return Response.json({ error: "Up to 6 screenshots per recipe." }, { status: 400 });
    }

    const content: Anthropic.ContentBlockParam[] = [];
    for (const img of images) {
      const m = img.match(/^data:(image\/[a-z]+);base64,(.+)$/);
      if (!m || !ALLOWED.includes(m[1] as Media)) {
        return Response.json({ error: "Screenshots must be JPEG, PNG, WebP or GIF." }, { status: 400 });
      }
      content.push({ type: "image", source: { type: "base64", media_type: m[1] as Media, data: m[2] } });
    }
    content.push({
      type: "text",
      text: [
        text.trim() ? `Pasted caption:\n${text.trim().slice(0, 8000)}` : "",
        `Pantry on hand: ${pantry.length ? pantry.slice(0, 200).join(", ") : "(unknown)"}`,
        "Extract the recipe.",
      ]
        .filter(Boolean)
        .join("\n\n"),
    });

    const recipe = await structured<GeneratedRecipe>({
      system: SYSTEM,
      content,
      tool: { name: "save_recipe", description: "Save the extracted recipe.", input_schema: recipeSchema },
      maxTokens: 4000,
    });

    if (recipe.title === "NOT_A_RECIPE" || !recipe.ingredients?.length) {
      return Response.json(
        { error: "Couldn't find a recipe there. Try the screenshot with the ingredient list." },
        { status: 422 },
      );
    }
    return Response.json({ recipe });
  } catch (e) {
    return errorResponse(e);
  }
}
