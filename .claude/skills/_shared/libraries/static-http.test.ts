import { afterAll, expect, test } from "bun:test";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { connect } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { brotliDecompressSync, gunzipSync } from "node:zlib";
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

// Raw wire access for compression: fetch and undici decode content-encoding
// before exposing the body, so raw bytes and headers come off a node:net
// socket with Connection: close and EOF framing.
interface RawResponse { status: number; headers: Record<string, string>; body: Buffer; }
const rawRequest = async (port: number, pathname: string, requestHeaders: string = ""): Promise<RawResponse> => {
  const chunks: Buffer[] = [];
  await new Promise<void>((resolvePromise, rejectPromise) => {
    const socket = connect(port, "127.0.0.1", () => {
      socket.write(`GET ${pathname} HTTP/1.1\r\nhost: 127.0.0.1\r\nconnection: close\r\n${requestHeaders}\r\n`);
    });
    socket.on("data", (chunk: Buffer) => chunks.push(chunk));
    socket.on("error", rejectPromise);
    socket.on("close", () => resolvePromise());
  });
  const wire = Buffer.concat(chunks);
  const sep = wire.indexOf("\r\n\r\n");
  const head = wire.subarray(0, sep).toString("utf8").split("\r\n");
  const headers: Record<string, string> = {};
  for (const line of head.slice(1)) {
    const i = line.indexOf(":");
    headers[line.slice(0, i).toLowerCase()] = line.slice(i + 1).trim();
  }
  return { status: Number(head[0].split(" ")[1]), headers, body: wire.subarray(sep + 4) };
};

const COMPRESSIBLE_EXTS = ["html", "css", "js", "mjs", "json", "svg", "xml", "txt", "vtt"] as const;
const BIG_TEXT = "compressible body ".repeat(8); // 144 bytes, over the 50-byte floor

const makeCompressibleRoot = (): string => {
  const root = makeRoot();
  mkdirSync(join(root, "f"), { recursive: true });
  for (const ext of COMPRESSIBLE_EXTS) writeFileSync(join(root, "f", `p.${ext}`), BIG_TEXT);
  writeFileSync(join(root, "small.txt"), "under fifty bytes total");
  writeFileSync(join(root, "photo.png"), Buffer.alloc(64, 7));
  writeFileSync(join(root, "clip.mp4"), Buffer.alloc(64, 9));
  writeFileSync(join(root, "grow.html"), "<html>short</html>");
  return root;
};

test("compressible extensions serve br, gzip or identity by accept-encoding, and decode to file bytes", async () => {
  const server = await serve(makeCompressibleRoot());
  for (const ext of COMPRESSIBLE_EXTS) {
    const br = await rawRequest(server.port, `/f/p.${ext}`, "accept-encoding: br\r\n");
    expect(br.status, `br status for ${ext}`).toBe(200);
    expect(br.headers["content-encoding"], `br encoding for ${ext}`).toBe("br");
    expect(br.headers["vary"], `vary for ${ext}`).toBe("accept-encoding");
    expect(brotliDecompressSync(br.body).toString("utf8"), `br roundtrip for ${ext}`).toBe(BIG_TEXT);
  }
  const ae = (value: string) => `accept-encoding: ${value}\r\n`;
  const gzip = await rawRequest(server.port, "/f/p.css", ae("gzip"));
  expect(gzip.headers["content-encoding"]).toBe("gzip");
  expect(gunzipSync(gzip.body).toString("utf8")).toBe(BIG_TEXT);
  expect(gzip.headers["vary"]).toBe("accept-encoding");

  const none = await rawRequest(server.port, "/f/p.css");
  expect(none.headers["content-encoding"]).toBeUndefined();
  expect(none.headers["vary"]).toBe("accept-encoding");
  expect(none.body.toString("utf8")).toBe(BIG_TEXT);
  const deflateOnly = await rawRequest(server.port, "/f/p.css", ae("deflate"));
  expect(deflateOnly.headers["content-encoding"]).toBeUndefined();
  expect(deflateOnly.body.toString("utf8")).toBe(BIG_TEXT);

  // br and gzip both offered: br wins regardless of client ordering.
  const both = await rawRequest(server.port, "/f/p.css", ae("gzip, br"));
  expect(both.headers["content-encoding"]).toBe("br");
  expect(brotliDecompressSync(both.body).toString("utf8")).toBe(BIG_TEXT);

  // q=0 refuses: a client that rejects br gets gzip or identity.
  const brRefused = await rawRequest(server.port, "/f/p.css", ae("br;q=0, gzip"));
  expect(brRefused.headers["content-encoding"]).toBe("gzip");
  const allRefused = await rawRequest(server.port, "/f/p.css", ae("br;q=0, gzip;q=0"));
  expect(allRefused.headers["content-encoding"]).toBeUndefined();
  expect(allRefused.body.toString("utf8")).toBe(BIG_TEXT);
});

test("non-compressible types, sub-50-byte bodies and range responses stay identity", async () => {
  const server = await serve(makeCompressibleRoot());
  for (const file of ["photo.png", "clip.mp4"]) {
    const res = await rawRequest(server.port, `/${file}`, "accept-encoding: br, gzip\r\n");
    expect(res.headers["content-encoding"], `encoding for ${file}`).toBeUndefined();
    expect(res.headers["vary"], `vary for ${file}`).toBeUndefined();
    expect(res.body.length, `identity bytes for ${file}`).toBe(64);
  }
  const small = await rawRequest(server.port, "/small.txt", "accept-encoding: br, gzip\r\n");
  expect(small.headers["content-encoding"]).toBeUndefined();
  expect(small.body.toString("utf8")).toBe("under fifty bytes total");

  const range = await rawRequest(server.port, "/f/p.txt", "accept-encoding: br\r\nrange: bytes=0-4\r\n");
  expect(range.status).toBe(206);
  expect(range.headers["content-range"]).toBe(`bytes 0-4/${Buffer.byteLength(BIG_TEXT)}`);
  expect(range.headers["content-encoding"]).toBeUndefined();
  expect(range.body.toString("utf8")).toBe(BIG_TEXT.slice(0, 5));
});

test("xml and txt compress while keeping their octet-stream content type; transform output is what compresses", async () => {
  const root = makeCompressibleRoot();
  // grow.html is 17 bytes on disk; the transform pushes it over the 50-byte
  // floor, proving compression applies to post-transform bytes.
  const server = await serveStatic(root, (html) => html + "<!--" + "x".repeat(60) + "-->");
  servers.push(server);
  for (const ext of ["xml", "txt"] as const) {
    const res = await rawRequest(server.port, `/f/p.${ext}`, "accept-encoding: br\r\n");
    expect(res.headers["content-encoding"], `encoding for ${ext}`).toBe("br");
    expect(res.headers["content-type"], `content-type for ${ext}`).toBe("application/octet-stream");
    expect(brotliDecompressSync(res.body).toString("utf8")).toBe(BIG_TEXT);
  }
  const transformed = await rawRequest(server.port, "/grow.html", "accept-encoding: br\r\n");
  expect(transformed.headers["content-encoding"]).toBe("br");
  expect(brotliDecompressSync(transformed.body).toString("utf8")).toBe("<html>short</html><!--" + "x".repeat(60) + "-->");
});
