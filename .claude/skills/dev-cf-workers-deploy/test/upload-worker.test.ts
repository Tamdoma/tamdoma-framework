import { afterEach, describe, expect, spyOn, test } from "bun:test";
import { fileURLToPath } from "node:url";
import worker from "../kit/upload-worker.mjs";
import settings from "../kit/upload-settings.json";

const ORIGIN = "https://site.example";
const IP = "1.2.3.4";
const BODY_MARKER = "UNIQUE-FILE-BYTES-9f3c";

type StoredObject = {
  bytes: Uint8Array;
  httpMetadata: { contentType?: string };
  customMetadata: Record<string, string>;
};

const makeR2 = () => {
  const objects = new Map<string, StoredObject>();
  return {
    objects,
    async put(key: string, value: ArrayBuffer | Uint8Array, opts: { httpMetadata?: { contentType?: string }; customMetadata?: Record<string, string> } = {}) {
      const bytes = value instanceof Uint8Array ? value : new Uint8Array(value);
      objects.set(key, { bytes, httpMetadata: opts.httpMetadata ?? {}, customMetadata: opts.customMetadata ?? {} });
    },
    async get(key: string) {
      const stored = objects.get(key);
      if (!stored) return null;
      return {
        body: new Blob([stored.bytes]).stream(),
        customMetadata: stored.customMetadata,
        writeHttpMetadata(headers: Headers) {
          if (stored.httpMetadata.contentType) headers.set("content-type", stored.httpMetadata.contentType);
        },
      };
    },
  };
};

const makeLimiter = (allowed: number) => {
  const keys: string[] = [];
  let calls = 0;
  return {
    keys,
    setAllowed(n: number) { allowed = n; calls = 0; },
    async limit({ key }: { key: string }) {
      keys.push(key);
      calls += 1;
      return { success: calls <= allowed };
    },
  };
};

const makeEnv = (r2 = makeR2(), limiters?: { uploadIp?: ReturnType<typeof makeLimiter>; uploadSite?: ReturnType<typeof makeLimiter>; downloadIp?: ReturnType<typeof makeLimiter> }) => {
  const uploadIp = limiters?.uploadIp ?? makeLimiter(1000);
  const uploadSite = limiters?.uploadSite ?? makeLimiter(1000);
  const downloadIp = limiters?.downloadIp ?? makeLimiter(1000);
  const assetsCalls: string[] = [];
  const env: Record<string, unknown> = {
    ASSETS: {
      async fetch(request: Request) {
        assetsCalls.push(new URL(request.url).pathname);
        return new Response("from-assets", { status: 200, headers: { "x-assets-marker": "1" } });
      },
    },
  };
  env[settings.r2Binding] = r2;
  env[settings.rateLimits.uploadIp.binding] = uploadIp;
  env[settings.rateLimits.uploadSite.binding] = uploadSite;
  env[settings.rateLimits.downloadIp.binding] = downloadIp;
  return { env: env as never, r2, limiters: { uploadIp, uploadSite, downloadIp }, assetsCalls };
};

const uploadReq = (overrides: { name?: string | null; origin?: string | null; body?: BodyInit; headers?: Record<string, string>; method?: string } = {}) => {
  const headers: Record<string, string> = {
    origin: overrides.origin === undefined ? ORIGIN : (overrides.origin as string),
    "x-file-name": encodeURIComponent(overrides.name === undefined ? "tajna-nacrt.pdf" : (overrides.name as string)),
    "cf-connecting-ip": IP,
    ...overrides.headers,
  };
  for (const k of Object.keys(headers)) if (headers[k] === null) delete headers[k];
  return new Request(`${ORIGIN}${settings.uploadPath}`, {
    method: overrides.method ?? "POST",
    headers,
    body: overrides.body === undefined ? new TextEncoder().encode(BODY_MARKER) : overrides.body,
  });
};

const fetch_ = (request: Request, env: never) => worker.fetch(request, env, {} as never);

const dateKey = (daysAgo: number, ext = "pdf") => {
  const d = new Date(Date.now() - daysAgo * 86_400_000);
  const stamp = d.toISOString().slice(0, 10);
  return `${stamp}/4f1e2c3d-9a8b-4c5d-8e6f-7a8b9c0d1e2f.${ext}`;
};


describe("done-criterion 1: upload then download round-trip", () => {
  test("same-origin POST returns { url } with YYYY-MM-DD/<uuid>.<ext> key free of the client name; GET serves identical bytes with download headers", async () => {
    const { env, r2 } = makeEnv();
    const res = await fetch_(uploadReq(), env);
    expect(res.status).toBe(200);
    const { url } = await res.json() as { url: string };
    expect(url.startsWith(`${ORIGIN}${settings.downloadPrefix}`)).toBe(true);
    const key = url.slice(`${ORIGIN}${settings.downloadPrefix}`.length);
    expect(key).toMatch(/^\d{4}-\d{2}-\d{2}\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.pdf$/);
    expect(key.toLowerCase()).not.toContain("tajna");
    expect(key.toLowerCase()).not.toContain("nacrt");

    const stored = r2.objects.get(key);
    expect(stored).toBeDefined();
    expect(stored?.httpMetadata.contentType).toBe("application/pdf");
    expect(stored?.customMetadata.name).toBe("tajna-nacrt.pdf");

    const get = await fetch_(new Request(url, { headers: { "cf-connecting-ip": IP } }), env);
    expect(get.status).toBe(200);
    expect(new Uint8Array(await get.arrayBuffer())).toEqual(new TextEncoder().encode(BODY_MARKER));
    expect(get.headers.get("content-disposition")).toBe('attachment; filename="tajna-nacrt.pdf"');
    expect(get.headers.get("x-content-type-options")).toBe("nosniff");
    expect(get.headers.get("x-robots-tag")).toBe("noindex");
    expect(get.headers.get("cache-control")).toBe("private, no-store");
    expect(get.headers.get("content-type")).toBe("application/pdf");
  });
});

describe("done-criterion 2: refusals", () => {
test("inherited type-map properties are refused without writing to R2", async (): Promise<void> => {
    const { env, r2 } = makeEnv();
    const statuses: number[] = [];
    for (const name of ["drawing.constructor", "drawing.__proto__"]) {
      const response: Response = await fetch_(uploadReq({ name }), env);
      statuses.push(response.status);
    }
    expect(statuses).toEqual([415, 415]);
    expect(r2.objects.size).toBe(0);
  });

  test("body over the byte cap refused by received bytes, without content-length", async () => {
    const over = settings.maxFileBytes + 1;
    let sent = 0;
    const stream = new ReadableStream<Uint8Array>({
      pull(controller) {
        const chunk = Math.min(1024 * 1024, over - sent);
        sent += chunk;
        if (chunk > 0) controller.enqueue(new Uint8Array(chunk));
        else controller.close();
      },
    });
    const res = await fetch_(uploadReq({ body: stream as never, headers: {} }), makeEnv().env);
    expect(res.status).toBe(413);
  });

  test("empty body refused", async () => {
    const res = await fetch_(uploadReq({ body: new Uint8Array(0) }), makeEnv().env);
    expect(res.status).toBe(400);
  });

  test("foreign Origin refused", async () => {
    const res = await fetch_(uploadReq({ origin: "https://attacker.example" }), makeEnv().env);
    expect(res.status).toBe(403);
  });
test.each(["%E0%A4%A4", "no-extension"])("malformed x-file-name %s returns 400", async (name) => {
    const req = new Request(`${ORIGIN}${settings.uploadPath}`, {
      method: "POST",
      headers: { origin: ORIGIN, "x-file-name": name, "cf-connecting-ip": IP },
      body: new Uint8Array([1, 2, 3]),
    });
    const res = await fetch_(req, makeEnv().env);
    expect(res.status).toBe(400);
  });

  test.each([
    `/_uploads/not-a-key`,
    `/_uploads/2026-10-15`,
    `/_uploads/2026-10-15/4f1e2c3d-9a8b-4c5d-8e6f-7a8b9c0d1e2f.exe`,
    `/_uploads/2026-10-15/4f1e2c3d-9a8b-4c5d-8e6f-7a8b9c0d1e2f.pdf/extra`,
  ])("malformed key %s returns 400", async (path) => {
    const res = await fetch_(new Request(`${ORIGIN}${path}`, { headers: { "cf-connecting-ip": IP } }), makeEnv().env);
    expect(res.status).toBe(400);
  });

  test("unknown well-formed key returns 404", async () => {
    const res = await fetch_(new Request(`${ORIGIN}/_uploads/${dateKey(0)}`, { headers: { "cf-connecting-ip": IP } }), makeEnv().env);
    expect(res.status).toBe(404);
  });
  test("POST on a download path returns 405", async () => {
    const res = await fetch_(new Request(`${ORIGIN}/_uploads/${dateKey(0)}`, { method: "POST", headers: { origin: ORIGIN, "x-file-name": "a.pdf" }, body: new Uint8Array([1]) }), makeEnv().env);
    expect(res.status).toBe(405);
  });

  test.each(["/api/upload"])("path %s outside the upload paths reaches env.ASSETS.fetch", async (path) => {
    const { env, assetsCalls } = makeEnv();
    const res = await fetch_(new Request(`${ORIGIN}${path}`), env);
    expect(res.headers.get("x-assets-marker")).toBe("1");
    expect(assetsCalls).toEqual([path]);
  });
});

describe("done-criterion 3: rate limits", () => {
  test("sequential uploads from one key reach 429 once the limiter reports the limit; limiter keys include the host", async () => {
    const uploadIp = makeLimiter(1000);
    const { env } = makeEnv(makeR2(), { uploadIp });
    const statuses: number[] = [];
    for (let i = 0; i < 5; i++) {
      statuses.push((await fetch_(uploadReq(), env)).status);
    }
    uploadIp.setAllowed(0);
    statuses.push((await fetch_(uploadReq(), env)).status);
    expect(statuses.slice(0, 5)).toEqual([200, 200, 200, 200, 200]);
    expect(statuses[5]).toBe(429);
    expect(uploadIp.keys.slice(0, 6).every((k) => k === `site.example:${IP}`)).toBe(true);
  });

  test("site-wide limit uses a host-only key and download limit 429s once reported", async () => {
    const siteLimiter = makeLimiter(1000);
    const downloadLimiter = makeLimiter(0);
    const r2 = makeR2();
    const env: Record<string, unknown> = {
      ASSETS: { async fetch() { return new Response("a"); } },
      [settings.r2Binding]: r2,
      [settings.rateLimits.uploadIp.binding]: makeLimiter(1000),
      [settings.rateLimits.uploadSite.binding]: siteLimiter,
      [settings.rateLimits.downloadIp.binding]: downloadLimiter,
    };
    const res = await fetch_(new Request(`${ORIGIN}/_uploads/${dateKey(0)}`, { headers: { "cf-connecting-ip": IP } }), env as never);
    expect(res.status).toBe(429);
    expect(downloadLimiter.keys[0]).toContain("site.example");
    await fetch_(uploadReq(), env as never);
    expect(siteLimiter.keys[0]).toBe("site.example");
  });
});

describe("done-criterion 4: retention refusal", () => {
  test("a download whose key date is older than retentionDays is refused while the object still exists", async () => {
    const { env, r2 } = makeEnv();
    const oldKey = dateKey(settings.retentionDays + 1);
    await r2.put(oldKey, new Uint8Array([9, 9]), { httpMetadata: { contentType: "application/pdf" }, customMetadata: { name: "old.pdf" } });
    const res = await fetch_(new Request(`${ORIGIN}${settings.downloadPrefix}${oldKey}`, { headers: { "cf-connecting-ip": IP } }), env);
    expect(res.status).toBe(410);
    expect(r2.objects.has(oldKey)).toBe(true);
  });

  test("a key exactly retentionDays old still serves", async () => {
    const { env, r2 } = makeEnv();
    const edgeKey = dateKey(settings.retentionDays);
    await r2.put(edgeKey, new Uint8Array([9]), { httpMetadata: { contentType: "application/pdf" }, customMetadata: { name: "e.pdf" } });
    const res = await fetch_(new Request(`${ORIGIN}${settings.downloadPrefix}${edgeKey}`, { headers: { "cf-connecting-ip": IP } }), env);
    expect(res.status).toBe(200);
  });
});

describe("done-criterion 5: keys and contents never logged", () => {
  const spies: ReturnType<typeof spyOn>[] = [];
  afterEach(() => { spies.splice(0).forEach((s) => { s.mockRestore(); }); });

  test("no console line contains an object key or file content across upload, download and refusals", async () => {
    for (const method of ["log", "info", "warn", "error", "debug"] as const) {
      spies.push(spyOn(console, method).mockImplementation(() => {}));
    }
    const { env } = makeEnv();
    const up = await fetch_(uploadReq(), env);
    const { url } = await up.json() as { url: string };
    const key = url.slice(`${ORIGIN}${settings.downloadPrefix}`.length);
    await fetch_(new Request(url, { headers: { "cf-connecting-ip": IP } }), env);
    await fetch_(uploadReq({ origin: "https://attacker.example" }), env);
    await fetch_(uploadReq({ name: "bad.exe" }), env);
    await fetch_(new Request(`${ORIGIN}/_uploads/not-a-key`), env);
    const logged = spies.flatMap((s) => s.mock.calls.flatMap((c) => c.map(String))).join("\n");
    expect(logged).not.toContain(key);
    expect(logged).not.toContain(BODY_MARKER);
  });
});

// ---- lens-review-worker in-process rejection contract (cut-heavy-astro-deploy) ----
// Replacement for the deleted workerd-booted upload-review-rejection.test.ts
// (design criterion 4: in-process fetch handler calls, not a copy of the boot
// cases). The wrong outcome the boot proved: the review wrapper answering an
// upload POST or a download GET with a body that leaks a "url" field. The
// smallest input showing it: env.ASSETS answering non-2xx, no boot needed.
// HTMLRewriter is a workerd global; the passthrough shim satisfies the
// wrapper's rewrite path so the response contract is exercised end to end.

class HTMLRewriterPassthrough {
  on(): this { return this; }
  transform(response: Response): Response { return response; }
}
(globalThis as { HTMLRewriter?: unknown }).HTMLRewriter ??= HTMLRewriterPassthrough;

// The deployed bundle resolves review-csp-contract.ts from integrations/lens
// (the wrapper copies it next to itself at deploy time). The in-process import
// bundles the same seam so the tested module shape matches the deployed one.
const reviewBundle = await Bun.build({
  entrypoints: [fileURLToPath(new URL("../kit/lens-review-worker.mjs", import.meta.url))],
  target: "bun",
  plugins: [{
    name: "review-csp-contract-resolution",
    setup(build): void {
      build.onResolve({ filter: /review-csp-contract\.ts$/ }, () => ({
        path: fileURLToPath(new URL("../../../../integrations/lens/review-csp-contract.ts", import.meta.url)),
      }));
    },
  }],
});
if (!reviewBundle.success) throw new Error(reviewBundle.logs.join("\n"));
const reviewModuleUrl = "data:text/javascript;base64," + Buffer.from(await reviewBundle.outputs[0].text()).toString("base64");
const { default: reviewWorker } = await import(reviewModuleUrl) as {
  default: { fetch(request: Request, env: { ASSETS: { fetch(request: Request): Promise<Response> } }): Promise<Response> };
};

const rejectionAssets = {
  ASSETS: {
    async fetch(): Promise<Response> {
      return new Response("<html><body>not found</body></html>", {
        status: 404,
        headers: { "content-type": "text/html" },
      });
    },
  },
};

test("the review wrapper answers an upload POST non-2xx with no url in the body", async () => {
  const response = await reviewWorker.fetch(new Request("https://site.example/_uploads", {
    method: "POST",
    headers: {
      origin: "https://site.example",
      "x-file-name": encodeURIComponent("probe.pdf"),
      "content-type": "application/pdf",
    },
    body: new Uint8Array([37, 80, 68, 70]),
  }), rejectionAssets);
  expect(response.status).toBeGreaterThanOrEqual(400);
  const body = await response.text();
  expect(body).not.toContain("\"url\"");
});

test("the review wrapper answers a download GET non-2xx with no url in the body", async () => {
  const response = await reviewWorker.fetch(
    new Request("https://site.example/_uploads/2026-10-16/11111111-2222-4333-8444-555555555555.pdf"),
    rejectionAssets,
  );
  expect(response.status).toBeGreaterThanOrEqual(400);
  const body = await response.text();
  expect(body).not.toContain("\"url\"");
});

test("the review wrapper strips conditional validators so assets never answer 304", async () => {
  const seen: { ifNoneMatch: string | null; ifModifiedSince: string | null } = { ifNoneMatch: "unset", ifModifiedSince: "unset" };
  const env = {
    ASSETS: {
      async fetch(request: Request): Promise<Response> {
        seen.ifNoneMatch = request.headers.get("if-none-match");
        seen.ifModifiedSince = request.headers.get("if-modified-since");
        return new Response("<html><head></head><body>page</body></html>", {
          status: 200,
          headers: { "content-type": "text/html" },
        });
      },
    },
  };
  // The user-agent header keeps the stripped init non-empty: Bun's Request
  // constructor treats an empty init.headers as absent and falls back to the
  // input's headers, where workerd follows the spec and replaces the list.
  await reviewWorker.fetch(new Request("https://site.example/", {
    headers: {
      "if-none-match": '"stored-copy"',
      "if-modified-since": "Wed, 21 Oct 2026 07:28:00 GMT",
      "user-agent": "review-probe/1",
    },
  }), env);
  expect(seen.ifNoneMatch).toBeNull();
  expect(seen.ifModifiedSince).toBeNull();
});
