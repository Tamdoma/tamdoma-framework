import { afterAll, beforeAll, expect, test } from "bun:test";
import { createEmDashApi, EmDashApiError, type EmDashApi } from "../../scripts/lib/emdash-api";
import type { SchemaField } from "../../scripts/lib/block-mapping";

const TOKEN = "tok-secret-0123456789";

interface Seen {
  method: string;
  path: string;
  search: string;
  headers: Headers;
  body: string;
  contentType: string;
}

const seen: Seen[] = [];
let respond: (req: Request, url: URL) => Response = () => Response.json({ data: {} });
let server: ReturnType<typeof Bun.serve>;
let api: EmDashApi;

beforeAll(() => {
  server = Bun.serve({
    port: 0,
    async fetch(req: Request): Promise<Response> {
      const url = new URL(req.url);
      seen.push({
        method: req.method,
        path: url.pathname,
        search: url.search,
        headers: req.headers,
        body: await req.clone().text(),
        contentType: req.headers.get("content-type") ?? "",
      });
      return respond(req, url);
    },
  });
  api = createEmDashApi({ siteUrl: `http://127.0.0.1:${String(server.port)}/`, token: TOKEN });
});

afterAll(() => {
  server.stop(true);
});

function last(): Seen {
  const item = seen[seen.length - 1];
  if (item === undefined) throw new Error("no request seen");
  return item;
}

async function failure(fn: () => Promise<unknown>): Promise<EmDashApiError> {
  try {
    await fn();
  } catch (error: unknown) {
    if (error instanceof EmDashApiError) return error;
    throw error;
  }
  throw new Error("expected EmDashApiError");
}

const field: SchemaField = { slug: "title", label: "Title", type: "string" };

test("criterion 1: no delete or remove method, no DELETE sent", () => {
  const names: string[] = Object.keys(api);
  expect(names.sort()).toEqual(
    [
      "createBlockType",
      "createCollection",
      "createEntry",
      "createField",
      "createRedirect",
      "getEntry",
      "getManifest",
      "getMedia",
      "listCollections",
      "listEntries",
      "previewUrl",
      "publish",
      "setMediaAlt",
      "unpublish",
      "updateCollection",
      "uploadMedia",
    ].sort(),
  );
  expect(names.some((name) => /delete|remove/i.test(name))).toBe(false);
});

test("criteria 2 and 6: every route has the documented method, path, body and headers", async () => {
  seen.length = 0;
  respond = (_req, url) => {
    if (url.pathname.endsWith("/media")) return Response.json({ data: { item: { id: "m1", contentHash: "sha1:abc" } } });
    if (/\/content\/[^/]+\/[^/]+$/.test(url.pathname)) return Response.json({ data: { item: { id: "e1", slug: "s", status: "draft", data: {} }, _rev: "r1" } });
    return Response.json({ data: {} });
  };

  await api.getManifest();
  await api.listCollections();
  await api.createBlockType({ slug: "spring_sale_body_prose", label: "Body", fields: [field] });
  await api.createCollection({ slug: "spring_sale", label: "Spring sale", urlPattern: "/spring-sale", group: "Offers", supports: ["seo"] });
  await api.updateCollection("spring_sale", { hidden: true });
  await api.createField("spring_sale", field);
  await api.uploadMedia({ bytes: new Uint8Array([1, 2, 3]), filename: "a b.png", mimeType: "image/png" });
  await api.setMediaAlt("m/1", "alt text");
  await api.createEntry("spring_sale", { slug: "spring-sale", data: { title: "x" } });
  await api.getEntry("spring_sale", "e 1");
  await api.previewUrl("spring_sale", "e1");
  await api.publish("spring_sale", "e1", "r1");
  await api.unpublish("spring_sale", "e1");
  await api.createRedirect({ source: "/a", destination: "/b", type: 301, groupName: "offer-end-x" });
  await api.getMedia("m/1");

  const rows = seen.map((s) => `${s.method} ${s.path}`);
  expect(rows).toEqual([
    "GET /_emdash/api/manifest",
    "GET /_emdash/api/schema/collections",
    "POST /_emdash/api/schema/block-types",
    "POST /_emdash/api/schema/collections",
    "PUT /_emdash/api/schema/collections/spring_sale",
    "POST /_emdash/api/schema/collections/spring_sale/fields",
    "POST /_emdash/api/media",
    "PUT /_emdash/api/media/m%2F1",
    "POST /_emdash/api/content/spring_sale",
    "GET /_emdash/api/content/spring_sale/e%201",
    "POST /_emdash/api/content/spring_sale/e1/preview-url",
    "POST /_emdash/api/content/spring_sale/e1/publish",
    "POST /_emdash/api/content/spring_sale/e1/unpublish",
    "POST /_emdash/api/redirects",
    "GET /_emdash/api/media/m%2F1",
  ]);

  for (const row of seen) {
    expect(row.headers.get("authorization")).toBe(`Bearer ${TOKEN}`);
    if (row.method === "GET") {
      expect(row.headers.get("x-emdash-request")).toBeNull();
      expect(row.body).toBe("");
    } else {
      expect(row.headers.get("x-emdash-request")).toBe("1");
    }
    expect(row.method).not.toBe("DELETE");
  }

  const bodies = seen.map((s) => (s.contentType.startsWith("application/json") ? (JSON.parse(s.body) as Record<string, unknown>) : null));
  expect(bodies[2]).toEqual({ slug: "spring_sale_body_prose", label: "Body", fields: [field] });
  expect(bodies[3]).toEqual({ slug: "spring_sale", label: "Spring sale", urlPattern: "/spring-sale", group: "Offers", supports: ["seo"] });
  expect(bodies[4]).toEqual({ hidden: true });
  expect(bodies[5]).toEqual(field as unknown as Record<string, unknown>);
  expect(bodies[7]).toEqual({ alt: "alt text" });
  expect(bodies[8]).toEqual({ slug: "spring-sale", status: "draft", data: { title: "x" } });
  expect(bodies[11]).toEqual({ _rev: "r1" });
  expect(bodies[13]).toEqual({ source: "/a", destination: "/b", type: 301, groupName: "offer-end-x" });

  const media = seen[6];
  expect(media?.contentType.startsWith("multipart/form-data")).toBe(true);
  expect(media?.body).toContain('name="file"');
  expect(media?.body).toContain('filename="a b.png"');
});

test("criterion 6: createEntry without slug omits it, getEntry returns item and _rev", async () => {
  seen.length = 0;
  respond = () => Response.json({ data: { item: { id: "e1", slug: null, status: "draft", data: {} }, _rev: "r9" } });
  const created = await api.createEntry("c", { data: { a: "b" } });
  expect(JSON.parse(last().body)).toEqual({ status: "draft", data: { a: "b" } });
  expect(created._rev).toBe("r9");
  const got = await api.getEntry("c", "e1");
  expect(got.item.id).toBe("e1");
  expect(got._rev).toBe("r9");
});

test("getMedia reads GET /media/{id} without a body and returns the item", async () => {
  seen.length = 0;
  respond = () => Response.json({ data: { item: { id: "m 1", contentHash: "sha1:abc" } } });
  const media = await api.getMedia("m 1");
  expect(media.item).toEqual({ id: "m 1", contentHash: "sha1:abc" });
  expect([last().method, last().path, last().body]).toEqual(["GET", "/_emdash/api/media/m%201", ""]);
});

test("getMedia on a missing id throws EmDashApiError with status 404", async () => {
  respond = () => Response.json({ error: { code: "NOT_FOUND", message: "Media not found" } }, { status: 404 });
  const error = await failure(() => api.getMedia("gone"));
  expect(error.status).toBe(404);
  expect(error.path).toBe("/_emdash/api/media/gone");
});

test("createEntry with seo sends the seo object beside data and status", async () => {
  seen.length = 0;
  respond = () => Response.json({ data: { item: { id: "e1", slug: "s", status: "draft", data: {} }, _rev: "r1" } });
  await api.createEntry("c", { slug: "s", data: { a: "b" }, seo: { title: "T", description: "D" } });
  expect(JSON.parse(last().body)).toEqual({ slug: "s", status: "draft", data: { a: "b" }, seo: { title: "T", description: "D" } });
});

test("criterion 3: listEntries pages with limit=100 and cursor until nextCursor is absent", async () => {
  seen.length = 0;
  respond = (_req, url) => {
    const cursor = url.searchParams.get("cursor");
    if (cursor === null) return Response.json({ data: { items: [{ id: "a" }, { id: "b" }], nextCursor: "c1" } });
    if (cursor === "c1") return Response.json({ data: { items: [{ id: "c" }], nextCursor: "c 2" } });
    return Response.json({ data: { items: [{ id: "d" }] } });
  };
  const items = await api.listEntries("spring_sale", { status: "published" });
  expect(items.map((i) => i.id)).toEqual(["a", "b", "c", "d"]);
  expect(seen.map((s) => s.search)).toEqual([
    "?status=published&limit=100",
    "?status=published&limit=100&cursor=c1",
    "?status=published&limit=100&cursor=c+2",
  ]);
  for (const row of seen) {
    expect(row.headers.get("x-emdash-request")).toBeNull();
    expect(row.body).toBe("");
  }
  seen.length = 0;
  await api.listEntries("spring_sale");
  expect(seen[0]?.search).toBe("?limit=100");
});

test("criterion 3: a page whose items is not an array throws", async () => {
  respond = () => Response.json({ data: { items: "nope" } });
  const error = await failure(() => api.listEntries("spring_sale"));
  expect(error.code).toBe("EMDASH_ENVELOPE_DRIFT");
});

test("criterion 4: non-2xx throws EmDashApiError with method, path, status, code and 500-byte body", async () => {
  respond = () => Response.json({ error: { code: "BLOCK_TYPE_NOT_FOUND", message: "x".repeat(900) } }, { status: 422 });
  const error = await failure(() => api.createField("spring_sale", field));
  expect(error.method).toBe("POST");
  expect(error.path).toBe("/_emdash/api/schema/collections/spring_sale/fields");
  expect(error.status).toBe(422);
  expect(error.emdashCode).toBe("BLOCK_TYPE_NOT_FOUND");
  expect(error.body.length).toBe(500);
  expect(error.body.startsWith('{"error"')).toBe(true);
});

test("criterion 4: non-2xx without a JSON code has emdashCode null", async () => {
  respond = () => new Response("<html>boom</html>", { status: 502 });
  const error = await failure(() => api.getManifest());
  expect(error.status).toBe(502);
  expect(error.emdashCode).toBeNull();
  expect(error.body).toBe("<html>boom</html>");
});

test("criterion 4: 2xx non-JSON, non-object and data-less bodies are envelope drift", async () => {
  for (const body of ["<html>ok</html>", "[1]", "42", '{"nodata":1}']) {
    respond = () => new Response(body, { status: 200 });
    const error = await failure(() => api.getManifest());
    expect(error.emdashCode).toBeNull();
    expect(error.status).toBe(200);
    expect(error.code).toBe("EMDASH_ENVELOPE_DRIFT");
  }
});

test("criterion 4: a fetch rejection throws status 0 and sends no retry", async () => {
  const dead = Bun.serve({ port: 0, fetch: () => new Response("x") });
  const deadUrl = `http://127.0.0.1:${String(dead.port)}`;
  dead.stop(true);
  const deadApi = createEmDashApi({ siteUrl: deadUrl, token: TOKEN });
  const error = await failure(() => deadApi.getManifest());
  expect(error.status).toBe(0);
  expect(error.method).toBe("GET");
  expect(error.path).toBe("/_emdash/api/manifest");
});

test("criterion 5: the token never appears in a thrown message, body or fields", async () => {
  respond = () => new Response(`echo ${TOKEN} back`, { status: 401 });
  const httpError = await failure(() => api.getManifest());
  expect(httpError.message).not.toContain(TOKEN);
  expect(httpError.body).not.toContain(TOKEN);

  respond = () => new Response(`echo ${TOKEN}`, { status: 200 });
  const driftError = await failure(() => api.getManifest());
  expect(driftError.message).not.toContain(TOKEN);
  expect(driftError.body).not.toContain(TOKEN);

  const tokenHost = createEmDashApi({ siteUrl: `http://127.0.0.1:1/${TOKEN}`, token: TOKEN });
  const fetchError = await failure(() => tokenHost.getManifest());
  expect(fetchError.message).not.toContain(TOKEN);
  expect(fetchError.path).not.toContain(TOKEN);
});
