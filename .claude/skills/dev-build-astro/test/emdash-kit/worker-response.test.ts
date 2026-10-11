import { afterAll, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
// @ts-expect-error untyped .mjs shared library, loadable by Node and Bun without a build step
import { createFixtureRoot } from "../../../_shared/libraries/fixture-install/index.mjs";

// The site's dependencies install into a per-run fresh root: miniflare is
// required through the site's own package.json and the worker bundle
// resolves fixture imports against the installed copy.
const siteFx: { fixtureDir: string; dispose(): void } = createFixtureRoot(path.join(import.meta.dir, "site"));
const SITE: string = siteFx.fixtureDir;

type MiniflareInstance = {
  ready: Promise<URL>;
  dispose(): Promise<void>;
};

const requireFromSite = createRequire(path.join(SITE, "package.json"));
const { Miniflare, convertV4MiniflareOptions } = requireFromSite("miniflare") as {
  Miniflare: new (options: unknown) => MiniflareInstance;
  convertV4MiniflareOptions: (options: Record<string, unknown>) => unknown;
};

// The real fixture worker.ts bundled with @emdash-cms/cloudflare/worker
// stubbed: the real matcher, real fixture table and real csp-policy.json
// stay live.
async function bootWorker(): Promise<{ mf: MiniflareInstance; origin: URL }> {
  const bundle = await Bun.build({
    entrypoints: [path.join(SITE, "src", "worker.ts")],
    target: "browser",
    format: "esm",
    plugins: [
      {
        name: "stub-emdash-worker",
        setup(build) {
          build.onResolve({ filter: /^@emdash-cms\/cloudflare\/worker$/ }, () => ({
            path: "adapter-stub",
            namespace: "stub",
          }));
          build.onLoad({ filter: /.*/, namespace: "stub" }, () => ({
            contents: "export default { fetch: async () => new Response(\"adapter-stub\") };\n" +
              "export function createScheduledHandler() { return async () => {}; }\n" +
              "export class PluginBridge {}",
          }));
        },
      },
    ],
  });
  if (!bundle.success) {
    throw new Error(`fixture worker bundle failed: ${bundle.logs.join("\n")}`);
  }
  const script = await bundle.outputs[0].text();
  const mf = new Miniflare(
    convertV4MiniflareOptions({
      script,
      modules: true,
      compatibilityDate: "2026-09-01",
    }),
  );
  try {
    return { mf, origin: await mf.ready };
  } catch (error) {
    await mf.dispose();
    throw error;
  }
}

let mf: MiniflareInstance;
let origin: URL;
try {
  ({ mf, origin } = await bootWorker());
} catch (error) {
  // bun's test runner drops a module-scope throw after a top-level await
  // before running hooks or process exit handlers, so dispose inline.
  siteFx.dispose();
  throw error;
}
afterAll(async (): Promise<void> => {
  await mf.dispose();
  siteFx.dispose();
});

// The compiled header the worker stamps on every response it serves; the
// fixture policy is the write-policy.ts baseline (no integrations).
const cspPolicy = JSON.parse(
  readFileSync(path.join(SITE, "src", "emdash", "csp-policy.json"), "utf8"),
) as { header: string };

test("a table hit returns a 301 with an absolute Location", async () => {
  const res = await fetch(new URL("/old.html?utm=x", origin), { redirect: "manual" });
  expect(res.status).toBe(301);
  expect(res.headers.get("location")).toBe(`${origin.origin}/?utm=x`);
  expect(res.headers.get("content-security-policy")).toBe(cspPolicy.header);
});

test("a miss falls through to the stubbed adapter", async () => {
  const res = await fetch(new URL("/not-in-table", origin));
  expect(res.status).toBe(200);
  expect(await res.text()).toBe("adapter-stub");
  expect(res.headers.get("content-security-policy")).toBe(cspPolicy.header);
});
