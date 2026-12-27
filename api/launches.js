// One saved copy of the schedule for every visitor. Launch Library allows 15 requests an hour
// without a key, so Vercel's cache answers and asks again at most every ten minutes.
const SOURCE = "https://ll.thespacedevs.com/2.3.0/launches/upcoming/?limit=30&mode=detailed";

export async function GET() {
  const headers = { "content-type": "application/json", "access-control-allow-origin": "*" };
  try {
    const r = await fetch(SOURCE, {
      headers: { "user-agent": "launch-countdown/2.0" },
      signal: AbortSignal.timeout(8000),
    });
    if (!r.ok) throw new Error(`Launch Library answered ${r.status}`);
    const { results } = await r.json();
    if (!Array.isArray(results)) throw new Error("Launch Library sent no launches");
    return new Response(JSON.stringify({ at: Date.now(), results }), {
      headers: {
        ...headers,
        "cache-control": "public, max-age=0, must-revalidate",
        "vercel-cdn-cache-control": "max-age=600, stale-while-revalidate=600, stale-if-error=86400",
      },
    });
  } catch (e) {
    console.error(e);
    // never cached; the page then asks Launch Library itself
    return new Response(JSON.stringify({ error: "The launch schedule is unavailable" }), {
      status: 502,
      headers: { ...headers, "cache-control": "no-store" },
    });
  }
}
