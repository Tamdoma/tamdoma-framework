/**
 * offer-hub.ts -- real local EmDash hub for add-offer and end-offer tests.
 *
 * Each call copies the static fixture to a temp root, converts it with the
 * first-offer flow (write-profile, build-seed, fill-local) so the hub holds one
 * launched offer collection (spring-sale), adds the source files of a second
 * offer (autumn-promo) and starts a real EmDash dev server. The join evidence
 * the check reads (hub-check.json, workers-prep.json, deploy.yaml with
 * worker.runtime emdash) sits in the .spec workspace layout next to the project:
 * the two join prep files in the deploy handoff's log folder, never in the
 * evidence folder.
 * Nothing is recorded or replayed: every request is answered by the server.
 */
import { cp, mkdir, rm, writeFile } from "node:fs/promises";
import { readFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { dump as dumpYaml, load as loadYaml } from "js-yaml";
import { startLocalEmDash, type LocalEmDash } from "../../../dev-build-astro/kit/emdash/local-dev";
import type { JoinPrepEvidence } from "../../../dev-cf-workers-deploy/scripts/deploy-core";
import { HUB_CHECK_FILE_NAME, type HubCheckResult } from "../../../dev-cf-workers-deploy/scripts/libraries/hub-check";
import { PREP_EVIDENCE_NAME } from "../../../dev-cf-workers-deploy/scripts/libraries/paths";
import { copyFixture, freePort } from "./index";

const TEST_DIR = path.resolve(import.meta.dir, "..");
const SCRIPTS_DIR = path.join(TEST_DIR, "..", "scripts");
const LANDING = path.join(TEST_DIR, "landing");
const ADD_OFFER_FIXTURE = path.join(TEST_DIR, "fixtures", "add-offer");
const POLL_TIMEOUT_MS = 180000;
const POLL_INTERVAL_MS = 2000;

export const FIRST_OFFER = "spring-sale";
export const SECOND_OFFER = "autumn-promo";
export const WORKSPACE = "fixture-ws";

// write-profile reads these names from the environment.
process.env["TEST_EMDASH_FOOTER_LABEL"] ??= "Offer Hub Footer";
process.env["TEST_EMDASH_SENDER_DOMAIN"] ??= "mail.offer-hub.invalid";

export interface OfferHub {
  origin: string;
  token: string;
  projectDir: string;
  /** <root>/.spec/workspaces/<workspace>/deliverables/emdash/<second offer>; holds the add-offer receipt. */
  evidenceDir: string;
  /** <root>/.spec/workspaces/<workspace>/logs/development/dev-cf-workers-deploy; holds hub-check.json and workers-prep.json. */
  deployEvidenceDir: string;
  workspace: string;
  /** Composition maps dir holding custom/autumn-promo.json (not inside the project, so the first offer's maps stay apart). */
  compositionMaps: string;
  stop: () => Promise<void>;
}

function run(script: string, args: string[]): void {
  const proc = Bun.spawnSync([process.execPath, script, ...args], { stdout: "pipe", stderr: "pipe", env: { ...process.env } });
  if (proc.exitCode !== 0) {
    throw new Error(path.basename(script) + " exited " + String(proc.exitCode) + ": " + proc.stdout.toString() + "\n" + proc.stderr.toString());
  }
}

async function pollOrigin(origin: string): Promise<void> {
  const deadline = Date.now() + POLL_TIMEOUT_MS;
  for (;;) {
    try {
      await fetch(origin + "/");
      return;
    } catch {
      // not up yet
    }
    if (Date.now() > deadline) throw new Error("offer hub never answered at " + origin);
    await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS));
  }
}

async function convertFirstOffer(projectDir: string): Promise<void> {
  await cp(path.join(LANDING, "src", "offers"), path.join(projectDir, "src", "offers"), { recursive: true });
  await cp(path.join(LANDING, "public", "offers"), path.join(projectDir, "public", "offers"), { recursive: true });
  await cp(
    path.join(LANDING, "composition-maps", "custom", FIRST_OFFER + ".json"),
    path.join(projectDir, "inputs", "composition-maps", "custom", FIRST_OFFER + ".json"),
  );
  run(path.join(SCRIPTS_DIR, "write-profile.ts"), [
    "--project", projectDir,
    "--deploy-config", path.join(projectDir, "inputs", "deploy.yaml"),
    "--analytics-config", path.join(projectDir, "inputs", "analytics-config.yaml"),
    "--registry", path.join(projectDir, "inputs", "deploy-registry.json"),
    "--composition-maps", path.join(projectDir, "inputs", "composition-maps"),
    "--offer-slug", FIRST_OFFER,
  ]);
  run(path.join(SCRIPTS_DIR, "build-seed.ts"), [
    "--project", projectDir,
    "--composition-maps", path.join(projectDir, "inputs", "composition-maps"),
    "--redirect-map", path.join(projectDir, "inputs", "approved-redirect-map.json"),
    "--offer-slug", FIRST_OFFER,
  ]);
  run(path.join(SCRIPTS_DIR, "fill-local.ts"), ["--project", projectDir]);
}

interface JoinEvidenceDirs {
  evidenceDir: string;
  deployEvidenceDir: string;
}

async function writeJoinEvidence(root: string, projectDir: string): Promise<JoinEvidenceDirs> {
  const workspaceDir = path.join(root, ".spec", "workspaces", WORKSPACE);
  const evidenceDir = path.join(workspaceDir, "deliverables", "emdash", SECOND_OFFER);
  const deployEvidenceDir = path.join(workspaceDir, "logs", "development", "dev-cf-workers-deploy");
  await mkdir(evidenceDir, { recursive: true });
  await mkdir(deployEvidenceDir, { recursive: true });
  await mkdir(path.join(workspaceDir, "infrastructure"), { recursive: true });
  const deploy = loadYaml(readFileSync(path.join(projectDir, "inputs", "deploy.yaml"), "utf8")) as { worker: Record<string, unknown> };
  deploy.worker["runtime"] = "emdash";
  await writeFile(path.join(workspaceDir, "infrastructure", "deploy.yaml"), dumpYaml(deploy));
  const part = { pass: true, detail: "fixture hub" };
  const hubCheck: HubCheckResult = {
    pass: true,
    parts: { recorded_hub: part, github_repo: part, worker_script: part, worker_domains: part, liveness_routes: part },
    checkedAt: new Date().toISOString(),
  };
  await writeFile(path.join(deployEvidenceDir, HUB_CHECK_FILE_NAME), JSON.stringify(hubCheck, null, 2) + "\n");
  const prep: JoinPrepEvidence = {
    _schema_version: "3.0.0",
    _deploy_run_id: "offer-hub-fixture",
    deploy_action: "prep",
    offer_slug: SECOND_OFFER,
    candidate_sha: "0".repeat(40),
    prep_at: hubCheck.checkedAt,
    hub_check_path: path.join(deployEvidenceDir, HUB_CHECK_FILE_NAME),
    gate_result_path: path.join(deployEvidenceDir, "unchanged-output.json"),
    branch_head_read: false,
    emitted_optional_routes: [],
    iso_timestamp: hubCheck.checkedAt,
  };
  await writeFile(path.join(deployEvidenceDir, PREP_EVIDENCE_NAME), JSON.stringify(prep, null, 2) + "\n");
  return { evidenceDir, deployEvidenceDir };
}

interface PreparedHub {
  projectDir: string;
  root: string;
  evidenceDir: string;
  deployEvidenceDir: string;
  compositionMaps: string;
}

async function prepareHub(): Promise<PreparedHub> {
  const projectDir = await copyFixture("fixture", os.tmpdir());
  const root = path.dirname(projectDir);
  try {
    await convertFirstOffer(projectDir);
    await cp(path.join(ADD_OFFER_FIXTURE, "src"), path.join(projectDir, "src"), { recursive: true });
    await cp(path.join(ADD_OFFER_FIXTURE, "public"), path.join(projectDir, "public"), { recursive: true });
    const compositionMaps = path.join(root, "composition-maps");
    await cp(path.join(ADD_OFFER_FIXTURE, "composition-maps"), compositionMaps, { recursive: true });
    const { evidenceDir, deployEvidenceDir } = await writeJoinEvidence(root, projectDir);
    return { projectDir, root, evidenceDir, deployEvidenceDir, compositionMaps };
  } catch (error: unknown) {
    await rm(root, { recursive: true, force: true });
    throw error;
  }
}

async function launchHub(prepared: PreparedHub, localId: string): Promise<{ server: LocalEmDash; stop: () => Promise<void> }> {
  const port = await freePort();
  const server = await startLocalEmDash({ projectPath: prepared.projectDir, port, localId });
  const stop = async (): Promise<void> => {
    try {
      await server.stop();
    } finally {
      await rm(prepared.root, { recursive: true, force: true });
    }
  };
  try {
    await pollOrigin(server.origin);
  } catch (error: unknown) {
    await stop();
    throw error;
  }
  return { server, stop };
}

/**
 * Claimed hub: fill-local runs the fixed localId emdash-src, so that id holds the
 * filled data. The local database lives under the per-run project copy, so
 * runs never share it.
 */
export async function startOfferHub(): Promise<OfferHub> {
  const prepared = await prepareHub();
  const { server, stop } = await launchHub(prepared, "emdash-src");
  try {
    const bypass = (await (await fetch(server.origin + "/_emdash/api/setup/dev-bypass?token=1")).json()) as { data: { token: string } };
    return { origin: server.origin, token: bypass.data.token, projectDir: prepared.projectDir, evidenceDir: prepared.evidenceDir, deployEvidenceDir: prepared.deployEvidenceDir, workspace: WORKSPACE, compositionMaps: prepared.compositionMaps, stop };
  } catch (error: unknown) {
    await stop();
    throw error;
  }
}

export interface UnclaimedHub {
  origin: string;
  stop: () => Promise<void>;
}

/** A real EmDash whose setup was never claimed: a fresh localId means a fresh empty database. */
export async function startUnclaimedHub(): Promise<UnclaimedHub> {
  const prepared = await prepareHub();
  const { server, stop } = await launchHub(prepared, "unclaimed-" + String(Date.now()));
  return { origin: server.origin, stop };
}
