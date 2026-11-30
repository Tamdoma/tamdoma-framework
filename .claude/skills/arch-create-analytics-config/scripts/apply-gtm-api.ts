#!/usr/bin/env bun
// Apply-elected arm of the execute route. Makes the operator's existing GTM
// container match the verified gtm-container-import.json (the same file the
// declined arm hands the operator), marks the desired-state conversions as GA4
// key events, publishes, then reads the live version back and proves its
// content matches the file.
//
// Reruns converge instead of halting:
//   1. live version is ours and matches the file  -> readback only
//   2. latest unpublished version is ours and matches -> publish it, readback
//   3. otherwise -> the "Tamdoma apply" workspace (created, or synced when an
//      earlier failed run left it), replace this skill's own resources with
//      the file's, create a version, check its content, publish, readback
// Resources without this skill's note are never changed; a same-named one
// halts RESOURCE_NAME_CONFLICT before any change.
//
// A google_ads record with method ga4_import in the integrations file needs a
// GA4 Google Ads link for its customer_id; a missing link halts
// ADS_LINK_MISSING before any change.
//
//   bun apply-gtm-api.ts --deliverable-dir <dir> --integrations-path <google-analytics.yaml> [--blueprint <blueprint>]
//
// --blueprint scopes the google_ads record the way the import builder does:
// a native_tags record applies only when the blueprint basename is
// advertising-landing-page (a missing or other blueprint ignores it exactly
// as if absent). ga4_import/none records apply on every blueprint. The
// import file's Ads tags are validated against the scoped record before any
// Google call; a disagreement halts ADS_IMPORT_MISMATCH even when the run
// would later die at credentials.
//
// Reads analytics-apply-branch.json, gtm-container-import.json and
// gtm-desired-state.json from the directory; writes outputs.json and appends
// api-log.md there, setting its Mode and API Mode header lines.

import {
	appendFileSync,
	existsSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { CORE_SCHEMA, load } from "js-yaml";
import { z } from "zod";
import { createGoogleClient, GoogleApiHalt, type GoogleClient, type JsonObject, type JsonValue } from "../../_shared/libraries/google-api";
import { GA4_ADMIN_API, GTM_API, objects, resolveTargets, TargetHalt, type ResolvedTargets } from "./google-targets";
import rules from "./gtm-import-rules.js";

export const SIGNATURE = "Created by arch-create-analytics-config";
export const WORKSPACE_NAME = "Tamdoma apply";

export type ApplyHaltCode =
  | "BRANCH_NOT_APPLY"
  | "WORKSPACE_SYNC_FAILED"
  | "UNPUBLISHED_VERSION_AHEAD"
  | "RESOURCE_NAME_CONFLICT"
  | "DUPLICATE_GOOGLE_TAG"
  | "TRIGGER_ID_UNMAPPED"
  | "VERSION_COMPILE_FAILED"
  | "VERSION_CONTENT_MISMATCH"
  | "PUBLISH_FAILED"
  | "READBACK_MISMATCH"
  | "ADS_LINK_MISSING"
  | "ADS_IMPORT_MISMATCH";

export class ApplyHalt extends Error {
  readonly code: ApplyHaltCode;
  constructor(code: ApplyHaltCode, message: string) {
    super(`${code}: ${message}`);
    this.name = "ApplyHalt";
    this.code = code;
  }
}

const json: z.ZodType<JsonValue> = z.json();
const resource = z.object({ name: z.string() }).catchall(json);
type ImportResource = z.infer<typeof resource>;

const importFileSchema = z.object({
  containerVersion: z.object({
    tag: z.array(resource),
    trigger: z.array(resource),
    variable: z.array(resource).default([]),
    builtInVariable: z.array(z.object({ type: z.string(), name: z.string() })).default([]),
  }),
});
type ImportContainer = z.infer<typeof importFileSchema>["containerVersion"];

const branchSchema = z.object({
  decision: z.string(),
  existing_targets: z.object({
    gtm_container_public_id: z.string().min(1),
    ga4_property_id: z.string().min(1),
    ga4_measurement_id: z.string().min(1),
  }),
});

const desiredStateSchema = z.object({ conversions: z.array(z.string()).default([]) });

// google_ads record of google-analytics.yaml. customer_id is the 10-digit
// Google Ads customer ID, dashes optional. native_tags carries the full
// AW-<digits> conversion ID and one non-blank conversion label per GA4 key
// event; the digits never leave the string unparsed.
const label = z.string().regex(/\S/);
// native_tags carries the operator-decision record: nonblank. ga4_import and
// none keep the pre-existing nonempty admission.
const nativeSource = z.string().regex(/\S/);
const googleAdsSchema = z.discriminatedUnion("method", [
  z.object({ method: z.literal("ga4_import"), customer_id: z.string().regex(/^\d{3}-?\d{3}-?\d{4}$/), source: z.string().min(1) }),
  z.object({ method: z.literal("none"), source: z.string().min(1) }),
  z.object({ method: z.literal("native_tags"), conversion_id: z.string().regex(/^AW-\d+$/), labels: z.strictObject({ generate_lead: label, phone_call: label }), source: nativeSource }),
]);
export type GoogleAds = z.infer<typeof googleAdsSchema>;
const integrationsSchema = z.object({ google_ads: googleAdsSchema.nullable().default(null) });

export const readGoogleAds = (integrationsPath: string): GoogleAds | null =>
  integrationsSchema.parse(load(readFileSync(integrationsPath, "utf8"), { schema: CORE_SCHEMA })).google_ads;

// The blueprint scope the import builder applies: a native_tags record is in
// scope only for the advertising-landing-page blueprint (matched by basename,
// a trailing .md stripped); on any other or no blueprint it is ignored as
// absent. Every other record, and null, passes through unchanged. The return
// is the same reference, never a copy, so the record stays the Q4 reference.
export const scopeGoogleAdsByBlueprint = (googleAds: GoogleAds | null, blueprint: string | null | undefined): GoogleAds | null =>
  googleAds !== null && googleAds.method === "native_tags" && path.basename(blueprint ?? "", ".md") !== "advertising-landing-page" ? null : googleAds;

// The import file's Ads tags must agree with the record before any write. A
// null effective record (no record in the file, or native_tags scoped out by
// blueprint) rejects Ads tags exactly as ga4_import/none do; the matcher never
// requires tags, checks labels or reads record fields for it. The CLI runs
// this before client creation so a disagreement halts even when the run would
// die at credentials.
const assertAdsImportMatches = (container: ImportContainer, googleAds: GoogleAds | null): void => {
  const mismatches: string[] = rules.adsImportMismatches(container, googleAds);
  if (mismatches.length > 0) {
    throw new ApplyHalt("ADS_IMPORT_MISMATCH", `the import file's Google Ads tags disagree with the google_ads record: ${mismatches.join("; ")}`);
  }
};

type Kind = "variable" | "trigger" | "tag";
const KINDS: readonly Kind[] = ["variable", "trigger", "tag"];
// Tag types that load GA4 for a measurement ID or Google Ads for a
// conversion ID, with the name Tag Manager shows.
const CONFIG_TAG_LABEL: ReadonlyMap<string, string> = new Map([["dest_ga", "GA4 destination tag"], ["googtag", "Google tag"], ["gaawc", "legacy GA4 Configuration tag"], ["dest_aw", "Google Ads destination tag"]]);
const ID_KEY: Record<Kind, string> = { variable: "variableId", trigger: "triggerId", tag: "tagId" };
const COLLECTION: Record<Kind, string> = { variable: "variables", trigger: "triggers", tag: "tags" };
const IMPORT_ONLY_KEYS = new Set(["accountId", "containerId", "workspaceId", "variableId", "triggerId", "tagId", "fingerprint", "path", "tagManagerUrl", "parentFolderId"]);
const TRIGGER_REF_KEYS = ["firingTriggerId", "blockingTriggerId"] as const;
const UNCOMPARED_KEYS = new Set(["name", "notes", ...TRIGGER_REF_KEYS]);

type EnumTable = Record<string, string>;
const typedRules = rules as { NESTED_TYPE_ENUMS: EnumTable; TRIGGER_TYPE_ENUMS: EnumTable; ENUM_FIELD_VALUES: Record<string, EnumTable> };
const invert = (table: EnumTable): EnumTable => Object.fromEntries(Object.entries(table).map(([api, imported]) => [imported, api]));
const NESTED_TYPE_API = invert(typedRules.NESTED_TYPE_ENUMS);
const TRIGGER_TYPE_API = invert(typedRules.TRIGGER_TYPE_ENUMS);
const FIELD_API: Record<string, EnumTable> = Object.fromEntries(
  Object.entries(typedRules.ENUM_FIELD_VALUES).map(([field, table]) => [field, invert(table)]),
);

// The import file spells enums the console-import way (TEMPLATE, LINK_CLICK,
// ONCE_PER_EVENT); the REST API documents them camelCase (template,
// linkClick, oncePerEvent). The tables in gtm-import-rules.js map API to
// import spelling, so their inverse maps back.
const toApiValue = (value: JsonValue): JsonValue => {
  if (Array.isArray(value)) return value.map(toApiValue);
  if (value === null || typeof value !== "object") return value;
  return Object.fromEntries(Object.entries(value).map(([key, child]) => {
    if (key === "type" && typeof child === "string") return [key, NESTED_TYPE_API[child] ?? child];
    if (typeof child === "string" && FIELD_API[key] !== undefined) return [key, FIELD_API[key][child] ?? child];
    return [key, toApiValue(child)];
  }));
};

const text = (value: JsonValue | undefined): string => (typeof value === "string" ? value : "");
const ids = (value: JsonValue | undefined): string[] => (Array.isArray(value) ? value.map((id) => String(id)) : []);

// Import resource -> API request body. Trigger references are translated
// through `triggerIds` (import triggerId -> container triggerId); an
// unmapped reference halts instead of pointing at an unrelated trigger.
export const toApiResource = (kind: Kind, item: ImportResource, triggerIds: Map<string, string>): JsonObject => {
  const kept = Object.fromEntries(Object.entries(item).filter(([key]) => !IMPORT_ONLY_KEYS.has(key)));
  const converted = toApiValue(kept) as JsonObject;
  const type = kind === "trigger" && typeof item.type === "string" ? TRIGGER_TYPE_API[item.type] ?? item.type : item.type;
  const typed: JsonObject = type === undefined ? {} : { type };
  const refs: JsonObject = Object.fromEntries(TRIGGER_REF_KEYS.filter((key) => item[key] !== undefined).map((key) => [key, ids(item[key]).map((id) => {
    const mapped = triggerIds.get(id);
    if (mapped === undefined) throw new ApplyHalt("TRIGGER_ID_UNMAPPED", `${kind} "${item.name}" ${key} ${id} names no trigger in the import file`);
    return mapped;
  })]));
  return { ...converted, ...typed, ...refs, notes: SIGNATURE };
};

// CLICK_ELEMENT -> clickElement
export const builtInApiType = (importType: string): string =>
  importType.toLowerCase().replace(/_([a-z])/g, (_match, letter: string) => letter.toUpperCase());

// --- content comparison -----------------------------------------------------

// Leaf paths do not depend on list order: an entry with a string `key`
// (parameter, map entry) is addressed by that key. Any other entry (a table
// row, a trigger condition) becomes one leaf of its own sorted fields, so the
// fields of a row stay paired. A `key` that only repeats the field name
// (consentType.key) is skipped.
const leaves = (value: JsonValue, prefix: string, field = ""): string[] => {
  if (Array.isArray(value)) {
    return value.flatMap((child) => {
      const key = child !== null && typeof child === "object" && !Array.isArray(child) && typeof child.key === "string" ? child.key : "";
      return key === "" ? [`${prefix}[]=${JSON.stringify(leaves(child, "", "[]").sort())}`] : leaves(child, `${prefix}[${key}]`, "[]");
    });
  }
  if (value !== null && typeof value === "object") {
    return Object.entries(value)
      .filter(([key, child]) => key !== "key" || (field !== "[]" && child !== field))
      .flatMap(([key, child]) => leaves(child, `${prefix}.${key}`, key));
  }
  return [`${prefix}=${JSON.stringify(value)}`];
};

// Values Tag Manager may leave out of a stored resource because they are the
// default; an expected leaf holding one passes when the stored side has
// nothing at that path. A parameter left out for its default value also
// drops its type.
const DEFAULT_VALUES = new Set(['"false"', '"notSet"']);
const satisfied = (want: string, wanted: Set<string>, got: Set<string>, gotPaths: Set<string>): boolean => {
  if (got.has(want)) return true;
  const split = want.indexOf("=");
  const path = want.slice(0, split);
  if (DEFAULT_VALUES.has(want.slice(split + 1))) return !gotPaths.has(path);
  const parent = path.endsWith(".type") ? path.slice(0, -".type".length) : null;
  return parent !== null && !gotPaths.has(path) && !gotPaths.has(`${parent}.value`)
    && [...DEFAULT_VALUES].some((value) => wanted.has(`${parent}.value=${value}`));
};

type Shape = { key: string; fields: string[]; triggers: string[] };

const shapeOf = (kind: Kind, body: JsonObject, triggerNames: Map<string, string>): Shape => ({
  key: `${kind} "${text(body.name)}"`,
  fields: Object.entries(body).filter(([key]) => !UNCOMPARED_KEYS.has(key)).flatMap(([key, child]) => leaves(child, key)),
  triggers: TRIGGER_REF_KEYS.flatMap((key) => ids(body[key]).map((id) => `${key}:${triggerNames.get(id) ?? `#${id}`}`)).sort(),
});

type Expected = { shapes: Shape[]; builtIns: string[]; measurementId: string; awConfigId: string | null };

const expectedOf = (container: ImportContainer, measurementId: string, awConfigId: string | null): Expected => {
  const identity = new Map(container.trigger.map((trigger) => [text(trigger.triggerId), text(trigger.triggerId)]));
  const names = new Map(container.trigger.map((trigger) => [text(trigger.triggerId), trigger.name]));
  return {
    shapes: KINDS.flatMap((kind) => ({ variable: container.variable, trigger: container.trigger, tag: container.tag })[kind]
      .map((item) => shapeOf(kind, toApiResource(kind, item, identity), names))),
    builtIns: container.builtInVariable.map((entry) => builtInApiType(entry.type)),
    measurementId,
    awConfigId,
  };
};

// Every field the file sets must be stored with the same value (Google may
// add defaults); trigger references must match by trigger name; exactly one
// active config tag loads GA4 for the target ID (two send the page view twice).
export const contentDiff = (expected: Expected, version: JsonObject): string[] => {
  const triggerNames = new Map(objects(version.trigger).map((entry) => [text(entry.triggerId), text(entry.name)]));
  const entries = KINDS.flatMap((kind) => objects(version[kind]).map((entry) => ({ kind, entry, shape: shapeOf(kind, toApiValue(entry) as JsonObject, triggerNames) })));
  const stored = new Map(entries.map(({ shape }) => [shape.key, shape] as const));
  // A signed tag the expected shapes no longer name is retired: the version
  // holding it never matches, so a rerun rebuilds instead of reading back the
  // stale resources. Signed triggers and variables need no detection: they
  // are inert without their tag. Foreign unsigned resources never count.
  const expectedKeys = new Set(expected.shapes.map((shape) => shape.key));
  const retired = entries.filter(({ kind, entry, shape }) => kind === "tag" && text(entry.notes) === SIGNATURE && !expectedKeys.has(shape.key)).map(({ entry }) => `retired signed tag "${text(entry.name)}" (${text(entry.type)})`);
  const builtIns = new Set(objects(version.builtInVariable).map((entry) => text(entry.type)));
  const configTags = objects(version.tag).filter((entry) => CONFIG_TAG_LABEL.has(text(entry.type)) && entry.paused !== true
    && rules.configTagId(entry, objects(version.variable)) === expected.measurementId);
  const awConfigTags = expected.awConfigId === null ? [] : objects(version.tag).filter((entry) => CONFIG_TAG_LABEL.has(text(entry.type)) && entry.paused !== true
    && rules.configTagId(entry, objects(version.variable)) === expected.awConfigId);
  return [
    ...expected.shapes.flatMap((want) => {
      const got = stored.get(want.key);
      if (got === undefined) return [`missing ${want.key}`];
      const fields = new Set(got.fields);
      const paths = new Set(got.fields.map((field) => field.slice(0, field.indexOf("="))));
      const wanted = new Set(want.fields);
      const changed = want.fields.filter((field) => !satisfied(field, wanted, fields, paths)).map((field) => `${want.key} ${field}`);
      const refs = want.triggers.join(",") === got.triggers.join(",") ? [] : [`${want.key} triggers ${got.triggers.join(",") || "none"} (want ${want.triggers.join(",")})`];
      return [...changed, ...refs];
    }),
    ...retired,
    ...expected.builtIns.filter((type) => !builtIns.has(type)).map((type) => `missing built-in ${type}`),
    ...(configTags.length === 1 ? [] : [`${configTags.length} active config tags for ${expected.measurementId} (want 1)`]),
    ...(expected.awConfigId === null || awConfigTags.length === 1 ? [] : [`${awConfigTags.length} active config tags for ${expected.awConfigId} (want 1)`]),
  ];
};

// --- API steps ----------------------------------------------------------------

export type AppliedResource = { name: string; id: string };
export type GoogleAdsOutput =
  | { method: "ga4_import"; customer_id: string; link: string }
  | { method: "none"; source: string }
  | { method: "native_tags"; conversion_id: string; labels: { generate_lead: string; phone_call: string } };
export type ApplyRun = "built" | "published-existing" | "readback-only";

export type ApplyOutputs = {
  $schema: "analytics-outputs-v2";
  generated: string;
  mode: "apply";
  run: ApplyRun;
  container: { container_id: string; container_path: string; public_id: string };
  property: { property_id: string; property_name: string };
  data_stream: { stream_id: string; measurement_id: string };
  workspace: { name: string; deleted_by_version: true } | null;
  version: { published_version: string; previous_version: string | null };
  built_in_variables_enabled: string[];
  variables_created: AppliedResource[];
  triggers_created: AppliedResource[];
  tags_created: AppliedResource[];
  conversions_marked: string[];
  google_ads: GoogleAdsOutput | null;
  readback: { live_version: string; content_differences: string[]; key_events_missing: string[]; matched: boolean };
};

const readJsonFile = (file: string): JsonValue => JSON.parse(readFileSync(file, "utf8")) as JsonValue;

const listAll = async (client: GoogleClient, url: string, field: string): Promise<JsonObject[]> => {
  const collected: JsonObject[] = [];
  let pageToken = "";
  do {
    const separator = url.includes("?") ? "&" : "?";
    const page = (await client.request("GET", pageToken === "" ? url : `${url}${separator}pageToken=${encodeURIComponent(pageToken)}`)).json;
    collected.push(...objects(page[field]));
    pageToken = text(page.nextPageToken);
  } while (pageToken !== "");
  return collected;
};

const keyEventsUrl = (targets: ResolvedTargets): string => `${GA4_ADMIN_API}/${targets.propertyName}/keyEvents`;

const listKeyEvents = async (client: GoogleClient, targets: ResolvedTargets): Promise<Set<string>> =>
  new Set((await listAll(client, `${keyEventsUrl(targets)}?pageSize=200`, "keyEvents")).map((entry) => text(entry.eventName)));

const digits = (value: string): string => value.replace(/\D/g, "");

// ga4_import needs a GA4 Google Ads link for the record's customer ID so the
// key events can be imported into Google Ads as conversions.
const googleAdsOutput = async (client: GoogleClient, targets: ResolvedTargets, googleAds: GoogleAds | null): Promise<GoogleAdsOutput | null> => {
  if (googleAds === null) return null;
  if (googleAds.method === "none") return { method: "none", source: googleAds.source };
  // native_tags needs no Google Ads link: the conversions fire in the
  // browser, so no link read happens at all.
  if (googleAds.method === "native_tags") return { method: "native_tags", conversion_id: googleAds.conversion_id, labels: googleAds.labels };
  const customerId = digits(googleAds.customer_id);
  const links = await listAll(client, `${GA4_ADMIN_API}/${targets.propertyName}/googleAdsLinks?pageSize=200`, "googleAdsLinks");
  const link = links.find((entry) => digits(text(entry.customerId)) === customerId);
  if (link === undefined) {
    throw new ApplyHalt("ADS_LINK_MISSING", `${targets.propertyName} has no Google Ads link for customer ${googleAds.customer_id} (links: ${links.map((entry) => text(entry.customerId)).join(", ") || "none"}); link the Google Ads account in GA4 Admin > Product links > Google Ads links, then rerun`);
  }
  return { method: "ga4_import", customer_id: customerId, link: text(link.name) };
};

const ensureKeyEvents = async (client: GoogleClient, targets: ResolvedTargets, conversions: string[]): Promise<void> => {
  const existing = await listKeyEvents(client, targets);
  for (const eventName of conversions.filter((name) => !existing.has(name))) {
    await client.request("POST", keyEventsUrl(targets), { eventName, countingMethod: "ONCE_PER_EVENT" }, [409]);
  }
};

// A never-published container reports no version or version "0".
const versionId = (version: JsonObject): string | null => {
  const id = text(version.containerVersionId);
  return id === "" || id === "0" ? null : id;
};

// Reuses the workspace an earlier failed run left (deleting a workspace needs
// a delete scope the token does not carry), synced onto the latest version.
const applyWorkspace = async (client: GoogleClient, containerPath: string): Promise<string> => {
  const workspaces = await listAll(client, `${GTM_API}/${containerPath}/workspaces`, "workspace");
  const left = workspaces.find((entry) => entry.name === WORKSPACE_NAME);
  if (left === undefined) {
    return text((await client.request("POST", `${GTM_API}/${containerPath}/workspaces`, { name: WORKSPACE_NAME, description: SIGNATURE })).json.path);
  }
  const workspacePath = text(left.path);
  const synced = (await client.request("POST", `${GTM_API}/${workspacePath}:sync`)).json;
  const status = synced.syncStatus;
  const broken = status !== null && typeof status === "object" && !Array.isArray(status) && (status.mergeConflict === true || status.syncError === true);
  if (broken || objects(synced.mergeConflict).length > 0) {
    throw new ApplyHalt("WORKSPACE_SYNC_FAILED", `sync of ${workspacePath} returned ${JSON.stringify(synced)}; delete the "${WORKSPACE_NAME}" workspace in Tag Manager, then rerun`);
  }
  return workspacePath;
};

// The value of a resource's named parameter, or undefined when it is absent.
const parameterValue = (resource: JsonObject, key: string): JsonValue | undefined =>
  objects(resource.parameter).find((entry) => entry.key === key)?.value;

// Foreign unpaused Google Ads resources that double-count the record's
// conversions: a config tag already loading the AW ID, or a conversion tag
// for the same conversion ID and either recorded label. Paused tags, other
// IDs, other labels, non-constant variable references and conversion linkers
// can never double-count and are ignored.
const foreignAdsDuplicates = (tags: JsonObject[], variables: JsonObject[], googleAds: Extract<GoogleAds, { method: "native_tags" }>): string[] => {
  const conversionDigits = googleAds.conversion_id.slice("AW-".length);
  const labels: readonly string[] = Object.values(googleAds.labels);
  return tags.flatMap((entry) => {
    if (text(entry.notes) === SIGNATURE || entry.paused === true) return [];
    const name = `tag "${text(entry.name)}"`;
    if (CONFIG_TAG_LABEL.has(text(entry.type)) && rules.configTagId(entry, variables) === googleAds.conversion_id) {
      return [`${name} already loads ${googleAds.conversion_id}`];
    }
    if (text(entry.type) === "awct" && rules.resolveConstant(parameterValue(entry, "conversionId"), variables) === conversionDigits
      && labels.includes(text(rules.resolveConstant(parameterValue(entry, "conversionLabel"), variables)))) {
      return [`${name} already counts conversion ${conversionDigits}/${text(rules.resolveConstant(parameterValue(entry, "conversionLabel"), variables))}`];
    }
    return [];
  });
};

const build = async (client: GoogleClient, targets: ResolvedTargets, container: ImportContainer, expected: Expected, now: Date): Promise<JsonObject> => {
  const workspacePath = await applyWorkspace(client, targets.containerPath);
  const workspaceUrl = `${GTM_API}/${workspacePath}`;

  const listed: Record<Kind, JsonObject[]> = { variable: [], trigger: [], tag: [] };
  for (const kind of KINDS) listed[kind] = await listAll(client, `${workspaceUrl}/${COLLECTION[kind]}`, kind);
  const wanted: Record<Kind, ImportResource[]> = { variable: container.variable, trigger: container.trigger, tag: container.tag };
  const conflicts = KINDS.flatMap((kind) => {
    const foreign = new Set(listed[kind].filter((entry) => text(entry.notes) !== SIGNATURE).map((entry) => text(entry.name)));
    return wanted[kind].filter((item) => foreign.has(item.name)).map((item) => `${kind} "${item.name}"`);
  });
  if (conflicts.length > 0) {
    throw new ApplyHalt("RESOURCE_NAME_CONFLICT", `${targets.publicContainerId} already has ${conflicts.join(", ")} not created by this skill; rename or remove them in Tag Manager, then rerun`);
  }
  // A second active config tag for the same ID would send the page view twice,
  // and Tag Manager will not compile a version holding two.
  const duplicates = listed.tag.flatMap((entry) => {
    const label = CONFIG_TAG_LABEL.get(text(entry.type));
    return label !== undefined && text(entry.notes) !== SIGNATURE && entry.paused !== true && rules.configTagId(entry, listed.variable) === targets.measurementId
      ? [`tag "${text(entry.name)}" (${text(entry.type)}, ${label})`]
      : [];
  });
  if (duplicates.length > 0) {
    throw new ApplyHalt("DUPLICATE_GOOGLE_TAG", `${targets.publicContainerId} already has ${duplicates.join(", ")} for ${targets.measurementId}, not created by this skill; remove or pause it in Tag Manager, or decline the API path, then rerun`);
  }
  // Replace this skill's own resources: tags first (they reference
  // triggers), then triggers, then variables.
  const own = (kind: Kind): JsonObject[] => listed[kind].filter((entry) => text(entry.notes) === SIGNATURE);
  for (const entry of [...own("tag"), ...own("trigger"), ...own("variable")]) {
    await client.request("DELETE", `${GTM_API}/${text(entry.path)}`);
  }

  const enabled = new Set((await listAll(client, `${workspaceUrl}/built_in_variables`, "builtInVariable")).map((entry) => text(entry.type)));
  const toEnable = expected.builtIns.filter((type) => !enabled.has(type));
  if (toEnable.length > 0) {
    await client.request("POST", `${workspaceUrl}/built_in_variables?${toEnable.map((type) => `type=${type}`).join("&")}`);
  }

  // Config tags post before every other tag: creating an awct first makes
  // Tag Manager add its own unsigned destination tag (probe P9), and the
  // import file's own order is not relied on. File order holds inside each
  // group.
  const orderedTags = [...wanted.tag.filter((item) => CONFIG_TAG_LABEL.has(text(item.type))), ...wanted.tag.filter((item) => !CONFIG_TAG_LABEL.has(text(item.type)))];
  const triggerIds = new Map<string, string>();
  for (const kind of KINDS) {
    for (const item of kind === "tag" ? orderedTags : wanted[kind]) {
      const created = (await client.request("POST", `${workspaceUrl}/${COLLECTION[kind]}`, toApiResource(kind, item, triggerIds))).json;
      const id = text(created[ID_KEY[kind]]);
      if (id === "") throw new GoogleApiHalt("GOOGLE_API_ERROR", "POST", `${workspaceUrl}/${COLLECTION[kind]}`, 200, `created ${kind} "${item.name}" has no ${ID_KEY[kind]}: ${JSON.stringify(created)}`);
      if (kind === "trigger") triggerIds.set(text(item.triggerId), id);
    }
  }

  const versionName = `Tamdoma analytics ${now.toISOString().slice(0, 10)}`;
  const created = (await client.request("POST", `${workspaceUrl}:create_version`, { name: versionName, notes: SIGNATURE })).json;
  const sync = created.syncStatus;
  const syncBroken = sync !== null && typeof sync === "object" && !Array.isArray(sync) && (sync.mergeConflict === true || sync.syncError === true);
  const version = created.containerVersion;
  if (created.compilerError === true || syncBroken || version === null || typeof version !== "object" || Array.isArray(version)) {
    throw new ApplyHalt("VERSION_COMPILE_FAILED", `create_version on ${workspacePath} returned ${JSON.stringify(created)}; nothing was published, fix the import file or the conflicting container resource and rerun (the workspace is synced and this skill's resources replaced)`);
  }
  const differences = contentDiff(expected, version);
  if (differences.length > 0) {
    throw new ApplyHalt("VERSION_CONTENT_MISMATCH", `version ${text(version.containerVersionId)} does not store what was sent; nothing was published: ${differences.join("; ")}`);
  }
  return version;
};

const publish = async (client: GoogleClient, version: JsonObject): Promise<void> => {
  const published = (await client.request("POST", `${GTM_API}/${text(version.path)}:publish`)).json;
  if (published.compilerError === true) {
    throw new ApplyHalt("PUBLISH_FAILED", `publish of version ${text(version.containerVersionId)} returned ${JSON.stringify(published)}`);
  }
};

export const runApply = async (client: GoogleClient, deliverableDir: string, now: Date, googleAds: GoogleAds | null): Promise<ApplyOutputs> => {
  rmSync(path.join(deliverableDir, "outputs.json"), { force: true });
  const branch = branchSchema.parse(readJsonFile(path.join(deliverableDir, "analytics-apply-branch.json")));
  if (branch.decision !== "apply-elected") {
    throw new ApplyHalt("BRANCH_NOT_APPLY", `analytics-apply-branch.json decision is ${branch.decision}`);
  }
  const container = importFileSchema.parse(readJsonFile(path.join(deliverableDir, "gtm-container-import.json"))).containerVersion;
  const conversions = desiredStateSchema.parse(readJsonFile(path.join(deliverableDir, "gtm-desired-state.json"))).conversions;
  const awConfigId = googleAds !== null && googleAds.method === "native_tags" ? googleAds.conversion_id : null;
  const expected = expectedOf(container, branch.existing_targets.ga4_measurement_id, awConfigId);

  assertAdsImportMatches(container, googleAds);

  const targets = await resolveTargets(client, {
    gtmContainerPublicId: branch.existing_targets.gtm_container_public_id,
    ga4PropertyId: branch.existing_targets.ga4_property_id,
    ga4MeasurementId: branch.existing_targets.ga4_measurement_id,
  });
  const containerUrl = `${GTM_API}/${targets.containerPath}`;

  const live = await client.request("GET", `${containerUrl}/versions:live`, undefined, [404]);
  const liveId = live.status === 200 ? versionId(live.json) : null;

  const header = await client.request("GET", `${containerUrl}/version_headers:latest`, undefined, [404]);
  const latestId = header.status === 200 && header.json.deleted !== true ? versionId(header.json) : null;
  const latest = latestId !== null && latestId !== liveId ? (await client.request("GET", `${containerUrl}/versions/${latestId}`)).json : null;

  // Foreign Ads resources that would double-count halt before any write;
  // they are read from the newest version, the state the build builds on.
  const newest = latest ?? (liveId !== null ? live.json : null);
  if (googleAds !== null && googleAds.method === "native_tags" && newest !== null) {
    const adsDuplicates = foreignAdsDuplicates(objects(newest.tag), objects(newest.variable), googleAds);
    if (adsDuplicates.length > 0) {
      throw new ApplyHalt("DUPLICATE_GOOGLE_TAG", `${targets.publicContainerId} already has ${adsDuplicates.join(", ")}, not created by this skill; remove it in Tag Manager, then rerun`);
    }
  }

  // Read-only Google Ads link check before any change.
  const ads = await googleAdsOutput(client, targets, googleAds);

  // GA4 first: a GA4 permission failure changes nothing in Tag Manager.
  await ensureKeyEvents(client, targets, conversions);

  const ours = (version: JsonObject): boolean => text(version.description) === SIGNATURE && contentDiff(expected, version).length === 0;

  // A new workspace starts from the newest version, so building on a newer
  // version someone else saved would publish their unpublished changes.
  // Compare each resource collection as a set and preserve nested list order.
  const versionResources = (version: JsonObject): Record<string, ReadonlySet<JsonValue>> =>
    Object.fromEntries(Object.entries(version).flatMap<[string, ReadonlySet<JsonValue>]>(([key, resources]) =>
      Array.isArray(resources) && resources.length > 0 ? [[key, new Set<JsonValue>(resources)]] : []));
  const buildOnLive = async (): Promise<JsonObject> => {
    if (latest !== null && text(latest.description) !== SIGNATURE
      && !Bun.deepEquals(versionResources(latest), versionResources(liveId !== null ? live.json : {}), true)) {
      throw new ApplyHalt("UNPUBLISHED_VERSION_AHEAD", `version ${latestId} is newer than live version ${liveId ?? "none"}, was not made by this skill and holds different resources; nothing was changed. Publish it, or in Tag Manager Versions use Set as Latest Version on the live version, then rerun`);
    }
    return build(client, targets, container, expected, now);
  };
  const plan: { run: ApplyRun; version: JsonObject; previous: string | null } =
    liveId !== null && ours(live.json)
      ? { run: "readback-only", version: live.json, previous: null }
      : latest !== null && ours(latest)
        ? { run: "published-existing", version: latest, previous: liveId }
        : { run: "built", version: await buildOnLive(), previous: liveId };
  if (plan.run !== "readback-only") await publish(client, plan.version);
  const publishedId = text(plan.version.containerVersionId);

  const liveAfter = (await client.request("GET", `${containerUrl}/versions:live`)).json;
  const differences = contentDiff(expected, liveAfter);
  const keyEvents = await listKeyEvents(client, targets);
  const keyEventsMissing = conversions.filter((name) => !keyEvents.has(name));
  const liveVersion = text(liveAfter.containerVersionId);
  const matched = liveVersion === publishedId && differences.length === 0 && keyEventsMissing.length === 0;
  const liveOwn = (kind: Kind): AppliedResource[] =>
    objects(liveAfter[kind]).filter((entry) => text(entry.notes) === SIGNATURE).map((entry) => ({ name: text(entry.name), id: text(entry[ID_KEY[kind]]) }));

  const outputs: ApplyOutputs = {
    $schema: "analytics-outputs-v2",
    generated: now.toISOString(),
    mode: "apply",
    run: plan.run,
    container: { container_id: targets.containerId, container_path: targets.containerPath, public_id: targets.publicContainerId },
    property: { property_id: targets.propertyId, property_name: targets.propertyName },
    data_stream: { stream_id: targets.streamId, measurement_id: targets.measurementId },
    workspace: plan.run === "built" ? { name: WORKSPACE_NAME, deleted_by_version: true } : null,
    version: { published_version: publishedId, previous_version: plan.previous },
    built_in_variables_enabled: expected.builtIns,
    variables_created: liveOwn("variable"),
    triggers_created: liveOwn("trigger"),
    tags_created: liveOwn("tag"),
    conversions_marked: conversions,
    google_ads: ads,
    readback: { live_version: liveVersion, content_differences: differences, key_events_missing: keyEventsMissing, matched },
  };
  writeFileSync(path.join(deliverableDir, "outputs.json"), `${JSON.stringify(outputs, null, 2)}\n`);
  if (!matched) {
    throw new ApplyHalt("READBACK_MISMATCH", `live version ${liveVersion} (published ${publishedId}); differences: ${differences.join("; ") || "none"}; missing key events: ${keyEventsMissing.join(", ") || "none"}`);
  }
  return outputs;
};

export const runSummary = (outputs: ApplyOutputs): string =>
  outputs.run === "readback-only"
    ? `readback-only: live version ${outputs.readback.live_version} on ${outputs.container.public_id} matched the import file`
    : `published version ${outputs.version.published_version} on ${outputs.container.public_id}; readback matched`;

// The header's Mode and API Mode lines describe the latest run.
export const applyLogHeader = (log: string): string =>
  log.replace(/^Mode: .*$/m, "Mode: apply").replace(/^API Mode: .*$/m, "API Mode: enabled");

export const appendApiLog = (deliverableDir: string, outputs: ApplyOutputs): void => {
  const logPath = path.join(deliverableDir, "api-log.md");
  writeFileSync(logPath, existsSync(logPath) ? applyLogHeader(readFileSync(logPath, "utf8")) : "# API Log\n\nMode: apply\nAPI Mode: enabled\n");
  appendFileSync(logPath, [
    "",
    `## Apply elected (${outputs.generated}, run: ${outputs.run})`,
    `- Container: ${outputs.container.public_id} (${outputs.container.container_path})`,
    `- ${runSummary(outputs)}`,
    `- Built-in variables: ${outputs.built_in_variables_enabled.join(", ") || "none"}`,
    `- Variables: ${outputs.variables_created.length}, triggers: ${outputs.triggers_created.length}, tags: ${outputs.tags_created.length}`,
    `- Key events: ${outputs.conversions_marked.join(", ") || "none"}`,
    `- Readback: live version ${outputs.readback.live_version}, matched=${outputs.readback.matched}`,
    "",
  ].join("\n"));
};

if (import.meta.main) {
  const { values } = parseArgs({ options: { "deliverable-dir": { type: "string" }, "integrations-path": { type: "string" }, blueprint: { type: "string" } }, strict: true });
  const deliverableDir = values["deliverable-dir"];
  const integrationsPath = values["integrations-path"];
  if (deliverableDir === undefined || integrationsPath === undefined) throw new Error("usage: apply-gtm-api.ts --deliverable-dir <dir> --integrations-path <google-analytics.yaml> [--blueprint <blueprint>]");
  const dir = path.resolve(deliverableDir);
  rmSync(path.join(dir, "outputs.json"), { force: true });
  const googleAds = scopeGoogleAdsByBlueprint(readGoogleAds(integrationsPath), values.blueprint);
  Promise.resolve()
    .then(() => {
      assertAdsImportMatches(importFileSchema.parse(readJsonFile(path.join(dir, "gtm-container-import.json"))).containerVersion, googleAds);
    })
    .then(() => createGoogleClient())
    .then((client) => runApply(client, dir, new Date(), googleAds))
    .then((outputs) => {
      appendApiLog(dir, outputs);
      console.log(`analytics-apply: ${runSummary(outputs)}`);
    })
    .catch((error: Error) => {
      if (!(error instanceof GoogleApiHalt) && !(error instanceof TargetHalt) && !(error instanceof ApplyHalt)) throw error;
      console.error(error.message);
      process.exit(1);
    });
}
