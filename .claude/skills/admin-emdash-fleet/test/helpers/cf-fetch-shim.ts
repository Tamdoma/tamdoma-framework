// Preload shim (bun --preload) replacing globalThis.fetch inside a spawned
// fleet script so no live site or Cloudflare REST/GraphQL call leaves the
// machine. Answers are canned success envelopes for the exact endpoints the
// scripts need to reach their first Wrangler calls; everything else is a
// plain 404, which health checks tolerate as fail/unknown observations.
//
// FLEET_SHIM_TOKEN, when set in the child env, is embedded in the dashboard
// answer's overdue collection slug so a token-bearing HealthApiError message
// flows through the real redaction pipeline (criterion 2's positive case).

const WATCH = "emdash-fleet-watch";

const json = (body: unknown, status = 200): Response => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

const answer = (url: string): Response => {
  const token = process.env.FLEET_SHIM_TOKEN;
  const slug = token === undefined || token === "" ? "posts" : `posts-${token}`;
  if (url.endsWith("/client/v4/graphql")) {
    return json({ data: { viewer: { accounts: [{ workersInvocationsAdaptive: [{ dimensions: { status: "success" }, sum: { requests: 1 } }], imagesRequestsAdaptiveGroups: [{ sum: { requests: 0 } }] }] } } });
  }
  if (url.endsWith("/r2/buckets")) {
    return json({ success: true, result: [{ name: process.env.FLEET_SHIM_BUCKET ?? "fixture-backups" }] });
  }
  if (url.endsWith("/workers/scripts")) {
    return json({ success: true, result: [{ id: WATCH, tag: "watch-tag" }] });
  }
  if (url.endsWith(`/workers/scripts/${WATCH}/settings`)) {
    return json({ success: true, result: { bindings: [{ type: "send_email", name: "ALERT" }, { type: "r2_bucket", name: "BACKUP" }] } });
  }
  if (url.endsWith(`/workers/scripts/${WATCH}/subdomain`)) {
    return json({ success: true, result: { enabled: false } });
  }
  if (url.endsWith(`/workers/scripts/${WATCH}/schedules`)) {
    return json({ success: true, result: { schedules: [{ cron: "*/10 * * * *" }] } });
  }
  if (url.includes("/d1/database/")) {
    return json({ success: true, result: { file_size: 1024 } });
  }
  if (url.includes("/_emdash/api/dashboard")) {
    return json({ success: true, data: { schedulerHealth: { status: "healthy", lastCompletedAt: new Date().toISOString() }, collections: [{ slug, overdueScheduled: 1 }] } });
  }
  if (url.includes("/_emdash/api/content/")) {
    return json({}, 404);
  }
  return new Response("not found", { status: 404 });
};

const realFetch = globalThis.fetch;

globalThis.fetch = Object.assign(
  ((input: Parameters<typeof fetch>[0], init?: Parameters<typeof fetch>[1]) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
    return Promise.resolve(answer(url));
  }) as typeof fetch,
  { preconnect: realFetch.preconnect },
);
