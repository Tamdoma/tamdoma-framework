import { afterAll, expect, test } from "bun:test";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { serveStatic } from "./static-http.mjs";

const roots: string[] = [];
const servers: Array<{ close(): Promise<void> }> = [];

const makeRoot = (): string => {
  const root = mkdtempSync(join(tmpdir(), "static-http-test-"));
  roots.push(root);
  writeFileSync(join(root, "asset.txt"), "exact-bytes-\u0000-end");
  mkdirSync(join(root, "a", "b"), { recursive: true });
  writeFileSync(join(root, "a", "b", "index.html"), "<html>deep</html>");
  writeFileSync(join(root, "404.html"), "<html>custom-missing</html>");
  return root;
};

const serve = async (root: string) => {
  const server = await serveStatic(root, null);
  servers.push(server);
  return server;
};

afterAll(async () => {
  await Promise.all(servers.map((server) => server.close()));
  roots.forEach((root) => {
    rmSync(root, { recursive: true, force: true });
  });
});

test("serves exact file bytes", async () => {
  const server = await serve(makeRoot());
  const response = await fetch(`${server.origin}/asset.txt`);
  expect(response.status).toBe(200);
  expect(await response.text()).toBe("exact-bytes-\u0000-end");
});

test("directory URL resolves to index.html at depth 2", async () => {
  const server = await serve(makeRoot());
  const response = await fetch(`${server.origin}/a/b`);
  expect(response.status).toBe(200);
  expect(await response.text()).toBe("<html>deep</html>");
});

test("missing route serves 404.html with status 404", async () => {
  const server = await serve(makeRoot());
  const response = await fetch(`${server.origin}/no-such-page`);
  expect(response.status).toBe(404);
  expect(await response.text()).toBe("<html>custom-missing</html>");
});

test("path traversal outside root is refused with 403", async () => {
  const server = await serve(makeRoot());
  const response = await fetch(`${server.origin}/%2e%2e%2f%2e%2e%2fetc/passwd`);
  expect(response.status).toBe(403);
});

test("serves copy MIME types for vtt, mp4 and ttf", async () => {
  const root = makeRoot();
  writeFileSync(join(root, "captions.vtt"), "WEBVTT\n\n00:00.000 --> 01:00.000\nHi");
  writeFileSync(join(root, "hero.mp4"), Buffer.alloc(16));
  writeFileSync(join(root, "brand.ttf"), Buffer.alloc(16));
  writeFileSync(join(root, "tool.exe"), Buffer.alloc(16));
  const server = await serve(root);
  expect((await fetch(`${server.origin}/captions.vtt`)).headers.get("content-type")).toBe("text/vtt");
  expect((await fetch(`${server.origin}/hero.mp4`)).headers.get("content-type")).toBe("video/mp4");
  expect((await fetch(`${server.origin}/brand.ttf`)).headers.get("content-type")).toBe("font/ttf");
  expect((await fetch(`${server.origin}/tool.exe`)).headers.get("content-type")).toBe("application/octet-stream");
});

test("single byte range returns 206 with content-range", async () => {
  const server = await serve(makeRoot());
  const response = await fetch(`${server.origin}/asset.txt`, { headers: { range: "bytes=0-4" } });
  expect(response.status).toBe(206);
  expect(response.headers.get("content-range")).toBe("bytes 0-4/17");
  expect(await response.text()).toBe("exact");
  const suffix = await fetch(`${server.origin}/asset.txt`, { headers: { range: "bytes=-3" } });
  expect(suffix.status).toBe(206);
  expect(await suffix.text()).toBe("end");
});

test("unsatisfiable range returns 416", async () => {
  const server = await serve(makeRoot());
  const response = await fetch(`${server.origin}/asset.txt`, { headers: { range: "bytes=99-120" } });
  expect(response.status).toBe(416);
});

test("transform applies to served html only", async () => {
  const server = await serveStatic(makeRoot(), (html) => html.replace("</html>", "<!--x--></html>"));
  servers.push(server);
  const html = await (await fetch(`${server.origin}/a/b`)).text();
  expect(html).toBe("<html>deep<!--x--></html>");
  const raw = await (await fetch(`${server.origin}/asset.txt`)).text();
  expect(raw).toBe("exact-bytes-\u0000-end");
});
