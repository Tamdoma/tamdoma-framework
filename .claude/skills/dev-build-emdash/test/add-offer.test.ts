/**
 * add-offer tests. Pure and request-counting cases run without EmDash. The
 * rest run against a real local EmDash from test/helpers/offer-hub.ts: a hub
 * that holds one launched offer (spring-sale) plus the autumn-promo source.
 * Nothing is recorded or replayed. The one stub in this file is a Bun.serve
 * that counts requests, to prove a refusal sent none.
 */
import { afterAll, afterEach, beforeAll, describe, expect, test } from "bun:test";
import { detachRm } from "./helpers/dev-boot";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { cp, mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { dump as dumpYaml } from "js-yaml";
import { compareSites, type DeclaredAdditions } from "../../dev-cf-workers-deploy/scripts/libraries/unchanged-output";
import {
  applyOfferSchema,
  createDraftEntry,
  loadOfferRegistryEntries,
  loadOfferSource,
  planOfferSchema,
  readReceipt,
  receiptPath,
  runAddOfferCheck,
  runAddOfferSchema,
  stepOf,
  uploadOfferMedia,
  verifyReceipt,
  writeReceipt,
  type AddOfferReceipt,
  type OfferSchemaPlan,
} from "../scripts/add-offer";
import type { BlockMapRow, SchemaField } from "../scripts/lib/block-mapping";
import { IMAGE_SIZE_BUDGET } from "../scripts/lib/compare";
import { createEmDashApi, type EmDashApi, type JsonObject } from "../scripts/lib/emdash-api";
import { loadLabelCatalog } from "../scripts/lib/labels";
import { CodedError } from "../scripts/lib/offer-content";
import { SECOND_OFFER, startOfferHub, startUnclaimedHub, type OfferHub } from "./helpers/offer-hub";
import { copyFixture } from "./helpers/index";

const KIT_BLOCK_MAP = path.join(import.meta.dir, "..", "..", "dev-build-astro", "kit", "emdash", "block-map.json");
const ADD_OFFER_CLI = path.join(import.meta.dir, "..", "scripts", "add-offer.ts");
const NO_ADDITIONS: DeclaredAdditions = { routes: [], folders: [], sitemapUrls: [], formEntries: [] };
const HOOK_TIMEOUT_MS = 900000;
const AUTUMN_COLLECTION = "autumn_promo";

const blockMap: BlockMapRow[] = JSON.parse(readFileSync(KIT_BLOCK_MAP, "utf8")) as BlockMapRow[];

// ---- helpers ----

interface RequestCounter {
  url: string;
  count: () => number;
  stop: () => void;
}

/** A server that answers 500 to everything and counts what reached it. */
function startRequestCounter(): RequestCounter {
  let seen = 0;
  const server = Bun.serve({
    port: 0,
    fetch: (): Response => {
      seen += 1;
      return new Response("counter stub", { status: 500 });
    },
  });
  return { url: "http://127.0.0.1:" + String(server.port), count: () => seen, stop: () => void server.stop(true) };
}

const scratch: string[] = [];

async function scratchDir(): Promise<string> {
  const dir = await mkdtemp(path.join(os.tmpdir(), "add-offer-test-"));
  scratch.push(dir);
  return dir;
}

afterEach(async () => {
  while (scratch.length > 0) detachRm(scratch.pop() as string);
});

interface EvidenceOptions {
  hubCheck: "pass" | "fail" | "missing";
  prepOffer: string | null;
  runtime: "emdash" | "static";
}

interface EvidenceDirs {
  evidenceDir: string;
  deployEvidenceDir: string;
}

/**
 * The .spec layout the check reads: deploy.yaml, plus hub-check.json and workers-prep.json in the deploy
 * handoff's log folder (where the join prep writes them), apart from the evidence folder.
 */
async function writeEvidence(root: string, options: EvidenceOptions): Promise<EvidenceDirs> {
  const workspaceDir = path.join(root, ".spec", "workspaces", "test-ws");
  const evidenceDir = path.join(workspaceDir, "deliverables", "emdash", SECOND_OFFER);
  const deployEvidenceDir = path.join(workspaceDir, "logs", "development", "dev-cf-workers-deploy");
  await mkdir(evidenceDir, { recursive: true });
  await mkdir(deployEvidenceDir, { recursive: true });
  await mkdir(path.join(workspaceDir, "infrastructure"), { recursive: true });
  await writeFile(path.join(workspaceDir, "infrastructure", "deploy.yaml"), dumpYaml({ worker: { runtime: options.runtime } }));
  if (options.hubCheck !== "missing") {
    await writeFile(path.join(deployEvidenceDir, "hub-check.json"), JSON.stringify({ pass: options.hubCheck === "pass", parts: {}, checkedAt: new Date().toISOString() }));
  }
  if (options.prepOffer !== null) {
    await writeFile(path.join(deployEvidenceDir, "workers-prep.json"), JSON.stringify({ offer_slug: options.prepOffer }));
  }
  return { evidenceDir, deployEvidenceDir };
}

async function codedErrorOf(run: Promise<unknown>): Promise<CodedError> {
  try {
    await run;
  } catch (error: unknown) {
    if (error instanceof CodedError) return error;
    throw error;
  }
  throw new Error("expected a CodedError, the call succeeded");
}

async function codeOf(run: Promise<unknown>): Promise<string> {
  return (await codedErrorOf(run)).code;
}

const emptyReceipt = (collection: string): AddOfferReceipt => ({ offer_slug: SECOND_OFFER, collection, steps: [], captures_before: null, captures_after: null });

function hubInput(hub: OfferHub): Parameters<typeof runAddOfferSchema>[0] {
  return {
    project: hub.projectDir,
    workspace: hub.workspace,
    offerSlug: SECOND_OFFER,
    siteUrl: hub.origin,
    evidenceDir: hub.evidenceDir,
    deployEvidenceDir: hub.deployEvidenceDir,
    compositionMaps: hub.compositionMaps,
  };
}

function hubApi(hub: OfferHub): EmDashApi {
  return createEmDashApi({ siteUrl: hub.origin, token: hub.token });
}

/** Raw admin call, outside EmDashApi: the leaf has no delete, the tests clean up through the site's own admin API. */
async function adminFetch(hub: OfferHub, method: "GET" | "DELETE", route: string): Promise<JsonObject> {
  const res = await fetch(hub.origin + "/_emdash/api" + route, { method, headers: { Authorization: "Bearer " + hub.token, "X-EmDash-Request": "1" } });
  const body = (await res.json()) as JsonObject;
  if (!res.ok) throw new Error(method + " " + route + " " + String(res.status) + " " + JSON.stringify(body));
  return body;
}

interface HubRequest {
  method: string;
  path: string;
}

/** Runs `run` with global fetch wrapped, and returns its result with what reached the hub, in order. The real hub still answers every request. */
async function hubRequestsDuring<T>(hub: OfferHub, run: () => Promise<T>): Promise<{ result: T; requests: HubRequest[] }> {
  const realFetch = globalThis.fetch;
  const seen: HubRequest[] = [];
  globalThis.fetch = ((input: Parameters<typeof fetch>[0], init?: Parameters<typeof fetch>[1]): ReturnType<typeof fetch> => {
    const url = new URL(input instanceof Request ? input.url : String(input));
    if (url.origin === hub.origin) seen.push({ method: init?.method ?? "GET", path: url.pathname + url.search });
    return realFetch(input, init);
  }) as typeof fetch;
  try {
    return { result: await run(), requests: seen };
  } finally {
    globalThis.fetch = realFetch;
  }
}

const writesOf = (requests: readonly HubRequest[]): HubRequest[] => requests.filter((request) => request.method !== "GET" && !request.path.endsWith("/setup/admin"));

const sha1Of = (file: string): string => "sha1:" + createHash("sha1").update(readFileSync(file)).digest("hex");

// ---- pure ----

describe("planOfferSchema", () => {
  const plan: OfferSchemaPlan = planOfferSchema({
    offerSlug: "spring-sale",
    sections: [{ id: "custom/spring-sale.json:0", role: "body-prose" }],
    blockMap,
    labels: loadLabelCatalog("en"),
  });

  test("orders writes block types, then the collection, then fields", () => {
    const kinds = plan.writes.map((write) => write.kind);
    expect(kinds).toEqual(["block_type", "collection", "field", "field"]);
    expect(plan.collection).toBe("spring_sale");
  });

  test("hyphenated offer and role give the spring_sale_body_prose slug pair", () => {
    const blockType = plan.writes.find((write) => write.kind === "block_type");
    expect(blockType?.kind === "block_type" ? blockType.blockType.slug : null).toBe("spring_sale_body_prose");
    const blocks = plan.writes.find((write) => write.kind === "field" && write.field.slug === "blocks");
    expect(blocks?.kind === "field" ? blocks.field.validation?.allowedTypes : null).toEqual(["spring_sale_body_prose"]);
  });

  // seed-fits-emdash criterion 5: the offer collection add-offer creates
  // carries the same supports as every routed collection, so edit-in-place
  // works on offers of filled sites with no patch step. Main derives seo-only
  // supports for every routed collection and is red here.
  test("the planned offer collection carries seo revisions and drafts supports", () => {
    const write = plan.writes.find((entry) => entry.kind === "collection");
    expect(write?.kind === "collection" ? write.collection.supports : null).toEqual(["seo", "revisions", "drafts"]);
  });
});

describe("project block-map rows", () => {
  test("schema and routes modes read block-map.project.json from --composition-maps", async () => {
    const projectDir = await copyFixture("fixture", os.tmpdir());
    scratch.push(path.dirname(projectDir));
    const addOfferFixture = path.join(import.meta.dir, "fixtures", "add-offer");
    await cp(path.join(addOfferFixture, "src"), path.join(projectDir, "src"), { recursive: true });
    await cp(path.join(addOfferFixture, "public"), path.join(projectDir, "public"), { recursive: true });
    const compositionMaps = path.join(await scratchDir(), "composition-maps");
    await mkdir(path.join(compositionMaps, "custom"), { recursive: true });
    const offerComp = JSON.parse(
      readFileSync(path.join(addOfferFixture, "composition-maps", "custom", "autumn-promo.json"), "utf8"),
    ) as { sections: Array<Record<string, unknown>> };
    offerComp.sections.push({ order: 3, component: "comp-section-body", shape: "promo-banner", content_source: "story" });
    await writeFile(path.join(compositionMaps, "custom", "autumn-promo.json"), JSON.stringify(offerComp, null, 2));
    await writeFile(path.join(compositionMaps, "block-map.project.json"), JSON.stringify([
      {
        role: "promo-banner",
        blockType: "promo-banner",
        pageFields: null,
        fields: [{ name: "heading", type: "text", required: true }],
      },
    ]));
    const source = loadOfferSource({ projectDir, offerSlug: SECOND_OFFER, compositionMaps });
    const slugs = source.schemaPlan.writes.flatMap((write) =>
      write.kind === "block_type" ? [write.blockType.slug] : []);
    expect(slugs).toContain("autumn_promo_promo_banner");
    const entries = loadOfferRegistryEntries({ offerSlug: SECOND_OFFER, compositionMaps });
    expect(entries.get("autumn_promo_promo_banner")).toBe("comp-section-body");
  });
});

describe("refusals that send no request", () => {
  test("a non-string select option is refused before the first POST", async () => {
    const counter = startRequestCounter();
    try {
      const evidenceDir = await scratchDir();
      const badField = { slug: "kind", label: "Kind", type: "select", validation: { options: [1, "ok"] } } as unknown as SchemaField;
      const plan: OfferSchemaPlan = {
        collection: "spring_sale",
        writes: [{ kind: "field", collection: "spring_sale", field: badField }],
      };
      const api = createEmDashApi({ siteUrl: counter.url, token: "stub-token" });
      expect(await codeOf(applyOfferSchema(plan, api, emptyReceipt("spring_sale"), evidenceDir))).toBe("NON_STRING_OPTION");
      expect(counter.count()).toBe(0);
      expect(existsSync(receiptPath(evidenceDir))).toBe(false);
    } finally {
      counter.stop();
    }
  });

  test("an image over 20 MB fails before any upload request", async () => {
    const counter = startRequestCounter();
    try {
      const projectDir = await scratchDir();
      const evidenceDir = await scratchDir();
      await mkdir(path.join(projectDir, "public"), { recursive: true });
      await writeFile(path.join(projectDir, "public", "big.jpg"), Buffer.alloc(IMAGE_SIZE_BUDGET + 1));
      const api = createEmDashApi({ siteUrl: counter.url, token: "stub-token" });
      const media = [{ source: "public/big.jpg", bytes: IMAGE_SIZE_BUDGET + 1, sha1: "", alt: null, usages: ["test"] }];
      expect(await codeOf(uploadOfferMedia({ projectDir, media }, api, emptyReceipt("spring_sale"), evidenceDir))).toBe("IMAGE_TOO_LARGE");
      expect(counter.count()).toBe(0);
    } finally {
      counter.stop();
    }
  });
});

describe("runAddOfferCheck refusals", () => {
  const refusal = async (options: EvidenceOptions): Promise<{ code: string; requests: number; wrote: boolean }> => {
    const counter = startRequestCounter();
    try {
      const { evidenceDir, deployEvidenceDir } = await writeEvidence(await scratchDir(), options);
      const code = await codeOf(runAddOfferCheck({ workspace: "test-ws", offerSlug: SECOND_OFFER, siteUrl: counter.url, evidenceDir, deployEvidenceDir }));
      return { code, requests: counter.count(), wrote: existsSync(path.join(evidenceDir, "add-offer-check.json")) };
    } finally {
      counter.stop();
    }
  };

  test("HUB_CHECK_NOT_PASSED when hub-check.json is missing", async () => {
    expect(await refusal({ hubCheck: "missing", prepOffer: SECOND_OFFER, runtime: "emdash" })).toEqual({ code: "HUB_CHECK_NOT_PASSED", requests: 0, wrote: false });
  });

  test("HUB_CHECK_NOT_PASSED when hub-check.json has pass false", async () => {
    expect(await refusal({ hubCheck: "fail", prepOffer: SECOND_OFFER, runtime: "emdash" })).toEqual({ code: "HUB_CHECK_NOT_PASSED", requests: 0, wrote: false });
  });

  test("HUB_CHECK_NOT_PASSED when the join prep evidence names another offer", async () => {
    expect(await refusal({ hubCheck: "pass", prepOffer: "spring-sale", runtime: "emdash" })).toEqual({ code: "HUB_CHECK_NOT_PASSED", requests: 0, wrote: false });
  });

  test("RUNTIME_NOT_EMDASH when deploy.yaml worker.runtime is static", async () => {
    expect(await refusal({ hubCheck: "pass", prepOffer: SECOND_OFFER, runtime: "static" })).toEqual({ code: "RUNTIME_NOT_EMDASH", requests: 0, wrote: false });
  });

  test("HUB_CHECK_NOT_PASSED when the two files sit only in the evidence dir, not in the deploy dir", async () => {
    const counter = startRequestCounter();
    try {
      const { evidenceDir, deployEvidenceDir } = await writeEvidence(await scratchDir(), { hubCheck: "missing", prepOffer: null, runtime: "emdash" });
      await writeFile(path.join(evidenceDir, "hub-check.json"), JSON.stringify({ pass: true, parts: {}, checkedAt: new Date().toISOString() }));
      await writeFile(path.join(evidenceDir, "workers-prep.json"), JSON.stringify({ offer_slug: SECOND_OFFER }));
      expect(await codeOf(runAddOfferCheck({ workspace: "test-ws", offerSlug: SECOND_OFFER, siteUrl: counter.url, evidenceDir, deployEvidenceDir }))).toBe("HUB_CHECK_NOT_PASSED");
      expect(counter.count()).toBe(0);
      expect(existsSync(path.join(evidenceDir, "add-offer-check.json"))).toBe(false);
    } finally {
      counter.stop();
    }
  });
});

describe("cli", () => {
  const run = (args: string[]): { exitCode: number | null; out: string } => {
    const proc = Bun.spawnSync([process.execPath, ADD_OFFER_CLI, ...args], { stdout: "pipe", stderr: "pipe", env: { ...process.env } });
    return { exitCode: proc.exitCode, out: proc.stdout.toString() + proc.stderr.toString() };
  };
  const flags = ["--project", "p", "--workspace", "w", "--offer", SECOND_OFFER, "--site-url", "http://127.0.0.1:1", "--evidence-dir", "e"];
  const deployFlags = [...flags, "--deploy-evidence-dir", "d"];

  
  
  
  
});

// ---- port-0 mock EmDash receipt cases (cut-heavy-emdash data-loss replacements) ----
// Wrong outcome caught: a receipt recording ids the hub no longer holds must
// stop the run before anything is created (RECEIPT_DRIFT), and an entry
// already on the hub that the receipt does not record must stop the run
// before a second entry is created (ENTRY_ID_CONFLICT). Both failures write
// duplicated or wrong entries onto a live client hub. Input: a port-0 mock
// EmDash answering in milliseconds, no boot.

interface MockHubRequest {
  method: string;
  path: string;
}

function startMockEmDash(handler: (req: Request, url: URL) => Response): { url: string; stop: () => void; requests: MockHubRequest[] } {
  const requests: MockHubRequest[] = [];
  const server = Bun.serve({
    port: 0,
    async fetch(req: Request): Promise<Response> {
      const url = new URL(req.url);
      requests.push({ method: req.method, path: url.pathname + url.search });
      return handler(req, url);
    },
  });
  return { url: "http://127.0.0.1:" + String(server.port), stop: () => void server.stop(true), requests };
}

const mockEntry = (id: string, slug: string): Response => Response.json({ data: { item: { id, slug, status: "draft", data: {} }, _rev: "r1" } });

const noContentEmpty = (): Response => Response.json({ data: { items: [] } });

const mockManifestFor = (collection: string): Response => Response.json({ data: { collections: { [collection]: { label: "Autumn", group: "Offers", urlPattern: "/autumn-promo", fields: {} } } } });

describe("receipt data-loss guards on a port-0 mock EmDash", () => {
  const writesOfMock = (requests: readonly MockHubRequest[]): MockHubRequest[] => requests.filter((request) => request.method !== "GET");

  test("an entry the hub no longer returns stops verifyReceipt with RECEIPT_DRIFT and no write", async () => {
    const missing = Response.json({ error: { code: "NOT_FOUND", message: "gone" } }, { status: 404 });
    const hub = startMockEmDash((_req, url) => {
      if (url.pathname.includes("/content/autumn_promo/gone-entry")) return missing;
      return mockEntry("e1", "autumn-promo");
    });
    try {
      const evidenceDir = await scratchDir();
      const receipt: AddOfferReceipt = {
        ...emptyReceipt(AUTUMN_COLLECTION),
        steps: [{ name: "draft_entry", status: "done", ids: ["gone-entry"], at: new Date().toISOString() }],
      };
      await writeReceipt(evidenceDir, receipt);
      const code = await codeOf(verifyReceipt(createEmDashApi({ siteUrl: hub.url, token: "tok-mock" }), receipt));
      expect(code).toBe("RECEIPT_DRIFT");
      expect(writesOfMock(hub.requests)).toEqual([]);
    } finally {
      hub.stop();
    }
  });

  test("an entry already on the hub the receipt does not record stops createDraftEntry with ENTRY_ID_CONFLICT and no write", async () => {
    const hub = startMockEmDash((_req, url) => {
      if (url.pathname.includes("/content/autumn_promo") && url.pathname.includes("list")) return noContentEmpty();
      return Response.json({ data: { items: [{ id: "existing-id", slug: "autumn-promo" }] } });
    });
    try {
      const evidenceDir = await scratchDir();
      const receipt: AddOfferReceipt = { ...emptyReceipt(AUTUMN_COLLECTION) };
      const source = {
        schemaPlan: { collection: AUTUMN_COLLECTION } as OfferSchemaPlan,
        entry: { slug: "autumn-promo", data: {} },
        seo: null,
      };
      const code = await codeOf(createDraftEntry(source, createEmDashApi({ siteUrl: hub.url, token: "tok-mock" }), receipt, evidenceDir));
      expect(code).toBe("ENTRY_ID_CONFLICT");
      expect(writesOfMock(hub.requests)).toEqual([]);
    } finally {
      hub.stop();
    }
  });

  test("a media id the hub no longer returns stops verifyReceipt with RECEIPT_DRIFT before any write", async () => {
    const missing = Response.json({ error: { code: "NOT_FOUND", message: "gone" } }, { status: 404 });
    const hub = startMockEmDash((_req, url) => {
      if (url.pathname.includes("/media/")) return missing;
      if (url.pathname.includes("/schema/collections")) return Response.json({ data: { items: [{ slug: AUTUMN_COLLECTION }] } });
      if (url.pathname.endsWith("/manifest")) return mockManifestFor(AUTUMN_COLLECTION);
      return noContentEmpty();
    });
    try {
      const evidenceDir = await scratchDir();
      const receipt: AddOfferReceipt = {
        ...emptyReceipt(AUTUMN_COLLECTION),
        steps: [
          { name: "media", status: "done", ids: ["public/offers/hero.jpg=m/9"], at: new Date().toISOString() },
        ],
      };
      await writeReceipt(evidenceDir, receipt);
      const code = await codeOf(verifyReceipt(createEmDashApi({ siteUrl: hub.url, token: "tok-mock" }), receipt));
      expect(code).toBe("RECEIPT_DRIFT");
      expect(writesOfMock(hub.requests)).toEqual([]);
    } finally {
      hub.stop();
    }
  });
});

// ---- real EmDash ----

describe("setup not complete", () => {
  test("SETUP_NOT_COMPLETE on a real hub whose setup was never claimed", async () => {
    const hub = await startUnclaimedHub();
    try {
      const { evidenceDir, deployEvidenceDir } = await writeEvidence(await scratchDir(), { hubCheck: "pass", prepOffer: SECOND_OFFER, runtime: "emdash" });
      expect(await codeOf(runAddOfferCheck({ workspace: "test-ws", offerSlug: SECOND_OFFER, siteUrl: hub.origin, evidenceDir, deployEvidenceDir }))).toBe("SETUP_NOT_COMPLETE");
      expect(existsSync(path.join(evidenceDir, "add-offer-check.json"))).toBe(false);
    } finally {
      await hub.stop();
    }
  }, HOOK_TIMEOUT_MS);
});

describe("full run on a real hub", () => {
  let hub: OfferHub;
  let receipt: AddOfferReceipt;

  beforeAll(async () => {
    hub = await startOfferHub();
    process.env["EMDASH_TOKEN"] = hub.token;
    receipt = await runAddOfferSchema(hubInput(hub));
  }, HOOK_TIMEOUT_MS);

  afterAll(async () => {
    delete process.env["EMDASH_TOKEN"];
    await hub.stop();
  }, HOOK_TIMEOUT_MS);

  test("the check passes on the claimed hub and writes add-offer-check.json", async () => {
    const checkPath = await runAddOfferCheck(hubInput(hub));
    const check = JSON.parse(readFileSync(checkPath, "utf8")) as { pass: boolean; hub_check_path: string };
    expect(check.pass).toBe(true);
    expect(path.dirname(checkPath)).toBe(hub.evidenceDir);
    expect(check.hub_check_path).toBe(path.join(hub.deployEvidenceDir, "hub-check.json"));
  });

  test("the manifest lists the collection and every new block type", async () => {
    const manifest = await hubApi(hub).getManifest();
    const text = JSON.stringify(manifest);
    for (const slug of [AUTUMN_COLLECTION, "autumn_promo_body_prose", "autumn_promo_client_gallery"]) {
      expect(text).toContain(JSON.stringify(slug));
    }
    expect(stepOf(receipt, "manifest_check")?.status).toBe("done");
  });

  test("the created offer collection stores seo revisions and drafts supports on the hub", async () => {
    const body = await adminFetch(hub, "GET", "/schema/collections/" + encodeURIComponent(AUTUMN_COLLECTION));
    const item = body["data"] as { item: { supports?: string[] } };
    expect(item.item.supports).toEqual(["seo", "revisions", "drafts"]);
  });

  test("every receipt step is done and the entry is a draft with its id and rev", async () => {
    const names = receipt.steps.map((step) => step.name);
    for (const name of ["manifest", "block_types", "collection", "fields", "manifest_check", "media", "draft_entry", "entry_id"]) {
      expect(names).toContain(name);
    }
    expect(receipt.steps.every((step) => step.status === "done")).toBe(true);
    const entryId = stepOf(receipt, "entry_id")?.ids[0] as string;
    expect(typeof stepOf(receipt, "entry_id")?.rev).toBe("string");
    const entry = await hubApi(hub).getEntry(AUTUMN_COLLECTION, entryId);
    expect(entry.item.status).toBe("draft");
    expect(JSON.stringify(entry.item.data)).toContain("media_path");
  });

  test("the uploaded media contentHash equals sha1: plus the file sha1", async () => {
    const recorded = stepOf(receipt, "media")?.ids[0] as string;
    const [source, mediaId] = [recorded.slice(0, recorded.lastIndexOf("=")), recorded.slice(recorded.lastIndexOf("=") + 1)];
    const media = (await adminFetch(hub, "GET", "/media/" + mediaId)) as { data: { item: { contentHash: string } } };
    expect(media.data.item.contentHash).toBe(sha1Of(path.join(hub.projectDir, source)));
  });

  test("the first offer page is unchanged under compareSites and both captures are in the receipt", () => {
    const before = receipt.captures_before;
    const after = receipt.captures_after;
    if (before === null || after === null) throw new Error("receipt holds no captures");
    expect(Object.keys(before.routes)).toContain("/spring-sale");
    expect(Object.keys(before.routes)).toContain("/spring-sale/v/alt");
    expect(before.routes["/spring-sale"]?.htmlNormalized.length ?? 0).toBeGreaterThan(0);
    expect(compareSites(before, after, NO_ADDITIONS).pass).toBe(true);
  });

  test("a second run changes nothing: no second collection, entry or block type", async () => {
    const again = await runAddOfferSchema(hubInput(hub));
    expect(again.steps.map((step) => [step.name, step.ids])).toEqual(receipt.steps.map((step) => [step.name, step.ids]));
    const api = hubApi(hub);
    expect((await api.listCollections()).items.filter((item) => item.slug === AUTUMN_COLLECTION)).toHaveLength(1);
    expect(await api.listEntries(AUTUMN_COLLECTION)).toHaveLength(1);
  });
});

describe("resume", () => {
  test("stopping after draft_entry and resuming creates no second block type, collection or entry", async () => {
    const hub = await startOfferHub();
    process.env["EMDASH_TOKEN"] = hub.token;
    try {
      const api = hubApi(hub);
      const source = loadOfferSource({ projectDir: hub.projectDir, offerSlug: SECOND_OFFER, compositionMaps: hub.compositionMaps });
      let partial = await readReceipt(hub.evidenceDir, SECOND_OFFER, source.schemaPlan.collection);
      partial = await applyOfferSchema(source.schemaPlan, api, partial, hub.evidenceDir);
      partial = await uploadOfferMedia(source, api, partial, hub.evidenceDir);
      partial = await createDraftEntry(source, api, partial, hub.evidenceDir);
      const stoppedAt = stepOf(partial, "draft_entry");
      expect(stoppedAt?.status).toBe("done");

      const resumed = await runAddOfferSchema(hubInput(hub));
      expect(stepOf(resumed, "draft_entry")?.ids).toEqual(stoppedAt?.ids as string[]);
      expect(stepOf(resumed, "block_types")?.ids).toEqual(stepOf(partial, "block_types")?.ids as string[]);
      expect((await api.listCollections()).items.filter((item) => item.slug === AUTUMN_COLLECTION)).toHaveLength(1);
      expect(await api.listEntries(AUTUMN_COLLECTION)).toHaveLength(1);
      const blockTypes = (await adminFetch(hub, "GET", "/schema/block-types")) as { data: { items: { slug: string }[] } };
      expect(blockTypes.data.items.filter((item) => item.slug.startsWith(AUTUMN_COLLECTION + "_"))).toHaveLength(2);
    } finally {
      delete process.env["EMDASH_TOKEN"];
      await hub.stop();
    }
  }, HOOK_TIMEOUT_MS);

  test("an entry on the hub that the receipt does not record stops with ENTRY_ID_CONFLICT", async () => {
    const hub = await startOfferHub();
    try {
      const api = hubApi(hub);
      const source = loadOfferSource({ projectDir: hub.projectDir, offerSlug: SECOND_OFFER, compositionMaps: hub.compositionMaps });
      let receipt = await readReceipt(hub.evidenceDir, SECOND_OFFER, source.schemaPlan.collection);
      receipt = await applyOfferSchema(source.schemaPlan, api, receipt, hub.evidenceDir);
      await api.createEntry(AUTUMN_COLLECTION, { slug: source.entry.slug, data: { title: "made outside the receipt" } });
      expect(await codeOf(createDraftEntry(source, api, receipt, hub.evidenceDir))).toBe("ENTRY_ID_CONFLICT");
      expect(await api.listEntries(AUTUMN_COLLECTION)).toHaveLength(1);
    } finally {
      await hub.stop();
    }
  }, HOOK_TIMEOUT_MS);

  test("a receipt id the site no longer returns stops with RECEIPT_DRIFT and creates nothing", async () => {
    const hub = await startOfferHub();
    process.env["EMDASH_TOKEN"] = hub.token;
    try {
      const api = hubApi(hub);
      const done = await runAddOfferSchema(hubInput(hub));
      expect(stepOf(done, "collection")?.status).toBe("done");
      await adminFetch(hub, "DELETE", "/schema/collections/" + AUTUMN_COLLECTION + "?force=true");

      expect(await codeOf(runAddOfferSchema(hubInput(hub)))).toBe("RECEIPT_DRIFT");
      expect(await codeOf(verifyReceipt(api, done))).toBe("RECEIPT_DRIFT");
      expect((await api.listCollections()).items.map((item) => item.slug)).not.toContain(AUTUMN_COLLECTION);
    } finally {
      delete process.env["EMDASH_TOKEN"];
      await hub.stop();
    }
  }, HOOK_TIMEOUT_MS);
});

describe("resume from a stopped run", () => {
  let hub: OfferHub;
  let done: AddOfferReceipt;

  beforeAll(async () => {
    hub = await startOfferHub();
    process.env["EMDASH_TOKEN"] = hub.token;
    done = await runAddOfferSchema(hubInput(hub));
  }, HOOK_TIMEOUT_MS);

  afterAll(async () => {
    delete process.env["EMDASH_TOKEN"];
    await hub.stop();
  }, HOOK_TIMEOUT_MS);

  test("a receipt with draft_entry but no entry_id resumes to entry_id with no create request and no listing", async () => {
    const draft = stepOf(done, "draft_entry");
    if (draft === undefined) throw new Error("the finished receipt has no draft_entry");
    const crashed: AddOfferReceipt = { ...done, steps: done.steps.filter((step) => step.name !== "entry_id") };
    const source = loadOfferSource({ projectDir: hub.projectDir, offerSlug: SECOND_OFFER, compositionMaps: hub.compositionMaps });
    const { requests: direct } = await hubRequestsDuring(hub, async () => {
      const finished = await createDraftEntry(source, hubApi(hub), crashed, hub.evidenceDir);
      const entryId = stepOf(finished, "entry_id");
      expect([entryId?.status, entryId?.ids, entryId?.rev]).toEqual(["done", draft.ids, draft.rev]);
      expect(await createDraftEntry(source, hubApi(hub), finished, hub.evidenceDir)).toBe(finished);
    });
    expect(direct).toEqual([]);

    await writeReceipt(hub.evidenceDir, crashed);
    const { requests } = await hubRequestsDuring(hub, async () => {
      const resumed = await runAddOfferSchema(hubInput(hub));
      expect(stepOf(resumed, "entry_id")?.ids).toEqual(draft.ids);
      expect(stepOf(resumed, "entry_id")?.rev).toBe(draft.rev);
    });
    expect(requests.filter((request) => request.path.includes("/content/") && request.method === "POST")).toEqual([]);
    expect(writesOf(requests)).toEqual([]);
    expect(await hubApi(hub).listEntries(AUTUMN_COLLECTION)).toHaveLength(1);
  }, HOOK_TIMEOUT_MS);

  test("a recorded media id the site no longer returns stops with RECEIPT_DRIFT naming it, before any create request", async () => {
    const recorded = (stepOf(done, "media")?.ids ?? [])[0];
    if (recorded === undefined) throw new Error("the finished receipt has no media id");
    const mediaId = recorded.slice(recorded.lastIndexOf("=") + 1);
    await adminFetch(hub, "DELETE", "/media/" + mediaId);

    const { result: error, requests } = await hubRequestsDuring(hub, () => codedErrorOf(runAddOfferSchema(hubInput(hub))));
    expect(error.code).toBe("RECEIPT_DRIFT");
    expect(error.message).toContain(mediaId);
    expect(writesOf(requests)).toEqual([]);
  }, HOOK_TIMEOUT_MS);
});
