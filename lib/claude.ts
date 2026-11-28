import Anthropic from "@anthropic-ai/sdk";

export const MODEL = process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5";

let client: Anthropic | null = null;
function getClient() {
  if (!process.env.ANTHROPIC_API_KEY) {
    throw new Error("ANTHROPIC_API_KEY is not set on the server.");
  }
  client ??= new Anthropic();
  return client;
}

type Tool = { name: string; description: string; input_schema: Record<string, unknown> };

/** Call Claude and force a structured answer through a single tool. */
export async function structured<T>(opts: {
  system: string;
  content: Anthropic.MessageParam["content"];
  tool: Tool;
  maxTokens?: number;
}): Promise<T> {
  const res = await getClient().messages.create({
    model: MODEL,
    max_tokens: opts.maxTokens ?? 8000,
    system: opts.system,
    tools: [opts.tool as Anthropic.Tool],
    tool_choice: { type: "tool", name: opts.tool.name },
    messages: [{ role: "user", content: opts.content }],
  });
  const block = res.content.find((b) => b.type === "tool_use");
  if (!block || block.type !== "tool_use") throw new Error("Claude returned no structured output.");
  return block.input as T;
}

/** Returns a 401 response if APP_PASSCODE is set and the request doesn't carry it. */
export function guard(req: Request): Response | null {
  const need = process.env.APP_PASSCODE;
  if (!need) return null;
  if (req.headers.get("x-app-passcode") !== need) {
    return Response.json({ error: "Passcode required" }, { status: 401 });
  }
  return null;
}

export function errorResponse(e: unknown) {
  const message = e instanceof Error ? e.message : "Something went wrong";
  console.error(e);
  return Response.json({ error: message }, { status: 500 });
}
