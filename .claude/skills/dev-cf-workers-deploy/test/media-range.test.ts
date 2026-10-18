import { afterAll, expect, test } from "bun:test";
import { cp, mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import os from "node:os";
// @ts-expect-error untyped .mjs shared library, loadable by Node and Bun without a build step
import { createFixtureRoot } from "../../_shared/libraries/fixture-install/index.mjs";
// @ts-expect-error untyped kit module under test, loadable without a build step
import { serveMediaRange } from "../kit/media-range.mjs";
import uploadKitSettings from "../kit/upload-settings.json";

// The routing contract the renderers must emit: the literal expected list, so a
// dropped or renamed extension pattern fails here and in deploy-core tests.
const MEDIA_EXTENSIONS = ["aac", "flac", "m4a", "m4v", "mov", "mp3", "mp4", "ogg", "opus", "wav", "webm"] as const;
const EXPECTED_MEDIA_PATTERNS: string[] = MEDIA_EXTENSIONS.flatMap((ext) => [`/*.${ext}`, `/*.${ext.toUpperCase()}`]);

const fixtureFx: { fixtureDir: string; dispose(): void } = createFixtureRoot(path.join(import.meta.dir, "fixtures", "upload-review-miniflare"));
const FIXTURE: string = fixtureFx.fixtureDir;
const KIT_DIR: string = path.join(import.meta.dir, "..", "kit");

const MEDIA_PATH = "/a/b/clip.mp4";

type MiniflareInstance = {
  ready: Promise<URL>;
  dispose(): Promise<void>;
};

const requireFromFixture = createRequire(path.join(FIXTURE, "package.json"));
const { Miniflare, convertV4MiniflareOptions } = requireFromFixture("miniflare") as {
  Miniflare: new (options: unknown) => MiniflareInstance;
  convertV4MiniflareOptions: (options: Record<string, unknown>) => unknown;
};

const clipBytes = async (): Promise<Uint8Array> =>
  new Uint8Array(await readFile(path.join(FIXTURE, "media", "clip.mp4")));

// Stage the deployed asset tree by hand: createFixtureRoot intentionally skips
// dist/ when copying the fixture, so tests materialize assets under it.
const stageAssets = async (workerDir: string): Promise<string> => {
  const assetsDir = path.join(workerDir, "dist");
  await mkdir(path.join(assetsDir, "a", "b"), { recursive: true });
  await cp(path.join(FIXTURE, "media", "clip.mp4"), path.join(assetsDir, "a", "b", "clip.mp4"));
  await cp(
    path.join(import.meta.dir, "fixtures", "upload-review-miniflare", "dist", "index.html"),
    path.join(assetsDir, "index.html"),
  );
  return assetsDir;
};

// Boot a kit entry through a default-export shim in the deployed flat layout:
// the wrapper, its CSP contract and the media kit sit side by side at the
// project root, exactly what installReviewWrapper produces.
async function bootWorker(entryFile: string, runWorkerFirst: true | string[]): Promise<{ mf: MiniflareInstance; origin: URL; workerDir: string }> {
  const workerDir = await mkdtemp(path.join(os.tmpdir(), "media-range-worker-"));
  const assetsDir = await stageAssets(workerDir);
  for (const name of ["lens-review-worker.mjs", "media-range.mjs", "media-worker.mjs", "upload-worker.mjs", "upload-settings.json"]) {
    await cp(path.join(KIT_DIR, name), path.join(workerDir, name));
  }
  await cp(
    path.join(import.meta.dir, "..", "..", "..", "..", "integrations", "lens", "review-csp-contract.ts"),
    path.join(workerDir, "review-csp-contract.ts"),
  );
  await writeFile(path.join(workerDir, "entry.mjs"), `export { default } from "./${entryFile}";\n`);
  const bundle = await Bun.build({
    entrypoints: [path.join(workerDir, "entry.mjs")],
    target: "browser",
    format: "esm",
  });
  if (!bundle.success) {
    throw new Error(`worker bundle failed: ${bundle.logs.join("\n")}`);
  }
  const script = await bundle.outputs[0].text();
  const mf = new Miniflare(
    convertV4MiniflareOptions({
      script,
      modules: true,
      compatibilityDate: "2026-09-01",
      assets: {
        directory: assetsDir,
        binding: "ASSETS",
        run_worker_first: runWorkerFirst,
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

type WorkerBoot = { mf: MiniflareInstance; origin: URL; workerDir: string };

const boots: { review: WorkerBoot; upload: WorkerBoot; media: WorkerBoot } = {
  review: await bootWorker("lens-review-worker.mjs", true),
  upload: await bootWorker("upload-worker.mjs", [uploadKitSettings.uploadPath, `${uploadKitSettings.downloadPrefix}*`, ...EXPECTED_MEDIA_PATTERNS]),
  media: await bootWorker("media-worker.mjs", EXPECTED_MEDIA_PATTERNS),
};

const cleanup = async (): Promise<void> => {
  for (const boot of [boots.review, boots.upload, boots.media]) {
    await boot.mf.dispose();
    await rm(boot.workerDir, { recursive: true, force: true });
  }
  fixtureFx.dispose();
};
afterAll(cleanup);

const allBoots = [
  ["review wrapper", boots.review.origin],
  ["upload worker", boots.upload.origin],
  ["media entry", boots.media.origin],
] as const;

const mediaFetch = (origin: URL, headers: Record<string, string>, method = "GET"): Promise<Response> =>
  fetch(new URL(MEDIA_PATH, origin), { method, headers });

const assertWindow = async (response: Response, status: number, range: string, file: Uint8Array, start: number, end: number): Promise<void> => {
  expect(response.status).toBe(status);
  expect(response.headers.get("content-range")).toBe(range);
  expect(response.headers.get("accept-ranges")).toBe("bytes");
  // workerd serves stream bodies chunked, so the window's byte count is proven
  // by the body itself rather than a Content-Length header.
  expect(new Uint8Array(await response.arrayBuffer())).toEqual(file.slice(start, end + 1));
};

for (const [label, origin] of allBoots) {
  test(`${label}: bounded and open ranges stream the exact window`, async () => {
    const file = await clipBytes();
    await assertWindow(await mediaFetch(origin, { Range: "bytes=0-1023" }), 206, "bytes 0-1023/8208", file, 0, 1023);
    await assertWindow(await mediaFetch(origin, { Range: "bytes=1000-1999" }), 206, "bytes 1000-1999/8208", file, 1000, 1999);
    await assertWindow(await mediaFetch(origin, { Range: "bytes=1000-" }), 206, `bytes 1000-${file.length - 1}/${file.length}`, file, 1000, file.length - 1);
    await assertWindow(await mediaFetch(origin, { Range: "bytes=-500" }), 206, `bytes ${file.length - 500}-${file.length - 1}/${file.length}`, file, file.length - 500, file.length - 1);
  });

  test(`${label}: no Range returns the whole file plus Accept-Ranges`, async () => {
    const file = await clipBytes();
    const response = await mediaFetch(origin, {});
    expect(response.status).toBe(200);
    expect(response.headers.get("accept-ranges")).toBe("bytes");
    expect(new Uint8Array(await response.arrayBuffer())).toEqual(file);
  });

  test(`${label}: unsatisfiable range answers 416 with the file length`, async () => {
    const file = await clipBytes();
    const response = await mediaFetch(origin, { Range: "bytes=99999999-" });
    expect(response.status).toBe(416);
    expect(response.headers.get("content-range")).toBe(`bytes */${file.length}`);
  });

  test(`${label}: HEAD with Range returns headers only`, async () => {
    const response = await mediaFetch(origin, { Range: "bytes=0-1023" }, "HEAD");
    expect(response.status).toBe(206);
    expect(response.headers.get("content-range")).toBe("bytes 0-1023/8208");
    expect(response.headers.get("content-length")).toBe("1024");
    expect((await response.arrayBuffer()).byteLength).toBe(0);
  });

  test(`${label}: non-matching If-Range, malformed and multi-range get the full 200`, async () => {
    const file = await clipBytes();
    const ifRange = await mediaFetch(origin, { Range: "bytes=0-1023", "If-Range": '"not-the-etag"' });
    expect(ifRange.status).toBe(200);
    expect(new Uint8Array(await ifRange.arrayBuffer())).toEqual(file);
    const malformed = await mediaFetch(origin, { Range: "bogus" });
    expect(malformed.status).toBe(200);
    expect(new Uint8Array(await malformed.arrayBuffer())).toEqual(file);
    const multi = await mediaFetch(origin, { Range: "bytes=0-1,3-4" });
    expect(multi.status).toBe(200);
    expect(new Uint8Array(await multi.arrayBuffer())).toEqual(file);
  });
}

test("review wrapper still rewrites HTML while media is ranged", async () => {
  const response = await fetch(new URL("/index.html", boots.review.origin));
  expect(response.status).toBe(200);
  const body = await response.text();
  expect(body).toContain("widget-runtime.js");
  expect(body).toContain("widget.js");
  expect(body).toContain("fixture page");
});

test("media entry routing keeps non-media paths assets-first", async () => {
  // A Range request on HTML distinguishes worker-served (would 206) from
  // assets-first (200): the pattern list must keep /index.html assets-first
  // while /a/b/clip.mp4 reaches the worker at any depth.
  const html = await fetch(new URL("/index.html", boots.media.origin), { headers: { Range: "bytes=0-1" } });
  expect(html.status).toBe(200);
  const media = await fetch(new URL(MEDIA_PATH, boots.media.origin), { headers: { Range: "bytes=0-1" } });
  expect(media.status).toBe(206);
});

test("serveMediaRange streams the window and cancels the source before it ends", async () => {
  const file = await clipBytes();
  const chunks = 64;
  const chunkSize = Math.ceil(file.length / chunks);
  const perFetch: { pulls: number; cancelled: boolean }[] = [];
  const stub = {
    ASSETS: {
      async fetch(_request: Request): Promise<Response> {
        const state = { pulls: 0, cancelled: false };
        perFetch.push(state);
        return new Response(
          new ReadableStream<Uint8Array>({
            pull(controller) {
              state.pulls += 1;
              const start = (state.pulls - 1) * chunkSize;
              if (start >= file.length) {
                controller.close();
                return;
              }
              controller.enqueue(file.slice(start, start + chunkSize));
            },
            cancel() { state.cancelled = true; },
          }),
          { status: 200, headers: { "content-type": "video/mp4", "content-length": String(file.length), etag: '"clip-1"' } },
        );
      },
    },
  };
  const response = await serveMediaRange(new Request(`https://site.example${MEDIA_PATH}`, { headers: { Range: "bytes=0-1023" } }), stub);
  expect(response.status).toBe(206);
  expect(new Uint8Array(await response.arrayBuffer())).toEqual(file.slice(0, 1024));
  const windowFetch = perFetch.at(-1)!;
  expect(windowFetch.cancelled).toBe(true);
  // A buffering implementation pulls all 64 chunks of its window fetch before
  // the body resolves; streaming stops at the window (9 chunks of 129 bytes).
  expect(windowFetch.pulls).toBeLessThan(chunks);
});

test("ranged GET preserves the window Content-Length through workerd", async () => {
  for (const [, origin] of allBoots) {
    const response: Response = await mediaFetch(origin, { Range: "bytes=1000-1999" });
    expect(response.status).toBe(206);
    const body: Uint8Array = new Uint8Array(await response.arrayBuffer());
    expect(response.headers.get("content-length")).toBe("1000");
    expect(body).toEqual((await clipBytes()).slice(1000, 2000));
  }
});
