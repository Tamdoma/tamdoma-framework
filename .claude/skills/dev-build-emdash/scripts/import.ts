#!/usr/bin/env bun
/**
 * import.ts -- load a site package into an empty target with mapping.
 *
 * Usage:
 *   bun scripts/import.ts --project <path> --url <site> --package <file>
 *     [--evidence-dir <path>]
 *
 * The CLI reads EMDASH_TOKEN (required) and optional EMDASH_HEADERS from
 * env and calls the exported runSiteImport, then writes import-receipt.json
 * to the evidence dir (default <project>/.emdash). runSiteImport holds
 * every step: TARGET_NOT_EMPTY guard on GET /_emdash/api/redirects (deletes
 * nothing), first --analyze --json reading plan.principals[].id, target
 * admin read from GET /_emdash/api/admin/users (exactly one role-50 user),
 * per-principal --analyze --map-principal (skipped and recorded when
 * principals: []), --plan <digest> --confirm --json with no
 * --map-principal in argv, verification requirements (state complete,
 * verification verified, receiptDigestValid true), and resolution of every
 * entry-ids.json ID on the target. Token and headers go only to the child
 * env and the function's own REST reads, never printed. runSiteImport
 * returns the receipt; only the CLI writes the file, because the frozen
 * signature carries no evidence path (emdash-launch writes it itself).
 *
 * Failure codes: TARGET_NOT_EMPTY, PRINCIPAL_UNMAPPED, IMPORT_BLOCKED,
 * IMPORT_NOT_VERIFIED, ENTRY_ID_MISSING, USAGE. Anything else is
 * IMPORT_FAILED.
 */

import { existsSync, readFileSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

export interface RunSiteImportInput {
  projectRoot: string;
  siteUrl: string;
  packagePath: string;
  token: string;
  emdashHeaders?: string;
}

export interface ResolvedEntry {
  collection: string;
  id: string;
}

export interface ImportReceipt {
  operationId: string;
  state: string;
  packageDigest: string;
  planDigest: string;
  verification: string;
  receiptDigestValid: boolean;
  logicalDigest: string;
  counts: Record<string, number>;
  completedAt: string;
  principals: string[];
  principalMappings: Record<string, string | null>;
  firstAnalyzeArgv: string[];
  mappedAnalyzeArgv: string[] | null;
  confirmArgv: string[];
  plan: Record<string, unknown>;
  receipt: Record<string, unknown>;
  resolvedEntries: ResolvedEntry[];
}

export class CodedError extends Error {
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

/** Parse EMDASH_HEADERS ("Name: Value" per line) for our own REST reads. */
export function parseEmdashHeaders(raw: string | undefined): Record<string, string> {
  const headers: Record<string, string> = {};
  if (raw === undefined || raw === "") return headers;
  for (const line of raw.split("\n")) {
    const trimmed = line.trim();
    if (trimmed === "") continue;
    const at = trimmed.indexOf(":");
    if (at <= 0) continue;
    headers[trimmed.slice(0, at).trim()] = trimmed.slice(at + 1).trim();
  }
  return headers;
}

async function fetchJson(url: string, init: RequestInit, label: string): Promise<Record<string, unknown>> {
  let res: Response;
  try {
    res = await fetch(url, init);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    throw new CodedError("IMPORT_FAILED", label + " fetch failed: " + message);
  }
  const text = await res.text();
  if (!res.ok) throw new CodedError("IMPORT_FAILED", label + " status " + String(res.status) + ": " + text.slice(0, 500));
  const parsed = JSON.parse(text) as unknown;
  if (!isRecord(parsed)) throw new CodedError("IMPORT_FAILED", label + " returned non-object JSON");
  return parsed;
}

function dataOf(envelope: Record<string, unknown>, label: string): Record<string, unknown> {
  const data = envelope["data"];
  if (!isRecord(data)) throw new CodedError("IMPORT_FAILED", label + " envelope has no data object");
  return data;
}

/** Non-zero blockers halt before --confirm. */
export function assertImportPlanExecutable(plan: Record<string, unknown>): void {
  const blockers = plan["blockers"];
  if (Array.isArray(blockers) && blockers.length > 0) {
    const codes = blockers.map((b) => (isRecord(b) && typeof b["code"] === "string" ? (b["code"] as string) : "unknown")).join(",");
    throw new CodedError("IMPORT_BLOCKED", "plan has " + String(blockers.length) + " blocker(s): " + codes);
  }
}

/** Every package principal must map to the target admin with no unmapped refs. */
export function assertImportPlanMapped(plan: Record<string, unknown>, principals: string[], adminId: string): void {
  const decisions = plan["decisions"];
  const mappings = isRecord(decisions) && isRecord(decisions["principalMappings"])
    ? (decisions["principalMappings"] as Record<string, unknown>)
    : null;
  for (const id of principals) {
    if (mappings === null || mappings[id] !== adminId) {
      throw new CodedError("PRINCIPAL_UNMAPPED", "principal " + JSON.stringify(id) + " is not mapped to the target admin");
    }
  }
  const transformations = plan["transformations"];
  if (Array.isArray(transformations) && transformations.some((t) => isRecord(t) && t["code"] === "principal_unmapped")) {
    throw new CodedError("PRINCIPAL_UNMAPPED", "plan still declares principal_unmapped");
  }
}

/** Confirm output must be complete and verified. */
export function assertImportReceiptVerified(outcome: Record<string, unknown>): void {
  const receipt = outcome["receipt"];
  const ok = outcome["state"] === "complete"
    && isRecord(receipt) && receipt["verification"] === "verified"
    && outcome["receiptDigestValid"] === true;
  if (!ok) {
    throw new CodedError("IMPORT_NOT_VERIFIED", "import did not verify: " + JSON.stringify({ state: outcome["state"], receiptDigestValid: outcome["receiptDigestValid"] }));
  }
}

interface ChildJson {
  exitCode: number | null;
  json: Record<string, unknown>;
}

function runChild(argv: string[], cwd: string, token: string, emdashHeaders: string | undefined, phase: "analyze" | "confirm"): ChildJson {
  const proc = Bun.spawnSync(argv, {
    cwd,
    stdout: "pipe",
    stderr: "pipe",
    env: { ...process.env, EMDASH_TOKEN: token, ...(emdashHeaders === undefined || emdashHeaders === "" ? {} : { EMDASH_HEADERS: emdashHeaders }) },
  });
  const out = proc.stdout.toString();
  let parsed: unknown = null;
  try {
    parsed = JSON.parse(out) as unknown;
  } catch {
    const tail = (out + "\n" + proc.stderr.toString()).slice(-800);
    throw new CodedError(phase === "analyze" ? "IMPORT_BLOCKED" : "IMPORT_NOT_VERIFIED", argv.slice(3).join(" ") + " exited " + String(proc.exitCode) + " with non-JSON stdout: " + tail);
  }
  if (!isRecord(parsed)) {
    throw new CodedError(phase === "analyze" ? "IMPORT_BLOCKED" : "IMPORT_NOT_VERIFIED", "import CLI returned non-object JSON");
  }
  if (isRecord(parsed["error"])) {
    const info = parsed["error"] as Record<string, unknown>;
    const code = typeof info["code"] === "string" ? (info["code"] as string) : "UNKNOWN_ERROR";
    const message = typeof info["message"] === "string" ? (info["message"] as string) : "";
    if (code === "TRANSFER_TARGET_NOT_EMPTY") throw new CodedError("TARGET_NOT_EMPTY", message.slice(0, 500));
    throw new CodedError(phase === "analyze" ? "IMPORT_BLOCKED" : "IMPORT_NOT_VERIFIED", code + ": " + message.slice(0, 500));
  }
  return { exitCode: proc.exitCode, json: parsed };
}

export function assertImportPackageExists(packagePath: string): void {
  if (!existsSync(packagePath)) throw new CodedError("IMPORT_FAILED", "package not found: " + packagePath);
}

export async function runSiteImport(input: RunSiteImportInput): Promise<ImportReceipt> {
  const siteUrl = input.siteUrl.replace(/\/+$/, "");
  const projectRoot = path.resolve(input.projectRoot);
  const packagePath = path.resolve(input.packagePath);
  if (input.token === "") throw new CodedError("IMPORT_FAILED", "token is required");
  const auth = { Authorization: "Bearer " + input.token, ...parseEmdashHeaders(input.emdashHeaders) };

  const redirects = await fetchJson(siteUrl + "/_emdash/api/redirects?limit=100", { headers: auth }, "redirects guard");
  const redirectItems = dataOf(redirects, "redirects guard")["items"];
  if (Array.isArray(redirectItems) && redirectItems.length > 0) {
    throw new CodedError("TARGET_NOT_EMPTY", "target holds " + String(redirectItems.length) + " redirect(s); import refused");
  }
  assertImportPackageExists(packagePath);

  const base = [process.execPath, "x", "emdash", "site", "import", packagePath, "--url", siteUrl];
  const firstAnalyzeArgv = [...base, "--analyze", "--json"];
  const first = runChild(firstAnalyzeArgv, projectRoot, input.token, input.emdashHeaders, "analyze");
  if (!isRecord(first.json["plan"]) || typeof first.json["planDigest"] !== "string") {
    throw new CodedError("IMPORT_BLOCKED", "analyze returned no plan");
  }
  const firstPlan = first.json["plan"] as Record<string, unknown>;
  assertImportPlanExecutable(firstPlan);
  const rawPrincipals = firstPlan["principals"];
  const principals: string[] = Array.isArray(rawPrincipals)
    ? rawPrincipals.filter((p): p is Record<string, unknown> => isRecord(p) && typeof p["id"] === "string").map((p) => p["id"] as string)
    : [];

  const users = await fetchJson(siteUrl + "/_emdash/api/admin/users?limit=100", { headers: auth }, "admin users");
  const userItems = dataOf(users, "admin users")["items"];
  const admins = Array.isArray(userItems) ? userItems.filter((u) => isRecord(u) && u["role"] === 50) : [];
  if (admins.length !== 1 || !isRecord(admins[0]) || typeof admins[0]["id"] !== "string") {
    throw new CodedError("IMPORT_BLOCKED", "expected exactly one role-50 user, found " + String(admins.length));
  }
  const adminId = admins[0]["id"] as string;

  let plan: Record<string, unknown> = firstPlan;
  let planDigest = first.json["planDigest"] as string;
  let mappedAnalyzeArgv: string[] | null = null;
  if (principals.length > 0) {
    mappedAnalyzeArgv = [...base, "--analyze", ...principals.flatMap((id) => ["--map-principal", id + "=" + adminId]), "--json"];
    const mapped = runChild(mappedAnalyzeArgv, projectRoot, input.token, input.emdashHeaders, "analyze");
    if (!isRecord(mapped.json["plan"]) || typeof mapped.json["planDigest"] !== "string") {
      throw new CodedError("IMPORT_BLOCKED", "mapped analyze returned no plan");
    }
    plan = mapped.json["plan"] as Record<string, unknown>;
    assertImportPlanExecutable(plan);
    assertImportPlanMapped(plan, principals, adminId);
    planDigest = mapped.json["planDigest"] as string;
  }

  const confirmArgv = [...base, "--plan", planDigest, "--confirm", "--json"];
  if (confirmArgv.some((a) => a === "--map-principal" || a.startsWith("--map-principal="))) {
    throw new CodedError("IMPORT_FAILED", "confirm argv must not carry --map-principal");
  }
  const done = runChild(confirmArgv, projectRoot, input.token, input.emdashHeaders, "confirm");
  assertImportReceiptVerified(done.json);
  const receipt = done.json["receipt"] as Record<string, unknown>;

  const entryIdsPath = path.join(projectRoot, "src", "emdash", "entry-ids.json");
  if (!existsSync(entryIdsPath)) throw new CodedError("ENTRY_ID_MISSING", "missing " + entryIdsPath);
  const entryIds = JSON.parse(readFileSync(entryIdsPath, "utf8")) as { home: unknown; site: unknown; offers: unknown };
  const targets: Array<{ collection: string; id: unknown }> = [
    { collection: "pages", id: entryIds.home },
    { collection: "site", id: entryIds.site },
  ];
  if (isRecord(entryIds.offers)) {
    for (const slug of Object.keys(entryIds.offers)) targets.push({ collection: slug, id: (entryIds.offers as Record<string, unknown>)[slug] });
  }
  const resolvedEntries: ResolvedEntry[] = [];
  for (const target of targets) {
    if (typeof target.id !== "string" || target.id === "") {
      throw new CodedError("ENTRY_ID_MISSING", target.collection + " entry id is missing from entry-ids.json");
    }
    let res: Response;
    try {
      res = await fetch(siteUrl + "/_emdash/api/content/" + encodeURIComponent(target.collection) + "/" + target.id, { headers: auth });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      throw new CodedError("ENTRY_ID_MISSING", target.collection + "/" + target.id + " fetch failed: " + message);
    }
    if (!res.ok) throw new CodedError("ENTRY_ID_MISSING", target.collection + "/" + target.id + " resolved HTTP " + String(res.status));
    const body = (await res.json()) as unknown;
    const item = isRecord(body) && isRecord(body["data"]) && isRecord(body["data"]["item"]) ? body["data"]["item"] as Record<string, unknown> : null;
    if (item === null || item["id"] !== target.id) throw new CodedError("ENTRY_ID_MISSING", target.collection + "/" + target.id + " did not resolve");
    resolvedEntries.push({ collection: target.collection, id: target.id });
  }

  const decisions = plan["decisions"];
  const principalMappings = isRecord(decisions) && isRecord(decisions["principalMappings"])
    ? (decisions["principalMappings"] as Record<string, string | null>)
    : {};
  return {
    operationId: typeof done.json["operationId"] === "string" ? (done.json["operationId"] as string) : "",
    state: done.json["state"] as string,
    packageDigest: typeof receipt["packageDigest"] === "string" ? (receipt["packageDigest"] as string) : "",
    planDigest: typeof receipt["planDigest"] === "string" ? (receipt["planDigest"] as string) : planDigest,
    verification: receipt["verification"] as string,
    receiptDigestValid: done.json["receiptDigestValid"] as boolean,
    logicalDigest: typeof receipt["logicalDigest"] === "string" ? (receipt["logicalDigest"] as string) : "",
    counts: isRecord(receipt["counts"]) ? (receipt["counts"] as Record<string, number>) : {},
    completedAt: typeof receipt["completedAt"] === "string" ? (receipt["completedAt"] as string) : "",
    principals,
    principalMappings,
    firstAnalyzeArgv,
    mappedAnalyzeArgv,
    confirmArgv,
    plan,
    receipt,
    resolvedEntries,
  };
}

interface CliArgs {
  project: string;
  url: string;
  package: string;
  evidenceDir: string | null;
}

function parseCliArgs(argv: string[]): CliArgs {
  const args: CliArgs = { project: "", url: "", package: "", evidenceDir: null };
  for (let i = 0; i < argv.length; i++) {
    const flag = argv[i] as string;
    const next = argv[i + 1] as string | undefined;
    if ((flag === "--project" || flag === "--url" || flag === "--package" || flag === "--evidence-dir") && next !== undefined && !next.startsWith("--")) {
      if (flag === "--project") args.project = next;
      else if (flag === "--url") args.url = next;
      else if (flag === "--package") args.package = next;
      else args.evidenceDir = next;
      i++;
    } else if (flag.startsWith("--project=")) {
      args.project = flag.slice("--project=".length);
    } else if (flag.startsWith("--url=")) {
      args.url = flag.slice("--url=".length);
    } else if (flag.startsWith("--package=")) {
      args.package = flag.slice("--package=".length);
    } else if (flag.startsWith("--evidence-dir=")) {
      args.evidenceDir = flag.slice("--evidence-dir=".length);
    } else {
      throw new CodedError("USAGE", "unknown argument " + JSON.stringify(flag));
    }
  }
  if (args.project === "" || args.url === "" || args.package === "") {
    throw new CodedError("USAGE", "required: --project <path> --url <site> --package <file>");
  }
  return args;
}

async function cliMain(): Promise<void> {
  const args = parseCliArgs(process.argv.slice(2));
  const projectRoot = path.resolve(args.project);
  const token = process.env["EMDASH_TOKEN"] ?? "";
  if (token === "") throw new CodedError("USAGE", "EMDASH_TOKEN is required in env");
  const headers = process.env["EMDASH_HEADERS"];
  const receipt = await runSiteImport({
    projectRoot,
    siteUrl: args.url,
    packagePath: path.resolve(args.package),
    token,
    ...(headers === undefined || headers === "" ? {} : { emdashHeaders: headers }),
  });
  const evidenceDir = args.evidenceDir === null ? path.join(projectRoot, ".emdash") : path.resolve(args.evidenceDir);
  await mkdir(evidenceDir, { recursive: true });
  await writeFile(path.join(evidenceDir, "import-receipt.json"), JSON.stringify(receipt, null, 2) + "\n");
  console.log("import: ok operation=" + receipt.operationId + " principals=" + String(receipt.principals.length));
}

if (import.meta.main) {
  try {
    await cliMain();
  } catch (error: unknown) {
    if (error instanceof CodedError) {
      console.error(error.message);
      process.exit(error.code === "USAGE" ? 2 : 1);
    }
    console.error("IMPORT_FAILED: " + (error instanceof Error ? error.message : String(error)));
    process.exit(1);
  }
}
