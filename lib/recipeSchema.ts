/** JSON schema for a recipe, shared by the planner and the screenshot importer. */
export const recipeSchema = {
  type: "object",
  properties: {
    title: { type: "string" },
    cuisine: { type: "string" },
    minutes: { type: "integer" },
    servings: { type: "integer" },
    summary: { type: "string", description: "One sentence on the dish." },
    ingredients: {
      type: "array",
      items: {
        type: "object",
        properties: {
          name: { type: "string" },
          qty: { type: "string" },
          source: { type: "string", enum: ["pantry", "leftover", "buy"] },
        },
        required: ["name", "qty", "source"],
      },
    },
    steps: { type: "array", items: { type: "string" } },
    leftovers: { type: "array", items: { type: "string" } },
  },
  required: ["title", "cuisine", "minutes", "servings", "summary", "ingredients", "steps", "leftovers"],
};
