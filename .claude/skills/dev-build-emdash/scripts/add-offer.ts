#!/usr/bin/env bun
/**
 * add-offer.ts -- add one offer to a launched EmDash hub through its REST API.
 *
 * Usage:
 *   bun add-offer.ts <check|schema|routes|publish> --project <path> --workspace <name>
 *     --offer <slug> --site-url <url> --evidence-dir <dir>
 *     [--deploy-evidence-dir <dir>] [--composition-maps <dir>] [--approved-dist <dir>]
 *
 * check   refuses unless the hub is ready: hub-check.json passed, the join prep
 *         evidence (when present) names this offer, deploy.yaml worker.runtime is
 *         emdash and setup is complete. Both files are read from
 *         --deploy-evidence-dir, required: the folder the join prep wrote them to
 *         (the dirname of the deployment-prep handoff log_path). Writes
 *         add-offer-check.json to --evidence-dir.
 * schema  takes --deploy-evidence-dir too, runs check, then block types,
 *         collection and fields, manifest check, media and the draft entry as one
 *         resumable run. --composition-maps is required: the offer's sections come
 *         from custom/<offer>.json.
 * routes  needs draft_entry and entry_id done. --composition-maps is required: the
 *         offer's sections name the block renderers. Writes the entry id, the
 *         offer's block registry entries and route files, deletes its static page
 *         files, adds the routeRules and makes one commit of exactly those files.
 * publish needs route_commit done. Runs preview compare, publish and served checks
 *         in that order. --approved-dist is the static build holding the offer's
 *         approved routes, required.
 *
 * Every step is recorded in <evidence-dir>/add-offer-receipt.json. A done step
 * never runs again. On resume each recorded id is read back from the hub first:
 * a missing id stops the run with RECEIPT_DRIFT and creates nothing. The token
 * comes from EMDASH_TOKEN and is never printed.
 */

import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { load as loadYaml } from "js-yaml";
import { readJsonFile, writeAtomic, writeJsonAtomic } from "../../_shared/libraries/atomic-write";
import { resolveSecret } from "../../_shared/libraries/secret-env";
import { toSchemaSlug } from "../../dev-build-astro/kit/emdash/schema-slug";
import type { RouteCollectionsRecord } from "../../dev-build-astro/kit/emdash/sitemap-builder";
import { checkSelectOptions, readRegistryKeys } from "../../dev-build-astro/scripts/verify-emdash-seed";
import type { ProjectDeployConfig } from "../../dev-cf-workers-deploy/scripts/libraries/contracts";
import type { JoinPrepEvidence } from "../../dev-cf-workers-deploy/scripts/deploy-core";
import { HUB_CHECK_FILE_NAME, type HubCheckResult } from "../../dev-cf-workers-deploy/scripts/libraries/hub-check";
import { PREP_EVIDENCE_NAME } from "../../dev-cf-workers-deploy/scripts/libraries/paths";
import { commitExactFiles } from "../../dev-cf-workers-deploy/scripts/libraries/repo-provision";
import {
  compareSites,
  serveDistDir,
  type DeclaredAdditions,
  type GateDiff,
  type SiteCapture,
} from "../../dev-cf-workers-deploy/scripts/libraries/unchanged-output";
import { loadMergedBlockMap, type BlockMapRow, type BlockTypePlan, type CollectionSchemaPlan, type SchemaField, type SectionSpec } from "./lib/block-mapping";
import { capturePage, comparePages, IMAGE_SIZE_BUDGET, type CapturedPage, type CompareIssue } from "./lib/compare";
import {
  createEmDashApi,
  EmDashApiError,
  type CreateCollectionInput,
  type EmDashApi,
  type EntryItem,
  type JsonObject,
  type JsonValue,
} from "./lib/emdash-api";
import { extractHtmlLang, loadLabelCatalog, resolveLabel, type LabelCatalog } from "./lib/labels";
import {
  buildOfferEntry,
  CodedError,
  offerMediaPlan,
  planOfferCollection,
  sectionRole,
  type Boundary,
  type BuiltEntry,
  type ContentContext,
  type CustomComposition,
  type MediaImage,
} from "./lib/offer-content";
import { offerRouteWrites } from "./lib/offer-routes";
import { captureRoutes } from "./lib/site-capture";
import { addRegistryEntries, assertComponentFiles, offerRegistryEntries } from "./lib/offer-registry";
import { fileURLToPath } from "node:url";

const SKILLS_DIR = path.resolve(path.dirname(fileURLToPath(new URL(import.meta.url))), "..", "..");
const KIT_EMDASH = path.join(SKILLS_DIR, "dev-build-astro", "kit", "emdash");
const METADATA_BOUNDARY_PATH = path.join(SKILLS_DIR, "_shared", "constants", "metadata-boundary.json");
const API_PREFIX = "/_emdash/api";
const RECEIPT_FILE_NAME = "add-offer-receipt.json";
const CHECK_FILE_NAME = "add-offer-check.json";
const TOKEN_ENV = "EMDASH_TOKEN";
const NO_ADDITIONS: DeclaredAdditions = { routes: [], folders: [], sitemapUrls: [], formEntries: [] };

export interface AddOfferInput {
  project: string;
  workspace: string;
  offerSlug: string;
  siteUrl: string;
  evidenceDir: string;
}

export interface AddOfferCheckInput extends Omit<AddOfferInput, "project"> {
  /** Folder the join prep wrote hub-check.json and workers-prep.json to. */
  deployEvidenceDir: string;
}

export interface AddOfferSchemaInput extends AddOfferInput, AddOfferCheckInput {
  compositionMaps: string;
}

// ---- check ----

const checkSchema = {
  type: "object",
  required: ["pass", "offer_slug", "hub_check_path", "deploy_path", "setup", "checked_at"],
  properties: {
    pass: { const: true },
    offer_slug: { type: "string" },
    hub_check_path: { type: "string" },
    deploy_path: { type: "string" },
    setup: { type: "string" },
    checked_at: { type: "string" },
  },
  additionalProperties: false,
} as const;

/** .spec/workspaces/<workspace>/infrastructure/deploy.yaml, with .spec found from the evidence dir. */
export function deployConfigPath(evidenceDir: string, workspace: string): string {
  const workspacesDir = path.resolve(evidenceDir, "..", "..", "..", "..");
  return path.join(workspacesDir, workspace, "infrastructure", "deploy.yaml");
}

async function assertHubSetupClaimed(siteUrl: string): Promise<void> {
  const route = API_PREFIX + "/setup/admin";
  const res = await fetch(siteUrl.replace(/\/+$/, "") + route, { method: "POST", headers: { "X-EmDash-Request": "1" } });
  const body = await res.text();
  if (res.status !== 400 || !body.includes("SETUP_COMPLETE")) {
    throw new CodedError("SETUP_NOT_COMPLETE", "POST " + route + " answered " + String(res.status) + " " + body.slice(0, 200) + ", expected 400 SETUP_COMPLETE");
  }
}

export async function runAddOfferCheck(input: AddOfferCheckInput): Promise<string> {
  const hubCheckPath = path.join(input.deployEvidenceDir, HUB_CHECK_FILE_NAME);
  if (!existsSync(hubCheckPath)) throw new CodedError("HUB_CHECK_NOT_PASSED", hubCheckPath + " is missing");
  const hubCheck = await readJsonFile<HubCheckResult>(hubCheckPath);
  if (!hubCheck.pass) throw new CodedError("HUB_CHECK_NOT_PASSED", hubCheckPath + " has pass false");
  const prepPath = path.join(input.deployEvidenceDir, PREP_EVIDENCE_NAME);
  if (existsSync(prepPath)) {
    const prep = await readJsonFile<JoinPrepEvidence>(prepPath);
    if (prep.offer_slug !== input.offerSlug) {
      throw new CodedError("HUB_CHECK_NOT_PASSED", prepPath + " names offer " + prep.offer_slug + ", not " + input.offerSlug);
    }
  }
  const deployPath = deployConfigPath(input.evidenceDir, input.workspace);
  const deploy = loadYaml(readFileSync(deployPath, "utf8")) as ProjectDeployConfig;
  if (deploy.worker.runtime !== "emdash") {
    throw new CodedError("RUNTIME_NOT_EMDASH", deployPath + " worker.runtime is " + JSON.stringify(deploy.worker.runtime ?? null));
  }
  await assertHubSetupClaimed(input.siteUrl);
  const checkPath = path.join(input.evidenceDir, CHECK_FILE_NAME);
  await writeJsonAtomic(
    checkPath,
    { pass: true, offer_slug: input.offerSlug, hub_check_path: hubCheckPath, deploy_path: deployPath, setup: "SETUP_COMPLETE", checked_at: new Date().toISOString() },
    checkSchema,
  );
  return checkPath;
}

// ---- schema plan ----

export type SchemaWrite =
  | { kind: "block_type"; blockType: BlockTypePlan }
  | { kind: "collection"; collection: CreateCollectionInput }
  | { kind: "field"; collection: string; field: SchemaField };

export interface OfferSchemaPlan {
  collection: string;
  /** Block types first, then the collection, then its fields. */
  writes: readonly SchemaWrite[];
}

export interface OfferSchemaInput {
  offerSlug: string;
  sections: readonly SectionSpec[];
  blockMap: readonly BlockMapRow[];
  labels: LabelCatalog;
}

function createCollectionInput(plan: CollectionSchemaPlan): CreateCollectionInput {
  const { slug, label, urlPattern, group, supports } = plan.collection;
  if (urlPattern === null || group === null) {
    throw new CodedError("COLLECTION_PLAN_INVALID", "offer collection " + slug + " has no urlPattern or group");
  }
  return { slug, label, urlPattern, group, supports };
}

export function schemaFromCollectionPlan(plan: CollectionSchemaPlan, labels: LabelCatalog): OfferSchemaPlan {
  const title: SchemaField = { slug: "title", label: resolveLabel(labels, "title", "Title"), type: "string", required: true };
  return {
    collection: plan.collection.slug,
    writes: [
      ...plan.blockTypes.map((blockType): SchemaWrite => ({ kind: "block_type", blockType })),
      { kind: "collection", collection: createCollectionInput(plan) },
      ...[title, ...plan.fields].map((field): SchemaWrite => ({ kind: "field", collection: plan.collection.slug, field })),
    ],
  };
}

export function planOfferSchema(input: OfferSchemaInput): OfferSchemaPlan {
  return schemaFromCollectionPlan(planOfferCollection(input), input.labels);
}

const blockTypeWrites = (plan: OfferSchemaPlan): BlockTypePlan[] =>
  plan.writes.flatMap((write) => (write.kind === "block_type" ? [write.blockType] : []));
const collectionWrites = (plan: OfferSchemaPlan): CreateCollectionInput[] =>
  plan.writes.flatMap((write) => (write.kind === "collection" ? [write.collection] : []));
const fieldWrites = (plan: OfferSchemaPlan): SchemaField[] =>
  plan.writes.flatMap((write) => (write.kind === "field" ? [write.field] : []));

// ---- offer source (reads files only, no hub call) ----

export interface OfferSource {
  projectDir: string;
  offerSlug: string;
  schemaPlan: OfferSchemaPlan;
  entry: BuiltEntry;
  /** The entry's stored SEO record (meta title and description), as fill-local sends it. */
  seo: JsonObject | null;
  media: MediaImage[];
}

function detectLang(projectDir: string): string {
  const layoutPath = path.join(projectDir, "src", "layouts", "BaseLayout.astro");
  const layout = existsSync(layoutPath) ? readFileSync(layoutPath, "utf8") : "";
  const declared = /lang\s*=\s*["']([A-Za-z-]+)["']/.exec(layout)?.[1] ?? extractHtmlLang(layout);
  if (declared === null || declared === undefined) {
    throw new CodedError("LANG_UNDETECTED", "no html lang in " + layoutPath);
  }
  return declared.split(/[-_]/)[0] as string;
}

function loadOfferComposition(compositionMaps: string, offerSlug: string): { file: string; comp: CustomComposition } {
  const customDir = path.join(compositionMaps, "custom");
  const files = existsSync(customDir) ? readdirSync(customDir).filter((name) => name.endsWith(".json")).sort() : [];
  for (const file of files) {
    const comp = JSON.parse(readFileSync(path.join(customDir, file), "utf8")) as CustomComposition;
    if (comp.page === "/" + offerSlug) return { file: "custom/" + file, comp };
  }
  throw new CodedError("OFFER_COMPOSITION_MISSING", "no custom composition for page /" + offerSlug + " in " + customDir);
}

const loadBlockMap = (compositionMaps: string): BlockMapRow[] => loadMergedBlockMap(compositionMaps);

/** Registry key -> component for the offer's sections, from its composition. */
export function loadOfferRegistryEntries(input: { offerSlug: string; compositionMaps: string }): Map<string, string> {
  const { file, comp } = loadOfferComposition(input.compositionMaps, input.offerSlug);
  const rows = new Map(loadBlockMap(input.compositionMaps).map((row): [string, BlockMapRow] => [row.role, row]));
  return offerRegistryEntries({ offerSlug: input.offerSlug, sections: comp.sections, rows, file });
}

export function loadOfferSource(input: { projectDir: string; offerSlug: string; compositionMaps: string }): OfferSource {
  const { projectDir, offerSlug } = input;
  const blockMap = loadBlockMap(input.compositionMaps);
  const ctx: ContentContext = {
    projectDir,
    rows: new Map(blockMap.map((row): [string, BlockMapRow] => [row.role, row])),
    boundary: JSON.parse(readFileSync(METADATA_BOUNDARY_PATH, "utf8")) as Boundary,
    media: new Map(),
    seo: new Map(),
  };
  const { file, comp } = loadOfferComposition(input.compositionMaps, offerSlug);
  const labels = loadLabelCatalog(detectLang(projectDir));
  const collectionPlan = planOfferCollection({
    offerSlug,
    sections: comp.sections.map((section, index): SectionSpec => ({ id: file + ":" + String(index), role: sectionRole(section, file) })),
    blockMap,
    labels,
  });
  const entry = buildOfferEntry({ ctx, plan: collectionPlan, offerSlug, sections: comp.sections, file });
  const seo = ctx.seo.get(collectionPlan.collection.slug + "/" + offerSlug) as JsonObject | undefined;
  return { projectDir, offerSlug, schemaPlan: schemaFromCollectionPlan(collectionPlan, labels), entry, seo: seo ?? null, media: offerMediaPlan(ctx) };
}

// ---- receipt ----

export interface ReceiptStep {
  name: string;
  status: "in_progress" | "done";
  ids: string[];
  rev?: string;
  at: string;
}

export interface AddOfferReceipt {
  offer_slug: string;
  collection: string;
  steps: ReceiptStep[];
  captures_before: SiteCapture | null;
  captures_after: SiteCapture | null;
}

const nullableObject = { anyOf: [{ type: "object" }, { type: "null" }] } as const;

const receiptSchema = {
  type: "object",
  required: ["offer_slug", "collection", "steps", "captures_before", "captures_after"],
  properties: {
    offer_slug: { type: "string" },
    collection: { type: "string" },
    steps: {
      type: "array",
      items: {
        type: "object",
        required: ["name", "status", "ids", "at"],
        properties: {
          name: { type: "string" },
          status: { enum: ["in_progress", "done"] },
          ids: { type: "array", items: { type: "string" } },
          rev: { type: "string" },
          at: { type: "string" },
        },
        additionalProperties: false,
      },
    },
    captures_before: nullableObject,
    captures_after: nullableObject,
  },
  additionalProperties: false,
} as const;

export const receiptPath = (evidenceDir: string): string => path.join(evidenceDir, RECEIPT_FILE_NAME);

export async function readReceipt(evidenceDir: string, offerSlug: string, collection: string): Promise<AddOfferReceipt> {
  const file = receiptPath(evidenceDir);
  if (!existsSync(file)) return { offer_slug: offerSlug, collection, steps: [], captures_before: null, captures_after: null };
  const receipt = await readJsonFile<AddOfferReceipt>(file);
  if (receipt.offer_slug !== offerSlug || receipt.collection !== collection) {
    throw new CodedError("RECEIPT_DRIFT", file + " belongs to offer " + receipt.offer_slug + " collection " + receipt.collection);
  }
  return receipt;
}

export async function writeReceipt(evidenceDir: string, receipt: AddOfferReceipt): Promise<AddOfferReceipt> {
  await writeJsonAtomic(receiptPath(evidenceDir), receipt, receiptSchema);
  return receipt;
}

export const stepOf = (receipt: AddOfferReceipt, name: string): ReceiptStep | undefined => receipt.steps.find((step) => step.name === name);
export const isDone = (receipt: AddOfferReceipt, name: string): boolean => stepOf(receipt, name)?.status === "done";

/** Replaces the step of the same name (or appends it) and writes the receipt. */
export function recordReceiptStep(evidenceDir: string, receipt: AddOfferReceipt, step: ReceiptStep): Promise<AddOfferReceipt> {
  return writeReceipt(evidenceDir, { ...receipt, steps: [...receipt.steps.filter((existing) => existing.name !== step.name), step] });
}

interface WriteItem<T> {
  /** Identifies the item in the receipt: recorded ids are `key` or `key=extra`. */
  key: string;
  value: T;
}

const isRecorded = (ids: readonly string[], key: string): boolean => ids.some((id) => id === key || id.startsWith(key + "="));

/**
 * Runs `write` once per item the step has not recorded, writing the receipt after
 * every item so a crash between items resumes at the next one. `write` returns
 * the id to record.
 */
async function writeItems<T>(
  evidenceDir: string,
  receipt: AddOfferReceipt,
  name: string,
  items: readonly WriteItem<T>[],
  write: (value: T) => Promise<string>,
): Promise<AddOfferReceipt> {
  if (isDone(receipt, name)) return receipt;
  let current: AddOfferReceipt = receipt;
  let ids: string[] = stepOf(receipt, name)?.ids ?? [];
  for (const item of items) {
    if (isRecorded(ids, item.key)) continue;
    ids = [...ids, await write(item.value)];
    current = await recordReceiptStep(evidenceDir, current, { name, status: ids.length === items.length ? "done" : "in_progress", ids, at: new Date().toISOString() });
  }
  return isDone(current, name) ? current : recordReceiptStep(evidenceDir, current, { name, status: "done", ids, at: new Date().toISOString() });
}

// ---- hub reads ----

const isObject = (value: JsonValue | undefined): value is JsonObject => typeof value === "object" && value !== null && !Array.isArray(value);

export interface ManifestSlugs {
  /** collection slug -> its group and urlPattern. */
  collections: Map<string, { group: string | null; urlPattern: string | null }>;
  /** Block types attached to a blocks field. EmDash lists a block type only there. */
  blockTypes: Set<string>;
  fields: Map<string, Set<string>>;
}

const stringOrNull = (value: JsonValue | undefined): string | null => (typeof value === "string" ? value : null);

export function manifestSlugs(manifest: JsonObject): ManifestSlugs {
  const collections = manifest["collections"];
  if (!isObject(collections)) throw new CodedError("MANIFEST_SHAPE", "manifest has no collections object");
  const out: ManifestSlugs = { collections: new Map(), blockTypes: new Set(), fields: new Map() };
  for (const [slug, collection] of Object.entries(collections)) {
    if (!isObject(collection) || !isObject(collection["fields"])) {
      throw new CodedError("MANIFEST_SHAPE", "manifest collection " + slug + " has no fields object");
    }
    out.collections.set(slug, { group: stringOrNull(collection["group"]), urlPattern: stringOrNull(collection["urlPattern"]) });
    out.fields.set(slug, new Set(Object.keys(collection["fields"])));
    for (const field of Object.values(collection["fields"])) {
      const blockTypes = isObject(field) ? field["blockTypes"] : undefined;
      if (!Array.isArray(blockTypes)) continue;
      for (const blockType of blockTypes) {
        const blockSlug = isObject(blockType) ? blockType["slug"] : undefined;
        if (typeof blockSlug === "string") out.blockTypes.add(blockSlug);
      }
    }
  }
  return out;
}

function driftIf(missing: readonly string[], what: string): void {
  if (missing.length > 0) throw new CodedError("RECEIPT_DRIFT", "hub no longer holds " + what + ": " + missing.join(", "));
}

/** Runs the read-back of one recorded id: a 404 is RECEIPT_DRIFT, any other error propagates. */
async function assertReadable(read: () => Promise<unknown>, id: string, what: string): Promise<void> {
  try {
    await read();
  } catch (error: unknown) {
    if (error instanceof EmDashApiError && error.status === 404) driftIf([id], what);
    throw error;
  }
}

/** Reads every recorded id back from the hub. Throws RECEIPT_DRIFT before anything is created. */
export async function verifyReceipt(api: EmDashApi, receipt: AddOfferReceipt): Promise<void> {
  const recorded = (name: string): string[] => stepOf(receipt, name)?.ids ?? [];
  const collections = recorded("collection");
  if (collections.length > 0) {
    const listed = new Set((await api.listCollections()).items.map((item) => item.slug));
    driftIf(collections.filter((slug) => !listed.has(slug)), "collection");
  }
  const blockTypes = recorded("block_types");
  const fields = recorded("fields");
  if (blockTypes.length + fields.length > 0) {
    const slugs = manifestSlugs(await api.getManifest());
    // A block type shows in the manifest only once the blocks field lists it.
    if (fields.includes("blocks")) driftIf(blockTypes.filter((slug) => !slugs.blockTypes.has(slug)), "block types");
    driftIf(fields.filter((slug) => !(slugs.fields.get(receipt.collection)?.has(slug) ?? false)), "fields of " + receipt.collection);
  }
  for (const id of recorded("draft_entry")) await assertReadable(() => api.getEntry(receipt.collection, id), id, "entry in " + receipt.collection);
  for (const recordedMedia of recorded("media")) {
    const id = mediaIdOf(recordedMedia);
    await assertReadable(() => api.getMedia(id), id, "media");
  }
}

// ---- schema ----

function assertSelectOptions(plan: OfferSchemaPlan): void {
  const issues = [...blockTypeWrites(plan).flatMap((blockType) => checkSelectOptions(blockType.fields)), ...checkSelectOptions(fieldWrites(plan))];
  if (issues.length > 0) {
    throw new CodedError("NON_STRING_OPTION", issues.map((issue) => issue.code + ": " + issue.detail).join("; "));
  }
}

export async function applyOfferSchema(plan: OfferSchemaPlan, api: EmDashApi, receipt: AddOfferReceipt, evidenceDir: string): Promise<AddOfferReceipt> {
  assertSelectOptions(plan);
  const blockTypes = blockTypeWrites(plan);
  let current = receipt;
  if (!isDone(current, "manifest")) {
    const slugs = manifestSlugs(await api.getManifest());
    current = await recordReceiptStep(evidenceDir, current, { name: "manifest", status: "done", ids: [...slugs.collections.keys()].sort(), at: new Date().toISOString() });
  }
  current = await writeItems(evidenceDir, current, "block_types", blockTypes.map((blockType) => ({ key: blockType.slug, value: blockType })), async (blockType) => {
    await api.createBlockType(blockType);
    return blockType.slug;
  });
  current = await writeItems(evidenceDir, current, "collection", collectionWrites(plan).map((collection) => ({ key: collection.slug, value: collection })), async (collection) => {
    await api.createCollection(collection);
    return collection.slug;
  });
  current = await writeItems(evidenceDir, current, "fields", fieldWrites(plan).map((field) => ({ key: field.slug, value: field })), async (field) => {
    await api.createField(plan.collection, field);
    return field.slug;
  });
  if (isDone(current, "manifest_check")) return current;
  const slugs = manifestSlugs(await api.getManifest());
  const missing = [
    ...blockTypes.filter((blockType) => !slugs.blockTypes.has(blockType.slug)).map((blockType) => "block type " + blockType.slug),
    ...(slugs.collections.has(plan.collection) ? [] : ["collection " + plan.collection]),
  ];
  if (missing.length > 0) throw new CodedError("MANIFEST_MISSING_SLUG", "manifest does not list " + missing.join(", "));
  return recordReceiptStep(evidenceDir, current, {
    name: "manifest_check",
    status: "done",
    ids: [...blockTypes.map((blockType) => blockType.slug), plan.collection],
    at: new Date().toISOString(),
  });
}

// ---- media ----

/** The data-file URL an image is referenced by: public/offers/x.jpg is /offers/x.jpg. */
export const publicUrl = (source: string): string => "/" + source.replace(/^public\//, "");

export async function uploadOfferMedia(
  source: Pick<OfferSource, "projectDir" | "media">,
  api: EmDashApi,
  receipt: AddOfferReceipt,
  evidenceDir: string,
): Promise<AddOfferReceipt> {
  const files = source.media.map((image) => {
    const abs = path.join(source.projectDir, image.source);
    return { image, abs, bytes: readFileSync(abs) };
  });
  const oversize = files.filter((file) => file.bytes.length > IMAGE_SIZE_BUDGET);
  if (oversize.length > 0) {
    throw new CodedError("IMAGE_TOO_LARGE", oversize.map((file) => file.image.source + " is " + String(file.bytes.length) + " bytes").join(", ") + ", over the 20 MB limit");
  }
  return writeItems(evidenceDir, receipt, "media", files.map((file) => ({ key: file.image.source, value: file })), async (file) => {
    const uploaded = await api.uploadMedia({ bytes: file.bytes, filename: path.basename(file.abs), mimeType: Bun.file(file.abs).type });
    const expected = "sha1:" + createHash("sha1").update(file.bytes).digest("hex");
    if (uploaded.item.contentHash !== expected) {
      throw new CodedError("MEDIA_HASH_MISMATCH", file.image.source + " contentHash " + JSON.stringify(uploaded.item.contentHash) + " != " + JSON.stringify(expected));
    }
    if (file.image.alt !== null && file.image.alt !== "") await api.setMediaAlt(uploaded.item.id, file.image.alt);
    return file.image.source + "=" + uploaded.item.id;
  });
}

/** media step ids are `public/<path>=<media id>`: the media id follows the last `=`. */
const mediaIdOf = (recorded: string): string => recorded.slice(recorded.lastIndexOf("=") + 1);

/** media step ids are `public/<path>=<media id>`; returns data URL -> media id. */
export function mediaIdsByUrl(receipt: AddOfferReceipt): Map<string, string> {
  return new Map(
    (stepOf(receipt, "media")?.ids ?? []).map((recorded): [string, string] => [publicUrl(recorded.slice(0, recorded.lastIndexOf("="))), mediaIdOf(recorded)]),
  );
}

/** Copy of `node` with every string equal to an uploaded image URL replaced by `{id}`, as fill-local does. */
export function withMediaRefs(node: unknown, idByUrl: ReadonlyMap<string, string>): JsonValue {
  if (typeof node === "string") {
    const id = idByUrl.get(node);
    return id === undefined ? node : { id };
  }
  if (typeof node === "number" || typeof node === "boolean" || node === null) return node;
  if (Array.isArray(node)) return node.map((item): JsonValue => withMediaRefs(item, idByUrl));
  if (typeof node === "object") {
    return Object.fromEntries(Object.entries(node).map(([key, value]): [string, JsonValue] => [key, withMediaRefs(value, idByUrl)]));
  }
  throw new CodedError("CONTENT_SHAPE_INVALID", "entry data holds a " + typeof node + " value");
}

// ---- draft entry ----

export async function createDraftEntry(
  source: Pick<OfferSource, "schemaPlan" | "entry" | "seo">,
  api: EmDashApi,
  receipt: AddOfferReceipt,
  evidenceDir: string,
): Promise<AddOfferReceipt> {
  const draft = stepOf(receipt, "draft_entry");
  if (draft?.status === "done") return isDone(receipt, "entry_id") ? receipt : recordReceiptStep(evidenceDir, receipt, { ...draft, name: "entry_id" });
  const { collection } = source.schemaPlan;
  const existing = (await api.listEntries(collection)).find((item) => item.slug === source.entry.slug);
  if (existing !== undefined) {
    throw new CodedError("ENTRY_ID_CONFLICT", collection + "/" + source.entry.slug + " already exists as " + existing.id + " and the receipt does not record it");
  }
  const data = withMediaRefs(source.entry.data, mediaIdsByUrl(receipt));
  const created = await api.createEntry(collection, {
    slug: source.entry.slug,
    data: data as JsonObject,
    ...(source.seo === null ? {} : { seo: source.seo }),
  });
  const at = new Date().toISOString();
  const withEntry = await recordReceiptStep(evidenceDir, receipt, { name: "draft_entry", status: "done", ids: [created.item.id], rev: created._rev, at });
  return recordReceiptStep(evidenceDir, withEntry, { name: "entry_id", status: "done", ids: [created.item.id], rev: created._rev, at });
}

// ---- first offer proof ----

/** Routes of every other collection in the same group: the offers already on the hub. */
export function existingOfferRoutes(manifest: JsonObject, collection: string, group: string): string[] {
  return [...manifestSlugs(manifest).collections.entries()]
    .flatMap(([slug, info]) => (slug !== collection && info.group === group && info.urlPattern !== null ? [info.urlPattern] : []))
    .sort();
}

const collectionGroup = (plan: OfferSchemaPlan): string => collectionWrites(plan)[0]?.group ?? "";

/** Each running offer's urlPattern route followed by its variant routes, names from the project's src/offers/<slug>/variants.ts. */
async function captureExistingOffers(plan: OfferSchemaPlan, api: EmDashApi, siteUrl: string, projectDir: string): Promise<SiteCapture> {
  const slugs = existingOfferRoutes(await api.getManifest(), plan.collection, collectionGroup(plan)).map((route) => route.slice(1));
  const routes = await Promise.all(slugs.map(async (slug) => offerRoutePaths(slug, await loadVariantNames(projectDir, slug))));
  return captureRoutes(siteUrl, routes.flat());
}

// ---- run ----

export function createHubApi(siteUrl: string): EmDashApi {
  return createEmDashApi({ siteUrl, token: resolveSecret(TOKEN_ENV) });
}

export async function runAddOfferSchema(input: AddOfferSchemaInput): Promise<AddOfferReceipt> {
  await runAddOfferCheck(input);
  const source = loadOfferSource({ projectDir: path.resolve(input.project), offerSlug: input.offerSlug, compositionMaps: input.compositionMaps });
  const api = createHubApi(input.siteUrl);
  let receipt = await readReceipt(input.evidenceDir, input.offerSlug, source.schemaPlan.collection);
  await verifyReceipt(api, receipt);
  if (receipt.captures_before === null) {
    receipt = await writeReceipt(input.evidenceDir, { ...receipt, captures_before: await captureExistingOffers(source.schemaPlan, api, input.siteUrl, source.projectDir) });
  }
  receipt = await applyOfferSchema(source.schemaPlan, api, receipt, input.evidenceDir);
  receipt = await uploadOfferMedia(source, api, receipt, input.evidenceDir);
  receipt = await createDraftEntry(source, api, receipt, input.evidenceDir);
  const after = await captureExistingOffers(source.schemaPlan, api, input.siteUrl, source.projectDir);
  receipt = await writeReceipt(input.evidenceDir, { ...receipt, captures_after: after });
  const gate = compareSites(receipt.captures_before as SiteCapture, after, NO_ADDITIONS);
  if (!gate.pass) {
    throw new CodedError("FIRST_OFFER_CHANGED", gate.diffs.map((diff) => diff.route + " " + diff.kind + ": " + diff.detail).join("; "));
  }
  return receipt;
}

// ---- routes ----

const ENTRY_IDS_FILE = path.join("src", "emdash", "entry-ids.json");
const REGISTRY_FILE = path.join("src", "emdash", "block-registry.ts");
const ROUTE_COLLECTIONS_FILE = path.join("src", "emdash", "route-collections.json");
const ASTRO_CONFIG_FILE = "astro.config.mjs";
const ROUTE_RULES_ANCHOR = "    '/sitemap.xml': { maxAge: 300, swr: 86400 },";
const BUILD_ORIGIN_FILE = path.join("dist-static", ".build-origin.json");

const entryIdsSchema = { type: "object", required: ["offers"], properties: { offers: { type: "object" } } } as const;

function requireDone(receipt: AddOfferReceipt, names: readonly string[], mode: string): void {
  const missing = names.filter((name) => !isDone(receipt, name));
  if (missing.length > 0) throw new CodedError("STEP_NOT_DONE", mode + " needs these receipt steps done first: " + missing.join(", "));
}

function recordedEntryId(receipt: AddOfferReceipt): string {
  const entryId = stepOf(receipt, "entry_id")?.ids[0];
  if (entryId === undefined) throw new CodedError("STEP_NOT_DONE", "the receipt has no entry_id step");
  return entryId;
}

/** Records the receipt's entry id as offers[<schema slug>]. Keeps every other key. A different id already there is ENTRY_ID_CONFLICT and nothing is written. */
export async function writeOfferEntryId(projectDir: string, offerSlug: string, receipt: AddOfferReceipt): Promise<void> {
  const entryId = recordedEntryId(receipt);
  const file = path.join(projectDir, ENTRY_IDS_FILE);
  const ids = await readJsonFile<JsonObject>(file);
  const offers = ids["offers"];
  if (!isObject(offers)) throw new CodedError("ENTRY_IDS_SHAPE", file + " has no offers object");
  const key = toSchemaSlug(offerSlug);
  const existing = offers[key];
  if (existing === entryId) return;
  if (existing !== undefined) {
    throw new CodedError("ENTRY_ID_CONFLICT", file + " offers." + key + " is " + JSON.stringify(existing) + ", the receipt records " + entryId);
  }
  await writeJsonAtomic(file, { ...ids, offers: { ...offers, [key]: entryId } }, entryIdsSchema);
}

/** The origin the static build pinned its canonicals to; the first offer's routes carry the same literal. */
function readStaticOrigin(projectDir: string): string {
  const file = path.join(projectDir, BUILD_ORIGIN_FILE);
  if (!existsSync(file)) throw new CodedError("STATIC_ORIGIN_MISSING", file + " is missing, the offer routes pin their canonical to it");
  return (JSON.parse(readFileSync(file, "utf8")) as { site: string }).site.replace(/\/+$/, "");
}

const offerPageFiles = (offerSlug: string): string[] => [
  path.join("src", "pages", offerSlug + ".astro"),
  path.join("src", "pages", offerSlug, "index.astro"),
  path.join("src", "pages", offerSlug, "v", "[variant].astro"),
];

function addRouteRules(projectDir: string, rules: readonly string[]): void {
  const file = path.join(projectDir, ASTRO_CONFIG_FILE);
  const source = readFileSync(file, "utf8");
  const missing = rules.filter((rule) => !source.includes(rule));
  if (missing.length === 0) return;
  if (!source.includes(ROUTE_RULES_ANCHOR)) {
    throw new CodedError("ROUTE_RULES_ANCHOR_MISSING", file + " has no sitemap routeRules line to add the offer rules after");
  }
  writeFileSync(file, source.replace(ROUTE_RULES_ANCHOR, () => ROUTE_RULES_ANCHOR + "\n" + missing.join("\n")));
}

/**
 * Writes the entry id, the offer's block registry entries and route files, deletes
 * its static page files first, adds the routeRules and makes one commit of exactly
 * those files. A missing component file is BLOCK_RENDERER_MISSING before any write.
 */
export async function applyOfferRoutes(
  projectDir: string,
  offerSlug: string,
  receipt: AddOfferReceipt,
  evidenceDir: string,
  registryEntries: ReadonlyMap<string, string>,
): Promise<AddOfferReceipt> {
  if (isDone(receipt, "route_commit")) return receipt;
  assertComponentFiles(projectDir, registryEntries);
  const registryFile = path.join(projectDir, REGISTRY_FILE);
  const registrySource = readFileSync(registryFile, "utf8");
  const registry = addRegistryEntries(registrySource, registryEntries, readRegistryKeys(registryFile));
  const recordFile: string = path.join(projectDir, ROUTE_COLLECTIONS_FILE);
  const record: RouteCollectionsRecord = await readJsonFile<RouteCollectionsRecord>(recordFile);
  const collection: string = toSchemaSlug(offerSlug);
  const rootCollections: RouteCollectionsRecord["parents"][string] = [
    ...(record.parents[""] ?? []).filter((candidate): boolean => candidate.collection !== collection),
    { collection, pattern: "/{slug}" },
  ].sort((left, right): number => left.collection === "pages" ? -1 : right.collection === "pages" ? 1 : left.collection.localeCompare(right.collection));
  await writeOfferEntryId(projectDir, offerSlug, receipt);
  const routes = offerRouteWrites({
    slug: offerSlug,
    shape: "index",
    staticOrigin: readStaticOrigin(projectDir),
    existingFiles: offerPageFiles(offerSlug).filter((file) => existsSync(path.join(projectDir, file))),
  });
  for (const file of routes.deletes) rmSync(path.join(projectDir, file));
  for (const [file, content] of routes.writes) {
    mkdirSync(path.dirname(path.join(projectDir, file)), { recursive: true });
    writeFileSync(path.join(projectDir, file), content);
  }
  await writeAtomic(recordFile, JSON.stringify({ parents: { ...record.parents, "": rootCollections } }, null, 2) + "\n");
  addRouteRules(projectDir, routes.routeRules);
  if (registry !== registrySource) writeFileSync(registryFile, registry);
  const commit = await commitExactFiles({
    project_root: projectDir,
    files: [...new Set([...routes.deletes, ...routes.writes.keys(), ASTRO_CONFIG_FILE, ENTRY_IDS_FILE, REGISTRY_FILE, ROUTE_COLLECTIONS_FILE])],
    message: "Add " + offerSlug + " offer routes and entry id",
    dry_run: false,
  });
  return recordReceiptStep(evidenceDir, receipt, { name: "route_commit", status: "done", ids: [commit], at: new Date().toISOString() });
}

export async function runAddOfferRoutes(input: Omit<AddOfferSchemaInput, "deployEvidenceDir">): Promise<AddOfferReceipt> {
  const api = createHubApi(input.siteUrl);
  const receipt = await readReceipt(input.evidenceDir, input.offerSlug, toSchemaSlug(input.offerSlug));
  requireDone(receipt, ["draft_entry", "entry_id"], "routes");
  await verifyReceipt(api, receipt);
  return applyOfferRoutes(
    path.resolve(input.project),
    input.offerSlug,
    receipt,
    input.evidenceDir,
    loadOfferRegistryEntries({ offerSlug: input.offerSlug, compositionMaps: input.compositionMaps }),
  );
}

// ---- preview compare ----

const PREVIEW_DIR_NAME = "preview-compare";
const PREVIEW_FILE_NAME = "preview-compare.json";
const PREVIEW_PARAM = "_preview";
const PREVIEW_CACHE_CONTROL = "private, no-store";
const PREVIEW_PREFIX_CHARS = 6;

/** Variant names the offer's variant route accepts: the keys of src/offers/<slug>/variants.ts. */
export async function loadVariantNames(projectDir: string, offerSlug: string): Promise<string[]> {
  const file = path.join(projectDir, "src", "offers", offerSlug, "variants.ts");
  const { variants } = (await import(file)) as { variants: Record<string, object> };
  return Object.keys(variants).sort();
}

/** The offer route followed by one route per variant. */
export const offerRoutePaths = (offerSlug: string, variants: readonly string[]): string[] => [
  "/" + offerSlug,
  ...variants.map((variant) => "/" + offerSlug + "/v/" + variant),
];

const routeFileStem = (route: string): string => route.replace(/^\/+/, "").replaceAll("/", "__");

const formatIssue = (issue: CompareIssue): string => issue.route + " " + issue.aspect + ": " + issue.detail;

export interface PreviewCompareInput {
  api: EmDashApi;
  collection: string;
  entryId: string;
  /** Hub base url. */
  siteUrl: string;
  routes: readonly string[];
  /** Base url of the static build of the same routes. */
  approvedBaseUrl: string;
  evidenceDir: string;
}

export interface PreviewCompareEvidence {
  ok: true;
  routes: string[];
  /** The _preview value cut to its first characters. */
  preview: string;
  captures: { route: string; emdash: string; approved: string }[];
  trace: string;
}

const previewEvidenceSchema = {
  type: "object",
  required: ["ok", "routes", "preview", "captures", "trace"],
  properties: { ok: { const: true }, routes: { type: "array" }, preview: { type: "string" }, captures: { type: "array" }, trace: { type: "string" } },
} as const;

/**
 * Loads the offer route and every variant route with one _preview value in
 * headless Chromium, requires cache-control private, no-store and compares each
 * capture with the approved static capture. Captures and the trace are kept in
 * <evidence-dir>/preview-compare/. Any issue throws PREVIEW_MISMATCH.
 */
export async function previewCompare(input: PreviewCompareInput): Promise<PreviewCompareEvidence> {
  const { url } = await input.api.previewUrl(input.collection, input.entryId);
  const preview = new URL(url, input.siteUrl).searchParams.get(PREVIEW_PARAM);
  if (preview === null) throw new CodedError("PREVIEW_URL_INVALID", "the preview url carries no " + PREVIEW_PARAM + " value");
  const dir = path.join(input.evidenceDir, PREVIEW_DIR_NAME);
  mkdirSync(dir, { recursive: true });
  const trace = path.join(dir, "trace.zip");
  const issues: string[] = [];
  const captures: PreviewCompareEvidence["captures"] = [];
  const { chromium } = await import("@playwright/test");
  const { launchTestBrowser } = await import("../../_shared/libraries/browser-owner/index.mjs");
  const browser = await launchTestBrowser(chromium, { headless: true } as Record<string, unknown>);
  try {
    const context = await browser.newContext();
    await context.tracing.start({ screenshots: true, snapshots: true });
    try {
      const page = await context.newPage();
      for (const route of input.routes) {
        const emdashUrl = new URL(route, input.siteUrl);
        emdashUrl.searchParams.set(PREVIEW_PARAM, preview);
        const response = await page.goto(emdashUrl.href, { waitUntil: "load" });
        const cacheControl = response?.headers()["cache-control"];
        if (cacheControl !== PREVIEW_CACHE_CONTROL) {
          issues.push(route + " cache-control: " + JSON.stringify(cacheControl ?? null) + " != " + JSON.stringify(PREVIEW_CACHE_CONTROL));
        }
        const emdash = await capturePage(emdashUrl);
        const approved = await capturePage(new URL(route, input.approvedBaseUrl));
        const stem = routeFileStem(route);
        const paths = { route, emdash: path.join(dir, stem + ".emdash.json"), approved: path.join(dir, stem + ".approved.json") };
        writeFileSync(paths.emdash, JSON.stringify(emdash, null, 2).replaceAll(preview, preview.slice(0, PREVIEW_PREFIX_CHARS)) + "\n");
        writeFileSync(paths.approved, JSON.stringify(approved, null, 2) + "\n");
        captures.push(paths);
        issues.push(...comparePages(emdash, approved).map(formatIssue));
      }
    } finally {
      await context.tracing.stop({ path: trace });
    }
  } finally {
    await browser.close();
  }
  if (issues.length > 0) throw new CodedError("PREVIEW_MISMATCH", issues.join("; ") + ". Captures and trace are in " + dir);
  const evidence: PreviewCompareEvidence = { ok: true, routes: [...input.routes], preview: preview.slice(0, PREVIEW_PREFIX_CHARS), captures, trace };
  await writeJsonAtomic(path.join(input.evidenceDir, PREVIEW_FILE_NAME), evidence, previewEvidenceSchema);
  return evidence;
}

// ---- publish ----

const PUBLISH_FILE_NAME = "publish.json";

const publishEvidenceSchema = {
  type: "object",
  required: ["collection", "entry_id", "rev", "updated_at"],
  properties: { collection: { type: "string" }, entry_id: { type: "string" }, rev: { type: "string" }, updated_at: { type: "string" } },
  additionalProperties: false,
} as const;

function updatedAtOf(item: EntryItem): string {
  const updatedAt = (item as EntryItem & { updatedAt?: JsonValue }).updatedAt;
  if (typeof updatedAt !== "string") throw new CodedError("ENTRY_SHAPE_DRIFT", "entry " + item.id + " has no updatedAt string");
  return updatedAt;
}

/**
 * Publishes the draft entry at its current _rev. Evidence is entry id, _rev and
 * updated_at, never published_at. After a done step the entry is read back and
 * must be published; nothing is published twice.
 */
export async function publishEntry(api: EmDashApi, receipt: AddOfferReceipt, evidenceDir: string): Promise<AddOfferReceipt> {
  const { collection } = receipt;
  const entryId = recordedEntryId(receipt);
  if (isDone(receipt, "publish")) {
    const entry = await api.getEntry(collection, entryId);
    if (entry.item.status !== "published") {
      throw new CodedError("RECEIPT_DRIFT", collection + "/" + entryId + " is " + entry.item.status + " but the receipt records publish done");
    }
    return receipt;
  }
  const current = await api.getEntry(collection, entryId);
  const published = await api.publish(collection, entryId, current._rev);
  if (published.item.status !== "published") {
    throw new CodedError("PUBLISH_NOT_APPLIED", collection + "/" + entryId + " is " + published.item.status + " after publish");
  }
  await writeJsonAtomic(
    path.join(evidenceDir, PUBLISH_FILE_NAME),
    { collection, entry_id: entryId, rev: published._rev, updated_at: updatedAtOf(published.item) },
    publishEvidenceSchema,
  );
  return recordReceiptStep(evidenceDir, receipt, { name: "publish", status: "done", ids: [entryId], rev: published._rev, at: new Date().toISOString() });
}

// ---- served checks ----

const SERVED_FILE_NAME = "served-checks.json";
const SERVED_POLL_MS = 60000;
const SERVED_POLL_INTERVAL_MS = 2000;

export interface ServedChecksInput {
  siteUrl: string;
  collection: string;
  /** The new offer's own routes: the offer route and each variant route. */
  routes: readonly string[];
  /** Base url of the static build of the same routes. */
  approvedBaseUrl: string;
  /** captures_before of the receipt: the running offers before the run. */
  before: SiteCapture;
}

export interface ServedResult {
  ok: boolean;
  offer_routes: { route: string; status: number; issues: string[] }[];
  running_routes: { route: string; status: number }[];
  diffs: GateDiff[];
}

const servedResultSchema = {
  type: "object",
  required: ["ok", "offer_routes", "running_routes", "diffs"],
  properties: { ok: { type: "boolean" }, offer_routes: { type: "array" }, running_routes: { type: "array" }, diffs: { type: "array" } },
  additionalProperties: false,
} as const;

/** Captures the page, polling while the status is not 200 (a new route can take a while to purge). */
async function capturePolled(url: URL): Promise<CapturedPage> {
  const deadline = Date.now() + SERVED_POLL_MS;
  for (;;) {
    const page = await capturePage(url);
    if (page.status === 200 || Date.now() >= deadline) return page;
    await Bun.sleep(SERVED_POLL_INTERVAL_MS);
  }
}

/**
 * Anonymous GET of the new offer's routes: 200 and equal to the approved static
 * capture. Every route captured before the run: 200 and equal to that capture,
 * with the new routes declared as additions. Writes served-checks.json, then
 * throws SERVED_CHECK_FAILED when anything differs.
 */
export async function servedChecks(input: ServedChecksInput, evidenceDir: string): Promise<{ result: ServedResult; after: SiteCapture }> {
  const offerRoutes: ServedResult["offer_routes"] = [];
  for (const route of input.routes) {
    const served = await capturePolled(new URL(route, input.siteUrl));
    const issues =
      served.status === 200
        ? comparePages(served, await capturePage(new URL(route, input.approvedBaseUrl))).map(formatIssue)
        : [route + " status " + String(served.status) + " != 200"];
    offerRoutes.push({ route, status: served.status, issues });
  }
  const runningPaths = Object.keys(input.before.routes);
  const runningRoutes: ServedResult["running_routes"] = [];
  for (const route of runningPaths) {
    runningRoutes.push({ route, status: (await capturePolled(new URL(route, input.siteUrl))).status });
  }
  const after = await captureRoutes(input.siteUrl, runningPaths);
  const declared: DeclaredAdditions = {
    routes: [...input.routes],
    folders: [],
    sitemapUrls: [...input.routes, "/sitemap-" + input.collection + ".xml"],
    formEntries: [],
  };
  const gate = compareSites(input.before, after, declared);
  const result: ServedResult = {
    ok: offerRoutes.every((offer) => offer.issues.length === 0) && runningRoutes.every((running) => running.status === 200) && gate.pass,
    offer_routes: offerRoutes,
    running_routes: runningRoutes,
    diffs: gate.diffs,
  };
  await writeJsonAtomic(path.join(evidenceDir, SERVED_FILE_NAME), result, servedResultSchema);
  if (!result.ok) {
    const problems = [
      ...offerRoutes.flatMap((offer) => offer.issues),
      ...runningRoutes.filter((running) => running.status !== 200).map((running) => running.route + " status " + String(running.status) + " != 200"),
      ...gate.diffs.map((diff) => diff.route + " " + diff.kind + ": " + diff.detail),
    ];
    throw new CodedError("SERVED_CHECK_FAILED", problems.join("; "));
  }
  return { result, after };
}

export interface AddOfferPublishInput extends AddOfferInput {
  /** Directory of the static build that holds the offer's approved routes. */
  approvedDist: string;
}

/** preview_compare, publish, served_checks in that order; stops at the first failure. */
export async function runAddOfferPublish(input: AddOfferPublishInput): Promise<AddOfferReceipt> {
  const projectDir = path.resolve(input.project);
  const collection = toSchemaSlug(input.offerSlug);
  const api = createHubApi(input.siteUrl);
  let receipt = await readReceipt(input.evidenceDir, input.offerSlug, collection);
  requireDone(receipt, ["route_commit"], "publish");
  await verifyReceipt(api, receipt);
  const entryId = recordedEntryId(receipt);
  const routes = offerRoutePaths(input.offerSlug, await loadVariantNames(projectDir, input.offerSlug));
  const approved = await serveDistDir(input.approvedDist);
  try {
    if (!isDone(receipt, "preview_compare")) {
      await previewCompare({ api, collection, entryId, siteUrl: input.siteUrl, routes, approvedBaseUrl: approved.url, evidenceDir: input.evidenceDir });
      receipt = await recordReceiptStep(input.evidenceDir, receipt, { name: "preview_compare", status: "done", ids: routes, at: new Date().toISOString() });
    }
    receipt = await publishEntry(api, receipt, input.evidenceDir);
    if (!isDone(receipt, "served_checks")) {
      if (receipt.captures_before === null) throw new CodedError("STEP_NOT_DONE", "the receipt has no captures_before, run schema first");
      const { result, after } = await servedChecks(
        { siteUrl: input.siteUrl, collection, routes, approvedBaseUrl: approved.url, before: receipt.captures_before },
        input.evidenceDir,
      );
      receipt = await writeReceipt(input.evidenceDir, { ...receipt, captures_after: after });
      receipt = await recordReceiptStep(input.evidenceDir, receipt, {
        name: "served_checks",
        status: "done",
        ids: [...result.offer_routes.map((offer) => offer.route), ...result.running_routes.map((running) => running.route)],
        at: new Date().toISOString(),
      });
    }
  } finally {
    approved.close();
  }
  return receipt;
}

// ---- CLI ----

interface CliArgs extends AddOfferInput {
  deployEvidenceDir: string | null;
  compositionMaps: string | null;
  approvedDist: string | null;
}

const CLI_OPTIONS = {
  project: { type: "string" },
  workspace: { type: "string" },
  offer: { type: "string" },
  "site-url": { type: "string" },
  "evidence-dir": { type: "string" },
  "deploy-evidence-dir": { type: "string" },
  "composition-maps": { type: "string" },
  "approved-dist": { type: "string" },
} as const;

function parseCliArgs(argv: readonly string[]): { mode: string; args: CliArgs } {
  const { values, positionals } = parseArgs({ args: [...argv], options: CLI_OPTIONS, allowPositionals: true, strict: true });
  const [mode, ...rest] = positionals;
  if (mode === undefined || rest.length > 0) throw new CodedError("USAGE", "expected one mode word: " + Object.keys(MODES).join(", "));
  const need = (name: keyof typeof CLI_OPTIONS): string => {
    const value = values[name];
    if (value === undefined) throw new CodedError("USAGE", "--" + name + " is required");
    return value;
  };
  return {
    mode,
    args: {
      project: need("project"),
      workspace: need("workspace"),
      offerSlug: need("offer"),
      siteUrl: need("site-url"),
      evidenceDir: path.resolve(need("evidence-dir")),
      deployEvidenceDir: values["deploy-evidence-dir"] === undefined ? null : path.resolve(values["deploy-evidence-dir"]),
      compositionMaps: values["composition-maps"] === undefined ? null : path.resolve(values["composition-maps"]),
      approvedDist: values["approved-dist"] === undefined ? null : path.resolve(values["approved-dist"]),
    },
  };
}

const MODES: Record<string, (args: CliArgs) => Promise<string>> = {
  check: async (args) => {
    if (args.deployEvidenceDir === null) throw new CodedError("USAGE", "--deploy-evidence-dir is required for check");
    return runAddOfferCheck({ ...args, deployEvidenceDir: args.deployEvidenceDir });
  },
  schema: async (args) => {
    if (args.deployEvidenceDir === null) throw new CodedError("USAGE", "--deploy-evidence-dir is required for schema");
    if (args.compositionMaps === null) throw new CodedError("USAGE", "--composition-maps is required for schema");
    await runAddOfferSchema({ ...args, deployEvidenceDir: args.deployEvidenceDir, compositionMaps: args.compositionMaps });
    return receiptPath(args.evidenceDir);
  },
  routes: async (args) => {
    if (args.compositionMaps === null) throw new CodedError("USAGE", "--composition-maps is required for routes");
    await runAddOfferRoutes({ ...args, compositionMaps: args.compositionMaps });
    return receiptPath(args.evidenceDir);
  },
  publish: async (args) => {
    if (args.approvedDist === null) throw new CodedError("USAGE", "--approved-dist is required for publish");
    await runAddOfferPublish({ ...args, approvedDist: args.approvedDist });
    return receiptPath(args.evidenceDir);
  },
};

export async function cliMain(argv: readonly string[]): Promise<string> {
  const { mode, args } = parseCliArgs(argv);
  const run = MODES[mode];
  if (run === undefined) throw new CodedError("UNKNOWN_MODE", JSON.stringify(mode) + " is not one of " + Object.keys(MODES).join(", "));
  return run(args);
}

if (import.meta.main) {
  try {
    console.log("add-offer: ok path=" + (await cliMain(process.argv.slice(2))));
  } catch (error: unknown) {
    if (error instanceof CodedError) {
      console.error(error.message);
      process.exit(error.code === "USAGE" ? 2 : 1);
    }
    if (error instanceof EmDashApiError) {
      console.error(
        JSON.stringify({ code: error.code, method: error.method, path: error.path, status: error.status, emdashCode: error.emdashCode, body: error.body }),
      );
      process.exit(1);
    }
    throw error;
  }
}
