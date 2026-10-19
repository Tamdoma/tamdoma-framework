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
