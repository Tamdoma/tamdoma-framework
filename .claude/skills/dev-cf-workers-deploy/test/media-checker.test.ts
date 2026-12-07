import { afterAll, expect, test } from "bun:test";
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import path from "node:path";
import os from "node:os";
import { DeployHalt } from "../scripts/libraries/halt-codes";

const { checkMediaRange } = await import("../scripts/deploy-core") as {
  checkMediaRange: (
    projectRoot: string,
    commitSha: string,
    baseUrl: string,
    phase: string,
    fetchImpl: typeof fetch,
  ) => Promise<unknown>;
};

const tempRoots: string[] = [];
afterAll(async () => {
  for (const root of tempRoots.splice(0)) await rm(root, { recursive: true, force: true });
});

const git = (cwd: string, args: string[]): string => {
  const out = spawnSync("git", args, { cwd, encoding: "utf8" });
  if (out.status !== 0) throw new Error(`git ${args.join(" ")} failed: ${out.stderr}`);
  return out.stdout.trim();
};

const makeRepo = async (files: Record<string, Uint8Array | string>): Promise<{ root: string; commit: string }> => {
  const root = await mkdtemp(path.join(os.tmpdir(), "media-checker-"));
  tempRoots.push(root);
  git(root, ["init", "-q"]);
  git(root, ["config", "user.email", "checker@example.test"]);
  git(root, ["config", "user.name", "checker"]);
  for (const [name, bytes] of Object.entries(files)) {
    const filePath = path.join(root, name);
    await mkdir(path.dirname(filePath), { recursive: true });
    await writeFile(filePath, bytes);
  }
  git(root, ["add", "-A"]);
  git(root, ["commit", "-qm", "site"]);
  return { root, commit: git(root, ["rev-parse", "HEAD"]) };
};

const mp4Bytes = (): Uint8Array => {
  const file = new Uint8Array(4096);
  file.set([0, 0, 0, 24, 0x66, 0x74, 0x79, 0x70], 0); // ..ftyp
  for (let i = 8; i < file.length; i++) file[i] = (i * 17 + 3) & 0xff;
  return file;
};

const webmBytes = (): Uint8Array => {
  const file = new Uint8Array(2048);
  file.set([0x1a, 0x45, 0xdf, 0xa3], 0);
  for (let i = 4; i < file.length; i++) file[i] = (i * 13 + 11) & 0xff;
  return file;
};

type ServerMode = "good" | "full-200" | "wrong-content-range" | "short-body" | "wrong-window" | "bad-suffix";

let mode: ServerMode = "good";
let fetches = 0;
const FILES: Record<string, Uint8Array> = {
  "/clip.mp4": mp4Bytes(),
  "/nested/clip.webm": webmBytes(),
};

// Parses `bytes=<start>-<end>` where an empty start means a suffix range; the
// checker must send a mid-file bounded window and a suffix window, so the
// fixture cannot hardcode one literal range.
const parseRequestRange = (header: string, length: number): { start: number; end: number } | null => {
  const match = /^bytes=(\d*)-(\d*)$/.exec(header);
  if (match === null || (match[1] === "" && match[2] === "")) return null;
  const start = match[1] === "" ? Math.max(0, length - Number(match[2])) : Number(match[1]);
  const end = match[1] === "" || match[2] === "" ? length - 1 : Math.min(Number(match[2]), length - 1);
  return { start, end };
};

const server = Bun.serve({
  port: 0,
  fetch(request: Request): Response {
    fetches += 1;
    const pathname = new URL(request.url).pathname;
    const file = FILES[pathname];
    if (file === undefined) return new Response("not found", { status: 404 });
    const rangeHeader = request.headers.get("range");
    if (rangeHeader !== null) {
      const range = parseRequestRange(rangeHeader, file.length);
      if (range === null) return new Response(file);
      const rangeHeaders = { "content-range": `bytes ${range.start}-${range.end}/${file.length}` };
      if (mode === "full-200") return new Response(file);
      if (mode === "wrong-content-range") {
        return new Response(file.slice(range.start, range.end + 1), { status: 206, headers: { "content-range": `bytes ${range.start + 4}-${range.end}/${file.length}` } });
      }
      if (mode === "short-body") {
        return new Response(file.slice(range.start, range.end - 1), { status: 206, headers: rangeHeaders });
      }
      if (mode === "wrong-window" || (mode === "bad-suffix" && rangeHeader.startsWith("bytes=-"))) {
        const body = file.slice(range.start, range.end + 1);
        body[0] ^= 255;
        return new Response(body, { status: 206, headers: rangeHeaders });
      }
      return new Response(file.slice(range.start, range.end + 1), { status: 206, headers: rangeHeaders });
    }
    return new Response(file);
  },
});
afterAll(() => server.stop());
const baseUrl = `http://127.0.0.1:${server.port}`;

const repoWithMedia = await makeRepo({
  "public/clip.mp4": mp4Bytes(),
  "public/nested/clip.webm": webmBytes(),
  "public/index.html": "<html>page</html>",
});

test("checker records one row per requested range against the deployed origin and the commit", async () => {
  mode = "good";
  const evidence = await checkMediaRange(repoWithMedia.root, repoWithMedia.commit, baseUrl, "validation/media-range", fetch) as {
    status: string;
    results: Array<Record<string, unknown>>;
  };
  expect(evidence.status).toBe("checked");
  // Two files, two requested ranges each: the mid window bytes=S-E and the
  // suffix bytes=-min(1024,N). bytes=1- is gone.
  expect(evidence.results).toHaveLength(4);
  const mp4Rows = evidence.results.filter((r) => r.path === "public/clip.mp4");
  expect(mp4Rows).toEqual([
    {
      path: "public/clip.mp4",
      url: `${baseUrl}/clip.mp4`,
      range: "bytes=2048-3071",
      status: 206,
      content_range: `bytes 2048-3071/${FILES["/clip.mp4"].length}`,
      bytes: 1024,
      bytes_equal: true,
      length: FILES["/clip.mp4"].length,
      commit_sha: repoWithMedia.commit,
    },
    {
      path: "public/clip.mp4",
      url: `${baseUrl}/clip.mp4`,
      range: "bytes=-1024",
      status: 206,
      content_range: `bytes 3072-4095/${FILES["/clip.mp4"].length}`,
      bytes: 1024,
      bytes_equal: true,
      length: FILES["/clip.mp4"].length,
      commit_sha: repoWithMedia.commit,
    },
  ]);
  const webmRows = evidence.results.filter((r) => r.path === "public/nested/clip.webm");
  expect(webmRows).toEqual([
    {
      path: "public/nested/clip.webm",
      url: `${baseUrl}/nested/clip.webm`,
      range: "bytes=1024-2047",
      status: 206,
      content_range: `bytes 1024-2047/${FILES["/nested/clip.webm"].length}`,
      bytes: 1024,
      bytes_equal: true,
      length: FILES["/nested/clip.webm"].length,
      commit_sha: repoWithMedia.commit,
    },
    {
      path: "public/nested/clip.webm",
      url: `${baseUrl}/nested/clip.webm`,
      range: "bytes=-1024",
      status: 206,
      content_range: `bytes 1024-2047/${FILES["/nested/clip.webm"].length}`,
      bytes: 1024,
      bytes_equal: true,
      length: FILES["/nested/clip.webm"].length,
      commit_sha: repoWithMedia.commit,
    },
  ]);
});

test.each<[ServerMode, string]>([
  ["full-200", "a 200 full-body answer to the range request"],
  ["wrong-content-range", "a wrong Content-Range"],
  ["short-body", "a short body"],
  ["wrong-window", "a wrong mid window"],
  ["bad-suffix", "a correct mid window but wrong suffix window"],
])("checker halts MEDIA_RANGE_FAILED on %s", async (badMode, _label) => {
  mode = badMode;
  const error = await checkMediaRange(repoWithMedia.root, repoWithMedia.commit, baseUrl, "validation/media-range", fetch).then(
    () => { throw new Error(`expected MEDIA_RANGE_FAILED for ${badMode}`); },
    (reason: unknown) => reason,
  );
  expect(error).toBeInstanceOf(DeployHalt);
  expect((error as DeployHalt).code).toBe("MEDIA_RANGE_FAILED");
  expect((error as DeployHalt).message).toContain("live");
});

test("a commit without media records none and never fetches", async () => {
  const empty = await makeRepo({ "public/index.html": "<html>only html</html>" });
  const before = fetches;
  const evidence = await checkMediaRange(empty.root, empty.commit, baseUrl, "validation/media-range", fetch) as { status: string; commit_sha: string };
  expect(evidence.status).toBe("none");
  expect(evidence.commit_sha).toBe(empty.commit);
  expect(fetches).toBe(before);
});


test("checker halts when the full GET differs from the committed file outside both windows", async () => {
  const divergent = Bun.serve({
    port: 0,
    fetch(request: Request): Response {
      const file: Uint8Array = FILES[new URL(request.url).pathname];
      // Byte 0 sits outside the mid window and the suffix window of every
      // file, and outside the old bytes=1- probe, so only a full-vs-commit
      // comparison can catch this flip. Ranges are served from the same
      // mutated bytes so they stay consistent with the full GET.
      const served: Uint8Array = file.slice();
      served[0] ^= 255;
      const rangeHeader = request.headers.get("range");
      if (rangeHeader !== null) {
        const range = parseRequestRange(rangeHeader, served.length);
        if (range === null) return new Response(served);
        return new Response(served.slice(range.start, range.end + 1), {
          status: 206,
          headers: { "content-range": `bytes ${range.start}-${range.end}/${served.length}` },
        });
      }
      return new Response(served);
    },
  });
  try {
    await expect(checkMediaRange(repoWithMedia.root, repoWithMedia.commit, `http://127.0.0.1:${divergent.port}`, "validation/media-range", fetch))
      .rejects.toMatchObject({ code: "MEDIA_RANGE_FAILED" });
  } finally {
    divergent.stop();
  }
});

// ---- serveMediaRange in-process contract cases (cut-heavy-astro-deploy) ----
// Replacement for the deleted workerd-booted media-range.test.ts (design
// criterion 4: in-process fetch handler calls over request/response fixtures,
// not a copy of the boot cases). env.ASSETS is a table-driven stub; the
// byte-range cases prove 206 windows, per-path etags (an If-Range carrying a
// different path's etag falls back to a full 200, never a wrong 206), 416
// length disclosure and HEAD semantics without a boot.

// FixedLengthStream is a workerd web-platform global Bun does not carry. The
// kit pipes the range window through it for exact-length framing; the test
// shim implements the same contract (pass bytes through, error on overflow)
// so the in-process cases exercise the production stream path.
class FixedLengthStreamShim {
  readonly readable: ReadableStream<Uint8Array>;
  readonly writable: WritableStream<Uint8Array>;
  constructor(length: number) {
    let seen = 0;
    const cap = length as number;
    const ts = new TransformStream<Uint8Array, Uint8Array>({
      transform(chunk, controller): void {
        seen += chunk.byteLength;
        if (seen > cap) {
          controller.error(new Error("FixedLengthStream overflow"));
          return;
        }
        controller.enqueue(chunk);
      },
    });
    this.readable = ts.readable;
    this.writable = ts.writable;
  }
}
(globalThis as { FixedLengthStream?: unknown }).FixedLengthStream ??= FixedLengthStreamShim;

// @ts-expect-error untyped .mjs kit module, loadable by Bun without a build step
const { serveMediaRange } = await import("../kit/media-range.mjs") as {
  serveMediaRange: (request: Request, env: { ASSETS: { fetch(request: Request): Promise<Response> } }) => Promise<Response>;
};

const MEDIA_BYTES: Uint8Array = new Uint8Array(1024).map((_, i) => i % 251);

function assetsStub(options: { etag?: string; contentLength?: boolean; frozen?: boolean } = {}): { ASSETS: { fetch(request: Request): Promise<Response> } } {
  return {
    ASSETS: {
      async fetch(request: Request): Promise<Response> {
        const headers = new Headers({ "content-type": "video/mp4" });
        if (options.etag !== undefined) headers.set("etag", options.etag);
        if (options.contentLength !== false) headers.set("content-length", String(MEDIA_BYTES.byteLength));
        const response = new Response(
          request.method === "HEAD" ? null : MEDIA_BYTES.slice(),
          { status: 200, headers },
        );
        if (options.frozen === true) {
          const immutable = (): never => { throw new TypeError("Can't modify immutable headers."); };
          response.headers.set = immutable;
          response.headers.append = immutable;
          response.headers.delete = immutable;
        }
        return response;
      },
    },
  };
}

test("serveMediaRange answers a satisfiable byte range with a 206 window of exact bytes", async () => {
  const response = await serveMediaRange(
    new Request("https://site.test/media/clip.mp4", { headers: { range: "bytes=100-199" } }),
    assetsStub(),
  );
  expect(response.status).toBe(206);
  expect(response.headers.get("content-range")).toBe("bytes 100-199/1024");
  expect(response.headers.get("content-length")).toBe("100");
  expect(response.headers.get("accept-ranges")).toBe("bytes");
  const body = new Uint8Array(await response.arrayBuffer());
  expect(body.length).toBe(100);
  expect([...body.slice(0, 4)]).toEqual([...MEDIA_BYTES.slice(100, 104)]);
});

test("serveMediaRange falls back to a full 200 when If-Range carries another path's etag", async () => {
  // workerd etags are per-file-path, not per-content: a conditional copied
  // from a sibling path must never produce a 206 against this asset. The
  // smallest input showing the wrong outcome: same bytes, foreign etag.
  const response = await serveMediaRange(
    new Request("https://site.test/media/clip.mp4", { headers: { range: "bytes=0-9", "if-range": '"foreign-path-etag"' } }),
    assetsStub({ etag: '"this-path-etag"' }),
  );
  expect(response.status).toBe(200);
  expect(response.headers.get("content-range")).toBeNull();
});

test("serveMediaRange honors If-Range when the etag matches this asset", async () => {
  const response = await serveMediaRange(
    new Request("https://site.test/media/clip.mp4", { headers: { range: "bytes=0-9", "if-range": '"this-path-etag"' } }),
    assetsStub({ etag: '"this-path-etag"' }),
  );
  expect(response.status).toBe(206);
  expect(response.headers.get("content-range")).toBe("bytes 0-9/1024");
});

test("serveMediaRange answers an unsatisfiable range 416 disclosing the real length", async () => {
  const response = await serveMediaRange(
    new Request("https://site.test/media/clip.mp4", { headers: { range: "bytes=2000-3000" } }),
    assetsStub(),
  );
  expect(response.status).toBe(416);
  expect(response.headers.get("content-range")).toBe("bytes */1024");
});

test("serveMediaRange answers HEAD range requests with no body and the ranged length", async () => {
  const response = await serveMediaRange(
    new Request("https://site.test/media/clip.mp4", { method: "HEAD", headers: { range: "bytes=0-49" } }),
    assetsStub(),
  );
  expect(response.status).toBe(206);
  expect(response.headers.get("content-length")).toBe("50");
  expect((await response.arrayBuffer()).byteLength).toBe(0);
});

test("serveMediaRange counts length from the stream when assets omit content-length", async () => {
  const response = await serveMediaRange(
    new Request("https://site.test/media/clip.mp4", { headers: { range: "bytes=1020-" } }),
    assetsStub({ contentLength: false }),
  );
  expect(response.status).toBe(206);
  expect(response.headers.get("content-range")).toBe("bytes 1020-1023/1024");
  expect((await response.arrayBuffer()).byteLength).toBe(4);
});

test("serveMediaRange passes a full request through unchanged without a range header", async () => {
  const response = await serveMediaRange(
    new Request("https://site.test/media/clip.mp4"),
    assetsStub(),
  );
  expect(response.status).toBe(200);
  expect(response.headers.get("accept-ranges")).toBe("bytes");
  expect((await response.arrayBuffer()).byteLength).toBe(1024);
});

test("serveMediaRange does not mutate immutable upstream headers in place", async () => {
  // The workerd defect: asset responses cross the boundary with immutable
  // headers and a mutating wrapper throws, answering 500. The frozen-headers
  // input fails the moment passthrough mutates response.headers directly.
  const response = await serveMediaRange(
    new Request("https://site.test/media/clip.mp4"),
    assetsStub({ frozen: true }),
  );
  expect(response.status).toBe(200);
  expect(response.headers.get("accept-ranges")).toBe("bytes");
});
