/**
 * add-offer tests. Pure, fixture-copy and request-counting cases run without
 * EmDash; the receipt data-loss guards run against a port-0 mock EmDash. The
 * hub-booting describes of this file were deleted in cut-heavy-emdash
 * (build/boot/browser cut). The one stub is a Bun.serve that counts
 * requests, to prove a refusal sent none.
 */
import { afterEach, describe, expect, test } from "bun:test";
import { detachRm } from "./helpers/dev-boot";
import { existsSync, readFileSync } from "node:fs";
import { cp, mkdir, mkdtemp, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { dump as dumpYaml } from "js-yaml";
import {
  applyOfferSchema,
  createDraftEntry,
  loadOfferRegistryEntries,
  loadOfferSource,
  planOfferSchema,
  receiptPath,
  runAddOfferCheck,
  uploadOfferMedia,
  verifyReceipt,
  writeOfferEntryId,
  writeReceipt,
  type AddOfferReceipt,
  type OfferSchemaPlan,
} from "../scripts/add-offer";
import type { BlockMapRow, SchemaField } from "../scripts/lib/block-mapping";
import { IMAGE_SIZE_BUDGET } from "../scripts/lib/compare";
import { createEmDashApi } from "../scripts/lib/emdash-api";
import { loadLabelCatalog } from "../scripts/lib/labels";
import { CodedError } from "../scripts/lib/offer-content";
import { copyFixture } from "./helpers/index";

const SECOND_OFFER = "autumn-promo";

const KIT_BLOCK_MAP = path.join(import.meta.dir, "..", "..", "dev-build-astro", "kit", "emdash", "block-map.json");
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

test("writeOfferEntryId refuses a conflicting receipt ID without changing the existing entry-ID file", async () => {
  const project: string = await scratchDir();
  const directory: string = path.join(project, "src", "emdash");
  const file: string = path.join(directory, "entry-ids.json");
  const before: string = '{"offers":{"autumn_promo":"existing-id","spring_sale":"first-offer-id"}}\n';
  await mkdir(directory, { recursive: true });
  await writeFile(file, before);
  const receipt: AddOfferReceipt = {
    ...emptyReceipt(AUTUMN_COLLECTION),
    steps: [{ name: "entry_id", status: "done", ids: ["different-id"], at: new Date().toISOString() }],
  };
  expect(await codeOf(writeOfferEntryId(project, SECOND_OFFER, receipt))).toBe("ENTRY_ID_CONFLICT");
  expect(readFileSync(file, "utf8")).toBe(before);
});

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

