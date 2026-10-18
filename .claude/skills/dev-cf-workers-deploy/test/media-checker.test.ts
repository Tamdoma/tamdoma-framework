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

type ServerMode = "good" | "full-200" | "wrong-content-range" | "short-body" | "wrong-window";

let mode: ServerMode = "good";
let fetches = 0;
const FILES: Record<string, Uint8Array> = {
  "/clip.mp4": mp4Bytes(),
  "/nested/clip.webm": webmBytes(),
};

const server = Bun.serve({
  port: 0,
  fetch(request: Request): Response {
    fetches += 1;
    const pathname = new URL(request.url).pathname;
    const file = FILES[pathname];
    if (file === undefined) return new Response("not found", { status: 404 });
    if (request.headers.get("range") === "bytes=1-") {
      const rangeHeader = { "content-range": `bytes 1-${file.length - 1}/${file.length}` };
      if (mode === "full-200") return new Response(file);
      if (mode === "wrong-content-range") {
        return new Response(file.slice(1), { status: 206, headers: { "content-range": `bytes 5-${file.length - 1}/${file.length}` } });
      }
      if (mode === "short-body") {
        return new Response(file.slice(1, file.length - 2), { status: 206, headers: rangeHeader });
      }
      if (mode === "wrong-window") {
        return new Response(file.slice(0, file.length - 1), { status: 206, headers: rangeHeader });
      }
      return new Response(file.slice(1), { status: 206, headers: rangeHeader });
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

test("checker records per-file window equality against the deployed origin and the commit", async () => {
  mode = "good";
  const evidence = await checkMediaRange(repoWithMedia.root, repoWithMedia.commit, baseUrl, "validation/media-range", fetch) as {
    status: string;
    results: Array<Record<string, unknown>>;
  };
  expect(evidence.status).toBe("checked");
  expect(evidence.results).toHaveLength(2);
  const mp4 = evidence.results.find((r) => r.path === "public/clip.mp4")!;
  expect(mp4).toMatchObject({
    url: `${baseUrl}/clip.mp4`,
    range: "bytes=1-",
    status: 206,
    content_range: `bytes 1-${FILES["/clip.mp4"].length - 1}/${FILES["/clip.mp4"].length}`,
    bytes: FILES["/clip.mp4"].length - 1,
    bytes_equal: true,
    length: FILES["/clip.mp4"].length,
    commit_sha: repoWithMedia.commit,
  });
  const webm = evidence.results.find((r) => r.path === "public/nested/clip.webm")!;
  expect(webm).toMatchObject({ url: `${baseUrl}/nested/clip.webm`, bytes_equal: true });
});

test.each<[ServerMode, string]>([
  ["full-200", "a 200 full-body answer to the range request"],
  ["wrong-content-range", "a wrong Content-Range"],
  ["short-body", "a short body"],
  ["wrong-window", "a same-length wrong window"],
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


test("checker rejects a window that differs from the full GET slice", async () => {
  const divergent = Bun.serve({
    port: 0,
    fetch(request: Request): Response {
      const file: Uint8Array = FILES[new URL(request.url).pathname];
      if (request.headers.has("range")) {
        return new Response(file.slice(1), {
          status: 206,
          headers: { "content-range": `bytes 1-${file.length - 1}/${file.length}` },
        });
      }
      const full: Uint8Array = file.slice();
      full[10] ^= 255;
      return new Response(full);
    },
  });
  try {
    await expect(checkMediaRange(repoWithMedia.root, repoWithMedia.commit, `http://127.0.0.1:${divergent.port}`, "validation/media-range", fetch))
      .rejects.toMatchObject({ code: "MEDIA_RANGE_FAILED" });
  } finally {
    divergent.stop();
  }
});
