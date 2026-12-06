import { afterAll, expect, test } from "bun:test";
import { createServer } from "node:http";
import { cp, mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import os from "node:os";
// @ts-expect-error untyped .mjs shared library, loadable by Node and Bun without a build step
import { createFixtureRoot } from "../../_shared/libraries/fixture-install/index.mjs";
import uploadKitSettings from "../kit/upload-settings.json";

// The routing contract the renderers must emit: the literal expected list, so a
// dropped or renamed extension pattern fails here and in deploy-core tests.
const MEDIA_EXTENSIONS = ["aac", "flac", "m4a", "m4v", "mov", "mp3", "mp4", "ogg", "opus", "wav", "webm"] as const;
const EXPECTED_MEDIA_PATTERNS: string[] = MEDIA_EXTENSIONS.flatMap((ext) => [`/*.${ext}`, `/*.${ext.toUpperCase()}`]);

const KIT_DIR: string = path.join(import.meta.dir, "..", "kit");

const MEDIA_PATH = "/a/b/clip.mp4";
const LONG_MEDIA_PATH = "/a/b/long.mp4";
const LONG_LENGTH = 3 * 1024 * 1024;

type MiniflareInstance = {
  ready: Promise<URL>;
  dispose(): Promise<void>;
};

type WorkerBoot = { mf: MiniflareInstance; origin: URL; workerDir: string };

const clipBytes = async (): Promise<Uint8Array> =>
  new Uint8Array(await readFile(path.join(FIXTURE, "media", "clip.mp4")));

// Several workerd ASSETS chunks long: the 3,145,851-byte charting measurement
// hung on ranges starting at 1,500,000, so a 3MiB asset with windows at or past
// that offset reproduces the pre-window discard path. Expected bytes come from
// the same definition the stage step writes.
const longBytes = (): Uint8Array => {
  const file = new Uint8Array(LONG_LENGTH);
  for (let i = 0; i < file.length; i++) file[i] = i % 251;
  return file;
};

// The module-top boot region sits inside one protective try: process exit
// handlers never run under `bun test`, so a throw anywhere between the
// fixture create and the afterAll registration — in the requires or any boot
// await — must reach the catch, which disposes every created resource
// (fixtureFx plus any already-booted workers) before the module dies. The
// holder keys are filled the moment each resource exists: the fixture
// registration shares the create line itself, and each booted worker is
// pushed right after its await settles, so no throw window skips disposal.
async function bootModule(): Promise<{
  FIXTURE: string;
  Miniflare: new (options: unknown) => MiniflareInstance;
  convertV4MiniflareOptions: (options: Record<string, unknown>) => unknown;
  boots: { review: WorkerBoot; upload: WorkerBoot; media: WorkerBoot };
  assetsOracle: WorkerBoot;
}> {
  const created: { fixtureFx?: { fixtureDir: string; dispose(): void }; booted: WorkerBoot[] } = { booted: [] };
  try {
    const fixtureFx: { fixtureDir: string; dispose(): void } = createFixtureRoot(path.join(import.meta.dir, "fixtures", "upload-review-miniflare")); created.fixtureFx = fixtureFx;
    const FIXTURE: string = fixtureFx.fixtureDir;

    const requireFromFixture = createRequire(path.join(FIXTURE, "package.json"));
    const { Miniflare, convertV4MiniflareOptions } = requireFromFixture("miniflare") as {
      Miniflare: new (options: unknown) => MiniflareInstance;
      convertV4MiniflareOptions: (options: Record<string, unknown>) => unknown;
    };

    // Stage the deployed asset tree by hand: createFixtureRoot intentionally skips
    // dist/ when copying the fixture, so tests materialize assets under it.
    const stageAssets = async (workerDir: string): Promise<string> => {
      const assetsDir = path.join(workerDir, "dist");
      await mkdir(path.join(assetsDir, "a", "b"), { recursive: true });
      await cp(path.join(FIXTURE, "media", "clip.mp4"), path.join(assetsDir, "a", "b", "clip.mp4"));
      await writeFile(path.join(assetsDir, "a", "b", "long.mp4"), longBytes());
      await cp(
        path.join(import.meta.dir, "fixtures", "upload-review-miniflare", "dist", "index.html"),
        path.join(assetsDir, "index.html"),
      );
      await writeFile(path.join(assetsDir, "style.css"), "body { color: black; }\n");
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

    const review = await bootWorker("lens-review-worker.mjs", true);
    created.booted.push(review);
    const upload = await bootWorker("upload-worker.mjs", [uploadKitSettings.uploadPath, `${uploadKitSettings.downloadPrefix}*`, ...EXPECTED_MEDIA_PATTERNS]);
    created.booted.push(upload);
    const media = await bootWorker("media-worker.mjs", EXPECTED_MEDIA_PATTERNS);
    created.booted.push(media);
    const boots: { review: WorkerBoot; upload: WorkerBoot; media: WorkerBoot } = { review, upload, media };

    // The asset etag workerd attaches to a file is not observable through the
    // review wrapper once rewritten HTML carries no etag, so the conditional-GET
    // and passthrough proofs read raw asset responses from a plain passthrough
    // boot over the review boot's own staged dist: same files, same etags (two
    // instances over one directory answer the same etag; different directories
    // do not, both measured). No kit worker file is involved: the oracle only
    // exposes what env.ASSETS would answer.
    const bootAssetsOracle = async (assetsDir: string): Promise<WorkerBoot> => {
      const workerDir = await mkdtemp(path.join(os.tmpdir(), "media-range-oracle-"));
      const mf = new Miniflare(
        convertV4MiniflareOptions({
          script: "export default { async fetch(request, env) { return env.ASSETS.fetch(request); } }",
          modules: true,
          compatibilityDate: "2026-09-01",
          assets: {
            directory: assetsDir,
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
    };

    const assetsOracle: WorkerBoot = await bootAssetsOracle(path.join(boots.review.workerDir, "dist"));
    created.booted.push(assetsOracle);

    const cleanup = async (): Promise<void> => {
      for (const boot of [boots.review, boots.upload, boots.media, assetsOracle]) {
        await boot.mf.dispose();
        await rm(boot.workerDir, { recursive: true, force: true });
      }
      fixtureFx.dispose();
    };
    afterAll(cleanup);

    return { FIXTURE, Miniflare, convertV4MiniflareOptions, boots, assetsOracle };
  } catch (error) {
    for (const booted of created.booted) {
      await booted.mf.dispose();
      await rm(booted.workerDir, { recursive: true, force: true });
    }
    created.fixtureFx?.dispose();
    throw error;
  }
}

const { FIXTURE, Miniflare, convertV4MiniflareOptions, boots, assetsOracle } = await bootModule();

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

// The bug under test: `pull` returns after discarding a chunk that ends before
// the window, so workerd never pulls again and the request hangs. The client
// timeout bounds the red run; a correct kit answers in well under a second.
const fetchLong = (origin: URL, range: string): Promise<Response> =>
  fetch(new URL(LONG_MEDIA_PATH, origin), { headers: { Range: range }, signal: AbortSignal.timeout(5000) });

const LATE_RANGES: [string, string, number, number][] = [
  ["bounded", "bytes=1500000-1500999", 1500000, 1500999],
  ["open-ended", "bytes=2000000-", 2000000, LONG_LENGTH - 1],
  ["suffix", "bytes=-1000", LONG_LENGTH - 1000, LONG_LENGTH - 1],
];

for (const [label, origin] of allBoots) {
  // One late-window probe per boot proves that boot's media reachability
  // end to end; shape-level window coverage lives on the media entry below.
  const [, range, start, end] = LATE_RANGES[1];
  test(`${label}: open-ended range starting past the first source chunk streams the exact window`, async () => {
    const file = longBytes();
    await assertWindow(await fetchLong(origin, range), 206, `bytes ${start}-${end}/${LONG_LENGTH}`, file, start, end);
  });

  if (label !== "media entry") continue;

  test(`media entry: bounded and open ranges stream the exact window`, async () => {
    const file = await clipBytes();
    await assertWindow(await mediaFetch(origin, { Range: "bytes=0-1023" }), 206, "bytes 0-1023/8208", file, 0, 1023);
    await assertWindow(await mediaFetch(origin, { Range: "bytes=1000-1999" }), 206, "bytes 1000-1999/8208", file, 1000, 1999);
    await assertWindow(await mediaFetch(origin, { Range: "bytes=1000-" }), 206, `bytes 1000-${file.length - 1}/${file.length}`, file, 1000, file.length - 1);
    await assertWindow(await mediaFetch(origin, { Range: "bytes=-500" }), 206, `bytes ${file.length - 500}-${file.length - 1}/${file.length}`, file, file.length - 500, file.length - 1);
  });

  test(`media entry: no Range returns the whole file plus Accept-Ranges`, async () => {
    const file = await clipBytes();
    const response = await mediaFetch(origin, {});
    expect(response.status).toBe(200);
    expect(response.headers.get("accept-ranges")).toBe("bytes");
    expect(new Uint8Array(await response.arrayBuffer())).toEqual(file);
  });

  test(`media entry: unsatisfiable range answers 416 with the file length`, async () => {
    const file = await clipBytes();
    const response = await mediaFetch(origin, { Range: "bytes=99999999-" });
    expect(response.status).toBe(416);
    expect(response.headers.get("content-range")).toBe(`bytes */${file.length}`);
  });

  test(`media entry: HEAD with Range returns headers only`, async () => {
    const response = await mediaFetch(origin, { Range: "bytes=0-1023" }, "HEAD");
    expect(response.status).toBe(206);
    expect(response.headers.get("content-range")).toBe("bytes 0-1023/8208");
    expect(response.headers.get("content-length")).toBe("1024");
    expect((await response.arrayBuffer()).byteLength).toBe(0);
  });

  test(`media entry: non-matching If-Range, malformed and multi-range get the full 200`, async () => {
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

test("upload worker: HEAD with Range returns headers only", async () => {
  // Composition-dependent: the upload wrapper gates its own routes by method,
  // so a GET-only gate copied onto the media fallthrough would 405 every
  // media HEAD; no other case sends HEAD to the upload boot.
  const response = await mediaFetch(boots.upload.origin, { Range: "bytes=0-1023" }, "HEAD");
  expect(response.status).toBe(206);
  expect(response.headers.get("content-range")).toBe("bytes 0-1023/8208");
  expect(response.headers.get("content-length")).toBe("1024");
  expect((await response.arrayBuffer()).byteLength).toBe(0);
});

test("review wrapper: non-matching If-Range, malformed and multi-range get the full 200", async () => {
  // Composition-dependent: the review wrapper strips conditional validators
  // for HTML; folding If-Range into that strip above the media branch would
  // make serveMediaRange answer 206 to a stale If-Range, and no other case
  // sends If-Range to the review boot.
  const file = await clipBytes();
  const ifRange = await mediaFetch(boots.review.origin, { Range: "bytes=0-1023", "If-Range": '"not-the-etag"' });
  expect(ifRange.status).toBe(200);
  expect(new Uint8Array(await ifRange.arrayBuffer())).toEqual(file);
  const malformed = await mediaFetch(boots.review.origin, { Range: "bogus" });
  expect(malformed.status).toBe(200);
  expect(new Uint8Array(await malformed.arrayBuffer())).toEqual(file);
  const multi = await mediaFetch(boots.review.origin, { Range: "bytes=0-1,3-4" });
  expect(multi.status).toBe(200);
  expect(new Uint8Array(await multi.arrayBuffer())).toEqual(file);
});

test("review wrapper still rewrites HTML while media is ranged", async () => {
  const response = await fetch(new URL("/index.html", boots.review.origin));
  expect(response.status).toBe(200);
  const body = await response.text();
  expect(body).toContain("widget-runtime.js");
  expect(body).toContain("widget.js");
  expect(body).toContain("fixture page");
});

test("review wrapper answers a conditional HTML GET with 200 and both Lens scripts", async () => {
  // The review-mode defect: a browser holding the pre-review copy sends the
  // asset etag it stored; a wrapper that forwards the conditional header gets
  // a 304 with no body and the toolbar never appears. The oracle over the same
  // staged dist answers the very etag the review boot's ASSETS computes for
  // the page, so a red base proves the etags match by the 304 it produces.
  const raw = await fetch(new URL("/index.html", assetsOracle.origin));
  const assetEtag = raw.headers.get("etag");
  expect(assetEtag).not.toBeNull();
  await raw.arrayBuffer();
  const response = await fetch(new URL("/index.html", boots.review.origin), {
    headers: { "If-None-Match": assetEtag! },
  });
  expect(response.status).toBe(200);
  const body = await response.text();
  const runtimeAt = body.indexOf("https://lens.tamdoma.ai/widget-runtime.js");
  const widgetAt = body.indexOf("https://lens.tamdoma.ai/widget.js");
  expect(runtimeAt).toBeGreaterThanOrEqual(0);
  expect(runtimeAt).toBeLessThan(body.indexOf("</head>"));
  expect(widgetAt).toBeGreaterThan(body.indexOf("</head>"));
  expect(widgetAt).toBeLessThan(body.indexOf("</body>"));
});

test("review wrapper answers an HTML GET with cache-control no-store and no etag", async () => {
  const response = await fetch(new URL("/index.html", boots.review.origin));
  expect(response.status).toBe(200);
  expect(response.headers.get("cache-control")).toBe("no-store");
  expect(response.headers.get("etag")).toBeNull();
  await response.arrayBuffer();
});

test("review wrapper answers an HTML HEAD with cache-control no-store and no etag", async () => {
  const response = await fetch(new URL("/index.html", boots.review.origin), { method: "HEAD" });
  expect(response.status).toBe(200);
  expect(response.headers.get("cache-control")).toBe("no-store");
  expect(response.headers.get("etag")).toBeNull();
});

test("review wrapper passes non-HTML assets through unchanged", async () => {
  const oracleResponse = await fetch(new URL("/style.css", assetsOracle.origin));
  const oracleEtag = oracleResponse.headers.get("etag");
  const oracleCacheControl = oracleResponse.headers.get("cache-control");
  expect(oracleEtag).not.toBeNull();
  expect(oracleCacheControl).not.toBeNull();
  const oracleBody = await oracleResponse.text();
  const response = await fetch(new URL("/style.css", boots.review.origin));
  expect(response.status).toBe(200);
  expect(response.headers.get("etag")).toBe(oracleEtag);
  expect(response.headers.get("cache-control")).toBe(oracleCacheControl);
  expect(response.headers.get("cache-control")!).not.toContain("no-store");
  const body = await response.text();
  expect(body).toBe(oracleBody);
  expect(body).not.toContain("widget-runtime.js");
  expect(body).not.toContain("widget.js");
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

test("serveMediaRange streams a late window and cancels the source before it ends", async () => {
  // FixedLengthStream exists only inside workerd, so this proof runs the media
  // entry through Miniflare with ASSETS bound to an external HTTP service. A
  // function binding buffers its response body across the bridge, which would
  // hide streaming and cancellation; a real socket preserves backpressure, so
  // a server writing 4MB in chunks stops early only if the reader stops.
  const file = Buffer.alloc(4 * 1024 * 1024, (index) => index % 251);
  const chunks = 64;
  const chunkSize = file.length / chunks;
  const HOLD_AT = 48;
  const perFetch: { sent: number; cancelled: boolean }[] = [];
  const server = createServer((request, response) => {
    const state = { sent: 0, cancelled: false };
    perFetch.push(state);
    request.on("aborted", () => { state.cancelled = true; });
    response.writeHead(200, {
      "content-type": "video/mp4",
      "content-length": String(file.length),
      etag: '"clip-1"',
    });
    const write = async (): Promise<void> => {
      while (state.sent < chunks && !response.destroyed) {
        // The window fetch (index 1; the count-length pass is index 0) holds
        // once its remaining chunks fit inside the bridge's buffer: without
        // the hold the whole 4MiB body can drain before reader.cancel()
        // reaches the socket, and cancelled would measure buffer timing
        // instead of cancellation. The 8s fallback keeps a non-cancelling
        // implementation failing deterministically instead of stalling.
        if (perFetch.length === 2 && state.sent === HOLD_AT && !state.cancelled && !response.destroyed) {
          await new Promise((resolve) => {
            const timer = setTimeout(resolve, 8000);
            const done = (): void => { clearTimeout(timer); resolve(); };
            request.once("aborted", done);
            request.once("close", done);
            response.once("close", done);
          });
        }
        const start = state.sent * chunkSize;
        if (!response.write(file.subarray(start, start + chunkSize))) {
          await new Promise((resolve) => response.once("drain", resolve));
        }
        state.sent += 1;
      }
      if (!response.destroyed) response.end();
    };
    void write();
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const workerDir = await mkdtemp(path.join(os.tmpdir(), "media-range-worker-"));
  for (const name of ["media-range.mjs", "media-worker.mjs"]) {
    await cp(path.join(KIT_DIR, name), path.join(workerDir, name));
  }
  await writeFile(path.join(workerDir, "entry.mjs"), 'export { default } from "./media-worker.mjs";\n');
  const bundle = await Bun.build({
    entrypoints: [path.join(workerDir, "entry.mjs")],
    target: "browser",
    format: "esm",
  });
  if (!bundle.success) {
    throw new Error(`worker bundle failed: ${bundle.logs.join("\n")}`);
  }
  const script = await bundle.outputs[0].text();
  const address = server.address() as { port: number };
  const mf = new Miniflare(
    convertV4MiniflareOptions({
      script,
      modules: true,
      compatibilityDate: "2026-09-01",
      serviceBindings: { ASSETS: { external: { address: `127.0.0.1:${address.port}`, http: {} } } },
    }),
  );
  try {
    const origin = await mf.ready;
    // Late bounded window: starts in chunk 33 of 64 and ends far before EOF.
    // The socket only proves cancellation because backpressure stops the writes;
    // the client timeout bounds the run on a kit that hangs instead.
    const response = await fetch(new URL(MEDIA_PATH, origin), { headers: { Range: "bytes=2097152-2098175" }, signal: AbortSignal.timeout(15000) });
    expect(response.status).toBe(206);
    expect(response.headers.get("content-range")).toBe(`bytes 2097152-2098175/${file.length}`);
    expect(new Uint8Array(await response.arrayBuffer())).toEqual(file.subarray(2097152, 2098176));
    // The abort lands on the origin socket asynchronously after the window
    // closes. Poll instead of a fixed beat: under verify-lane load the cancel
    // outlived the old 250ms settle and the case failed on a correct kit; the
    // 7s bound stays inside the server's 8s hold fallback, so a non-cancelling
    // kit still fails this assertion deterministically.
    const windowFetch = perFetch.at(-1)!;
    const cancelDeadline = performance.now() + 7000;
    while (!windowFetch.cancelled && performance.now() < cancelDeadline) {
      await new Promise((resolve) => setTimeout(resolve, 25));
    }
    expect(windowFetch.cancelled).toBe(true);
    // The hold at chunk 48 means chunks 48-63 can only have left the socket
    // after the cancel arrived: sent < 64 proves the source stopped before
    // all chunks were sent, never buffer timing.
    expect(windowFetch.sent).toBeLessThan(chunks);
  } finally {
    await mf.dispose();
    server.close();
    await rm(workerDir, { recursive: true, force: true });
  }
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
