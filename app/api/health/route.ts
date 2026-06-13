export const runtime = "nodejs";

/** Liveness probe for `node workflow.mjs verify`. */
export async function GET() {
  return new Response(JSON.stringify({ ok: true, service: "cadence" }), {
    status: 200,
    headers: { "content-type": "application/json" },
  });
}
