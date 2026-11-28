import { errorResponse, guard, structured } from "@/lib/claude";
import type { ScannedItem } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 60;

const ALLOWED = ["image/jpeg", "image/png", "image/webp", "image/gif"] as const;
type Media = (typeof ALLOWED)[number];

export async function POST(req: Request) {
  const denied = guard(req);
  if (denied) return denied;
  try {
    const { image } = (await req.json()) as { image?: string };
    const m = image?.match(/^data:(image\/[a-z]+);base64,(.+)$/);
    if (!m || !ALLOWED.includes(m[1] as Media)) {
      return Response.json({ error: "Send a JPEG, PNG, WebP or GIF photo." }, { status: 400 });
    }

    const result = await structured<{ items: ScannedItem[] }>({
      system:
        "You read photos of groceries, receipts, fridges and pantry shelves and list the food items in them. Use plain grocery names a home cook would use (\"cilantro\", not \"CILNTRO ORG\"). Skip non-food items and bag/tax lines. Estimate realistic refrigerated or pantry shelf life in days from today for each item as bought.",
      content: [
        { type: "image", source: { type: "base64", media_type: m[1] as Media, data: m[2] } },
        { type: "text", text: "List every food item you can identify." },
      ],
      tool: {
        name: "save_items",
        description: "Save the identified grocery items.",
        input_schema: {
          type: "object",
          properties: {
            items: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  name: { type: "string" },
                  qty: { type: "string", description: "e.g. '1 lb', '2', '1 bunch'; empty if unknown" },
                  category: { type: "string", enum: ["produce", "protein", "dairy", "grain", "pantry", "frozen", "other"] },
                  shelfLifeDays: { type: "integer" },
                },
                required: ["name", "qty", "category", "shelfLifeDays"],
              },
            },
          },
          required: ["items"],
        },
      },
      maxTokens: 4000,
    });

    return Response.json({ items: result.items ?? [] });
  } catch (e) {
    return errorResponse(e);
  }
}
