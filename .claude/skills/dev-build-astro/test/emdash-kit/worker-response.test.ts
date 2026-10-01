import { afterAll, expect, test } from "bun:test";
import { execFileSync } from "node:child_process";
import { existsSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

const SITE = path.resolve(import.meta.dir, "site");

// Miniflare resolves out of the fixture site's pinned wrangler toolchain
// (wrangler 4.143.1). Install site deps on demand, same as e2e.spec.ts.
const installedNodeModules = !existsSync(path.join(SITE, "node_modules"));
if (installedNodeModules) {
  execFileSync("bun", ["install"], { cwd: SITE, stdio: "inherit" });
}
const requireFromSite = createRequire(path.join(SITE, "package.json"));
const { Miniflare, convertV4MiniflareOptions } = requireFromSite("miniflare") as {
  Miniflare: new (options: unknown) => {
    ready: Promise<URL>;
    dispose(): Promise<void>;
  };
  convertV4MiniflareOptions: (options: Record<string, unknown>) => unknown;
};

// The real fixture worker.ts bundled with @emdash-cms/cloudflare/worker
// stubbed: the real matcher and real fixture table stay live.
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
const origin = await mf.ready;
afterAll(async () => {
  await mf.dispose();
  // Do not leave the installed tree behind: the mojibake scan reads
  // ignored files, so residue fails framework:verify. A pre-existing
  // install (developer iteration) is left alone.
  if (installedNodeModules) rmSync(path.join(SITE, "node_modules"), { recursive: true, force: true });
});

test("a table hit returns a 301 with an absolute Location", async () => {
  const res = await fetch(new URL("/old.html?utm=x", origin), { redirect: "manual" });
  expect(res.status).toBe(301);
  expect(res.headers.get("location")).toBe(`${origin.origin}/?utm=x`);
});

test("a miss falls through to the stubbed adapter", async () => {
  const res = await fetch(new URL("/not-in-table", origin));
  expect(res.status).toBe(200);
  expect(await res.text()).toBe("adapter-stub");
});
