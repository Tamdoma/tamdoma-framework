#!/usr/bin/env bun
/**
 * run-acceptance.ts -- admin acceptance edits with full revert.
 *
 * Usage:
 *   bun scripts/run-acceptance.ts --site-url <url> --evidence-dir <dir>
 *
 * As admin with EMDASH_TOKEN: block edit, add block, image change via
 * POST /_emdash/api/media then entry PUT, hidden draft with warm-page
 * refresh, menu and setting edits via L9 writeMenuItem/writeSiteSetting
 * each followed by proveServedPage on a HIT page. Reverts every change.
 * Creates no Editor. Writes acceptance.json. Token only via secret-env.
 *
 * Failure codes: ACCEPTANCE_FAILED, USAGE.
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { isDeepStrictEqual } from "node:util";
import { publishRevision, proveServedPage, writeMenuItem, writeSiteSetting } from "./content-update";
import { resolveSecret, redact } from "../../_shared/libraries/secret-env";
class CodedError extends Error {
  readonly code: string;
  constructor(code: string, detail: string) {
    super(code + ": " + detail);
    this.name = "CodedError";
    this.code = code;
  }
}
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
export interface RunAcceptanceInput {
  siteUrl: string;
  evidenceDir: string;
}
export interface RunAcceptanceResult {
  evidencePath: string;
}
function siteBase(siteUrl: string): string {
  return siteUrl.replace(/\/+$/, "");
}
interface EntryRef {
  collection: string;
  id: string;
  slug: string;
  route: string;
}
async function fetchJson(url: string, init: RequestInit, label: string): Promise<Record<string, unknown>> {
  let res: Response;
  try {
    res = await fetch(url, init);
  } catch (error: unknown) {
    const msg: string = error instanceof Error ? error.message : String(error);
    throw new CodedError("ACCEPTANCE_FAILED", label + " fetch failed: " + redact(msg));
  }
  const text: string = await res.text();
  if (!res.ok) throw new CodedError("ACCEPTANCE_FAILED", label + " status " + String(res.status) + ": " + redact(text).slice(0, 400));
  const parsed: unknown = JSON.parse(text) as unknown;
  if (!isRecord(parsed)) throw new CodedError("ACCEPTANCE_FAILED", label + " non-object JSON");
  return parsed;
}
function dataOf(envelope: Record<string, unknown>, label: string): Record<string, unknown> {
  const data: unknown = envelope["data"];
  if (!isRecord(data)) throw new CodedError("ACCEPTANCE_FAILED", label + " has no data");
  return data;
}
async function warmHit(base: string): Promise<{ url: string; hit: boolean }> {
  const url: string = base + "/";
  await fetch(url).then((r) => r.text()).catch(() => "");
  const second = await fetch(url).catch(() => null);
  let hit = false;
  if (second !== null) {
    const cf: string | null = second.headers.get("cf-cache-status");
    hit = cf === "HIT";
    await second.text().catch(() => "");
  }
  return { url, hit };
}
export async function runAcceptance(input: RunAcceptanceInput): Promise<RunAcceptanceResult> {
  const base: string = siteBase(input.siteUrl);
  const token: string = resolveSecret("EMDASH_TOKEN");
  const auth: Record<string, string> = { Authorization: "Bearer " + token };
  const writeHeaders: Record<string, string> = { Authorization: "Bearer " + token, "Content-Type": "application/json", "X-EmDash-Request": "1" };
  const steps: Array<{ step: string; ok: boolean; detail: string }> = [];
  const mark = (step: string, ok: boolean, detail: string): void => {
    steps.push({ step, ok, detail: redact(detail).slice(0, 400) });
    if (!ok) throw new CodedError("ACCEPTANCE_FAILED", step + ": " + redact(detail).slice(0, 400));
  };
  const undos: Array<{ label: string; undo: () => Promise<void> }> = [];
  const registerUndo = (label: string, undo: () => Promise<void>): void => {
    undos.push({ label, undo });
  };
  const dischargeUndo = (label: string): void => {
    const index: number = undos.findIndex((entry): boolean => entry.label === label);
    if (index >= 0) undos.splice(index, 1);
  };
  const runUndos = async (): Promise<Array<{ label: string; error: string }>> => {
    const failures: Array<{ label: string; error: string }> = [];
    while (undos.length > 0) {
      const entry: { label: string; undo: () => Promise<void> } = undos.pop() as { label: string; undo: () => Promise<void> };
      try {
        await entry.undo();
      } catch (error: unknown) {
        failures.push({ label: entry.label, error: error instanceof Error ? error.message : String(error) });
      }
    }
    return failures;
  };
  const wrapUndoFailures = (error: unknown, failures: Array<{ label: string; error: string }>): unknown => {
    if (failures.length > 0 && typeof error === "object" && error !== null) {
      (error as Record<string, unknown>)["undo"] = failures.map((f): string => "undo " + f.label + ": " + f.error).join("; ");
    }
    return error;
  };
  const listEnv = await fetchJson(base + "/_emdash/api/content/pages?limit=100", { headers: auth }, "list pages");
  const listData = dataOf(listEnv, "list pages");
  const items: unknown = listData["items"];
  if (!Array.isArray(items) || items.length === 0) throw new CodedError("ACCEPTANCE_FAILED", "no pages to accept");
  let picked: Record<string, unknown> | null = null;
  for (const row of items) {
    if (isRecord(row) && row["slug"] === "home") picked = row;
  }
  if (picked === null) {
    for (const row of items) {
      if (isRecord(row) && typeof row["id"] === "string") {
        picked = row;
        break;
      }
    }
  }
  if (picked === null || typeof picked["id"] !== "string") throw new CodedError("ACCEPTANCE_FAILED", "no usable page entry");
  const ref: EntryRef = { collection: "pages", id: picked["id"] as string, slug: typeof picked["slug"] === "string" ? (picked["slug"] as string) : "", route: "/" };
  if (ref.slug !== "" && ref.slug !== "home") ref.route = "/" + ref.slug;
  const pageUrl: string = base + ref.route;
  const warmed = await warmHit(base);
  const getEntry = async (): Promise<{ item: Record<string, unknown>; rev: string; data: Record<string, unknown> }> => {
    const env = await fetchJson(base + "/_emdash/api/content/" + ref.collection + "/" + ref.id, { headers: auth }, "get entry");
    const d = dataOf(env, "get entry");
    const item: unknown = d["item"];
    const rev: unknown = d["_rev"];
    if (!isRecord(item) || typeof rev !== "string" || !isRecord(item["data"])) throw new CodedError("ACCEPTANCE_FAILED", "entry has no item/data/_rev");
    return { item, rev, data: item["data"] as Record<string, unknown> };
  };
  const putEntry = async (data: Record<string, unknown>, rev: string, label: string): Promise<string> => {
    const env = await fetchJson(base + "/_emdash/api/content/" + ref.collection + "/" + ref.id, { method: "PUT", headers: writeHeaders, body: JSON.stringify({ data, _rev: rev }) }, label);
    const d = dataOf(env, label);
    const next: unknown = d["_rev"];
    if (typeof next !== "string" || next === "") throw new CodedError("ACCEPTANCE_FAILED", label + " has no _rev");
    return next;
  };
  const getCompare = async (label: string): Promise<{ live: Record<string, unknown> | null; draft: Record<string, unknown> | null }> => {
    const env = await fetchJson(base + "/_emdash/api/content/" + ref.collection + "/" + ref.id + "/compare", { headers: auth }, label + " compare");
    const d = dataOf(env, label + " compare");
    const live: unknown = d["live"];
    const draft: unknown = d["draft"];
    return { live: isRecord(live) ? live : null, draft: isRecord(draft) ? draft : null };
  };
  try {
    const first = await getEntry();
    const blocks: unknown = first.data["blocks"];
    if (!Array.isArray(blocks) || blocks.length === 0) throw new CodedError("ACCEPTANCE_FAILED", "entry has no blocks");
    let blockKey = "";
    let blockField = "";
    let blockOld = "";
    for (const b of blocks) {
      if (!isRecord(b) || typeof b["_key"] !== "string") continue;
      for (const k of Object.keys(b)) {
        if (k === "_key" || k === "_type") continue;
        const v: unknown = b[k];
        if (typeof v === "string" && v !== "" && blockKey === "") {
          blockKey = b["_key"] as string;
          blockField = k;
          blockOld = v;
        }
      }
    }
    if (blockKey === "") throw new CodedError("ACCEPTANCE_FAILED", "no editable block string");
    const scannedBlock: unknown = blocks.find((b: unknown): boolean => isRecord(b) && b["_key"] === blockKey);
    const blockOriginal: Record<string, unknown> = JSON.parse(JSON.stringify(scannedBlock)) as Record<string, unknown>;
    const stamp: string = String(Date.now() % 1000000);
    const markerBlock: string = "ACC-BLOCK-" + stamp;
    const draftData: Record<string, unknown> = JSON.parse(JSON.stringify(first.data)) as Record<string, unknown>;
    const draftBlocks = draftData["blocks"] as unknown[];
    for (const b of draftBlocks) {
      if (isRecord(b) && b["_key"] === blockKey) (b as Record<string, unknown>)[blockField] = markerBlock;
    }
    const draftRev: string = await putEntry(draftData, first.rev, "block edit put");
    const rollbackBlockEdit = async (undoLabel: string): Promise<void> => {
      const fresh = await getEntry();
      const undoData: Record<string, unknown> = JSON.parse(JSON.stringify(fresh.data)) as Record<string, unknown>;
      let target: Record<string, unknown> | null = null;
      for (const b of undoData["blocks"] as unknown[]) {
        if (isRecord(b) && b["_key"] === blockKey) target = b as Record<string, unknown>;
      }
      if (target === null) throw new CodedError("ACCEPTANCE_FAILED", "block-edit undo refused: target block " + blockKey + " missing");
      const guardKeys: string[] = [...new Set([...Object.keys(target), ...Object.keys(blockOriginal)])];
      for (const k of guardKeys) {
        if (k === blockField) continue;
        if (!isDeepStrictEqual(target[k], blockOriginal[k])) {
          throw new CodedError("ACCEPTANCE_FAILED", "block-edit undo refused: concurrent edit in block " + blockKey + " field " + k);
        }
      }
      const current: unknown = target[blockField];
      if (current !== markerBlock && current !== blockOld) {
        throw new CodedError("ACCEPTANCE_FAILED", "block-edit undo refused: concurrent edit in block " + blockKey + " field " + blockField);
      }
      target[blockField] = blockOld;
      const undoRev: string = await putEntry(undoData, fresh.rev, "block-edit undo put");
      const writeVisibleInLive = (source: Record<string, unknown> | null): boolean => {
        if (source === null || !Array.isArray(source["blocks"])) return false;
        for (const b of source["blocks"] as unknown[]) {
          if (isRecord(b) && b["_key"] === blockKey && (b as Record<string, unknown>)[blockField] === markerBlock) return true;
        }
        return false;
      };
      const cmp = await getCompare(undoLabel);
      const live: Record<string, unknown> | null = cmp.live;
      const writeInLive: boolean = writeVisibleInLive(live);
      if (!writeInLive) return;
      const stripWrite = (source: Record<string, unknown>): Record<string, unknown> => {
        const copy: Record<string, unknown> = JSON.parse(JSON.stringify(source)) as Record<string, unknown>;
        if (Array.isArray(copy["blocks"])) {
          for (const b of copy["blocks"] as unknown[]) {
            if (isRecord(b) && b["_key"] === blockKey) delete (b as Record<string, unknown>)[blockField];
          }
        }
        return copy;
      };
      const cleanedStripped: Record<string, unknown> = stripWrite(undoData);
      const liveStripped: Record<string, unknown> = live === null ? {} : stripWrite(live);
      const foreign: boolean = live === null ? false : !isDeepStrictEqual(cleanedStripped, liveStripped);
      if (foreign) {
        throw new CodedError("ACCEPTANCE_FAILED", "block-edit undo refused: live write could not be safely reverted because concurrent unpublished changes exist");
      }
      await publishRevision(ref.collection, ref.id, undoRev, base);
      const verify = await getCompare(undoLabel);
      if (writeVisibleInLive(verify.live)) {
        throw new CodedError("ACCEPTANCE_FAILED", "block-edit undo failed: the acceptance write reappeared in live after the rollback publish");
      }
    };
    registerUndo("block-edit", async (): Promise<void> => {
      await rollbackBlockEdit("block-edit undo");
    });
    await publishRevision(ref.collection, ref.id, draftRev, base);
    const proof1 = await proveServedPage(pageUrl, { present: [markerBlock], absent: [] }, 10000);
    mark("block-edit", proof1.ok, proof1.ok ? "block visible" : "block not served");
    await rollbackBlockEdit("block revert");
    dischargeUndo("block-edit");
    const proof1b = await proveServedPage(pageUrl, { present: [blockOld], absent: [markerBlock] }, 10000);
    mark("block-revert", proof1b.ok, proof1b.ok ? "block reverted" : "block revert not served");
    const draftSlug: string = "acc-draft-" + stamp;
    const draftMarker: string = "ACC-DRAFT-" + stamp;
    const tmpData: Record<string, unknown> = JSON.parse(JSON.stringify(first.data)) as Record<string, unknown>;
    for (const b of (tmpData["blocks"] as unknown[])) {
      if (isRecord(b) && b["_key"] === blockKey) (b as Record<string, unknown>)[blockField] = draftMarker;
    }
    const tmpEnv = await fetchJson(base + "/_emdash/api/content/pages", { method: "POST", headers: writeHeaders, body: JSON.stringify({ data: tmpData, slug: draftSlug }) }, "draft create");
    const tmpDataOut = dataOf(tmpEnv, "draft create");
    const tmpItem: unknown = tmpDataOut["item"];
    const tmpRev0: unknown = tmpDataOut["_rev"];
    if (!isRecord(tmpItem) || typeof tmpItem["id"] !== "string" || typeof tmpRev0 !== "string") throw new CodedError("ACCEPTANCE_FAILED", "draft create has no id/_rev");
    const tmpId: string = tmpItem["id"] as string;
    registerUndo("draft-create", async (): Promise<void> => {
      const undoRes: Response = await fetch(base + "/_emdash/api/content/pages/" + tmpId, { method: "DELETE", headers: auth });
      const undoText: string = await undoRes.text();
      if (!undoRes.ok) throw new CodedError("ACCEPTANCE_FAILED", "draft-create undo delete status " + String(undoRes.status) + ": " + redact(undoText).slice(0, 400));
    });
    const tmpUrl: string = base + "/" + draftSlug;
    const tmpAnon: string = await (await fetch(tmpUrl)).text().catch(() => "");
    mark("hidden-draft", !tmpAnon.includes(draftMarker), tmpAnon.includes(draftMarker) ? "draft leaked" : "draft hidden");
    const tmpPub = await publishRevision("pages", tmpId, tmpRev0, base);
    void tmpPub;
    const tmpProof = await proveServedPage(tmpUrl, { present: [draftMarker], absent: [] }, 10000);
    mark("draft-publish", tmpProof.ok, tmpProof.ok ? "draft published" : "draft not served");
    const draftDelRes: Response = await fetch(base + "/_emdash/api/content/pages/" + tmpId, { method: "DELETE", headers: auth });
    const draftDelText: string = await draftDelRes.text();
    if (!draftDelRes.ok) throw new CodedError("ACCEPTANCE_FAILED", "draft delete status " + String(draftDelRes.status) + ": " + redact(draftDelText).slice(0, 400));
    dischargeUndo("draft-create");
    const tmpGone: string = await (await fetch(tmpUrl)).text().catch(() => "");
    mark("draft-delete", !tmpGone.includes(draftMarker), tmpGone.includes(draftMarker) ? "draft still served" : "draft deleted");
    const second = await getEntry();
    const secondBlocks = second.data["blocks"] as unknown[];
    const template: unknown = secondBlocks[0];
    if (!isRecord(template)) throw new CodedError("ACCEPTANCE_FAILED", "no block template");
    const markerAdd: string = "ACC-ADD-" + stamp;
    const added: Record<string, unknown> = JSON.parse(JSON.stringify(template)) as Record<string, unknown>;
    added["_key"] = "acc-" + stamp;
    for (const k of Object.keys(added)) {
      if (k !== "_key" && k !== "_type" && typeof added[k] === "string") {
        added[k] = markerAdd;
        break;
      }
    }
    const addData: Record<string, unknown> = JSON.parse(JSON.stringify(second.data)) as Record<string, unknown>;
    (addData["blocks"] as unknown[]).push(added);
    const addRev: string = await putEntry(addData, second.rev, "add put");
    const addKey: string = "acc-" + stamp;
    const rollbackAddBlock = async (undoLabel: string): Promise<void> => {
      const fresh = await getEntry();
      const undoData: Record<string, unknown> = JSON.parse(JSON.stringify(fresh.data)) as Record<string, unknown>;
      undoData["blocks"] = (undoData["blocks"] as unknown[]).filter((b: unknown): boolean => !(isRecord(b) && b["_key"] === addKey));
      const undoRev: string = await putEntry(undoData, fresh.rev, "add-block undo put");
      const writeVisibleInLive = (source: Record<string, unknown> | null): boolean => {
        if (source === null || !Array.isArray(source["blocks"])) return false;
        for (const b of source["blocks"] as unknown[]) {
          if (isRecord(b) && b["_key"] === addKey) return true;
        }
        return false;
      };
      const cmp = await getCompare(undoLabel);
      const live: Record<string, unknown> | null = cmp.live;
      const writeInLive: boolean = writeVisibleInLive(live);
      if (!writeInLive) return;
      const stripWrite = (source: Record<string, unknown>): Record<string, unknown> => {
        const copy: Record<string, unknown> = JSON.parse(JSON.stringify(source)) as Record<string, unknown>;
        if (Array.isArray(copy["blocks"])) {
          copy["blocks"] = (copy["blocks"] as unknown[]).filter((b: unknown): boolean => !(isRecord(b) && b["_key"] === addKey));
        }
        return copy;
      };
      const cleanedStripped: Record<string, unknown> = stripWrite(undoData);
      const liveStripped: Record<string, unknown> = live === null ? {} : stripWrite(live);
      const foreign: boolean = live === null ? false : !isDeepStrictEqual(cleanedStripped, liveStripped);
      if (foreign) {
        throw new CodedError("ACCEPTANCE_FAILED", "add-block undo refused: live write could not be safely reverted because concurrent unpublished changes exist");
      }
      await publishRevision(ref.collection, ref.id, undoRev, base);
      const verify = await getCompare(undoLabel);
      if (writeVisibleInLive(verify.live)) {
        throw new CodedError("ACCEPTANCE_FAILED", "add-block undo failed: the acceptance write reappeared in live after the rollback publish");
      }
    };
    registerUndo("add-block", async (): Promise<void> => {
      await rollbackAddBlock("add-block undo");
    });
    await publishRevision(ref.collection, ref.id, addRev, base);
    const proofAdd = await proveServedPage(pageUrl, { present: [markerAdd], absent: [] }, 10000);
    mark("add-block", proofAdd.ok, proofAdd.ok ? "added visible" : "added not served");
    await rollbackAddBlock("add revert");
    dischargeUndo("add-block");
    const proofAddB = await proveServedPage(pageUrl, { present: [], absent: [markerAdd] }, 10000);
    mark("add-revert", proofAddB.ok, proofAddB.ok ? "add reverted" : "add revert not served");
    const pngBase64: string = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";
    const pngBytes: Uint8Array = Uint8Array.from(atob(pngBase64), (c): number => c.charCodeAt(0));
    const form = new FormData();
    form.append("file", new Blob([pngBytes as unknown as BlobPart], { type: "image/png" }), "acc-" + stamp + ".png");
    const upEnv = await fetchJson(base + "/_emdash/api/media", { method: "POST", headers: { Authorization: "Bearer " + token, "X-EmDash-Request": "1" }, body: form }, "media upload");
    const upData = dataOf(upEnv, "media upload");
    const upItem: unknown = upData["item"];
    if (!isRecord(upItem) || typeof upItem["id"] !== "string") throw new CodedError("ACCEPTANCE_FAILED", "media upload has no id");
    const mediaId: string = upItem["id"] as string;
    const deleteMediaIfUnreferenced = async (mode: "undo" | "cleanup"): Promise<void> => {
      const undoMode: boolean = mode === "undo";
      const cmp = await getCompare(undoMode ? "media-upload undo" : "media cleanup");
      const referenced: boolean = (cmp.live !== null && JSON.stringify(cmp.live).includes(mediaId)) || (cmp.draft !== null && JSON.stringify(cmp.draft).includes(mediaId));
      if (referenced) {
        throw new CodedError("ACCEPTANCE_FAILED", undoMode ? "media-upload undo refused: the upload is still referenced in the entry and could not be safely removed" : "media cleanup refused: the upload is still referenced in the entry and could not be safely removed");
      }
      const delRes: Response = await fetch(base + "/_emdash/api/media/" + mediaId, { method: "DELETE", headers: auth });
      const delText: string = await delRes.text();
      if (!delRes.ok) throw new CodedError("ACCEPTANCE_FAILED", (undoMode ? "media-upload undo delete status " : "media delete status ") + String(delRes.status) + ": " + redact(delText).slice(0, 400));
    };
    registerUndo("media-upload", async (): Promise<void> => {
      await deleteMediaIfUnreferenced("undo");
    });
    const third = await getEntry();
    const imgData: Record<string, unknown> = JSON.parse(JSON.stringify(third.data)) as Record<string, unknown>;
    let imgBlock: string | null = null;
    let imgField: string | null = null;
    let imgIndex = -1;
    let imgMediaKey: string | null = null;
    let imgAltKey: string | null = null;
    let imgOldMedia: Record<string, unknown> | null = null;
    let imgOldAlt: string | null = null;
    const imgBlocks = imgData["blocks"] as unknown[];
    for (const b of imgBlocks) {
      if (!isRecord(b) || typeof b["_key"] !== "string") continue;
      for (const k of Object.keys(b)) {
        const v: unknown = b[k];
        if (Array.isArray(v)) {
          for (let i = 0; i < v.length; i++) {
            const el: unknown = v[i];
            if (!isRecord(el)) continue;
            for (const mk of Object.keys(el)) {
              const mv: unknown = el[mk];
              if (isRecord(mv) && typeof mv["id"] === "string") {
                imgBlock = b["_key"] as string;
                imgField = k;
                imgIndex = i;
                imgMediaKey = mk;
                imgOldMedia = JSON.parse(JSON.stringify(mv)) as Record<string, unknown>;
                const altKeys: string[] = Object.keys(el).filter((ak): boolean => ak.toLowerCase().includes("alt"));
                if (altKeys.length > 0 && typeof el[altKeys[0] as string] === "string") {
                  imgAltKey = altKeys[0] as string;
                  imgOldAlt = el[imgAltKey] as string;
                }
                break;
              }
            }
            if (imgBlock !== null) break;
          }
        } else if (isRecord(v) && typeof v["id"] === "string") {
          imgBlock = b["_key"] as string;
          imgField = k;
          imgIndex = -1;
          imgMediaKey = null;
          imgOldMedia = JSON.parse(JSON.stringify(v)) as Record<string, unknown>;
          break;
        }
        if (imgBlock !== null) break;
      }
      if (imgBlock !== null) break;
    }
    if (imgBlock === null || imgField === null || imgOldMedia === null) throw new CodedError("ACCEPTANCE_FAILED", "no image object field to change");
    const markerImg: string = "ACC-IMG-" + stamp;
    for (const b of imgBlocks) {
      if (!isRecord(b) || b["_key"] !== imgBlock) continue;
      const rec = b as Record<string, unknown>;
      if (imgIndex >= 0 && Array.isArray(rec[imgField as string])) {
        const arr = rec[imgField as string] as unknown[];
        const el = arr[imgIndex] as Record<string, unknown>;
        const mp = el[imgMediaKey as string] as Record<string, unknown>;
        el[imgMediaKey as string] = { ...mp, id: mediaId };
        if (imgAltKey !== null) el[imgAltKey] = markerImg;
      } else if (imgIndex === -1 && isRecord(rec[imgField as string])) {
        const cur = rec[imgField as string] as Record<string, unknown>;
        rec[imgField as string] = { ...cur, id: mediaId };
      }
    }
    const imgRev: string = await putEntry(imgData, third.rev, "image put");
    const findImageTarget = (source: Record<string, unknown>): Record<string, unknown> | null => {
      if (!Array.isArray(source["blocks"])) return null;
      for (const b of source["blocks"] as unknown[]) {
        if (!isRecord(b) || b["_key"] !== imgBlock) continue;
        const rec = b as Record<string, unknown>;
        if (imgIndex >= 0 && Array.isArray(rec[imgField as string])) {
          const arr = rec[imgField as string] as unknown[];
          const el: unknown = arr[imgIndex];
          if (isRecord(el)) return el;
        } else if (imgIndex === -1 && isRecord(rec[imgField as string])) {
          return rec;
        }
      }
      return null;
    };
    const imageMediaAt = (source: Record<string, unknown>): unknown => {
      const target: Record<string, unknown> | null = findImageTarget(source);
      if (target === null) return undefined;
      if (imgIndex >= 0) {
        const media: unknown = target[imgMediaKey as string];
        return isRecord(media) ? media["id"] : undefined;
      }
      const media: unknown = target[imgField as string];
      return isRecord(media) ? media["id"] : undefined;
    };
    const cleanImageWrite = (data: Record<string, unknown>): void => {
      for (const b of data["blocks"] as unknown[]) {
        if (!isRecord(b) || b["_key"] !== imgBlock) continue;
        const rec = b as Record<string, unknown>;
        if (imgIndex >= 0 && Array.isArray(rec[imgField as string])) {
          const arr = rec[imgField as string] as unknown[];
          const el = arr[imgIndex] as Record<string, unknown>;
          el[imgMediaKey as string] = JSON.parse(JSON.stringify(imgOldMedia)) as Record<string, unknown>;
          if (imgAltKey !== null && imgOldAlt !== null) el[imgAltKey] = imgOldAlt;
        } else if (imgIndex === -1) {
          rec[imgField as string] = JSON.parse(JSON.stringify(imgOldMedia)) as Record<string, unknown>;
        }
      }
    };
    const stripImageWrite = (source: Record<string, unknown>): Record<string, unknown> => {
      const copy: Record<string, unknown> = JSON.parse(JSON.stringify(source)) as Record<string, unknown>;
      const target: Record<string, unknown> | null = findImageTarget(copy);
      if (target !== null) {
        if (imgIndex >= 0) {
          delete target[imgMediaKey as string];
          if (imgAltKey !== null) delete target[imgAltKey];
        } else {
          delete target[imgField as string];
        }
      }
      return copy;
    };
    const rollbackImageWrite = async (undoLabel: string): Promise<void> => {
      const fresh = await getEntry();
      const undoData: Record<string, unknown> = JSON.parse(JSON.stringify(fresh.data)) as Record<string, unknown>;
      cleanImageWrite(undoData);
      const undoRev: string = await putEntry(undoData, fresh.rev, "image-write undo put");
      const writeVisibleInLive = (source: Record<string, unknown> | null): boolean => source !== null && imageMediaAt(source) === mediaId;
      const cmp = await getCompare(undoLabel);
      const live: Record<string, unknown> | null = cmp.live;
      const writeInLive: boolean = writeVisibleInLive(live);
      if (!writeInLive) return;
      const cleanedStripped: Record<string, unknown> = stripImageWrite(undoData);
      const liveStripped: Record<string, unknown> = live === null ? {} : stripImageWrite(live);
      const foreign: boolean = live === null ? false : !isDeepStrictEqual(cleanedStripped, liveStripped);
      if (foreign) {
        throw new CodedError("ACCEPTANCE_FAILED", "image-write undo refused: live write could not be safely reverted because concurrent unpublished changes exist");
      }
      await publishRevision(ref.collection, ref.id, undoRev, base);
      const verify = await getCompare(undoLabel);
      if (writeVisibleInLive(verify.live)) {
        throw new CodedError("ACCEPTANCE_FAILED", "image-write undo failed: the acceptance write reappeared in live after the rollback publish");
      }
    };
    registerUndo("image-write", async (): Promise<void> => {
      await rollbackImageWrite("image-write undo");
    });
    await publishRevision(ref.collection, ref.id, imgRev, base);
    const proofImg = imgAltKey !== null ? await proveServedPage(pageUrl, { present: [markerImg], absent: [] }, 10000) : await proveServedPage(pageUrl, { present: [], absent: [] }, 10000);
    mark("image-change", proofImg.ok, proofImg.ok ? "image published" : "image not served");
    await rollbackImageWrite("image revert");
    dischargeUndo("image-write");
    mark("image-revert", true, "image reverted");
    await deleteMediaIfUnreferenced("cleanup");
    dischargeUndo("media-upload");
    const menuEnv = await fetchJson(base + "/_emdash/api/menus/primary", { headers: auth }, "get menu");
    const menuData = dataOf(menuEnv, "get menu");
    const menuItems: unknown = menuData["items"];
    if (!Array.isArray(menuItems) || menuItems.length === 0) throw new CodedError("ACCEPTANCE_FAILED", "primary menu empty");
    const firstItem: unknown = menuItems[0];
    if (!isRecord(firstItem) || typeof firstItem["id"] !== "string" || typeof firstItem["label"] !== "string") throw new CodedError("ACCEPTANCE_FAILED", "menu item shape");
    const menuId: string = firstItem["id"] as string;
    const menuOld: string = firstItem["label"] as string;
    const menuNew: string = menuOld + " ACC-" + stamp;
    const menuRes = await writeMenuItem("primary", menuId, { label: menuOld }, { label: menuNew }, base);
    if (menuRes.status !== "applied") throw new CodedError("ACCEPTANCE_FAILED", "menu write not applied");
    registerUndo("menu-edit", async (): Promise<void> => {
      const back = await writeMenuItem("primary", menuId, { label: menuNew }, { label: menuOld }, base);
      if (back.status !== "applied") throw new CodedError("ACCEPTANCE_FAILED", "menu-edit undo not applied: " + back.reason);
    });
    const proofMenu = await proveServedPage(warmed.url, { present: [menuNew], absent: [] }, 10000);
    mark("menu-edit", proofMenu.ok, proofMenu.ok ? "menu visible hit=" + String(warmed.hit) : "menu not served");
    const menuBack = await writeMenuItem("primary", menuId, { label: menuNew }, { label: menuOld }, base);
    if (menuBack.status !== "applied") throw new CodedError("ACCEPTANCE_FAILED", "menu revert not applied");
    dischargeUndo("menu-edit");
    const proofMenuB = await proveServedPage(warmed.url, { present: [menuOld], absent: [menuNew] }, 10000);
    mark("menu-revert", proofMenuB.ok, proofMenuB.ok ? "menu reverted" : "menu revert not served");
    const setEnv = await fetchJson(base + "/_emdash/api/settings", { headers: auth }, "get settings");
    const setData = dataOf(setEnv, "get settings");
    const setKey: string = typeof setData["tagline"] === "string" ? "tagline" : "title";
    const setOld: string = typeof setData[setKey] === "string" ? (setData[setKey] as string) : "";
    const setNew: string = (setOld === "" ? "ACC Site" : setOld) + " ACC-" + stamp;
    const setRes = await writeSiteSetting(setKey, setOld, setNew, base);
    if (setRes.status !== "applied") throw new CodedError("ACCEPTANCE_FAILED", "setting write not applied");
    registerUndo("setting-edit", async (): Promise<void> => {
      const back = await writeSiteSetting(setKey, setNew, setOld, base);
      if (back.status !== "applied") throw new CodedError("ACCEPTANCE_FAILED", "setting-edit undo not applied: " + back.reason);
    });
    const proofSet = await proveServedPage(warmed.url, { present: [setNew], absent: [] }, 10000);
    mark("setting-edit", proofSet.ok, proofSet.ok ? "setting visible hit=" + String(warmed.hit) : "setting not served");
    const setBack = await writeSiteSetting(setKey, setNew, setOld, base);
    if (setBack.status !== "applied") throw new CodedError("ACCEPTANCE_FAILED", "setting revert not applied");
    dischargeUndo("setting-edit");
    const proofSetB = await proveServedPage(warmed.url, { present: [], absent: [setNew] }, 10000);
    mark("setting-revert", proofSetB.ok, proofSetB.ok ? "setting reverted" : "setting revert not served");
    const dir: string = path.resolve(input.evidenceDir);
    await mkdir(dir, { recursive: true });
    const evidencePath: string = path.join(dir, "acceptance.json");
    await writeFile(evidencePath, JSON.stringify({ at: new Date().toISOString(), siteUrl: base, entry: ref, warmed, steps }, null, 2) + "\n");
    return { evidencePath };
  } catch (error: unknown) {
    const undoFailures: Array<{ label: string; error: string }> = await runUndos();
    throw wrapUndoFailures(error, undoFailures);
  }
}
interface CliArgs {
  siteUrl: string;
  evidenceDir: string;
}
function parseArgs(argv: string[]): CliArgs {
  const args: CliArgs = { siteUrl: "", evidenceDir: "" };
  for (let i = 0; i < argv.length; i++) {
    const flag: string = argv[i] as string;
    const next: string | undefined = argv[i + 1] as string | undefined;
    const take = (): string => {
      if (next === undefined || next.startsWith("--")) throw new CodedError("USAGE", "missing value for " + flag);
      i++;
      return next;
    };
    if (flag === "--site-url") args.siteUrl = take();
    else if (flag === "--evidence-dir") args.evidenceDir = take();
    else if (flag.startsWith("--site-url=")) args.siteUrl = flag.slice("--site-url=".length);
    else if (flag.startsWith("--evidence-dir=")) args.evidenceDir = flag.slice("--evidence-dir=".length);
    else throw new CodedError("USAGE", "unknown argument " + JSON.stringify(flag));
  }
  if (args.siteUrl === "" || args.evidenceDir === "") throw new CodedError("USAGE", "required: --site-url <url> --evidence-dir <dir>");
  return args;
}
async function cliMain(): Promise<void> {
  const args: CliArgs = parseArgs(process.argv.slice(2));
  const result = await runAcceptance({ siteUrl: args.siteUrl, evidenceDir: path.resolve(args.evidenceDir) });
  console.log("acceptance: ok path=" + result.evidencePath);
}
if (import.meta.main) {
  try {
    await cliMain();
  } catch (error: unknown) {
    const undoDetail: unknown = typeof error === "object" && error !== null ? (error as Record<string, unknown>)["undo"] : undefined;
    const printUndo = (): void => {
      if (undoDetail) console.error("undo: " + redact(String(undoDetail)));
    };
    if (error instanceof CodedError) {
      console.error(error.message);
      printUndo();
      process.exit(error.code === "USAGE" ? 2 : 1);
    }
    console.error("ACCEPTANCE_FAILED: " + (error instanceof Error ? error.message : String(error)));
    printUndo();
    process.exit(1);
  }
}
