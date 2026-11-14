/**
 * add-offer routes and publish tests. Everything here runs against a real local
 * EmDash from test/helpers/offer-hub.ts (wrapped by offer-hub-publish.ts) and a
 * real headless Chromium. Nothing is recorded or replayed. The hub is shared by
 * the tests in this file and they run in file order: each block starts from the
 * state the block before it left.
 */
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { toSchemaSlug } from "../../dev-build-astro/kit/emdash/schema-slug";
import { serveDistDir } from "../../dev-cf-workers-deploy/scripts/libraries/unchanged-output";
import {
  cliMain,
  isDone,
  previewCompare,
  readReceipt,
  receiptPath,
  runAddOfferPublish,
  runAddOfferRoutes,
  runAddOfferSchema,
  servedChecks,
  stepOf,
  writeOfferEntryId,
  type AddOfferReceipt,
} from "../scripts/add-offer";
import { createEmDashApi, type EmDashApi } from "../scripts/lib/emdash-api";
import { CodedError } from "../scripts/lib/offer-content";
import { SECOND_OFFER } from "./helpers/offer-hub";
import { git, hubLog, recaptureBefore, startPublishHub, waitForRestart, type PublishHub } from "./helpers/offer-hub-publish";

const HOOK_TIMEOUT_MS = 900000;
const COLLECTION = toSchemaSlug(SECOND_OFFER);
const FIRST_COLLECTION = "spring_sale";
const OFFER_ROUTES = ["/" + SECOND_OFFER, "/" + SECOND_OFFER + "/v/early", "/" + SECOND_OFFER + "/v/late"];
const ENTRY_IDS = path.join("src", "emdash", "entry-ids.json");
const RUNNING_VARIANT_ROUTE = "/spring-sale/v/alt";
const RUNNING_VARIANT_FILE = path.join("src", "offers", "spring-sale", "variants.ts");
const OFFER_DATA = path.join(import.meta.dir, "fixtures", "add-offer", "src", "offers", SECOND_OFFER, "data", "pages", SECOND_OFFER + ".json");

let publishHub: PublishHub;
let api: EmDashApi;
const scratch: string[] = [];

const hubPath = (...parts: string[]): string => path.join(publishHub.hub.projectDir, ...parts);
const readText = (file: string): string => readFileSync(file, "utf8");

const routesInput = (): Parameters<typeof runAddOfferRoutes>[0] => ({
  compositionMaps: publishHub.hub.compositionMaps,
  project: publishHub.hub.projectDir,
  workspace: publishHub.hub.workspace,
  offerSlug: SECOND_OFFER,
  siteUrl: publishHub.hub.origin,
  evidenceDir: publishHub.hub.evidenceDir,
  deployEvidenceDir: publishHub.hub.deployEvidenceDir,
});

async function scratchDir(): Promise<string> {
  const dir = await mkdtemp(path.join(os.tmpdir(), "add-offer-publish-"));
  scratch.push(dir);
  return dir;
}

async function codeOf(run: Promise<unknown>): Promise<string> {
  try {
    await run;
  } catch (error: unknown) {
    if (error instanceof CodedError) return error.code;
    throw error;
  }
  throw new Error("expected a CodedError, the call succeeded");
}

function useToken(token: string): EmDashApi {
  process.env["EMDASH_TOKEN"] = token;
  api = createEmDashApi({ siteUrl: publishHub.hub.origin, token });
  return api;
}

const gitCount = (): number => Number(git(publishHub.hub.projectDir, "rev-list", "--count", "HEAD"));

function filesUnder(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => (entry.isDirectory() ? filesUnder(path.join(dir, entry.name)) : [path.join(dir, entry.name)]));
}

beforeAll(async () => {
  publishHub = await startPublishHub();
  useToken(publishHub.hub.token);
  await runAddOfferSchema({ ...routesInput(), compositionMaps: publishHub.hub.compositionMaps });
}, HOOK_TIMEOUT_MS);

afterAll(async () => {
  delete process.env["EMDASH_TOKEN"];
  while (scratch.length > 0) await rm(scratch.pop() as string, { recursive: true, force: true });
  await publishHub.stop();
}, HOOK_TIMEOUT_MS);

// ---- named errors before any hub write ----

describe("modes refuse a receipt that is not ready", () => {
  const emptyEvidence = async (): Promise<string> => scratchDir();

  test("routes without draft_entry and entry_id done is STEP_NOT_DONE", async () => {
    const evidenceDir = await emptyEvidence();
    expect(await codeOf(runAddOfferRoutes({ ...routesInput(), evidenceDir }))).toBe("STEP_NOT_DONE");
    expect(existsSync(receiptPath(evidenceDir))).toBe(false);
  });

  test("publish without route_commit done is STEP_NOT_DONE", async () => {
    const evidenceDir = await emptyEvidence();
    expect(await codeOf(runAddOfferPublish({ ...routesInput(), evidenceDir, approvedDist: publishHub.approvedDist }))).toBe("STEP_NOT_DONE");
    expect(existsSync(receiptPath(evidenceDir))).toBe(false);
  });

  test("the publish mode needs --approved-dist", async () => {
    const flags = ["--project", "p", "--workspace", "w", "--offer", SECOND_OFFER, "--site-url", "http://127.0.0.1:1", "--evidence-dir", "e"];
    expect(await codeOf(cliMain(["publish", ...flags]))).toBe("USAGE");
  });
});

// ---- entry id ----

describe("entry id", () => {
  test("writeOfferEntryId records offers[<collection>] and keeps the first offer's id byte for byte", async () => {
    const receipt = await readReceipt(publishHub.hub.evidenceDir, SECOND_OFFER, COLLECTION);
    const before = readText(hubPath(ENTRY_IDS));
    const firstOfferId = (JSON.parse(before) as { offers: Record<string, string> }).offers[FIRST_COLLECTION] as string;
    await writeOfferEntryId(publishHub.hub.projectDir, SECOND_OFFER, receipt);
    const after = readText(hubPath(ENTRY_IDS));
    const parsed = JSON.parse(after) as { offers: Record<string, string> };
    expect(parsed.offers[COLLECTION]).toBe(stepOf(receipt, "entry_id")?.ids[0] as string);
    expect(after).toContain('"' + FIRST_COLLECTION + '": ' + JSON.stringify(firstOfferId));
    expect(parsed.offers[FIRST_COLLECTION]).toBe(firstOfferId);
  });

  test("a second write after a stop writes the same id and no second entry", async () => {
    const receipt = await readReceipt(publishHub.hub.evidenceDir, SECOND_OFFER, COLLECTION);
    const entryId = stepOf(receipt, "entry_id")?.ids[0] as string;
    const before = readText(hubPath(ENTRY_IDS));
    await writeOfferEntryId(publishHub.hub.projectDir, SECOND_OFFER, receipt);
    const after = readText(hubPath(ENTRY_IDS));
    expect(after).toBe(before);
    expect(after.split(entryId).length - 1).toBe(1);
  });

  test("a changed id is ENTRY_ID_CONFLICT and writes nothing", async () => {
    const receipt = await readReceipt(publishHub.hub.evidenceDir, SECOND_OFFER, COLLECTION);
    const changed: AddOfferReceipt = {
      ...receipt,
      steps: receipt.steps.map((step) => (step.name === "entry_id" ? { ...step, ids: ["01CHANGEDID0000000000000000"] } : step)),
    };
    const before = readText(hubPath(ENTRY_IDS));
    expect(await codeOf(writeOfferEntryId(publishHub.hub.projectDir, SECOND_OFFER, changed))).toBe("ENTRY_ID_CONFLICT");
    expect(readText(hubPath(ENTRY_IDS))).toBe(before);
  });
});

// ---- routes ----

describe("routes", () => {
  let baseSha: string;
  let routeCommit: string;

  test("the run resumes after the entry-id write and makes one commit of exactly the route files", async () => {
    baseSha = git(publishHub.hub.projectDir, "rev-parse", "HEAD");
    const commitsBefore = gitCount();
    const receipt = await runAddOfferRoutes(routesInput());
    useToken(await waitForRestart(publishHub.hub.origin));
    await recaptureBefore(publishHub.hub, SECOND_OFFER, COLLECTION);
    routeCommit = stepOf(receipt, "route_commit")?.ids[0] as string;
    expect(gitCount()).toBe(commitsBefore + 1);
    expect(git(publishHub.hub.projectDir, "rev-parse", "HEAD")).toBe(routeCommit);
    const changed = git(publishHub.hub.projectDir, "show", "--name-status", "--format=", "HEAD").split("\n").sort();
    expect(changed).toEqual(
      [
        "M\tastro.config.mjs",
        "M\t" + ENTRY_IDS,
        "D\tsrc/pages/" + SECOND_OFFER + ".astro",
        "M\tsrc/emdash/block-registry.ts",
        "M\tsrc/emdash/route-collections.json",
        "M\tsrc/pages/" + SECOND_OFFER + "/v/[variant].astro",
        "A\tsrc/pages/" + SECOND_OFFER + "/index.astro",
      ].sort(),
    );
    const ids = JSON.parse(readText(hubPath(ENTRY_IDS))) as { offers: Record<string, string> };
    expect(ids.offers[COLLECTION]).toBe(stepOf(receipt, "entry_id")?.ids[0] as string);
    expect(readText(hubPath(ENTRY_IDS)).split(ids.offers[COLLECTION] as string).length - 1).toBe(1);
  }, HOOK_TIMEOUT_MS);

  test("a resumed run with the commit done makes no second commit", async () => {
    const commitsBefore = gitCount();
    const receipt = await runAddOfferRoutes(routesInput());
    expect(gitCount()).toBe(commitsBefore);
    expect(stepOf(receipt, "route_commit")?.ids).toEqual([routeCommit]);
    expect(git(publishHub.hub.projectDir, "status", "--porcelain", "--", "src", "astro.config.mjs")).toBe("");
    expect(baseSha).not.toBe(routeCommit);
  }, HOOK_TIMEOUT_MS);

  test("the route files come from the kit templates with the entry id read from entry-ids.json", () => {
    const route = readText(hubPath("src", "pages", SECOND_OFFER, "index.astro"));
    expect(route).toContain('toSchemaSlug("' + SECOND_OFFER + '")');
    expect(route).toContain("entryIds.offers as Record<string, string>");
    expect(route).toContain('from "../../emdash/entry-ids.json"');
    expect(route).not.toContain("[OFFER_SLUG]");
    const variant = readText(hubPath("src", "pages", SECOND_OFFER, "v", "[variant].astro"));
    expect(variant).toContain('toSchemaSlug("' + SECOND_OFFER + '")');
    expect(variant).toContain('from "../../../offers/' + SECOND_OFFER + '/variants"');
    expect(variant).not.toContain("[OFFER_SLUG]");
  });

  test("the two routeRules lines are in astro.config.mjs once", () => {
    const config = readText(hubPath("astro.config.mjs"));
    for (const line of ["'/" + SECOND_OFFER + "': { maxAge: 300, swr: 86400 }", "'/" + SECOND_OFFER + "/v/[variant]': { maxAge: 300, swr: 86400 }"]) {
      expect(config.split(line).length - 1).toBe(1);
    }
  });

  test("no file under src/components or src/layouts calls Astro.cache.set", () => {
    const offenders = ["components", "layouts"]
      .flatMap((folder) => filesUnder(hubPath("src", folder)))
      .filter((file) => readText(file).includes("Astro.cache.set"));
    expect(offenders).toEqual([]);
  });
});

// ---- rendered offer ----

describe("rendered offer", () => {
  test("the new offer renders its sections with every block type registered", async () => {
    const entryId = stepOf(await readReceipt(publishHub.hub.evidenceDir, SECOND_OFFER, COLLECTION), "entry_id")?.ids[0] as string;
    const url = new URL((await api.previewUrl(COLLECTION, entryId)).url, publishHub.hub.origin);
    const page = await fetch(new URL("/" + SECOND_OFFER, publishHub.hub.origin) + "?_preview=" + (url.searchParams.get("_preview") as string));
    const html = await page.text();
    expect(page.status).toBe(200);
    expect(html).toContain("Autumn details");
    expect(html).toContain("Autumn promo gallery item.");
    expect(hubLog(publishHub.hub.projectDir)).not.toContain("no component registered for block type");
  }, HOOK_TIMEOUT_MS);

  test("the draft entry carries the offer's meta title and description as its SEO and the approved page carries the same description", async () => {
    const { title, description } = (JSON.parse(readText(OFFER_DATA)) as { meta: { title: string; description: string } }).meta;
    const entryId = stepOf(await readReceipt(publishHub.hub.evidenceDir, SECOND_OFFER, COLLECTION), "entry_id")?.ids[0] as string;
    const seo = ((await api.getEntry(COLLECTION, entryId)).item as unknown as { seo: { title: string; description: string } }).seo;
    expect({ title: seo.title, description: seo.description }).toEqual({ title, description });
    const approved = readText(path.join(publishHub.approvedDist, SECOND_OFFER, "index.html"));
    expect(approved).toMatch(new RegExp('<meta name="?description"? content="?' + description));
  }, HOOK_TIMEOUT_MS);

  test("the route commit holds the offer's registry entries and keeps the first offer's", () => {
    const registry = readText(hubPath("src", "emdash", "block-registry.ts"));
    expect(registry).toContain("  autumn_promo_body_prose: CompSectionBody,");
    expect(registry).toContain("  autumn_promo_client_gallery: CompSectionGallery,");
    expect(registry).toContain("  spring_sale_body_prose: CompSectionBody,");
    expect(registry.split("autumn_promo_body_prose:").length - 1).toBe(1);
    expect(git(publishHub.hub.projectDir, "show", "--name-only", "--format=", "HEAD")).toContain("src/emdash/block-registry.ts");
  });
});

// ---- preview compare ----

describe("preview compare", () => {
  let hubApi: EmDashApi;
  let entryId: string;

  beforeAll(async () => {
    hubApi = api;
    const receipt = await readReceipt(publishHub.hub.evidenceDir, SECOND_OFFER, COLLECTION);
    entryId = stepOf(receipt, "entry_id")?.ids[0] as string;
  }, HOOK_TIMEOUT_MS);

  const compareWith = async (dist: string, evidenceDir: string): Promise<ReturnType<typeof previewCompare>> => {
    const approved = await serveDistDir(dist);
    try {
      return await previewCompare({
        api: hubApi,
        collection: COLLECTION,
        entryId,
        siteUrl: publishHub.hub.origin,
        routes: OFFER_ROUTES,
        approvedBaseUrl: approved.url,
        evidenceDir,
      });
    } finally {
      approved.close();
    }
  };

  test("a changed block throws PREVIEW_MISMATCH, keeps both captures and the trace and publishes nothing", async () => {
    const evidenceDir = await scratchDir();
    const changedDist = await publishHub.makeChangedDist();
    expect(await codeOf(compareWith(changedDist, evidenceDir))).toBe("PREVIEW_MISMATCH");
    const kept = readdirSync(path.join(evidenceDir, "preview-compare")).sort();
    expect(kept).toContain(SECOND_OFFER + ".emdash.json");
    expect(kept).toContain(SECOND_OFFER + ".approved.json");
    expect(kept).toContain("trace.zip");
    expect(statSync(path.join(evidenceDir, "preview-compare", "trace.zip")).size).toBeGreaterThan(0);
    expect(existsSync(path.join(evidenceDir, "preview-compare.json"))).toBe(false);
    expect((await hubApi.getEntry(COLLECTION, entryId)).item.status).toBe("draft");
  }, HOOK_TIMEOUT_MS);

  test("publish stops before publishing when the approved side has a changed block", async () => {
    const changedDist = await publishHub.makeChangedDist();
    const evidenceDir = publishHub.hub.evidenceDir;
    expect(await codeOf(runAddOfferPublish({ ...routesInput(), approvedDist: changedDist }))).toBe("PREVIEW_MISMATCH");
    const receipt = await readReceipt(evidenceDir, SECOND_OFFER, COLLECTION);
    expect(isDone(receipt, "preview_compare")).toBe(false);
    expect(isDone(receipt, "publish")).toBe(false);
    expect((await hubApi.getEntry(COLLECTION, entryId)).item.status).toBe("draft");
    expect(existsSync(path.join(evidenceDir, "preview-compare", "trace.zip"))).toBe(true);
  }, HOOK_TIMEOUT_MS);

  test("matching blocks pass, every response is private, no-store and the evidence redacts the _preview value", async () => {
    const evidenceDir = await scratchDir();
    const evidence = await compareWith(publishHub.approvedDist, evidenceDir);
    expect(evidence.ok).toBe(true);
    expect(evidence.routes).toEqual(OFFER_ROUTES);
    expect(evidence.captures.length).toBe(OFFER_ROUTES.length);
    const written = JSON.parse(readText(path.join(evidenceDir, "preview-compare.json"))) as { preview: string; ok: boolean };
    expect(written.ok).toBe(true);
    expect(written.preview.length).toBe(6);
    const previewValue = new URL((await hubApi.previewUrl(COLLECTION, entryId)).url, publishHub.hub.origin).searchParams.get("_preview") as string;
    for (const file of filesUnder(path.join(evidenceDir, "preview-compare")).filter((name) => name.endsWith(".emdash.json"))) {
      expect(readText(file)).not.toContain(previewValue);
    }
  }, HOOK_TIMEOUT_MS);
});

// ---- publish and served checks ----

describe("publish and served checks", () => {
  let receipt: AddOfferReceipt;
  let rev: string;

  test("publish runs preview compare, publish and served checks in that order", async () => {
    receipt = await runAddOfferPublish({ ...routesInput(), approvedDist: publishHub.approvedDist });
    const order = receipt.steps.map((step) => step.name);
    expect(order.indexOf("preview_compare")).toBeLessThan(order.indexOf("publish"));
    expect(order.indexOf("publish")).toBeLessThan(order.indexOf("served_checks"));
    for (const name of ["route_commit", "preview_compare", "publish", "served_checks"]) expect(isDone(receipt, name)).toBe(true);
  }, HOOK_TIMEOUT_MS);

  test("publish records entry id, _rev and updated_at and never published_at", async () => {
    const entryId = stepOf(receipt, "entry_id")?.ids[0] as string;
    const evidence = JSON.parse(readText(path.join(publishHub.hub.evidenceDir, "publish.json"))) as Record<string, string>;
    const entry = await api.getEntry(COLLECTION, entryId);
    rev = entry._rev;
    expect(Object.keys(evidence).sort()).toEqual(["collection", "entry_id", "rev", "updated_at"]);
    expect(evidence["entry_id"]).toBe(entryId);
    expect(evidence["rev"]).toBe(stepOf(receipt, "publish")?.rev as string);
    expect(evidence["updated_at"]).toBe((entry.item as unknown as { updatedAt: string }).updatedAt);
    expect(entry.item.status).toBe("published");
    expect(readText(path.join(publishHub.hub.evidenceDir, "publish.json"))).not.toContain("published_at");
  }, HOOK_TIMEOUT_MS);

  test("served checks pass for the new offer and the running offer", () => {
    const served = JSON.parse(readText(path.join(publishHub.hub.evidenceDir, "served-checks.json"))) as {
      ok: boolean;
      offer_routes: { route: string; status: number; issues: string[] }[];
      running_routes: { route: string; status: number }[];
      diffs: unknown[];
    };
    expect(served.ok).toBe(true);
    expect(served.offer_routes.map((offer) => [offer.route, offer.status, offer.issues])).toEqual(OFFER_ROUTES.map((route) => [route, 200, []]));
    expect(served.running_routes.map((running) => running.route)).toContain("/spring-sale");
    expect(served.running_routes.map((running) => running.route)).toContain(RUNNING_VARIANT_ROUTE);
    expect(served.running_routes.every((running) => running.status === 200)).toBe(true);
    expect(served.diffs).toEqual([]);
    expect(receipt.captures_after).not.toBeNull();
  });

  test("a resume after publish done does not publish again", async () => {
    const entryId = stepOf(receipt, "entry_id")?.ids[0] as string;
    const resumed = await runAddOfferPublish({ ...routesInput(), approvedDist: publishHub.approvedDist });
    const entry = await api.getEntry(COLLECTION, entryId);
    expect(entry._rev).toBe(rev);
    expect(stepOf(resumed, "publish")).toEqual(stepOf(receipt, "publish"));
  }, HOOK_TIMEOUT_MS);

  test("a done publish step with an entry that is not published is RECEIPT_DRIFT", async () => {
    const entryId = stepOf(receipt, "entry_id")?.ids[0] as string;
    await api.unpublish(COLLECTION, entryId);
    try {
      expect(await codeOf(runAddOfferPublish({ ...routesInput(), approvedDist: publishHub.approvedDist }))).toBe("RECEIPT_DRIFT");
    } finally {
      await api.publish(COLLECTION, entryId, (await api.getEntry(COLLECTION, entryId))._rev);
    }
  }, HOOK_TIMEOUT_MS);
});

// ---- running offer variants ----

describe("served checks on a running offer's variant", () => {
  test("a change only on the running variant's page fails with SERVED_CHECK_FAILED naming that route and not the main route", async () => {
    const receipt = await readReceipt(publishHub.hub.evidenceDir, SECOND_OFFER, COLLECTION);
    const before = receipt.captures_before;
    if (before === null) throw new Error("the receipt holds no captures_before");
    expect(Object.keys(before.routes)).toContain(RUNNING_VARIANT_ROUTE);

    const variantsFile = hubPath(RUNNING_VARIANT_FILE);
    const original = readText(variantsFile);
    const changedHeading = "Spring Sale heading changed after the before capture";
    await Bun.write(variantsFile, original.replace("Spring Sale alternate headline", changedHeading));
    const approved = await serveDistDir(publishHub.approvedDist);
    try {
      const deadline = Date.now() + 60000;
      while (!(await (await fetch(new URL(RUNNING_VARIANT_ROUTE, publishHub.hub.origin))).text()).includes(changedHeading)) {
        if (Date.now() > deadline) throw new Error(RUNNING_VARIANT_ROUTE + " never showed the changed heading");
        await Bun.sleep(250);
      }
      const evidenceDir = await scratchDir();
      let message = "";
      try {
        await servedChecks({ siteUrl: publishHub.hub.origin, collection: COLLECTION, routes: OFFER_ROUTES, approvedBaseUrl: approved.url, before }, evidenceDir);
      } catch (error: unknown) {
        if (!(error instanceof CodedError) || error.code !== "SERVED_CHECK_FAILED") throw error;
        message = error.message;
      }
      expect(message).toContain(RUNNING_VARIANT_ROUTE);
      expect(message).not.toContain("/spring-sale ");
    } finally {
      approved.close();
      await Bun.write(variantsFile, original);
    }
  }, HOOK_TIMEOUT_MS);
});
