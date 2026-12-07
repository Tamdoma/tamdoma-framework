import { expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const GATE = fileURLToPath(new URL(
  "../../../dev-build-astro/scripts/verify-script-execution.js",
  import.meta.url,
));
const STUB_BIN_DIR = fileURLToPath(new URL(
  "../../../dev-build-astro/scripts/fixtures/script-execution-gate/bin",
  import.meta.url,
));
const stubEnv = { ...process.env, PATH: STUB_BIN_DIR + ":" + process.env.PATH };

const CONTAINER_ID = "GTM-STUB123";
const BUILD_ID = "fixture-script-base-url";

function scratchProject(): string {
  const dir = mkdtempSync(join(tmpdir(), "script-base-url-proj-"));
  mkdirSync(join(dir, "src", "data"), { recursive: true });
  writeFileSync(
    join(dir, "analytics-config.yaml"),
    "$schema: analytics-config-v1\ncontainer:\n  type: gtm\n  public_id_sink:\n    path: src/data/analytics.public.json\n    key: gtm_container_id\nprivacy:\n  consent:\n    mode: none\n    default: granted\n",
  );
  writeFileSync(
    join(dir, "src", "data", "analytics.public.json"),
    JSON.stringify({ gtm_container_id: CONTAINER_ID }),
  );
  const dist = join(dir, "dist-emdash");
  mkdirSync(dist, { recursive: true });
  writeFileSync(join(dist, "index.html"), "<html><body><h1>t</h1></body></html>");
  const record = JSON.stringify({
    site: "http://localhost",
    base: "/",
    built_root: dist,
    build_id: BUILD_ID,
    built_at: "2026-01-01T00:00:00.000Z",
    routes: ["/"],
  });
  writeFileSync(join(dist, ".build-origin.json"), record);
  writeFileSync(join(dir, ".build-published.json"), record);
  return dir;
}

test(
  "--base-url runs against the given origin without a dist dir",
  async () => {
  const project = scratchProject();
  const statePath = join(tmpdir(), `script-base-url-stub-${process.pid}.json`);
  const server = Bun.serve({
    hostname: "127.0.0.1",
    port: 0,
    fetch: (request) => {
      const url = new URL(request.url);
      if (url.pathname === "/gtm.js") {
        return new Response(`window.google_tag_manager = { "${CONTAINER_ID}": {} };`);
      }
      return new Response(
        `<!doctype html><html><head><title>t</title><script>window.dataLayer = window.dataLayer || []; function gtag(){dataLayer.push(arguments);} gtag('consent', 'default', {'analytics_storage': 'granted', 'ad_storage': 'denied', 'ad_user_data': 'denied', 'ad_personalization': 'denied'});</script><script src="/gtm.js?id=${CONTAINER_ID}"></script></head><body><h1>t</h1></body></html>`,
        { headers: { "Content-Type": "text/html" } },
      );
    },
  });
  try {
    const origin = `http://127.0.0.1:${server.port}`;
    const proc = Bun.spawn(
      [
        process.execPath,
        GATE,
        project,
        "--analytics-config-path",
        join(project, "analytics-config.yaml"),
        "--dist-root",
        join(project, "dist-emdash"),
        "--base-url",
        origin,
      ],
      { env: { ...stubEnv, SCRIPT_EXECUTION_STUB_STATE: statePath } },
    );
    const exitCode = await proc.exited;
    expect(exitCode).toBe(0);
    const report = JSON.parse(readFileSync(join(project, ".script-execution-report.json"), "utf8"));
    expect(report.verdict).toBe("pass");
    expect(report.url).toBe(`${origin}/`);
    expect(report.checks).toEqual({ containerGlobal: true, loaderRequest: true });
  } finally {
    server.stop();
    rmSync(project, { recursive: true, force: true });
    rmSync(statePath, { force: true });
  }
  },
  { timeout: 30000 },
);

test("--base-url rejects a non-absolute URL", () => {
  const project = scratchProject();
  try {
    const result = spawnSync(
      process.execPath,
      [
        GATE,
        project,
        "--analytics-config-path",
        join(project, "analytics-config.yaml"),
        "--dist-root",
        join(project, "dist-emdash"),
        "--base-url",
        "not-a-url",
      ],
      { encoding: "utf8", env: stubEnv },
    );
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("SCRIPT_EXECUTION_BASE_URL_INVALID");
  } finally {
    rmSync(project, { recursive: true, force: true });
  }
});

