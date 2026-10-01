import { afterAll, beforeAll, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import path from "node:path";
import { setupContentFixture, type ContentFixture } from "./helpers/content-fixture";
import {
  applyContentFix,
  clearRequestLog,
  listSeoOverrides,
  planContentFixes,
  proveServedPage,
  publishRevision,
  requestLog,
  writeMediaAlt,
  writeMenuItem,
  writeSiteSetting,
  type PlannedContentFix,
  type PlannedEmdashFix,
} from "../scripts/content-update";

process.env["TEST_EMDASH_FOOTER_LABEL"] = "U1 Content Footer";
process.env["TEST_EMDASH_SENDER_DOMAIN"] = "mail.u1-content.invalid";

let fixture: ContentFixture;

beforeAll(async () => {
  fixture = await setupContentFixture();
}, 600000);

afterAll(async () => {
  if (fixture !== undefined) await fixture.stop();
});

async function withToken<T>(fn: () => Promise<T>): Promise<T> {
  process.env["EMDASH_TOKEN"] = fixture.token;
  try {
    return await fn();
  } finally {
    delete process.env["EMDASH_TOKEN"];
  }
}

function authHeaders(): Record<string, string> {
  return { Authorization: "Bearer " + fixture.token };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

async function rawGetEntry(collection: string, id: string): Promise<{ item: Record<string, unknown>; rev: string; data: Record<string, unknown> }> {
  const res: Response = await fetch(fixture.origin + "/_emdash/api/content/" + encodeURIComponent(collection) + "/" + id, { headers: authHeaders() });
  expect(res.status).toBe(200);
  const parsed = (await res.json()) as { data: { item: Record<string, unknown>; _rev: string } };
  const data = parsed.data.item["data"] as Record<string, unknown>;
  return { item: parsed.data.item, rev: parsed.data._rev, data };
}

async function rawPutEntry(collection: string, id: string, body: Record<string, unknown>): Promise<{ rev: string; item: Record<string, unknown> }> {
  const res: Response = await fetch(fixture.origin + "/_emdash/api/content/" + encodeURIComponent(collection) + "/" + id, {
    method: "PUT",
    headers: { ...authHeaders(), "Content-Type": "application/json", "X-EmDash-Request": "1" },
    body: JSON.stringify(body),
  });
  const text: string = await res.text();
  expect(res.status).toBe(200);
  const parsed = JSON.parse(text) as { data: { item: Record<string, unknown>; _rev: string } };
  return { rev: parsed.data._rev, item: parsed.data.item };
}

async function rawPublish(collection: string, id: string, rev: string): Promise<void> {
  const res: Response = await fetch(fixture.origin + "/_emdash/api/content/" + encodeURIComponent(collection) + "/" + id + "/publish", {
    method: "POST",
    headers: { ...authHeaders(), "Content-Type": "application/json", "X-EmDash-Request": "1" },
    body: JSON.stringify({ _rev: rev }),
  });
  expect(res.status).toBe(200);
}

async function rawGetCompare(collection: string, id: string): Promise<boolean> {
  const res: Response = await fetch(fixture.origin + "/_emdash/api/content/" + encodeURIComponent(collection) + "/" + id + "/compare", { headers: authHeaders() });
  expect(res.status).toBe(200);
  const parsed = (await res.json()) as { data: { hasChanges: boolean } };
  return parsed.data.hasChanges;
}

test("exports match frozen signatures", () => {
  expect(typeof planContentFixes).toBe("function");
  expect(typeof applyContentFix).toBe("function");
  expect(typeof publishRevision).toBe("function");
  expect(typeof proveServedPage).toBe("function");
  expect(typeof writeMenuItem).toBe("function");
  expect(typeof writeSiteSetting).toBe("function");
  expect(typeof writeMediaAlt).toBe("function");
  expect(typeof listSeoOverrides).toBe("function");
  expect(Array.isArray(requestLog)).toBe(true);
  expect(typeof clearRequestLog).toBe("function");
});

test("token comes only from env and never leaks", async () => {
  delete process.env["EMDASH_TOKEN"];
  let code: string = "";
  try {
    await planContentFixes({
      siteUrl: fixture.origin,
      entryMapPath: fixture.entryMapPath,
      fixes: [{ dataPath: "src/data/pages/home.json", sectionId: "intro", field: "heading", newValue: "U1 Missing Token Probe" }],
    });
  } catch (error: unknown) {
    const err = error as { code?: string; message?: string };
    code = err.code ?? "";
    expect(String(err.message ?? "")).not.toContain(fixture.token);
  }
  expect(code).toBe("MISSING_ENV");
  expect(process.env["EMDASH_TOKEN"]).toBeUndefined();
  clearRequestLog();
  await withToken(async (): Promise<void> => {
    await planContentFixes({
      siteUrl: fixture.origin,
      entryMapPath: fixture.entryMapPath,
      fixes: [{ dataPath: "src/data/pages/home.json", sectionId: "intro", field: "heading", newValue: "U1 Leak Probe" }],
    });
  });
  expect(process.env["EMDASH_TOKEN"]).toBeUndefined();
  expect(JSON.stringify(requestLog)).not.toContain(fixture.token);
}, 60000);

test("plan records collection entry key path rev old new", async () => {
  clearRequestLog();
  const plan = await withToken(() =>
    planContentFixes({
      siteUrl: fixture.origin,
      entryMapPath: fixture.entryMapPath,
      fixes: [{ dataPath: "src/data/pages/home.json", sectionId: "intro", field: "heading", newValue: "U1 Intro Heading Plan" }],
    }),
  );
  expect(plan.items.length).toBe(1);
  const item = plan.items[0] as PlannedEmdashFix;
  expect(item.owner).toBe("emdash");
  expect(item.collection).toBe("pages");
  expect(typeof item.entryId).toBe("string");
  expect(item.entryId.length).toBeGreaterThan(0);
  expect(typeof item.blockKey).toBe("string");
  expect(item.fieldPath).toContain(item.blockKey as string);
  expect(item.fieldPath).toContain("heading");
  expect(typeof item.rev).toBe("string");
  expect(item.rev.length).toBeGreaterThan(0);
  expect(item.oldValue).toBe("Intro heading");
  expect(item.newValue).toBe("U1 Intro Heading Plan");
  expect(item.hasPendingDraft).toBe(false);
  const methods: string[] = requestLog.map((r) => r.method);
  expect(methods).toContain("GET");
  expect(methods).not.toContain("PUT");
  expect(methods).not.toContain("POST");
  expect(JSON.stringify(requestLog)).not.toContain(fixture.token);
}, 60000);

test("apply PUTs recorded rev publishes returned rev then compare false", async () => {
  const plan = await withToken(() =>
    planContentFixes({
      siteUrl: fixture.origin,
      entryMapPath: fixture.entryMapPath,
      fixes: [{ dataPath: "src/data/pages/home.json", sectionId: "intro", field: "heading", newValue: "U1 Intro Heading Applied" }],
    }),
  );
  const item = plan.items[0] as PlannedEmdashFix;
  const recordedRev: string = item.rev;
  clearRequestLog();
  const result = await withToken(() => applyContentFix(item, fixture.origin));
  expect(result.status).toBe("applied");
  if (result.status !== "applied") throw new Error("expected applied");
  expect(result.revAfterPut.length).toBeGreaterThan(0);
  expect(result.revAfterPublish.length).toBeGreaterThan(0);
  expect(result.updatedAtOrRevisionId.length).toBeGreaterThan(0);
  const puts = requestLog.filter((r) => r.method === "PUT" && r.path.includes(item.entryId));
  expect(puts.length).toBe(1);
  const putBody = puts[0]?.body as Record<string, unknown>;
  expect(putBody["_rev"]).toBe(recordedRev);
  expect(Object.keys(putBody).sort()).toEqual(["_rev", "data"]);
  const posts = requestLog.filter((r) => r.method === "POST" && r.path.includes(item.entryId) && r.path.includes("/publish"));
  expect(posts.length).toBe(1);
  const postBody = posts[0]?.body as Record<string, unknown>;
  expect(postBody["_rev"]).toBe(result.revAfterPut);
  const compareIdx: number = requestLog.findIndex((r) => r.method === "GET" && r.path.includes(item.entryId) && r.path.includes("/compare"));
  const putIdx: number = requestLog.findIndex((r) => r.method === "PUT" && r.path.includes(item.entryId));
  expect(compareIdx).toBeGreaterThanOrEqual(0);
  expect(compareIdx).toBeLessThan(putIdx);
  const libSource: string = readFileSync(path.join(import.meta.dir, "..", "scripts", "content-update.ts"), "utf8");
  expect(libSource).toContain("X-EmDash-Request");
  expect(await rawGetCompare(item.collection, item.entryId)).toBe(false);
  const page: Response = await fetch(fixture.origin + "/");
  expect(page.status).toBe(200);
  const html: string = await page.text();
  expect(html).toContain("U1 Intro Heading Applied");
  expect(html).not.toContain("Intro heading");
  expect(JSON.stringify(requestLog)).not.toContain(fixture.token);
}, 120000);

test("compare true at plan time yields pending draft with no writes", async () => {
  // One-flag deviation, disclosed: L7 build-seed emits supports:["seo"] only, and EmDash 1.0.1
  // stages PUT data into a draft revision only when supports includes "revisions". This test
  // builds a private scratch fixture adding "revisions" to one collection's supports before
  // fill; all draft/compare/publish behavior on it is genuine EmDash. All other tests keep the
  // unpatched seo-only fixture and prove production behavior.
  const patched: ContentFixture = await setupContentFixture({
    seedPatch: (seed: Record<string, unknown>): void => {
      const collections = seed["collections"] as Array<{ slug?: string; supports?: string[] }>;
      const target = collections.find((c) => c.slug === "locations");
      if (target !== undefined && Array.isArray(target.supports) && !target.supports.includes("revisions")) {
        target.supports.push("revisions");
      }
    },
  });
  try {
    const patchedHeaders = (): Record<string, string> => ({ Authorization: "Bearer " + patched.token });
    const patchedGetEntry = async (collection: string, id: string): Promise<{ rev: string; data: Record<string, unknown> }> => {
      const res: Response = await fetch(patched.origin + "/_emdash/api/content/" + encodeURIComponent(collection) + "/" + id, { headers: patchedHeaders() });
      expect(res.status).toBe(200);
      const parsed = (await res.json()) as { data: { item: Record<string, unknown>; _rev: string } };
      return { rev: parsed.data._rev, data: parsed.data.item["data"] as Record<string, unknown> };
    };
    const patchedPutEntry = async (collection: string, id: string, body: Record<string, unknown>): Promise<string> => {
      const res: Response = await fetch(patched.origin + "/_emdash/api/content/" + encodeURIComponent(collection) + "/" + id, {
        method: "PUT",
        headers: { ...patchedHeaders(), "Content-Type": "application/json", "X-EmDash-Request": "1" },
        body: JSON.stringify(body),
      });
      const text: string = await res.text();
      expect(res.status).toBe(200);
      const parsed = JSON.parse(text) as { data: { _rev: string } };
      return parsed.data._rev;
    };
    const patchedGetCompare = async (collection: string, id: string): Promise<boolean> => {
      const res: Response = await fetch(patched.origin + "/_emdash/api/content/" + encodeURIComponent(collection) + "/" + id + "/compare", { headers: patchedHeaders() });
      expect(res.status).toBe(200);
      const parsed = (await res.json()) as { data: { hasChanges: boolean } };
      return parsed.data.hasChanges;
    };
    const patchedDiscard = async (collection: string, id: string): Promise<void> => {
      const res: Response = await fetch(patched.origin + "/_emdash/api/content/" + encodeURIComponent(collection) + "/" + id + "/discard-draft", {
        method: "POST",
        headers: { ...patchedHeaders(), "Content-Type": "application/json", "X-EmDash-Request": "1" },
        body: JSON.stringify({}),
      });
      expect(res.status).toBe(200);
    };
    const withPatchedToken = async <T>(fn: () => Promise<T>): Promise<T> => {
      process.env["EMDASH_TOKEN"] = patched.token;
      try {
        return await fn();
      } finally {
        delete process.env["EMDASH_TOKEN"];
      }
    };
    const cleanPlan = await withPatchedToken(() =>
      planContentFixes({
        siteUrl: patched.origin,
        entryMapPath: patched.entryMapPath,
        fixes: [{ dataPath: "src/data/locations/north-town.json", sectionId: "story", field: "heading", newValue: "U1R2 Pending Attempt" }],
      }),
    );
    const plannable = cleanPlan.items[0] as PlannedEmdashFix;
    expect(plannable.owner).toBe("emdash");
    expect(plannable.hasPendingDraft).toBe(false);
    expect(await patchedGetCompare(plannable.collection, plannable.entryId)).toBe(false);
    const live = await patchedGetEntry(plannable.collection, plannable.entryId);
    const cloned = JSON.parse(JSON.stringify(live.data)) as Record<string, unknown>;
    const blocks = cloned["blocks"] as Array<Record<string, unknown>>;
    (blocks.find((b) => b["_key"] === plannable.blockKey) as Record<string, unknown>)["heading"] = "U1R2 Draft Heading";
    const draftRev: string = await patchedPutEntry(plannable.collection, plannable.entryId, { data: cloned, _rev: live.rev });
    expect(draftRev.length).toBeGreaterThan(0);
    expect(await patchedGetCompare(plannable.collection, plannable.entryId)).toBe(true);
    clearRequestLog();
    const recheck = await withPatchedToken(() => applyContentFix(plannable, patched.origin));
    expect(recheck.status).toBe("returned_for_review");
    if (recheck.status !== "returned_for_review") throw new Error("expected return");
    expect(recheck.reason).toBe("pending_draft");
    expect(requestLog.length).toBe(1);
    expect(requestLog[0]?.method).toBe("GET");
    expect(requestLog[0]?.path).toContain("/compare");
    clearRequestLog();
    const draftPlan = await withPatchedToken(() =>
      planContentFixes({
        siteUrl: patched.origin,
        entryMapPath: patched.entryMapPath,
        fixes: [
          { dataPath: "src/data/locations/north-town.json", sectionId: "story", field: "heading", newValue: "U1R2 Pending Attempt 2" },
          { dataPath: "src/data/locations/north-town.json", field: "seo.title", newValue: "U1R2 SEO Pending" },
        ],
      }),
    );
    expect(draftPlan.items.length).toBe(2);
    for (const raw of draftPlan.items) {
      const rec = raw as unknown as Record<string, unknown>;
      expect(rec["owner"]).toBe("emdash");
      expect(rec["status"]).toBe("returned_for_review");
      expect(rec["reason"]).toBe("pending_draft");
      expect(typeof rec["collection"]).toBe("string");
      expect(typeof rec["entryId"]).toBe("string");
      expect(typeof rec["rev"]).toBe("string");
      expect(typeof rec["fieldPath"]).toBe("string");
      expect("oldValue" in rec).toBe(true);
      expect("newValue" in rec).toBe(true);
      expect(typeof rec["dataPath"]).toBe("string");
      expect(typeof rec["field"]).toBe("string");
    }
    const planMethods: string[] = requestLog.map((r) => r.method);
    expect(planMethods).not.toContain("PUT");
    expect(planMethods).not.toContain("POST");
    for (const raw of draftPlan.items) {
      clearRequestLog();
      const res = await withPatchedToken(() => applyContentFix(raw as PlannedContentFix, patched.origin));
      expect(res.status).toBe("returned_for_review");
      if (res.status !== "returned_for_review") throw new Error("expected return");
      expect(res.reason).toBe("pending_draft");
      expect(requestLog.length).toBe(0);
    }
    await patchedDiscard(plannable.collection, plannable.entryId);
    expect(await patchedGetCompare(plannable.collection, plannable.entryId)).toBe(false);
  } finally {
    await patched.stop();
  }
}, 600000);

test("seo writes with one PUT shows on page with no publish", async () => {
  const plan = await withToken(() =>
    planContentFixes({
      siteUrl: fixture.origin,
      entryMapPath: fixture.entryMapPath,
      fixes: [{ dataPath: "src/data/pages/about.json", field: "seo.title", newValue: "U1 SEO Title Applied" }],
    }),
  );
  const item = plan.items[0] as PlannedEmdashFix;
  expect(item.kind).toBe("seo");
  expect(item.fieldPath).toBe("seo.title");
  expect(item.oldValue).toBe("About | Fixture Site");
  clearRequestLog();
  const result = await withToken(() => applyContentFix(item, fixture.origin));
  expect(result.status).toBe("applied");
  const puts = requestLog.filter((r) => r.method === "PUT" && r.path.includes(item.entryId));
  expect(puts.length).toBe(1);
  const putBody = puts[0]?.body as Record<string, unknown>;
  expect(Object.keys(putBody).sort()).toEqual(["_rev", "seo"]);
  const posts = requestLog.filter((r) => r.method === "POST" && r.path.includes("/publish"));
  expect(posts.length).toBe(0);
  const proof = await proveServedPage(fixture.origin + "/about", { present: ["U1 SEO Title Applied"], absent: [] }, 30000);
  expect(proof.ok).toBe(true);
  expect(proof.polls.length).toBeGreaterThanOrEqual(1);
  expect(proof.polls[0]).toHaveProperty("cfCacheStatus");
  expect(proof.polls[0]).toHaveProperty("age");
}, 120000);

test("stale rev yields conflict with no further gets or puts", async () => {
  const plan = await withToken(() =>
    planContentFixes({
      siteUrl: fixture.origin,
      entryMapPath: fixture.entryMapPath,
      fixes: [{ dataPath: "src/data/locations/south-ville.json", sectionId: "story", field: "heading", newValue: "U1 South Attempt" }],
    }),
  );
  const item = plan.items[0] as PlannedEmdashFix;
  const live = await rawGetEntry(item.collection, item.entryId);
  const cloned = JSON.parse(JSON.stringify(live.data)) as Record<string, unknown>;
  const blocks = cloned["blocks"] as Array<Record<string, unknown>>;
  (blocks.find((b) => b["_key"] === item.blockKey) as Record<string, unknown>)["heading"] = "U1 South Bumper";
  const bumped = await rawPutEntry(item.collection, item.entryId, { data: cloned, _rev: live.rev });
  await rawPublish(item.collection, item.entryId, bumped.rev);
  expect(await rawGetCompare(item.collection, item.entryId)).toBe(false);
  clearRequestLog();
  const result = await withToken(() => applyContentFix(item, fixture.origin));
  expect(result.status).toBe("returned_for_review");
  if (result.status !== "returned_for_review") throw new Error("expected return");
  expect(result.reason).toBe("conflict");
  const putIdx: number = requestLog.findIndex((r) => r.method === "PUT" && r.path.includes(item.entryId));
  expect(putIdx).toBeGreaterThanOrEqual(0);
  const after: Array<{ method: string; path: string }> = requestLog.slice(putIdx + 1);
  for (const row of after) {
    if (row.path.includes(item.entryId)) {
      expect(row.method).not.toBe("GET");
      expect(row.method).not.toBe("PUT");
    }
  }
  expect(requestLog.filter((r) => r.method === "POST" && r.path.includes(item.entryId)).length).toBe(0);
}, 120000);

test("logged bodies and scripts carry no forbidden key", async () => {
  const forbidden: string = "override" + "Lock";
  expect(JSON.stringify(requestLog)).not.toContain(forbidden);
  const libSource: string = readFileSync(path.join(import.meta.dir, "..", "scripts", "content-update.ts"), "utf8");
  expect(libSource).not.toContain(forbidden);
  for (const row of requestLog) {
    if (row.body !== undefined) expect(JSON.stringify(row.body)).not.toContain(forbidden);
  }
});

test("unmapped path stays code and is never written", async () => {
  clearRequestLog();
  const plan = await withToken(() =>
    planContentFixes({
      siteUrl: fixture.origin,
      entryMapPath: fixture.entryMapPath,
      fixes: [{ dataPath: "src/data/products/widget.json", sectionId: "intro", field: "heading", newValue: "x" }],
    }),
  );
  expect(plan.items.length).toBe(1);
  expect(plan.items[0]?.owner).toBe("code");
  expect(requestLog.length).toBe(0);
  const firstItem = plan.items[0] as PlannedContentFix;
  const result = await withToken(() => applyContentFix(firstItem, fixture.origin));
  expect(result.status).toBe("returned_for_review");
  expect(requestLog.length).toBe(0);
}, 60000);

test("menu and setting mismatch returns then match succeeds", async () => {
  const menuRes: Response = await fetch(fixture.origin + "/_emdash/api/menus/primary", { headers: authHeaders() });
  expect(menuRes.status).toBe(200);
  const menuParsed = (await menuRes.json()) as { data: { items: Array<{ id: string; label: string }> } };
  const first = menuParsed.data.items[0] as { id: string; label: string };
  clearRequestLog();
  const menuMiss = await withToken(() => writeMenuItem("primary", first.id, { label: "__wrong_u1__" }, { label: "U1 Menu New" }, fixture.origin));
  expect(menuMiss.status).toBe("returned_for_review");
  if (menuMiss.status !== "returned_for_review") throw new Error("expected return");
  expect(menuMiss.reason).toBe("value_changed");
  expect(requestLog.filter((r) => r.method === "PUT").length).toBe(0);
  const menuNewLabel: string = first.label + " U1";
  const menuHit = await withToken(() => writeMenuItem("primary", first.id, { label: first.label }, { label: menuNewLabel }, fixture.origin));
  expect(menuHit.status).toBe("applied");
  expect(requestLog.filter((r) => r.method === "PUT").length).toBe(1);
  const menuCheck: Response = await fetch(fixture.origin + "/_emdash/api/menus/primary", { headers: authHeaders() });
  const menuAfter = (await menuCheck.json()) as { data: { items: Array<{ id: string; label: string }> } };
  expect(menuAfter.data.items.find((i) => i.id === first.id)?.label).toBe(menuNewLabel);

  const setRes: Response = await fetch(fixture.origin + "/_emdash/api/settings", { headers: authHeaders() });
  expect(setRes.status).toBe(200);
  const setParsed = (await setRes.json()) as { data: Record<string, unknown> };
  const liveTagline: string = typeof setParsed.data["tagline"] === "string" ? (setParsed.data["tagline"] as string) : "";
  clearRequestLog();
  const setMiss = await withToken(() => writeSiteSetting("tagline", "__wrong_u1_tagline__", "U1 Tagline", fixture.origin));
  expect(setMiss.status).toBe("returned_for_review");
  if (setMiss.status !== "returned_for_review") throw new Error("expected return");
  expect(setMiss.reason).toBe("value_changed");
  expect(requestLog.filter((r) => r.method === "POST").length).toBe(0);
  const setHit = await withToken(() => writeSiteSetting("tagline", liveTagline, "U1 Tagline Set", fixture.origin));
  expect(setHit.status).toBe("applied");
  expect(requestLog.filter((r) => r.method === "POST").length).toBe(1);
  const setCheck: Response = await fetch(fixture.origin + "/_emdash/api/settings", { headers: authHeaders() });
  const setAfter = (await setCheck.json()) as { data: Record<string, unknown> };
  expect(setAfter.data["tagline"]).toBe("U1 Tagline Set");
}, 120000);

test("media alt round trips", async () => {
  const listRes: Response = await fetch(fixture.origin + "/_emdash/api/media?limit=100", { headers: authHeaders() });
  expect(listRes.status).toBe(200);
  const listParsed = (await listRes.json()) as { data: { items: Array<{ id: string; alt: string | null }> } };
  expect(listParsed.data.items.length).toBeGreaterThan(0);
  const media = listParsed.data.items[0] as { id: string; alt: string | null };
  const oldAlt: string = media.alt ?? "";
  const newAlt: string = oldAlt === "" ? "U1 Alt Roundtrip" : oldAlt + " U1";
  clearRequestLog();
  const miss = await withToken(() => writeMediaAlt(media.id, "__wrong_u1_alt__", newAlt, fixture.origin));
  expect(miss.status).toBe("returned_for_review");
  if (miss.status !== "returned_for_review") throw new Error("expected return");
  expect(miss.reason).toBe("value_changed");
  const first = await withToken(() => writeMediaAlt(media.id, oldAlt, newAlt, fixture.origin));
  expect(first.status).toBe("applied");
  const checkRes: Response = await fetch(fixture.origin + "/_emdash/api/media/" + media.id, { headers: authHeaders() });
  expect(checkRes.status).toBe(200);
  const checkParsed = (await checkRes.json()) as { data: { item: { alt: string | null } } };
  expect(checkParsed.data.item.alt).toBe(newAlt);
  const back = await withToken(() => writeMediaAlt(media.id, newAlt, oldAlt, fixture.origin));
  expect(back.status).toBe("applied");
  const backRes: Response = await fetch(fixture.origin + "/_emdash/api/media/" + media.id, { headers: authHeaders() });
  const backParsed = (await backRes.json()) as { data: { item: { alt: string | null } } };
  expect(backParsed.data.item.alt ?? "").toBe(oldAlt);
}, 120000);

test("seo overrides finds canonical and noindex entries", async () => {
  const map = JSON.parse(readFileSync(fixture.entryMapPath, "utf8")) as Array<{ route: string; collection: string; entry_id: string }>;
  const home = map.find((r) => r.route === "/") as { collection: string; entry_id: string };
  const about = map.find((r) => r.route === "/about") as { collection: string; entry_id: string };
  const homeLive = await rawGetEntry(home.collection, home.entry_id);
  await rawPutEntry(home.collection, home.entry_id, { seo: { canonical: "https://example.com/u1-different" }, _rev: homeLive.rev });
  const aboutLive = await rawGetEntry(about.collection, about.entry_id);
  await rawPutEntry(about.collection, about.entry_id, { seo: { noIndex: true }, _rev: aboutLive.rev });
  const overrides = await withToken(() => listSeoOverrides(fixture.origin, fixture.entryMapPath));
  const homeHit = overrides.find((o) => o.entryId === home.entry_id);
  const aboutHit = overrides.find((o) => o.entryId === about.entry_id);
  expect(homeHit).toBeDefined();
  expect(homeHit?.reasons).toContain("canonical_differs");
  expect(aboutHit).toBeDefined();
  expect(aboutHit?.reasons).toContain("noindex");
  expect(isRecord(homeHit)).toBe(true);
}, 120000);

test("non-2xx throws coded with method path status body redacted", async () => {
  clearRequestLog();
  let caught: unknown = null;
  try {
    await withToken(() => publishRevision("pages", "nonexistent-u1-id", "bogus-rev", fixture.origin));
  } catch (error: unknown) {
    caught = error;
  }
  expect(caught).not.toBeNull();
  const err = caught as { code?: string; method?: string; path?: string; status?: number; body?: string; message?: string };
  expect(typeof err.code).toBe("string");
  expect(err.method).toBe("POST");
  expect(typeof err.path).toBe("string");
  expect((err.path as string)).toContain("nonexistent-u1-id");
  expect(typeof err.status).toBe("number");
  expect((err.status as number)).toBeGreaterThanOrEqual(400);
  expect(typeof err.body).toBe("string");
  expect((err.body as string).length).toBeLessThanOrEqual(500);
  expect(String(err.message ?? "")).toContain("POST");
  expect(String(err.message ?? "")).toContain("nonexistent-u1-id");
  expect(JSON.stringify(caught)).not.toContain(fixture.token);
  expect(JSON.stringify(requestLog)).not.toContain(fixture.token);
}, 60000);

test("served proof polls canonical every 2s and needs single poll pass", async () => {
  const pass = await proveServedPage(fixture.origin + "/", { present: ["U1 Intro Heading Applied"], absent: ["Intro heading"] }, 30000);
  expect(pass.ok).toBe(true);
  expect(pass.polls.length).toBeGreaterThanOrEqual(1);
  for (const poll of pass.polls) {
    expect(poll).toHaveProperty("cfCacheStatus");
    expect(poll).toHaveProperty("age");
    expect(typeof poll.status).toBe("number");
  }
  const fail = await proveServedPage(fixture.origin + "/", { present: ["__never_u1_xyz__"], absent: [] }, 4500);
  expect(fail.ok).toBe(false);
  expect(fail.polls.length).toBeGreaterThanOrEqual(2);
  expect(fail.polls.length).toBeLessThanOrEqual(5);
  for (let i = 1; i < fail.polls.length; i++) {
    const prev: number = Date.parse(fail.polls[i - 1]?.at as string);
    const cur: number = Date.parse(fail.polls[i]?.at as string);
    expect(cur - prev).toBeGreaterThanOrEqual(1500);
    expect(cur - prev).toBeLessThanOrEqual(3000);
  }
  const both = await proveServedPage(fixture.origin + "/", { present: ["U1 Intro Heading Applied"], absent: ["U1 Intro Heading Applied"] }, 4500);
  expect(both.ok).toBe(false);
}, 120000);

test("r2b hero top-level heading plans applies and proves on served home", async () => {
  const newHeading: string = "R2b Hero Heading Applied";
  clearRequestLog();
  const plan = await withToken(() =>
    planContentFixes({
      siteUrl: fixture.origin,
      entryMapPath: fixture.entryMapPath,
      fixes: [{ dataPath: "src/data/pages/home.json", sectionId: "hero", field: "heading", newValue: newHeading }],
    }),
  );
  expect(plan.items.length).toBe(1);
  const item = plan.items[0] as PlannedEmdashFix;
  expect(item.owner).toBe("emdash");
  expect(item.fieldPath).toBe("hero.heading");
  expect(item.sectionId).toBe("hero");
  expect(item.blockKey).toBeUndefined();
  expect(item.kind).toBe("data");
  expect(item.route).toBe("/");
  expect(item.collection).toBe("pages");
  expect(typeof item.entryId).toBe("string");
  expect(item.oldValue).toBe("Home hero heading");
  expect(item.newValue).toBe(newHeading);
  expect(item.hasPendingDraft).toBe(false);
  const snakePlan = await withToken(() =>
    planContentFixes({
      siteUrl: fixture.origin,
      entryMapPath: fixture.entryMapPath,
      fixes: [{ dataPath: "src/data/pages/home.json", sectionId: "hero", field: "ctaText", newValue: "R2b CTA" }],
    }),
  );
  const snakeItem = snakePlan.items[0] as PlannedEmdashFix;
  expect(snakeItem.owner).toBe("emdash");
  expect(snakeItem.fieldPath).toBe("hero.ctaText");
  expect(snakeItem.blockKey).toBeUndefined();
  const guardPlan = await withToken(() =>
    planContentFixes({
      siteUrl: fixture.origin,
      entryMapPath: fixture.entryMapPath,
      fixes: [
        { dataPath: "src/data/pages/home.json", sectionId: "hero", field: "blocks", newValue: "x" },
        { dataPath: "src/data/pages/home.json", sectionId: "hero", field: "__missing_r2b__", newValue: "x" },
        { dataPath: "src/data/pages/home.json", sectionId: "__nope_r2b__", field: "heading", newValue: "x" },
      ],
    }),
  );
  expect(guardPlan.items.length).toBe(3);
  for (const g of guardPlan.items) expect(g.owner).toBe("code");
  const recordedRev: string = item.rev;
  clearRequestLog();
  const result = await withToken(() => applyContentFix(item, fixture.origin));
  expect(result.status).toBe("applied");
  if (result.status !== "applied") throw new Error("expected applied");
  const puts = requestLog.filter((r) => r.method === "PUT" && r.path.includes(item.entryId));
  expect(puts.length).toBe(1);
  const putBody = puts[0]?.body as Record<string, unknown>;
  expect(putBody["_rev"]).toBe(recordedRev);
  expect(Object.keys(putBody).sort()).toEqual(["_rev", "data"]);
  expect((putBody["data"] as Record<string, unknown>)["heading"]).toBe(newHeading);
  const posts = requestLog.filter((r) => r.method === "POST" && r.path.includes(item.entryId) && r.path.includes("/publish"));
  expect(posts.length).toBe(1);
  const postBody = posts[0]?.body as Record<string, unknown>;
  expect(postBody["_rev"]).toBe(result.revAfterPut);
  expect(await rawGetCompare(item.collection, item.entryId)).toBe(false);
  const live = await rawGetEntry(item.collection, item.entryId);
  expect(live.data["heading"]).toBe(newHeading);
  const proof = await proveServedPage(fixture.origin + "/", { present: [newHeading], absent: [] }, 30000);
  expect(proof.ok).toBe(true);
}, 120000);

test("r2b non-home canonical pointing at home is listed", async () => {
  const map = JSON.parse(readFileSync(fixture.entryMapPath, "utf8")) as Array<{ route: string; collection: string; entry_id: string }>;
  const about = map.find((r) => r.route === "/about") as { collection: string; entry_id: string };
  const base: string = fixture.origin.replace(/\/+$/, "");
  const homeUrl: string = base + "/";
  const live = await rawGetEntry(about.collection, about.entry_id);
  await rawPutEntry(about.collection, about.entry_id, { seo: { canonical: homeUrl }, _rev: live.rev });
  const back = await rawGetEntry(about.collection, about.entry_id);
  const seo = back.item["seo"] as Record<string, unknown>;
  expect(seo["canonical"]).toBe(homeUrl);
  const overrides = await withToken(() => listSeoOverrides(fixture.origin, fixture.entryMapPath));
  const hit = overrides.find((o) => o.entryId === about.entry_id);
  expect(hit).toBeDefined();
  expect(hit?.reasons).toContain("canonical_differs");
  expect(hit?.canonical).toBe(homeUrl);
}, 120000);
