/**
 * Local / self-hosted cron worker that polls /api/cron/publish every 60 seconds.
 * Usage: npm run cron
 */
const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
const cronSecret = process.env.CRON_SECRET?.trim();

async function tick() {
  try {
    const headers = cronSecret ? { Authorization: `Bearer ${cronSecret}` } : {};
    const res = await fetch(`${baseUrl}/api/cron/publish`, { method: "POST", headers });
    const data = await res.json().catch(() => ({}));
    console.log(`[${new Date().toISOString()}] Cron publish (${res.status}):`, JSON.stringify(data));
  } catch (err) {
    console.error(`[${new Date().toISOString()}] Cron publish error:`, err);
  }
}

console.log(`Starting local cron worker against ${baseUrl}/api/cron/publish (60s interval)...`);
tick();
setInterval(tick, 60_000);

