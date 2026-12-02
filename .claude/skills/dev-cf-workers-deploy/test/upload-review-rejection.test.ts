import { afterAll, expect, test } from "bun:test";
import { cp, mkdtemp, rm, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import os from "node:os";
// @ts-expect-error untyped .mjs shared library, loadable by Node and Bun without a build step
import { createFixtureRoot } from "../../_shared/libraries/fixture-install/index.mjs";

type MiniflareInstance = {
  ready: Promise<URL>;
  dispose(): Promise<void>;
};

// The module-top create, requires and boot sit inside one protective try:
// process exit handlers never run under `bun test`, so a throw in the sync
// requireFromFixture block or the boot awaits must reach the outer catch,
// which disposes fixtureFx (and any booted worker) before the module dies.
// The fixture registration shares the create line itself, so no statement
// ordering can skip it. The inner boot catch keeps its mf + workerDir
// disposal; the outer protection covers fixtureFx and rethrows.
async function bootModule(): Promise<{ origin: URL }> {
  const created: { fixtureFx?: { fixtureDir: string; dispose(): void }; booted: { mf: MiniflareInstance; workerDir: string }[] } = { booted: [] };
  try {
    // The miniflare package resolves through the fixture's own package.json so the
    // fixture dir can be copied to a fresh root with its own install.
    const fixtureFx: { fixtureDir: string; dispose(): void } = createFixtureRoot(path.join(import.meta.dir, "fixtures", "upload-review-miniflare")); created.fixtureFx = fixtureFx;
    const FIXTURE: string = fixtureFx.fixtureDir;

    const requireFromFixture = createRequire(path.join(FIXTURE, "package.json"));
    const { Miniflare, convertV4MiniflareOptions } = requireFromFixture("miniflare") as {
      Miniflare: new (options: unknown) => MiniflareInstance;
      convertV4MiniflareOptions: (options: Record<string, unknown>) => unknown;
    };

    // Boot the deployed review shape: the kit Lens wrapper byte-equal over the
    // Lens CSP contract, as main, with an ASSETS binding and run_worker_first —
    // exactly what wranglerReviewConfigFromProject renders for an upload site.
    async function bootReviewWorker(): Promise<{ mf: MiniflareInstance; origin: URL; workerDir: string }> {
      const workerDir = await mkdtemp(path.join(os.tmpdir(), "upload-review-worker-"));
      await cp(
        path.join(import.meta.dir, "..", "kit", "lens-review-worker.mjs"),
        path.join(workerDir, "lens-review-worker.mjs"),
      );
      await cp(
        path.join(import.meta.dir, "..", "kit", "media-range.mjs"),
        path.join(workerDir, "media-range.mjs"),
      );
      await cp(
        path.join(import.meta.dir, "..", "..", "..", "..", "integrations", "lens", "review-csp-contract.ts"),
        path.join(workerDir, "review-csp-contract.ts"),
      );
      // The deployed bundle exposes only the fetch handler: wrangler tree-shakes
      // the wrapper's string re-exports, while workerd rejects named non-handler
      // exports, so the test bundles through a default-only shim like production.
      await writeFile(path.join(workerDir, "review-entry.mjs"), 'export { default } from "./lens-review-worker.mjs";\n');
      const bundle = await Bun.build({
        entrypoints: [path.join(workerDir, "review-entry.mjs")],
        target: "browser",
        format: "esm",
      });
      if (!bundle.success) {
        throw new Error(`review worker bundle failed: ${bundle.logs.join("\n")}`);
      }
      const script = await bundle.outputs[0].text();
      const mf = new Miniflare(
        convertV4MiniflareOptions({
          script,
          modules: true,
          compatibilityDate: "2026-09-01",
          assets: {
            directory: path.join(FIXTURE, "dist"),
            binding: "ASSETS",
            run_worker_first: true,
            routerConfig: { has_user_worker: true },
            assetConfig: { not_found_handling: "404-page" },
          },
        }),
      );
      try {
        return { mf, origin: await mf.ready, workerDir };
      } catch (error) {
        await mf.dispose();
        await rm(workerDir, { recursive: true, force: true });
        throw error;
      }
    }

    const boot = await bootReviewWorker();
    created.booted.push(boot);
    afterAll(async (): Promise<void> => {
      await boot.mf.dispose();
      fixtureFx.dispose();
      await rm(boot.workerDir, { recursive: true, force: true });
    });
    return { origin: boot.origin };
  } catch (error) {
    for (const booted of created.booted) {
      await booted.mf.dispose();
      await rm(booted.workerDir, { recursive: true, force: true });
    }
    created.fixtureFx?.dispose();
    throw error;
  }
}

const { origin } = await bootModule();

test("Lens review config answers an upload POST non-2xx with no url", async () => {
  const response = await fetch(new URL("/_uploads", origin), {
    method: "POST",
    headers: {
      origin: origin.origin,
      "x-file-name": encodeURIComponent("probe.pdf"),
      "content-type": "application/pdf",
    },
    body: new Uint8Array([37, 80, 68, 70]),
  });
  expect(response.status).toBeGreaterThanOrEqual(400);
  const body = await response.text();
  expect(body).not.toContain("\"url\"");
});

test("Lens review config answers a download GET non-2xx with no url", async () => {
  const response = await fetch(new URL("/_uploads/2026-10-16/11111111-2222-4333-8444-555555555555.pdf", origin));
  expect(response.status).toBeGreaterThanOrEqual(400);
  const body = await response.text();
  expect(body).not.toContain("\"url\"");
});
