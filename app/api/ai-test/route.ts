import { askGranite } from "@/lib/granite";

export async function GET() {
  try {
    const reply = await askGranite(
      "Reply with one sentence: what is a computer network?"
    );
    return Response.json({ reply });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return Response.json({ error: message }, { status: 500 });
  }
}
