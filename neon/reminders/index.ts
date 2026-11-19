/**
 * Neon Function "reminders": the 15-minute scheduler the app's Vercel Hobby
 * plan cannot provide (its cron runs once a day). A Neon Function Trigger
 * POSTs here on a cron; the function relays the tick to the app's
 * /api/cron/reminders with the shared secret. The endpoint is idempotent, so a
 * stray call does no harm beyond one extra check.
 */
const relay = {
  async fetch(request: Request): Promise<Response> {
    if (request.method !== "POST") return new Response("reminders relay: POST to run a tick", { status: 200 });
    const appUrl = process.env.APP_URL;
    const secret = process.env.CRON_SECRET;
    if (!appUrl || !secret) return new Response(JSON.stringify({ ok: false, error: "APP_URL or CRON_SECRET missing" }), { status: 500 });
    const started = Date.now();
    const upstream = await fetch(`${appUrl.replace(/\/$/, "")}/api/cron/reminders`, {
      method: "POST",
      headers: { authorization: `Bearer ${secret}`, "user-agent": "nutritional-counter-reminders-relay" },
    });
    const text = await upstream.text();
    console.log(`tick ${upstream.status} in ${Date.now() - started} ms: ${text.slice(0, 300)}`);
    return new Response(text, { status: upstream.ok ? 200 : 502, headers: { "content-type": "application/json" } });
  },
};

export default relay;
