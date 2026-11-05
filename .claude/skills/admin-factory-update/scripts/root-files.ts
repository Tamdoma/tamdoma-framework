#!/usr/bin/env bun
// Shared-root policies for the six framework-managed root files (plan
// D3-D6): marker blocks for CLAUDE.md and .gitignore, seed-once for
// .mcp.json and README.md, key merge for package.json, lock choice for
// bun.lock. Pure planning plus the staging lock build; node builtins only.

import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const NL: string = String.fromCharCode(10);

export const SHARED_ROOT_PATHS: readonly string[] = ["CLAUDE.md", ".gitignore", ".mcp.json", "README.md", "package.json", "bun.lock"];

// Marker sources match whole lines. The .gitignore literals carry no regex
// specials; the CLAUDE.md begin is the N5 version pattern so a version bump
// arrives inside the block.
export const CLAUDE_MARKERS: { begin: string; end: string } = { begin: "<!-- TAMDOMA-FRAMEWORK v\\d+\\.\\d+\\.\\d+ -->", end: "<!-- /TAMDOMA-FRAMEWORK -->" };
export const GITIGNORE_MARKERS: { begin: string; end: string } = { begin: "# >>> tamdoma-framework >>>", end: "# <<< tamdoma-framework <<<" };

const SEED_PATHS: ReadonlySet<string> = new Set<string>([".mcp.json", "README.md"]);
const BLOCK_PATHS: ReadonlySet<string> = new Set<string>(["CLAUDE.md", ".gitignore"]);
const DEP_GROUPS: readonly string[] = ["dependencies", "devDependencies", "optionalDependencies", "peerDependencies"];
// Name lists, not name-to-spec maps: merged as HEAD names plus incoming-only names.
const NAME_LISTS: readonly string[] = ["trustedDependencies"];
const MERGED_MAPS: readonly string[] = ["scripts"].concat(DEP_GROUPS);
const CONSUMER_FIELDS: ReadonlySet<string> = new Set<string>(["name", "version", "description", "private"]);
const RUNTIME_FIELDS: readonly string[] = ["type", "engines"];
const REFUSED_PKG_FIELDS: readonly string[] = ["workspaces", "patchedDependencies", "overrides", "resolutions"];

export type BlockSplit = { kind: "block"; before: string; block: string; after: string } | { kind: "none" } | { kind: "malformed"; reason: string };
export type SharedResult = { kind: "unchanged"; path: string; note: string } | { kind: "write"; path: string; content: string; note: string } | { kind: "remove"; path: string; note: string };
export type SharedStop = { path: string; key?: string; exit: 1 | 2; reason: string };
export type SharedInput = { head: ReadonlyMap<string, string>; installed: ReadonlyMap<string, string> | null; incoming: ReadonlyMap<string, string>; shippedTexts: ReadonlyMap<string, readonly string[]>; overwrite: boolean };
export type SharedPlan = { results: SharedResult[]; stops: SharedStop[] };

// block runs from the begin line start through the end line content,
// excluding the end line's trailing newline (N6); before + block + after
// reconstructs the input.
export const splitBlock = (text: string, markers: { begin: string; end: string }): BlockSplit => {
  const beginRe: RegExp = new RegExp("^(?:" + markers.begin + ")$");
  const endRe: RegExp = new RegExp("^(?:" + markers.end + ")$");
  const begins: number[] = [];
  const ends: number[] = [];
  let pos: number = 0;
  while (pos <= text.length) {
    const nl: number = text.indexOf(NL, pos);
    const lineEnd: number = nl === -1 ? text.length : nl;
    const line: string = text.slice(pos, lineEnd);
    if (beginRe.test(line)) {
      begins.push(pos);
    }
    if (endRe.test(line)) {
      ends.push(pos);
    }
    if (nl === -1) {
      break;
    }
    pos = nl + 1;
  }
  if (begins.length === 0 && ends.length === 0) {
    return { kind: "none" };
  }
  if (begins.length === 0) {
    return { kind: "malformed", reason: "end marker without begin" };
  }
  if (ends.length === 0) {
    return { kind: "malformed", reason: "begin marker without end" };
  }
  if (begins.length > 1) {
    return { kind: "malformed", reason: "begin marker repeated" };
  }
  if (ends.length > 1) {
    return { kind: "malformed", reason: "end marker repeated" };
  }
  const beginStart: number = begins[0] as number;
  const endStart: number = ends[0] as number;
  if (endStart < beginStart) {
    return { kind: "malformed", reason: "end marker precedes begin" };
  }
  const endNl: number = text.indexOf(NL, endStart);
  const endContent: number = endNl === -1 ? text.length : endNl;
  return {
    kind: "block",
    before: text.slice(0, beginStart),
    block: text.slice(beginStart, endContent),
    after: text.slice(endNl === -1 ? text.length : endNl),
  };
};

// Removes the block plus the newline that closed its end line. Caller only
// passes a "block" split.
const removeBlock = (split: { before: string; block: string }, text: string): string => {
  const endStart: number = split.before.length + split.block.length;
  const endNl: number = text.indexOf(NL, endStart);
  const blockEnd: number = endNl === -1 ? text.length : endNl + 1;
  return split.before + text.slice(blockEnd);
};

const deepEqual = (a: unknown, b: unknown): boolean => {
  if (a === b) {
    return true;
  }
  if (typeof a !== "object" || typeof b !== "object" || a === null || b === null || Array.isArray(a) !== Array.isArray(b)) {
    return false;
  }
  if (Array.isArray(a)) {
    const bb: unknown[] = b as unknown[];
    return a.length === bb.length && a.every((v: unknown, i: number): boolean => deepEqual(v, bb[i]));
  }
  const ao: Record<string, unknown> = a as Record<string, unknown>;
  const bo: Record<string, unknown> = b as Record<string, unknown>;
  const ak: string[] = Object.keys(ao);
  const bk: string[] = Object.keys(bo);
  return ak.length === bk.length && ak.every((k: string): boolean => Object.prototype.hasOwnProperty.call(bo, k) && deepEqual(ao[k], bo[k]));
};

const parsePkg = (text: string): Record<string, unknown> | null => {
  try {
    const v: unknown = JSON.parse(text);
    return typeof v === "object" && v !== null && !Array.isArray(v) ? v as Record<string, unknown> : null;
  } catch {
    return null;
  }
};

const plainMap = (v: unknown): ReadonlyMap<string, unknown> => {
  if (typeof v === "object" && v !== null && !Array.isArray(v)) {
    return new Map<string, unknown>(Object.entries(v as Record<string, unknown>));
  }
  return new Map<string, unknown>();
};

const hasOwn = (o: Record<string, unknown>, k: string): boolean => Object.prototype.hasOwnProperty.call(o, k);

// A dep value is {group, spec} so a group move is one key (D5).
const depTuple = (pkg: Record<string, unknown>, name: string): { group: string; spec: unknown } | undefined => {
  for (const g of DEP_GROUPS) {
    const m: ReadonlyMap<string, unknown> = plainMap(pkg[g]);
    if (m.has(name)) {
      return { group: g, spec: m.get(name) };
    }
  }
  return undefined;
};

const keyToField = (key: string): { map: string; name: string } | null => {
  if (key.startsWith("dep.")) {
    return { map: "dep", name: key.slice(4) };
  }
  if (key.startsWith("scripts.")) {
    return { map: "scripts", name: key.slice(8) };
  }
  return null;
};

const pkgValueOf = (pkg: Record<string, unknown> | null, key: string): unknown => {
  if (pkg === null) {
    return undefined;
  }
  const f = keyToField(key);
  if (f === null) {
    return undefined;
  }
  if (f.map === "dep") {
    return depTuple(pkg, f.name);
  }
  return plainMap(pkg["scripts"]).get(f.name);
};

// shared result/stop accumulator so every planner returns the same shape.
type Acc = { results: SharedResult[]; stops: SharedStop[] };
const acc = (): Acc => ({ results: [], stops: [] });
const refuse = (a: Acc, p: string, reason: string): void => {
  a.stops.push({ path: p, exit: 1, reason: reason });
};

const planBlock = (
  p: string,
  markers: { begin: string; end: string },
  headText: string | undefined,
  incomingText: string | undefined,
  recognizedBlocks: readonly string[],
  overwrite: boolean,
  markerless: boolean,
): Acc => {
  const a: Acc = acc();
  if (incomingText === undefined) {
    // Release dropped a block file (D3): strip the block, keep the rest.
    if (headText === undefined) {
      a.results.push({ kind: "unchanged", path: p, note: "unchanged" });
      return a;
    }
    const split: BlockSplit = splitBlock(headText, markers);
    if (split.kind === "malformed") {
      refuse(a, p, "malformed markers in HEAD " + p + ": " + split.reason);
      return a;
    }
    if (split.kind === "none") {
      a.results.push({ kind: "unchanged", path: p, note: "unchanged" });
      return a;
    }
    const remaining: string = removeBlock(split, headText);
    if (remaining.trim().length === 0) {
      a.results.push({ kind: "remove", path: p, note: "block-removed" });
    } else {
      a.results.push({ kind: "write", path: p, content: remaining, note: "block-removed" });
    }
    return a;
  }
  const incomingSplit: BlockSplit = splitBlock(incomingText, markers);
  if (incomingSplit.kind !== "block") {
    refuse(a, p, "incoming " + p + (incomingSplit.kind === "none" ? " has no framework block" : " has malformed markers: " + incomingSplit.reason));
    return a;
  }
  const incomingBlock: string = incomingSplit.block;
  if (headText === undefined) {
    a.results.push({ kind: "write", path: p, content: incomingText, note: "block-adopted" });
    return a;
  }
  const headSplit: BlockSplit = splitBlock(headText, markers);
  if (headSplit.kind === "malformed") {
    refuse(a, p, "malformed markers in HEAD " + p + ": " + headSplit.reason);
    return a;
  }
  if (headSplit.kind === "none") {
    if (p === "CLAUDE.md") {
      refuse(a, p, "HEAD " + p + " has no framework block; move project text outside the TAMDOMA-FRAMEWORK markers");
      return a;
    }
    // Adoption (D3): incoming block on top, consumer lines below so later
    // consumer rules still win.
    a.results.push({ kind: "write", path: p, content: incomingBlock + NL + headText, note: "block-adopted" });
    return a;
  }
  // R5: identical well-formed blocks mean the release changes nothing
  // framework-owned, so provenance is never consulted.
  if (headSplit.block === incomingBlock) {
    a.results.push({ kind: "unchanged", path: p, note: "unchanged" });
    return a;
  }
  if (!recognizedBlocks.includes(headSplit.block)) {
    if (p === "CLAUDE.md") {
      refuse(a, p, p + " block differs from the installed release; move project text outside the TAMDOMA-FRAMEWORK markers");
      return a;
    }
    if (markerless) {
      refuse(a, p, p + " block never shipped; refusing unmatched overlap");
      return a;
    }
    a.stops.push({ path: p, exit: 2, reason: "block differs from the installed release" });
    if (overwrite) {
      a.results.push({ kind: "write", path: p, content: headSplit.before + incomingBlock + headSplit.after, note: "block-replaced" });
    }
    return a;
  }
  const replaced: string = headSplit.before + incomingBlock + headSplit.after;
  if (replaced === headText) {
    a.results.push({ kind: "unchanged", path: p, note: "unchanged" });
  } else {
    a.results.push({ kind: "write", path: p, content: replaced, note: "block-replaced" });
  }
  return a;
};

const refusedSpec = (spec: unknown): string | null => {
  if (typeof spec !== "string") {
    return null;
  }
  if (spec.startsWith("file:") || spec.startsWith("link:") || spec.startsWith("workspace:")) {
    return spec;
  }
  if (/^(?:git(?:\+\w+)?:|github:|gitlab:|bitbucket:)/.test(spec)) {
    return spec;
  }
  if (/^[\w.-]+\/[\w./-]+$/.test(spec)) {
    return spec;
  }
  return null;
};

type MergeDecision = { action: "take" | "keep" | "remove" };

// One reason for both refusals on a consumer value at a release-declared
// name (design 1a): key, root ownership, and the routes out per key kind.
const ownedNameReason = (key: string): string => {
  const routes: string = key.startsWith("dep.") ? "move the site's own dependencies into the site folder's own package.json, or set the root value to the release value" : "rename the consumer script, or set the release value";
  return key + " is a name the release owns at the repo root; " + routes;
};

// package.json key merge plus the finite other-field policy (D5, N7).
// merged is returned even under stops so the lock planner can still diff
// dependency fields; callers ignore results when a stop exits.
const planPackage = (
  headText: string | undefined,
  installed: ReadonlyMap<string, string> | null,
  incomingText: string | undefined,
  shippedTexts: ReadonlyMap<string, readonly string[]>,
  overwrite: boolean,
): Acc & { merged: Record<string, unknown> | null } => {
  const p: string = "package.json";
  const a: Acc = acc();
  const out = (merged: Record<string, unknown> | null): Acc & { merged: Record<string, unknown> | null } => ({ results: a.results, stops: a.stops, merged: merged });
  const installedText: string | undefined = installed === null ? undefined : installed.get(p);
  if (incomingText === undefined) {
    // N7: a drop refuses only when the installed release carried the file;
    // otherwise the HEAD file is consumer-owned.
    if (installedText !== undefined) {
      refuse(a, p, "release dropped package.json");
    } else {
      a.results.push({ kind: "unchanged", path: p, note: "unchanged" });
    }
    return out(null);
  }
  if (headText === undefined) {
    const incParsed: Record<string, unknown> | null = parsePkg(incomingText);
    if (incParsed === null) {
      refuse(a, p, "incoming package.json is not valid JSON");
      return out(null);
    }
    // N7: HEAD-absent writes the incoming bytes unmerged.
    a.results.push({ kind: "write", path: p, content: incomingText, note: "keys taken= kept= removed=" });
    return out(incParsed);
  }
  const headPkg: Record<string, unknown> | null = parsePkg(headText);
  if (headPkg === null) {
    refuse(a, p, "HEAD package.json is not valid JSON");
    return out(null);
  }
  const incPkg: Record<string, unknown> | null = parsePkg(incomingText);
  if (incPkg === null) {
    refuse(a, p, "incoming package.json is not valid JSON");
    return out(null);
  }
  const instPkg: Record<string, unknown> | null = installedText === undefined ? null : parsePkg(installedText);
  if (installedText !== undefined && instPkg === null) {
    refuse(a, p, "installed package.json is not valid JSON");
    return out(null);
  }
  const shippedPkgs: Record<string, unknown>[] = [];
  for (const t of shippedTexts.get(p) ?? []) {
    const parsed: Record<string, unknown> | null = parsePkg(t);
    if (parsed !== null) {
      shippedPkgs.push(parsed);
    }
  }
  const priors: readonly Record<string, unknown>[] = instPkg === null ? shippedPkgs : [instPkg].concat(shippedPkgs);

  const keyNames: Set<string> = new Set<string>();
  const collectKeys = (pkg: Record<string, unknown> | null): void => {
    if (pkg === null) {
      return;
    }
    for (const n of plainMap(pkg["scripts"]).keys()) {
      keyNames.add("scripts." + n);
    }
    for (const g of DEP_GROUPS) {
      for (const n of plainMap(pkg[g]).keys()) {
        keyNames.add("dep." + n);
      }
    }
  };
  collectKeys(instPkg);
  collectKeys(incPkg);

  const taken: string[] = [];
  const kept: string[] = [];
  const removed: string[] = [];
  const decisions: Map<string, MergeDecision> = new Map<string, MergeDecision>();
  for (const key of [...keyNames].sort()) {
    const iVal: unknown = pkgValueOf(instPkg, key);
    const hVal: unknown = pkgValueOf(headPkg, key);
    const nVal: unknown = pkgValueOf(incPkg, key);
    const hPresent: boolean = hVal !== undefined;
    const nPresent: boolean = nVal !== undefined;
    if (installed === null) {
      // Markerless (D5): nothing retired; a differing overlap takes N only
      // when H equals that key's value in some shipped version.
      if (!nPresent) {
        continue;
      }
      if (!hPresent || deepEqual(hVal, nVal)) {
        if (!hPresent) {
          taken.push(key);
          decisions.set(key, { action: "take" });
        }
        continue;
      }
      const shippedMatch: boolean = shippedPkgs.some((s: Record<string, unknown>): boolean => deepEqual(pkgValueOf(s, key), hVal));
      if (shippedMatch) {
        taken.push(key);
        decisions.set(key, { action: "take" });
        continue;
      }
      refuse(a, p, ownedNameReason(key));
      continue;
    }
    const iPresent: boolean = iVal !== undefined;
    if (hPresent && !iPresent && nPresent && !deepEqual(hVal, nVal)) {
      refuse(a, p, ownedNameReason(key));
      continue;
    }
    if (deepEqual(hVal, iVal)) {
      if (nPresent) {
        if (deepEqual(nVal, iVal)) {
          kept.push(key);
          decisions.set(key, { action: "keep" });
        } else {
          taken.push(key);
          decisions.set(key, { action: "take" });
        }
      } else {
        removed.push(key);
        decisions.set(key, { action: "remove" });
      }
      continue;
    }
    if (nPresent && deepEqual(nVal, iVal)) {
      kept.push(key);
      decisions.set(key, { action: "keep" });
      continue;
    }
    if (nPresent && deepEqual(hVal, nVal)) {
      kept.push(key);
      decisions.set(key, { action: "keep" });
      continue;
    }
    a.stops.push({ path: p, key: key, exit: 2, reason: "both sides changed" });
    if (overwrite) {
      if (nPresent) {
        taken.push(key);
        decisions.set(key, { action: "take" });
      } else {
        removed.push(key);
        decisions.set(key, { action: "remove" });
      }
    } else {
      decisions.set(key, { action: "keep" });
    }
  }

  // Other fields (D5): start from HEAD, apply runtime constraints, then
  // incoming-only values outside the merged maps.
  const merged: Record<string, unknown> = {};
  for (const k of Object.keys(headPkg)) {
    merged[k] = headPkg[k];
  }
  for (const k of RUNTIME_FIELDS) {
    const nVal: unknown = incPkg[k];
    if (nVal === undefined) {
      refuse(a, p, "incoming package.json lacks " + k);
      continue;
    }
    const hVal: unknown = headPkg[k];
    if (hVal === undefined || deepEqual(hVal, nVal) || priors.some((s: Record<string, unknown>): boolean => deepEqual(s[k], hVal))) {
      merged[k] = nVal;
      continue;
    }
    refuse(a, p, "consumer-set " + k + " differs from installed and incoming");
  }
  for (const k of Object.keys(incPkg)) {
    if (hasOwn(merged, k) || k === "scripts" || DEP_GROUPS.includes(k) || RUNTIME_FIELDS.includes(k)) {
      continue;
    }
    merged[k] = incPkg[k];
  }
  const nameList = (v: unknown): readonly string[] => (Array.isArray(v) ? v.filter((n: unknown): n is string => typeof n === "string") : []);
  for (const k of NAME_LISTS) {
    if (!hasOwn(headPkg, k) && !hasOwn(incPkg, k)) {
      continue;
    }
    const headNames: readonly string[] = nameList(headPkg[k]);
    merged[k] = headNames.concat(nameList(incPkg[k]).filter((n: string): boolean => !headNames.includes(n)));
  }

  // Rebuild each merged map: HEAD order kept, new names appended in
  // incoming order; take/keep/remove decisions applied per key.
  const buildMap = (mapKey: string, group: string): Record<string, unknown> => {
    const outMap: Record<string, unknown> = {};
    const headMap: ReadonlyMap<string, unknown> = plainMap(headPkg[mapKey]);
    const incMap: ReadonlyMap<string, unknown> = plainMap(incPkg[mapKey]);
    const prefix: string = mapKey === "scripts" ? "scripts." : "dep.";
    const isDep: boolean = mapKey !== "scripts";
    for (const [n, v] of headMap) {
      const d: MergeDecision | undefined = decisions.get(prefix + n);
      if (d === undefined || d.action === "keep") {
        outMap[n] = v;
        continue;
      }
      if (d.action === "remove") {
        continue;
      }
      if (isDep) {
        const t = depTuple(incPkg, n);
        if (t !== undefined && t.group === group) {
          outMap[n] = t.spec;
        }
      } else {
        const nv: unknown = incMap.get(n);
        if (nv !== undefined) {
          outMap[n] = nv;
        }
      }
    }
    for (const [n, v] of incMap) {
      if (headMap.has(n)) {
        continue;
      }
      const d: MergeDecision | undefined = decisions.get(prefix + n);
      if (d === undefined || d.action !== "take") {
        continue;
      }
      if (isDep) {
        const t = depTuple(incPkg, n);
        if (t === undefined || t.group !== group) {
          continue;
        }
      }
      outMap[n] = v;
    }
    return outMap;
  };
  const scriptsOut: Record<string, unknown> = buildMap("scripts", "scripts");
  if (Object.keys(scriptsOut).length > 0 || hasOwn(headPkg, "scripts")) {
    merged["scripts"] = scriptsOut;
  } else {
    delete merged["scripts"];
  }
  for (const g of DEP_GROUPS) {
    const gOut: Record<string, unknown> = buildMap(g, g);
    if (Object.keys(gOut).length > 0 || hasOwn(headPkg, g)) {
      merged[g] = gOut;
    } else {
      delete merged[g];
    }
  }

  // Refused forms on the merged manifest, each named (D5).
  for (const f of REFUSED_PKG_FIELDS) {
    if (hasOwn(merged, f)) {
      refuse(a, p, "unsupported field " + f);
    }
  }
  for (const g of DEP_GROUPS) {
    for (const [n, spec] of plainMap(merged[g])) {
      const bad: string | null = refusedSpec(spec);
      if (bad !== null) {
        refuse(a, p, g + "." + n + " unsupported spec " + JSON.stringify(bad));
      }
    }
  }

  if (deepEqual(merged, headPkg)) {
    a.results.push({ kind: "unchanged", path: p, note: "unchanged" });
    return out(merged);
  }
  const csv: string = "keys taken=" + taken.join(",") + " kept=" + kept.join(",") + " removed=" + removed.join(",");
  if (deepEqual(merged, incPkg)) {
    a.results.push({ kind: "write", path: p, content: incomingText, note: csv });
    return out(merged);
  }
  const order: string[] = Object.keys(headPkg).concat(Object.keys(incPkg).filter((k: string): boolean => !hasOwn(headPkg, k)));
  const ordered: Record<string, unknown> = {};
  for (const k of order) {
    if (hasOwn(merged, k)) {
      ordered[k] = merged[k];
    }
  }
  a.results.push({ kind: "write", path: p, content: JSON.stringify(ordered, null, 2) + NL, note: csv });
  return out(merged);
};

const depFieldsOf = (pkg: Record<string, unknown> | null): Record<string, unknown> => {
  const out: Record<string, unknown> = {};
  if (pkg === null) {
    return out;
  }
  for (const g of DEP_GROUPS) {
    if (pkg[g] !== undefined) {
      out[g] = pkg[g];
    }
  }
  return out;
};

// Lock choice (D6, N8). Every lock result is marked for staged finishing
// (note lock-staged:<rule>); the runner fills content from buildStagedLock
// before any checkout. Only a HEAD-absent lock under a lockless release is
// left unstaged (plain lock-kept).
const planLock = (
  headText: string | undefined,
  installedText: string | undefined,
  incomingText: string | undefined,
  merged: Record<string, unknown> | null,
  headPkg: Record<string, unknown> | null,
  incPkg: Record<string, unknown> | null,
  markerless: boolean,
): Acc => {
  const p: string = "bun.lock";
  const a: Acc = acc();
  // The running Bun must satisfy incoming engines.bun before a lock
  // result stands, and the check runs even when no lock exists (D6).
  const engines: unknown = incPkg === null ? undefined : incPkg["engines"];
  const enginesMap: ReadonlyMap<string, unknown> = plainMap(engines);
  const bunRange: unknown = enginesMap.get("bun");
  if (typeof bunRange === "string" && !Bun.semver.satisfies(Bun.version, bunRange)) {
    refuse(a, p, "running bun " + Bun.version + " does not satisfy incoming engines.bun " + bunRange);
    return a;
  }
  if (incomingText === undefined) {
    if (installedText !== undefined) {
      refuse(a, p, "release dropped bun.lock");
      return a;
    }
    if (headText !== undefined) {
      // Release ships no lock: the consumer's lock is unmanaged, no staging.
      a.results.push({ kind: "unchanged", path: p, note: "lock-kept" });
    }
    return a;
  }
  const mergedDeps: Record<string, unknown> = depFieldsOf(merged);
  const headDeps: Record<string, unknown> = depFieldsOf(headPkg);
  const incDeps: Record<string, unknown> = depFieldsOf(incPkg);
  // N8: installed-absent vs incoming-present is unequal on marked runs; a
  // markerless run compares the incoming lock against HEAD's.
  const locksMatch: boolean = markerless ? incomingText === headText : (installedText !== undefined && incomingText === installedText);
  if (deepEqual(mergedDeps, headDeps) && locksMatch) {
    a.results.push({ kind: "unchanged", path: p, note: "lock-staged:kept" });
    return a;
  }
  if (deepEqual(mergedDeps, incDeps)) {
    if (incomingText === headText) {
      a.results.push({ kind: "unchanged", path: p, note: "lock-staged:incoming" });
    } else {
      a.results.push({ kind: "write", path: p, content: incomingText, note: "lock-staged:incoming" });
    }
    return a;
  }
  a.results.push({ kind: "write", path: p, content: "", note: "lock-staged:rebuilt" });
  return a;
};

export const planSharedRoot = (input: SharedInput): SharedPlan => {
  const results: SharedResult[] = [];
  const stops: SharedStop[] = [];
  const head: ReadonlyMap<string, string> = input.head;
  const incoming: ReadonlyMap<string, string> = input.incoming;
  const installed: ReadonlyMap<string, string> | null = input.installed;
  const shippedTexts: ReadonlyMap<string, readonly string[]> = input.shippedTexts;

  const considered = (p: string): boolean => head.has(p) || incoming.has(p) || (installed !== null && installed.has(p));

  const recognizedFor = (p: string, markers: { begin: string; end: string }): string[] => {
    const blocks: string[] = [];
    const addText = (t: string | undefined): void => {
      if (t === undefined) {
        return;
      }
      const s: BlockSplit = splitBlock(t, markers);
      if (s.kind === "block" && !blocks.includes(s.block)) {
        blocks.push(s.block);
      }
    };
    if (installed !== null) {
      addText(installed.get(p));
    } else {
      for (const t of shippedTexts.get(p) ?? []) {
        addText(t);
      }
    }
    return blocks;
  };

  let merged: Record<string, unknown> | null = null;
  let headPkg: Record<string, unknown> | null = null;
  let incPkg: Record<string, unknown> | null = null;
  const pending: Array<() => void> = [];
  for (const p of SHARED_ROOT_PATHS) {
    // bun.lock always plans: the unconditional engines.bun check lives in
    // planLock, and a both-absent lock yields no result either way.
    if (!considered(p) && p !== "bun.lock") {
      continue;
    }
    const headText: string | undefined = head.get(p);
    const incomingText: string | undefined = incoming.get(p);
    if (BLOCK_PATHS.has(p)) {
      const markers = p === "CLAUDE.md" ? CLAUDE_MARKERS : GITIGNORE_MARKERS;
      const sub: Acc = planBlock(p, markers, headText, incomingText, recognizedFor(p, markers), input.overwrite, installed === null);
      results.push(...sub.results);
      stops.push(...sub.stops);
      continue;
    }
    if (SEED_PATHS.has(p)) {
      if (incomingText !== undefined && headText === undefined) {
        results.push({ kind: "write", path: p, content: incomingText, note: "seed-created" });
      } else if (headText === undefined) {
        // HEAD and incoming both lack the seed; installed history does
        // not make it skip-worthy.
        results.push({ kind: "unchanged", path: p, note: "unchanged" });
      } else {
        // HEAD holds the seed (kept file or ignored retirement): skipped.
        results.push({ kind: "unchanged", path: p, note: "seed-skipped" });
      }
      continue;
    }
    if (p === "package.json") {
      const sub = planPackage(headText, installed, incomingText, shippedTexts, input.overwrite);
      results.push(...sub.results);
      stops.push(...sub.stops);
      merged = sub.merged;
      headPkg = headText === undefined ? null : parsePkg(headText);
      incPkg = incomingText === undefined ? null : parsePkg(incomingText);
      continue;
    }
    // bun.lock defers until package.json ran, whichever order paths land.
    pending.push((): void => {
      const installedLock: string | undefined = installed === null ? undefined : installed.get(p);
      const sub: Acc = planLock(headText, installedLock, incomingText, merged, headPkg, incPkg, installed === null);
      results.push(...sub.results);
      stops.push(...sub.stops);
    });
  }
  for (const run of pending) {
    run();
  }
  return { results: results, stops: stops };
};

// Staging build (D6): merged manifest + the rule's seed lock + consumer
// registry config in a temp dir; two bun runs validate before any checkout.
export const buildStagedLock = (input: { mergedPkg: string; seedLock: string; npmrc: string | null; bunfig: string | null }): { ok: true; lock: string } | { ok: false; stderr: string } => {
  const dir: string = mkdtempSync(path.join(tmpdir(), "factory-lock-"));
  try {
    writeFileSync(path.join(dir, "package.json"), input.mergedPkg, "utf8");
    writeFileSync(path.join(dir, "bun.lock"), input.seedLock, "utf8");
    if (input.npmrc !== null) {
      writeFileSync(path.join(dir, ".npmrc"), input.npmrc, "utf8");
    }
    if (input.bunfig !== null) {
      writeFileSync(path.join(dir, "bunfig.toml"), input.bunfig, "utf8");
    }
    const runs: readonly (readonly string[])[] = [
      ["install", "--lockfile-only", "--ignore-scripts"],
      ["install", "--lockfile-only", "--frozen-lockfile", "--ignore-scripts"],
    ];
    for (const argv of runs) {
      const r = spawnSync("bun", [...argv], { cwd: dir, encoding: "utf8" });
      if (r.error !== undefined) {
        return { ok: false, stderr: r.error.message };
      }
      if (r.status !== 0) {
        const errText: string = r.stderr === null || r.stderr === undefined ? "" : r.stderr;
        return { ok: false, stderr: errText.slice(0, 4000) };
      }
    }
    return { ok: true, lock: readFileSync(path.join(dir, "bun.lock"), "utf8") };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
};
