import { runPipeline } from "@/lib/orchestrator";
import { matchGolden } from "@/lib/fixtures";

export const runtime = "nodejs";
export const maxDuration = 60;

function json(data: unknown) {
  return new Response(JSON.stringify(data), {
    status: 200,
    headers: { "content-type": "application/json" },
  });
}

/**
 * POST { blob } -> { ok, result?, error? }.
 * Always 200 with an envelope (never a raw 500) so the demo UI degrades gracefully.
 * Safe Mode (default ON): a pasted blob matching a golden returns its committed snapshot with
 * zero API calls. Add ?live=1 to force the real Opus 4.8 pipeline even for a golden.
 */
export async function POST(req: Request) {
  let blob = "";
  try {
    const body = (await req.json()) as { blob?: unknown };
    blob = typeof body.blob === "string" ? body.blob : "";
  } catch {
    return json({ ok: false, error: "Invalid JSON body." });
  }

  blob = blob.trim();
  if (!blob) return json({ ok: false, error: "Paste some messages first." });
  if (blob.length > 12_000) blob = blob.slice(0, 12_000);

  const forceLive = new URL(req.url).searchParams.get("live") === "1";
  const safeMode = process.env.NEXT_PUBLIC_SAFE_MODE !== "0";

  if (safeMode && !forceLive) {
    const golden = matchGolden(blob);
    if (golden) return json({ ok: true, result: golden });
  }

  if (!process.env.ANTHROPIC_API_KEY) {
    return json({
      ok: false,
      error:
        'No ANTHROPIC_API_KEY configured on the server. The built-in demo blobs still work offline — click "Load demo blob."',
    });
  }

  try {
    const referenceDate = new Date().toISOString().slice(0, 10);
    const result = await runPipeline(blob, referenceDate);
    return json({ ok: true, result });
  } catch (e) {
    return json({ ok: false, error: `Cadence hit an error: ${(e as Error).message}` });
  }
}
