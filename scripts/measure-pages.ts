/**
 * Times authenticated page loads against a deployment (server time as seen from
 * this machine). Credentials come from PROBE_EMAIL / PROBE_PASSWORD and are
 * never printed. Usage:
 *   PROBE_EMAIL=... PROBE_PASSWORD=... pnpm tsx scripts/measure-pages.ts https://nutritional-counter.vercel.app [/path ...]
 */
const base = (process.argv[2] ?? "http://localhost:3417").replace(/\/$/, "");
const email = process.env.PROBE_EMAIL;
const password = process.env.PROBE_PASSWORD;
if (!email || !password) {
  console.error("PROBE_EMAIL / PROBE_PASSWORD missing");
  process.exit(1);
}

async function main() {
  const signIn = await fetch(`${base}/api/auth/sign-in/email`, {
    method: "POST",
    headers: { "content-type": "application/json", origin: base },
    body: JSON.stringify({ email, password }),
  });
  if (!signIn.ok) {
    console.error("sign-in failed", signIn.status, await signIn.text());
    process.exit(1);
  }
  const cookie = signIn.headers
    .getSetCookie()
    .map((c) => c.split(";")[0])
    .join("; ");

  const paths = process.argv.slice(3).length ? process.argv.slice(3) : ["/today", "/train", "/food", "/settings", "/train/library"];
  const rounds = 3;
  for (const path of paths) {
    const times: number[] = [];
    for (let i = 0; i < rounds; i++) {
      const t0 = performance.now();
      const res = await fetch(`${base}${path}`, { headers: { cookie }, redirect: "manual" });
      await res.text();
      times.push(performance.now() - t0);
      if (res.status !== 200) console.error(path, "status", res.status, res.headers.get("location") ?? "");
    }
    console.log(`${path.padEnd(16)} ${times.map((t) => `${Math.round(t)}ms`).join("  ")}`);
  }
  await fetch(`${base}/api/auth/sign-out`, { method: "POST", headers: { cookie, origin: base } });
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
