/**
 * content-update.ts -- plan and apply stored-value fixes through EmDash REST.
 *
 * Library only: no CLI, no file writes. Every function reads EMDASH_TOKEN
 * from env at call time via resolveSecret and redacts errors. Every REST
 * call appends {method, path, body} to requestLog with the token redacted.
 * PUT bodies come from one helper returning {data,_rev} or {seo,_rev}.
 */

import { readFileSync } from "node:fs";
import { redact, resolveSecret } from "../../_shared/libraries/secret-env";
import { decodeHtml } from "../../../../shared/html-entities";

export const requestLog: Array<{ method: string; path: string; body: unknown }> = [];

export function clearRequestLog(): void {
  requestLog.length = 0;
}

export interface ContentFixRequest {
  dataPath: string;
  sectionId?: string;
  field: string;
  newValue: unknown;
}

export interface PlanContentFixesInput {
  siteUrl: string;
  entryMapPath: string;
  fixes: ContentFixRequest[];
}

export interface PlannedEmdashFix {
  owner: "emdash";
  collection: string;
  entryId: string;
  rev: string;
  fieldPath: string;
  oldValue: unknown;
  newValue: unknown;
  dataPath: string;
  field: string;
  sectionId?: string;
  blockKey?: string;
  kind: "data" | "seo";
  route: string;
  hasPendingDraft: boolean;
}

export interface PlannedCodeFix {
  owner: "code";
  dataPath: string;
  field: string;
  newValue: unknown;
  sectionId?: string;
  reason: string;
}

export interface PlannedPendingDraftFix {
  owner: "emdash";
  status: "returned_for_review";
  reason: "pending_draft";
  collection: string;
  entryId: string;
  rev: string;
  fieldPath: string;
  oldValue: unknown;
  newValue: unknown;
  dataPath: string;
  field: string;
}

export type PlannedContentFix = PlannedEmdashFix | PlannedCodeFix | PlannedPendingDraftFix;

export interface ContentFixPlan {
  items: PlannedContentFix[];
}

export type ContentFixResult =
  | {
      status: "applied";
      owner: "emdash";
      collection: string;
      entryId: string;
      revAfterPublish: string;
      revAfterPut: string;
      updatedAtOrRevisionId: string;
      fieldPath: string;
      oldValue: unknown;
      newValue: unknown;
      dataPath: string;
      field: string;
    }
  | {
      status: "returned_for_review";
      reason: "conflict" | "locked" | "pending_draft" | "value_changed";
      owner: string;
      collection?: string;
      entryId?: string;
      fieldPath?: string;
      dataPath?: string;
      field?: string;
      detail?: string;
    };

export interface PublishedRevision {
  rev: string;
  updatedAt: string;
  revisionId: string | null;
  item: Record<string, unknown>;
}

export interface ServedPagePoll {
  at: string;
  status: number;
  cfCacheStatus: string | null;
  age: string | null;
  foundPresent: string[];
  missingPresent: string[];
  foundAbsent: string[];
}

export interface ServedPageProof {
  ok: boolean;
  url: string;
  polls: ServedPagePoll[];
}

export interface MenuItemValue {
  label?: string;
  customUrl?: string;
  target?: string;
  titleAttr?: string;
  cssClasses?: string;
  sortOrder?: number;
}

export type SurfaceWriteResult =
  | {
      status: "applied";
      menu?: string;
      itemId?: string;
      key?: string;
      mediaId?: string;
      oldValue: unknown;
      newValue: unknown;
    }
  | {
      status: "returned_for_review";
      reason: "conflict" | "locked" | "pending_draft" | "value_changed";
      menu?: string;
      itemId?: string;
      key?: string;
      mediaId?: string;
      detail?: string;
    };

export interface SeoOverride {
  collection: string;
  entryId: string;
  route: string;
  canonical: string | null;
  noIndex: boolean;
  reasons: Array<"canonical_differs" | "noindex">;
}

interface EntryMapBlock {
  key: string;
  section_id: string;
}

interface EntryMapRecord {
  route: string;
  data_file: string;
  collection: string;
  entry_id: string;
  blocks: EntryMapBlock[];
}

class ContentUpdateError extends Error {
  readonly code: string;
  readonly method: string;
  readonly path: string;
  readonly status: number;
  readonly body: string;
  readonly emdashCode: string | null;
  constructor(input: { code: string; method: string; path: string; status: number; body: string; emdashCode: string | null; message: string }) {
    super(input.message);
    this.name = "ContentUpdateError";
    this.code = input.code;
    this.method = input.method;
    this.path = input.path;
    this.status = input.status;
    this.body = input.body;
    this.emdashCode = input.emdashCode;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function siteBase(siteUrl: string): string {
  return siteUrl.replace(/\/+$/, "");
}

function redactedBodyForLog(body: unknown): unknown {
  if (body === undefined) return undefined;
  return JSON.parse(redact(JSON.stringify(body))) as unknown;
}

function buildPutBody(input: { kind: "data"; data: Record<string, unknown>; rev: string } | { kind: "seo"; seo: Record<string, unknown>; rev: string }): Record<string, unknown> {
  if (input.kind === "data") return { data: input.data, _rev: input.rev };
  return { seo: input.seo, _rev: input.rev };
}

function toSnakeSegment(segment: string): string {
  return segment.replace(/[A-Z]/g, (c: string): string => "_" + c.toLowerCase());
}

function parseFieldPath(field: string): Array<string | number> {
  return field.split(".").map((seg: string): string | number => {
    if (/^\d+$/.test(seg)) return Number(seg);
    return toSnakeSegment(seg);
  });
}

function getPath(root: unknown, segments: Array<string | number>): unknown {
  let node: unknown = root;
  for (const seg of segments) {
    if (typeof seg === "number") {
      if (!Array.isArray(node)) return undefined;
      node = node[seg];
    } else {
      if (!isRecord(node)) return undefined;
      node = node[seg];
    }
    if (node === undefined) return undefined;
  }
  return node;
}

function setPath(root: Record<string, unknown>, segments: Array<string | number>, value: unknown): boolean {
  let node: unknown = root;
  for (let i = 0; i < segments.length - 1; i++) {
    const seg: string | number = segments[i] as string | number;
    if (typeof seg === "number") {
      if (!Array.isArray(node)) return false;
      node = (node as unknown[])[seg];
    } else {
      if (!isRecord(node)) return false;
      node = (node as Record<string, unknown>)[seg];
    }
    if (node === undefined || node === null) return false;
  }
  const last: string | number = segments[segments.length - 1] as string | number;
  if (typeof last === "number") {
    if (!Array.isArray(node)) return false;
    (node as unknown[])[last] = value;
    return true;
  }
  if (!isRecord(node)) return false;
  (node as Record<string, unknown>)[last] = value;
  return true;
}

function readEntryMap(entryMapPath: string): EntryMapRecord[] {
  const raw: string = readFileSync(entryMapPath, "utf8");
  const parsed: unknown = JSON.parse(raw) as unknown;
  if (!Array.isArray(parsed)) throw new Error("ENTRY_MAP_INVALID: " + entryMapPath + " is not an array");
  const out: EntryMapRecord[] = [];
  for (const row of parsed) {
    if (!isRecord(row)) continue;
    if (typeof row["route"] !== "string" || typeof row["data_file"] !== "string" || typeof row["collection"] !== "string" || typeof row["entry_id"] !== "string" || !Array.isArray(row["blocks"])) continue;
    const blocks: EntryMapBlock[] = [];
    for (const b of row["blocks"] as unknown[]) {
      if (!isRecord(b) || typeof b["key"] !== "string" || typeof b["section_id"] !== "string") continue;
      blocks.push({ key: b["key"] as string, section_id: b["section_id"] as string });
    }
    out.push({ route: row["route"] as string, data_file: row["data_file"] as string, collection: row["collection"] as string, entry_id: row["entry_id"] as string, blocks });
  }
  return out;
}

function emdashCodeFromBody(text: string): string | null {
  try {
    const parsed: unknown = JSON.parse(text) as unknown;
    if (isRecord(parsed) && isRecord(parsed["error"]) && typeof parsed["error"]["code"] === "string") {
      return parsed["error"]["code"] as string;
    }
  } catch {
    // not JSON
  }
  return null;
}

async function authedJson(siteUrl: string, method: string, apiPath: string, body: unknown): Promise<Record<string, unknown>> {
  const token: string = resolveSecret("EMDASH_TOKEN");
  requestLog.push({ method, path: apiPath, body: redactedBodyForLog(body) });
  const url: string = siteBase(siteUrl) + apiPath;
  const headers: Record<string, string> = { Authorization: "Bearer " + token };
  const init: RequestInit = { method, headers };
  if (method === "PUT" || method === "POST") {
    headers["X-EmDash-Request"] = "1";
    if (body !== undefined) {
      headers["Content-Type"] = "application/json";
      init.body = JSON.stringify(body);
    }
  }
  let res: Response;
  try {
    res = await fetch(url, init);
  } catch (error: unknown) {
    const message: string = error instanceof Error ? error.message : String(error);
    throw new ContentUpdateError({
      code: "EMDASH_REQUEST_FAILED",
      method,
      path: apiPath,
      status: 0,
      body: "",
      emdashCode: null,
      message: redact("EMDASH_REQUEST_FAILED: " + method + " " + apiPath + " fetch failed: " + message),
    });
  }
  const text: string = await res.text();
  if (!res.ok) {
    const truncated: string = redact(text).slice(0, 500);
    const emdashCode: string | null = emdashCodeFromBody(text);
    throw new ContentUpdateError({
      code: emdashCode ?? "EMDASH_REQUEST_FAILED",
      method,
      path: apiPath,
      status: res.status,
      body: truncated,
      emdashCode,
      message: "EMDASH_REQUEST_FAILED: " + method + " " + apiPath + " status " + String(res.status) + ": " + truncated,
    });
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(text) as unknown;
  } catch {
    throw new ContentUpdateError({
      code: "EMDASH_ENVELOPE_DRIFT",
      method,
      path: apiPath,
      status: res.status,
      body: redact(text).slice(0, 500),
      emdashCode: null,
      message: redact("EMDASH_ENVELOPE_DRIFT: " + method + " " + apiPath + " returned non-JSON"),
    });
  }
  if (!isRecord(parsed)) {
    throw new ContentUpdateError({
      code: "EMDASH_ENVELOPE_DRIFT",
      method,
      path: apiPath,
      status: res.status,
      body: redact(text).slice(0, 500),
      emdashCode: null,
      message: redact("EMDASH_ENVELOPE_DRIFT: " + method + " " + apiPath + " returned non-object JSON"),
    });
  }
  return parsed;
}

function dataOf(envelope: Record<string, unknown>, method: string, apiPath: string): Record<string, unknown> {
  const data: unknown = envelope["data"];
  if (!isRecord(data)) {
    throw new ContentUpdateError({
      code: "EMDASH_ENVELOPE_DRIFT",
      method,
      path: apiPath,
      status: 200,
      body: "",
      emdashCode: null,
      message: redact("EMDASH_ENVELOPE_DRIFT: " + method + " " + apiPath + " envelope has no data object"),
    });
  }
  return data;
}

async function getEntry(siteUrl: string, collection: string, id: string): Promise<{ item: Record<string, unknown>; rev: string }> {
  const apiPath: string = "/_emdash/api/content/" + encodeURIComponent(collection) + "/" + id;
  const envelope: Record<string, unknown> = await authedJson(siteUrl, "GET", apiPath, undefined);
  const data: Record<string, unknown> = dataOf(envelope, "GET", apiPath);
  const item: unknown = data["item"];
  const rev: unknown = data["_rev"];
  if (!isRecord(item) || typeof rev !== "string" || rev === "") {
    throw new ContentUpdateError({
      code: "EMDASH_ENVELOPE_DRIFT",
      method: "GET",
      path: apiPath,
      status: 200,
      body: "",
      emdashCode: null,
      message: redact("EMDASH_ENVELOPE_DRIFT: GET " + apiPath + " has no item/_rev"),
    });
  }
  return { item, rev };
}

async function getCompare(siteUrl: string, collection: string, id: string): Promise<{ hasChanges: boolean }> {
  const apiPath: string = "/_emdash/api/content/" + encodeURIComponent(collection) + "/" + id + "/compare";
  const envelope: Record<string, unknown> = await authedJson(siteUrl, "GET", apiPath, undefined);
  const data: Record<string, unknown> = dataOf(envelope, "GET", apiPath);
  const hasChanges: unknown = data["hasChanges"];
  if (typeof hasChanges !== "boolean") {
    throw new ContentUpdateError({
      code: "EMDASH_ENVELOPE_DRIFT",
      method: "GET",
      path: apiPath,
      status: 200,
      body: "",
      emdashCode: null,
      message: redact("EMDASH_ENVELOPE_DRIFT: GET " + apiPath + " has no hasChanges boolean"),
    });
  }
  return { hasChanges };
}

function isSeoField(field: string): boolean {
  return field === "seo.title" || field === "seo.description";
}

export async function planContentFixes(input: PlanContentFixesInput): Promise<ContentFixPlan> {
  const map: EntryMapRecord[] = readEntryMap(input.entryMapPath);
  const items: PlannedContentFix[] = [];
  for (const fix of input.fixes) {
    const record: EntryMapRecord | undefined = map.find((r: EntryMapRecord): boolean => r.data_file === fix.dataPath);
    if (record === undefined) {
      items.push({ owner: "code", dataPath: fix.dataPath, field: fix.field, newValue: fix.newValue, sectionId: fix.sectionId, reason: "unmapped dataPath" });
      continue;
    }
    if (isSeoField(fix.field)) {
      const sub: string = fix.field.slice("seo.".length);
      const live = await getEntry(input.siteUrl, record.collection, record.entry_id);
      const seo: unknown = live.item["seo"];
      const oldValue: unknown = isRecord(seo) ? seo[sub] ?? null : null;
      const compare = await getCompare(input.siteUrl, record.collection, record.entry_id);
      if (compare.hasChanges === true) {
        items.push({
          owner: "emdash",
          status: "returned_for_review",
          reason: "pending_draft",
          collection: record.collection,
          entryId: record.entry_id,
          rev: live.rev,
          fieldPath: fix.field,
          oldValue,
          newValue: fix.newValue,
          dataPath: fix.dataPath,
          field: fix.field,
        });
        continue;
      }
      items.push({
        owner: "emdash",
        collection: record.collection,
        entryId: record.entry_id,
        rev: live.rev,
        fieldPath: fix.field,
        oldValue,
        newValue: fix.newValue,
        dataPath: fix.dataPath,
        field: fix.field,
        kind: "seo",
        route: record.route,
        hasPendingDraft: false,
      });
      continue;
    }
    if (fix.field.startsWith("seo.")) {
      items.push({ owner: "code", dataPath: fix.dataPath, field: fix.field, newValue: fix.newValue, sectionId: fix.sectionId, reason: "seo field not writable by fix" });
      continue;
    }
    if (fix.sectionId === undefined || fix.sectionId === "") {
      items.push({ owner: "code", dataPath: fix.dataPath, field: fix.field, newValue: fix.newValue, sectionId: fix.sectionId, reason: "sectionId required for data fix" });
      continue;
    }
    const blockRef: EntryMapBlock | undefined = record.blocks.find((b: EntryMapBlock): boolean => b.section_id === fix.sectionId);
    if (blockRef === undefined) {
      if (fix.sectionId !== "hero") {
        items.push({ owner: "code", dataPath: fix.dataPath, field: fix.field, newValue: fix.newValue, sectionId: fix.sectionId, reason: "section not in entry map" });
        continue;
      }
      const heroLive = await getEntry(input.siteUrl, record.collection, record.entry_id);
      const heroData: unknown = heroLive.item["data"];
      if (!isRecord(heroData)) {
        throw new ContentUpdateError({
          code: "EMDASH_ENVELOPE_DRIFT",
          method: "GET",
          path: "/_emdash/api/content/" + record.collection + "/" + record.entry_id,
          status: 200,
          body: "",
          emdashCode: null,
          message: redact("EMDASH_ENVELOPE_DRIFT: entry data has no blocks array"),
        });
      }
      const heroOld: unknown = getPath(heroData, parseFieldPath(fix.field));
      if (typeof heroOld !== "string" && typeof heroOld !== "number" && typeof heroOld !== "boolean") {
        items.push({ owner: "code", dataPath: fix.dataPath, field: fix.field, newValue: fix.newValue, sectionId: fix.sectionId, reason: "section not in entry map" });
        continue;
      }
      const heroCompare = await getCompare(input.siteUrl, record.collection, record.entry_id);
      if (heroCompare.hasChanges === true) {
        items.push({
          owner: "emdash",
          status: "returned_for_review",
          reason: "pending_draft",
          collection: record.collection,
          entryId: record.entry_id,
          rev: heroLive.rev,
          fieldPath: "hero." + fix.field,
          oldValue: heroOld,
          newValue: fix.newValue,
          dataPath: fix.dataPath,
          field: fix.field,
        });
        continue;
      }
      items.push({
        owner: "emdash",
        collection: record.collection,
        entryId: record.entry_id,
        rev: heroLive.rev,
        fieldPath: "hero." + fix.field,
        oldValue: heroOld,
        newValue: fix.newValue,
        dataPath: fix.dataPath,
        field: fix.field,
        sectionId: fix.sectionId,
        kind: "data",
        route: record.route,
        hasPendingDraft: false,
      });
      continue;
    }
    const live = await getEntry(input.siteUrl, record.collection, record.entry_id);
    const data: unknown = live.item["data"];
    if (!isRecord(data) || !Array.isArray(data["blocks"])) {
      throw new ContentUpdateError({
        code: "EMDASH_ENVELOPE_DRIFT",
        method: "GET",
        path: "/_emdash/api/content/" + record.collection + "/" + record.entry_id,
        status: 200,
        body: "",
        emdashCode: null,
        message: redact("EMDASH_ENVELOPE_DRIFT: entry data has no blocks array"),
      });
    }
    const blocks = data["blocks"] as unknown[];
    const block: unknown = blocks.find((b: unknown): boolean => isRecord(b) && b["_key"] === blockRef.key);
    if (!isRecord(block)) {
      items.push({ owner: "code", dataPath: fix.dataPath, field: fix.field, newValue: fix.newValue, sectionId: fix.sectionId, reason: "block key not in live entry" });
      continue;
    }
    const oldValue: unknown = getPath(block, parseFieldPath(fix.field));
    const compare = await getCompare(input.siteUrl, record.collection, record.entry_id);
    if (compare.hasChanges === true) {
      items.push({
        owner: "emdash",
        status: "returned_for_review",
        reason: "pending_draft",
        collection: record.collection,
        entryId: record.entry_id,
        rev: live.rev,
        fieldPath: "blocks." + blockRef.key + "." + fix.field,
        oldValue,
        newValue: fix.newValue,
        dataPath: fix.dataPath,
        field: fix.field,
      });
      continue;
    }
    items.push({
      owner: "emdash",
      collection: record.collection,
      entryId: record.entry_id,
      rev: live.rev,
      fieldPath: "blocks." + blockRef.key + "." + fix.field,
      oldValue,
      newValue: fix.newValue,
      dataPath: fix.dataPath,
      field: fix.field,
      sectionId: fix.sectionId,
      blockKey: blockRef.key,
      kind: "data",
      route: record.route,
      hasPendingDraft: false,
    });
  }
  return { items };
}

function toReturned(reason: "conflict" | "locked" | "pending_draft" | "value_changed", item: PlannedEmdashFix, detail?: string): ContentFixResult {
  return {
    status: "returned_for_review",
    reason,
    owner: "emdash",
    collection: item.collection,
    entryId: item.entryId,
    fieldPath: item.fieldPath,
    dataPath: item.dataPath,
    field: item.field,
    ...(detail === undefined ? {} : { detail }),
  };
}

function updatedIdFromItem(item: Record<string, unknown>, fallbackRev: string): string {
  const updatedAt: unknown = item["updatedAt"];
  if (typeof updatedAt === "string" && updatedAt !== "") return updatedAt;
  const liveId: unknown = item["liveRevisionId"];
  if (typeof liveId === "string" && liveId !== "") return liveId;
  const draftId: unknown = item["draftRevisionId"];
  if (typeof draftId === "string" && draftId !== "") return draftId;
  return fallbackRev;
}

export async function publishRevision(collection: string, id: string, rev: string, siteUrl: string): Promise<PublishedRevision> {
  const apiPath: string = "/_emdash/api/content/" + encodeURIComponent(collection) + "/" + id + "/publish";
  const envelope: Record<string, unknown> = await authedJson(siteUrl, "POST", apiPath, { _rev: rev });
  const data: Record<string, unknown> = dataOf(envelope, "POST", apiPath);
  const item: unknown = data["item"];
  const nextRev: unknown = data["_rev"];
  if (!isRecord(item) || typeof nextRev !== "string" || nextRev === "") {
    throw new ContentUpdateError({
      code: "EMDASH_ENVELOPE_DRIFT",
      method: "POST",
      path: apiPath,
      status: 200,
      body: "",
      emdashCode: null,
      message: redact("EMDASH_ENVELOPE_DRIFT: POST " + apiPath + " has no item/_rev"),
    });
  }
  const updatedAt: unknown = item["updatedAt"];
  const revisionId: unknown = item["liveRevisionId"];
  return {
    rev: nextRev,
    updatedAt: typeof updatedAt === "string" ? updatedAt : "",
    revisionId: typeof revisionId === "string" ? revisionId : null,
    item,
  };
}

export async function applyContentFix(item: PlannedContentFix, siteUrl: string): Promise<ContentFixResult> {
  if (item.owner === "code") {
    return {
      status: "returned_for_review",
      reason: "value_changed",
      owner: "code",
      dataPath: item.dataPath,
      field: item.field,
      detail: "owner: code",
    };
  }
  if ("status" in item) {
    return {
      status: "returned_for_review",
      reason: "pending_draft",
      owner: "emdash",
      collection: item.collection,
      entryId: item.entryId,
      fieldPath: item.fieldPath,
      dataPath: item.dataPath,
      field: item.field,
    };
  }
  const liveCompare = await getCompare(siteUrl, item.collection, item.entryId);
  if (liveCompare.hasChanges === true) {
    return toReturned("pending_draft", item);
  }
  if (item.kind === "seo") {
    const sub: string = item.field.slice("seo.".length);
    const putBody: Record<string, unknown> = buildPutBody({ kind: "seo", seo: { [sub]: item.newValue }, rev: item.rev });
    const putPath: string = "/_emdash/api/content/" + encodeURIComponent(item.collection) + "/" + item.entryId;
    let putEnvelope: Record<string, unknown>;
    try {
      putEnvelope = await authedJson(siteUrl, "PUT", putPath, putBody);
    } catch (error: unknown) {
      if (error instanceof ContentUpdateError && error.emdashCode === "CONFLICT") return toReturned("conflict", item);
      if (error instanceof ContentUpdateError && error.emdashCode === "ENTRY_LOCKED") return toReturned("locked", item);
      throw error;
    }
    const putData: Record<string, unknown> = dataOf(putEnvelope, "PUT", putPath);
    const putItem: unknown = putData["item"];
    const putRev: unknown = putData["_rev"];
    if (!isRecord(putItem) || typeof putRev !== "string" || putRev === "") {
      throw new ContentUpdateError({
        code: "EMDASH_ENVELOPE_DRIFT",
        method: "PUT",
        path: putPath,
        status: 200,
        body: "",
        emdashCode: null,
        message: redact("EMDASH_ENVELOPE_DRIFT: PUT " + putPath + " has no item/_rev"),
      });
    }
    return {
      status: "applied",
      owner: "emdash",
      collection: item.collection,
      entryId: item.entryId,
      revAfterPublish: putRev,
      revAfterPut: putRev,
      updatedAtOrRevisionId: updatedIdFromItem(putItem, putRev),
      fieldPath: item.fieldPath,
      oldValue: item.oldValue,
      newValue: item.newValue,
      dataPath: item.dataPath,
      field: item.field,
    };
  }
  const live = await getEntry(siteUrl, item.collection, item.entryId);
  const data: unknown = live.item["data"];
  if (!isRecord(data)) {
    throw new ContentUpdateError({
      code: "EMDASH_ENVELOPE_DRIFT",
      method: "GET",
      path: "/_emdash/api/content/" + item.collection + "/" + item.entryId,
      status: 200,
      body: "",
      emdashCode: null,
      message: redact("EMDASH_ENVELOPE_DRIFT: entry data has no blocks array"),
    });
  }
  const cloned: Record<string, unknown> = JSON.parse(JSON.stringify(data)) as Record<string, unknown>;
  if (item.blockKey === undefined) {
    const okTop: boolean = setPath(cloned, parseFieldPath(item.field), item.newValue);
    if (okTop === false) {
      throw new ContentUpdateError({
        code: "EMDASH_ENVELOPE_DRIFT",
        method: "GET",
        path: "/_emdash/api/content/" + item.collection + "/" + item.entryId,
        status: 200,
        body: "",
        emdashCode: null,
        message: redact("EMDASH_ENVELOPE_DRIFT: field path missing at apply time"),
      });
    }
  } else {
    if (!Array.isArray(cloned["blocks"])) {
      throw new ContentUpdateError({
        code: "EMDASH_ENVELOPE_DRIFT",
        method: "GET",
        path: "/_emdash/api/content/" + item.collection + "/" + item.entryId,
        status: 200,
        body: "",
        emdashCode: null,
        message: redact("EMDASH_ENVELOPE_DRIFT: entry data has no blocks array"),
      });
    }
    const blocks = cloned["blocks"] as unknown[];
    const target: unknown = blocks.find((b: unknown): boolean => isRecord(b) && b["_key"] === item.blockKey);
    if (!isRecord(target)) {
      throw new ContentUpdateError({
        code: "EMDASH_ENVELOPE_DRIFT",
        method: "GET",
        path: "/_emdash/api/content/" + item.collection + "/" + item.entryId,
        status: 200,
        body: "",
        emdashCode: null,
        message: redact("EMDASH_ENVELOPE_DRIFT: block key missing at apply time"),
      });
    }
    const okSet: boolean = setPath(target, parseFieldPath(item.field), item.newValue);
    if (okSet === false) {
      throw new ContentUpdateError({
        code: "EMDASH_ENVELOPE_DRIFT",
        method: "GET",
        path: "/_emdash/api/content/" + item.collection + "/" + item.entryId,
        status: 200,
        body: "",
        emdashCode: null,
        message: redact("EMDASH_ENVELOPE_DRIFT: field path missing at apply time"),
      });
    }
  }
  const putBody: Record<string, unknown> = buildPutBody({ kind: "data", data: cloned, rev: item.rev });
  const putPath: string = "/_emdash/api/content/" + encodeURIComponent(item.collection) + "/" + item.entryId;
  let putEnvelope: Record<string, unknown>;
  try {
    putEnvelope = await authedJson(siteUrl, "PUT", putPath, putBody);
  } catch (error: unknown) {
    if (error instanceof ContentUpdateError && error.emdashCode === "CONFLICT") return toReturned("conflict", item);
    if (error instanceof ContentUpdateError && error.emdashCode === "ENTRY_LOCKED") return toReturned("locked", item);
    throw error;
  }
  const putData: Record<string, unknown> = dataOf(putEnvelope, "PUT", putPath);
  const putRev: unknown = putData["_rev"];
  if (typeof putRev !== "string" || putRev === "") {
    throw new ContentUpdateError({
      code: "EMDASH_ENVELOPE_DRIFT",
      method: "PUT",
      path: putPath,
      status: 200,
      body: "",
      emdashCode: null,
      message: redact("EMDASH_ENVELOPE_DRIFT: PUT " + putPath + " has no _rev"),
    });
  }
  let published: PublishedRevision;
  try {
    published = await publishRevision(item.collection, item.entryId, putRev, siteUrl);
  } catch (error: unknown) {
    if (error instanceof ContentUpdateError && error.emdashCode === "CONFLICT") return toReturned("conflict", item);
    if (error instanceof ContentUpdateError && error.emdashCode === "ENTRY_LOCKED") return toReturned("locked", item);
    throw error;
  }
  return {
    status: "applied",
    owner: "emdash",
    collection: item.collection,
    entryId: item.entryId,
    revAfterPublish: published.rev,
    revAfterPut: putRev,
    updatedAtOrRevisionId: published.updatedAt !== "" ? published.updatedAt : (published.revisionId ?? published.rev),
    fieldPath: item.fieldPath,
    oldValue: item.oldValue,
    newValue: item.newValue,
    dataPath: item.dataPath,
    field: item.field,
  };
}

export async function proveServedPage(url: string, expect: { present: string[]; absent: string[] }, timeoutMs: number): Promise<ServedPageProof> {
  const polls: ServedPagePoll[] = [];
  const deadline: number = Date.now() + timeoutMs;
  for (;;) {
    const at: string = new Date().toISOString();
    let status: number = 0;
    let html: string = "";
    let cfCacheStatus: string | null = null;
    let age: string | null = null;
    try {
      const res: Response = await fetch(url);
      status = res.status;
      cfCacheStatus = res.headers.get("cf-cache-status");
      age = res.headers.get("age");
      html = await res.text();
    } catch {
      status = 0;
      html = "";
    }
    const decodedHtml: string = decodeHtml(html);
    const foundPresent: string[] = [];
    const missingPresent: string[] = [];
    for (const s of expect.present) {
      if (decodedHtml.includes(s)) foundPresent.push(s);
      else missingPresent.push(s);
    }
    const foundAbsent: string[] = [];
    for (const s of expect.absent) {
      if (decodedHtml.includes(s)) foundAbsent.push(s);
    }
    polls.push({ at, status, cfCacheStatus, age, foundPresent, missingPresent, foundAbsent });
    if (missingPresent.length === 0 && foundAbsent.length === 0) {
      return { ok: true, url, polls };
    }
    if (Date.now() >= deadline) {
      return { ok: false, url, polls };
    }
    await new Promise((r) => setTimeout(r, 2000));
  }
}

async function getMenu(siteUrl: string, menu: string): Promise<{ items: Array<Record<string, unknown>> }> {
  const apiPath: string = "/_emdash/api/menus/" + encodeURIComponent(menu);
  const envelope: Record<string, unknown> = await authedJson(siteUrl, "GET", apiPath, undefined);
  const data: Record<string, unknown> = dataOf(envelope, "GET", apiPath);
  const items: unknown = data["items"];
  if (!Array.isArray(items)) {
    throw new ContentUpdateError({
      code: "EMDASH_ENVELOPE_DRIFT",
      method: "GET",
      path: apiPath,
      status: 200,
      body: "",
      emdashCode: null,
      message: redact("EMDASH_ENVELOPE_DRIFT: GET " + apiPath + " has no items array"),
    });
  }
  const out: Array<Record<string, unknown>> = [];
  for (const row of items) {
    if (isRecord(row)) out.push(row);
  }
  return { items: out };
}

function menuValueMatches(live: Record<string, unknown>, want: MenuItemValue): boolean {
  for (const [key, value] of Object.entries(want)) {
    if (value === undefined) continue;
    if (live[key] !== value) return false;
  }
  return true;
}

export async function writeMenuItem(menu: string, itemId: string, oldValue: MenuItemValue, newValue: MenuItemValue, siteUrl: string): Promise<SurfaceWriteResult> {
  const current = await getMenu(siteUrl, menu);
  const live: Record<string, unknown> | undefined = current.items.find((r: Record<string, unknown>): boolean => r["id"] === itemId);
  if (live === undefined) {
    throw new ContentUpdateError({
      code: "EMDASH_REQUEST_FAILED",
      method: "GET",
      path: "/_emdash/api/menus/" + menu,
      status: 404,
      body: "menu item not found",
      emdashCode: "NOT_FOUND",
      message: redact("EMDASH_REQUEST_FAILED: GET /_emdash/api/menus/" + menu + " item " + itemId + " not found"),
    });
  }
  if (menuValueMatches(live, oldValue) === false) {
    return { status: "returned_for_review", reason: "value_changed", menu, itemId, detail: "menu value changed since planning" };
  }
  const apiPath: string = "/_emdash/api/menus/" + encodeURIComponent(menu) + "/items/" + itemId;
  const body: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(newValue)) {
    if (value !== undefined) body[key] = value;
  }
  try {
    await authedJson(siteUrl, "PUT", apiPath, body);
  } catch (error: unknown) {
    if (error instanceof ContentUpdateError && error.emdashCode === "CONFLICT") {
      return { status: "returned_for_review", reason: "conflict", menu, itemId };
    }
    if (error instanceof ContentUpdateError && error.emdashCode === "ENTRY_LOCKED") {
      return { status: "returned_for_review", reason: "locked", menu, itemId };
    }
    throw error;
  }
  return { status: "applied", menu, itemId, oldValue, newValue };
}

export async function writeSiteSetting(key: string, oldValue: string, newValue: string, siteUrl: string): Promise<SurfaceWriteResult> {
  const getPath: string = "/_emdash/api/settings";
  const envelope: Record<string, unknown> = await authedJson(siteUrl, "GET", getPath, undefined);
  const data: Record<string, unknown> = dataOf(envelope, "GET", getPath);
  const live: unknown = data[key];
  const liveStr: string = typeof live === "string" ? live : live === undefined || live === null ? "" : JSON.stringify(live);
  if (liveStr !== oldValue) {
    return { status: "returned_for_review", reason: "value_changed", key, detail: "setting value changed since planning" };
  }
  const postPath: string = "/_emdash/api/settings";
  try {
    await authedJson(siteUrl, "POST", postPath, { [key]: newValue });
  } catch (error: unknown) {
    if (error instanceof ContentUpdateError && error.emdashCode === "CONFLICT") {
      return { status: "returned_for_review", reason: "conflict", key };
    }
    if (error instanceof ContentUpdateError && error.emdashCode === "ENTRY_LOCKED") {
      return { status: "returned_for_review", reason: "locked", key };
    }
    throw error;
  }
  return { status: "applied", key, oldValue, newValue };
}

export async function writeMediaAlt(mediaId: string, oldAlt: string, newAlt: string, siteUrl: string): Promise<SurfaceWriteResult> {
  const getPath: string = "/_emdash/api/media/" + mediaId;
  const envelope: Record<string, unknown> = await authedJson(siteUrl, "GET", getPath, undefined);
  const data: Record<string, unknown> = dataOf(envelope, "GET", getPath);
  const item: unknown = data["item"];
  if (!isRecord(item)) {
    throw new ContentUpdateError({
      code: "EMDASH_ENVELOPE_DRIFT",
      method: "GET",
      path: getPath,
      status: 200,
      body: "",
      emdashCode: null,
      message: redact("EMDASH_ENVELOPE_DRIFT: GET " + getPath + " has no item"),
    });
  }
  const liveAlt: unknown = item["alt"];
  const liveStr: string = typeof liveAlt === "string" ? liveAlt : liveAlt === null || liveAlt === undefined ? "" : String(liveAlt);
  if (liveStr !== oldAlt) {
    return { status: "returned_for_review", reason: "value_changed", mediaId, detail: "media alt changed since planning" };
  }
  const putPath: string = "/_emdash/api/media/" + mediaId;
  try {
    await authedJson(siteUrl, "PUT", putPath, { alt: newAlt });
  } catch (error: unknown) {
    if (error instanceof ContentUpdateError && error.emdashCode === "CONFLICT") {
      return { status: "returned_for_review", reason: "conflict", mediaId };
    }
    if (error instanceof ContentUpdateError && error.emdashCode === "ENTRY_LOCKED") {
      return { status: "returned_for_review", reason: "locked", mediaId };
    }
    throw error;
  }
  return { status: "applied", mediaId, oldValue: oldAlt, newValue: newAlt };
}

export async function listSeoOverrides(siteUrl: string, entryMapPath: string): Promise<SeoOverride[]> {
  const map: EntryMapRecord[] = readEntryMap(entryMapPath);
  const out: SeoOverride[] = [];
  const base: string = siteBase(siteUrl);
  for (const record of map) {
    const live = await getEntry(siteUrl, record.collection, record.entry_id);
    const seo: unknown = live.item["seo"];
    const canonical: unknown = isRecord(seo) ? seo["canonical"] : null;
    const noIndexRaw: unknown = isRecord(seo) ? seo["noIndex"] : false;
    const noIndex: boolean = noIndexRaw === true;
    const canonStr: string | null = typeof canonical === "string" && canonical !== "" ? canonical : null;
    const expected: string[] = record.route === "/" ? [base, base + "/"] : [base + record.route];
    const reasons: Array<"canonical_differs" | "noindex"> = [];
    if (canonStr !== null && expected.includes(canonStr) === false) {
      reasons.push("canonical_differs");
    }
    if (noIndex === true) reasons.push("noindex");
    if (reasons.length > 0) {
      out.push({ collection: record.collection, entryId: record.entry_id, route: record.route, canonical: canonStr, noIndex, reasons });
    }
  }
  return out;
}
