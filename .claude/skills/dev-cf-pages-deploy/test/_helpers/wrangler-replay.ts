// Shared replay dispatcher for the Pages deploy fakes (pages-replay leaf,
// plan D1-D3). Both spawned Wrangler fakes — the generated offline `wrangler`
// bin (test/offline-cloudflare/index.ts) and the `_helpers/wrangler-shim.mjs`
// bin — answer production argv from data/recordings/wrangler-4.54.0 through
// replayRecording. The offline world (state.json) supplies the correlated
// values substituted into each recorded correlated slot: version/deployment
// ids, attempt tag/message, created_on timestamps and the worker name.
// Everything else (banner, prose shape, exit codes, JSON structure, error
// text) is the recording. An argv without a production caller — whoami,
// delete, every pages ... argv — throws `recording-missing`.
//
// ctx.statePath set (the generated bin): world state drives case selection
// (absent vs existing worker) and is mutated on successful mutating answers.
// ctx.statePath absent (the shim): the replay is verbatim and ctx.select
// picks the case for the world-dependent argv (WRANGLER_REPLAY_CASE).
// ctx.controlsPath (the generated bin): controls.wrangler_answers entries
// derive test faults from the resolved recorded answer; ctx.env carries the
// shim's WRANGLER_DEPLOY_* fault contract derived the same way.

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { replayRecording, type ReplayResult } from "../../../_shared/scripts/recording-replay";

const REPO_ROOT = resolve(import.meta.dir, "../../../../..");
export const PAGES_PIN = ".claude/skills/dev-cf-pages-deploy/data/wrangler-version.txt";

export type OfflineAnswer = {
  argv: string[];
  replace?: Record<string, string>;
  set?: { exit_code?: number; stdout?: string; stderr?: string };
};

export type ReplayCtx = {
  statePath?: string;
  controlsPath?: string;
  env?: NodeJS.ProcessEnv;
  select?: (argv: string[]) => string | undefined;
};

export type WranglerAnswer = { result: ReplayResult; command: string | null };

interface StateVersion {
  id: string;
  number: number;
  annotations: Record<string, string | null>;
  metadata: { created_on: string };
}

interface StateDeployment {
  id: string;
  number: number;
  versions: { version_id: string; percentage: number }[];
  created_on: string;
  annotations: Record<string, string | null>;
}

interface StateWorker {
  name: string;
  versions: StateVersion[];
  deployments: StateDeployment[];
}

interface OfflineState {
  account_id: string;
  zones: { name: string; name_servers: string[] }[];
  workers: StateWorker[];
}

// Recorded correlated literals (data/recordings/wrangler-4.54.0/*).
const REC_WORKER = "probe-20261016-c1-pages";
const REC_UPLOAD_ID = "1b473161-d513-4ea6-9eac-b33bae0b8ea8"; // upload/view/status-active/versions-deploy target
const REC_PRIOR_ID = "812cb61d-1f28-499b-a4ff-2dd591675a3c"; // deploy-first id; versions-deploy prior
const REC_DEPLOY_EXISTING_ID = "340938ba-1770-442e-9a1f-31befff44991";
const REC_DEPLOYMENT_ID = "c5190c1f-4c47-4951-b757-ab5474a3a775";
const REC_ATTEMPT = "7a14e99a-bd99-45bd-a3ea-7b65e5f08efb"; // recorded tag + message
const REC_STATUS_CREATED = "2026-10-16T10:02:00.728637Z";
const REC_VIEW_CREATED = "2026-10-16T10:01:55.069259Z";

function missing(reason: string, argv: string[]): never {
  throw new Error(`recording-missing: ${reason}; argv=${JSON.stringify(argv)}`);
}

const loadState = (ctx: ReplayCtx): OfflineState | null =>
  ctx.statePath === undefined ? null : (JSON.parse(readFileSync(ctx.statePath, "utf8")) as OfflineState);

const saveState = (ctx: ReplayCtx, state: OfflineState): void => {
  if (ctx.statePath !== undefined) writeFileSync(ctx.statePath, JSON.stringify(state, null, 2));
};

const workerNameFromConfig = (configPath: string | undefined): string | null => {
  if (configPath === undefined) return null;
  let text: string;
  try {
    text = readFileSync(configPath, "utf8");
  } catch {
    return null;
  }
  try {
    const parsed = JSON.parse(text) as { name?: unknown };
    if (typeof parsed.name === "string") return parsed.name;
  } catch {}
  const match = text.match(/^\s*name\s*=\s*["']([^"']+)["']/m);
  return match ? match[1] : null;
};

const flagValue = (argv: string[], flag: string): string | null => {
  const index = argv.indexOf(flag);
  return index === -1 ? null : (argv[index + 1] ?? null);
};

const findWorker = (state: OfflineState, name: string): StateWorker | undefined =>
  state.workers.find((worker) => worker.name === name);

const ensureWorker = (state: OfflineState, name: string): StateWorker => {
  const existing = findWorker(state, name);
  if (existing !== undefined) return existing;
  const worker: StateWorker = { name, versions: [], deployments: [] };
  state.workers.push(worker);
  return worker;
};

const replay = (argv: string[], caseName: string): ReplayResult =>
  replayRecording({ pinFile: PAGES_PIN, argv, case: caseName, repoRoot: REPO_ROOT });

const replaceAll = (text: string, from: string, to: string): string =>
  from.length === 0 ? text : text.split(from).join(to);

const substitute = (result: ReplayResult, pairs: Array<[string, string]>): ReplayResult => ({
  exit_code: result.exit_code,
  stdout: pairs.reduce((text, [from, to]) => replaceAll(text, from, to), result.stdout),
  stderr: pairs.reduce((text, [from, to]) => replaceAll(text, from, to), result.stderr),
});

// Patch named fields inside a recorded JSON stream, keeping the recorded
// structure and key order for everything else.
const patchJson = (stdout: string, patch: (record: Record<string, unknown>) => void): string => {
  const record = JSON.parse(stdout) as Record<string, unknown>;
  patch(record);
  return `${JSON.stringify(record, null, 2)}\n`;
};

const applyOverrides = (argv: string[], result: ReplayResult, overrides: OfflineAnswer[] | undefined): ReplayResult => {
  let answer = result;
  for (const override of overrides ?? []) {
    const hit = override.argv.every((token, index) => argv[index] === token);
    if (!hit) continue;
    let stdout = answer.stdout;
    let stderr = answer.stderr;
    for (const [from, to] of Object.entries(override.replace ?? {})) {
      stdout = replaceAll(stdout, from, to);
      stderr = replaceAll(stderr, from, to);
    }
    answer = {
      exit_code: override.set?.exit_code ?? answer.exit_code,
      stdout: override.set?.stdout ?? stdout,
      stderr: override.set?.stderr ?? stderr,
    };
  }
  return answer;
};

const readOverrides = (ctx: ReplayCtx): OfflineAnswer[] => {
  if (ctx.controlsPath === undefined || !existsSync(ctx.controlsPath)) return [];
  const controls = JSON.parse(readFileSync(ctx.controlsPath, "utf8")) as { wrangler_answers?: OfflineAnswer[] };
  return controls.wrangler_answers ?? [];
};

// The shim's WRANGLER_DEPLOY_* contract: faults derive from the recorded
// deploy answer instead of replacing it with an invented body.
const applyEnvFaults = (argv: string[], result: ReplayResult, env: NodeJS.ProcessEnv | undefined): ReplayResult => {
  if (env === undefined || !(argv[0] === "deploy" && argv[1] === "--config")) return result;
  if (env.WRANGLER_DEPLOY_QUOTA === "1") {
    return { ...result, exit_code: 1, stderr: "Cloudflare Pages project limit quota exceeded\n" };
  }
  if (env.WRANGLER_DEPLOY_FAIL_ALWAYS === "1") {
    return { ...result, exit_code: 1, stderr: "transient network failure\n" };
  }
  if (env.WRANGLER_DEPLOY_FAIL_ONCE === "1") {
    const counterPath = env.WRANGLER_SHIM_STATE;
    const count = counterPath !== undefined && existsSync(counterPath) ? Number(readFileSync(counterPath, "utf8")) : 0;
    if (counterPath !== undefined) writeFileSync(counterPath, String(count + 1));
    if (count === 0) return { ...result, exit_code: 1, stderr: "transient network failure\n" };
  }
  if (env.WRANGLER_DEPLOY_NO_ID === "1") {
    return { ...result, stdout: result.stdout.replace(/^.*Current Version ID:.*\n?/m, "") };
  }
  return result;
};

export const answerWrangler = (argv: string[], ctx: ReplayCtx): WranglerAnswer => {
  const finish = (result: ReplayResult, command: string | null, state: OfflineState | null = null): WranglerAnswer => {
    const answer: ReplayResult = applyEnvFaults(argv, applyOverrides(argv, result, readOverrides(ctx)), ctx.env);
    if (state !== null && answer.exit_code === 0) saveState(ctx, state);
    return { result: answer, command };
  };

  if (argv.length === 1 && argv[0] === "--version") {
    return finish(replay(argv, "p1-version"), null);
  }

  if (argv[0] === "deploy" && argv[1] === "--config" && argv.length === 3) {
    const state = loadState(ctx);
    const name = workerNameFromConfig(argv[2]);
    if (state !== null && name === null) missing("cannot resolve worker name from --config", argv);
    let caseName: string;
    if (state !== null) {
      caseName = findWorker(state, name as string) === undefined ? "p1-deploy-first" : "p1-deploy-existing";
    } else {
      caseName = ctx.select?.(argv) ?? "p1-deploy-first";
    }
    const result = replay(argv, caseName);
    if (state !== null && result.exit_code === 0 && name !== null) {
      const worker = ensureWorker(state, name);
      const versionId = `ver-${worker.versions.length + 1}`;
      const deploymentId = `dep-${worker.deployments.length + 1}`;
      const now = new Date().toISOString();
      worker.versions.push({
        id: versionId,
        number: worker.versions.length + 1,
        annotations: { "workers/tag": null, "workers/message": flagValue(argv, "--message") },
        metadata: { created_on: now },
      });
      worker.deployments.push({
        id: deploymentId,
        number: worker.deployments.length + 1,
        versions: [{ version_id: versionId, percentage: 100 }],
        created_on: now,
        annotations: { "workers/message": flagValue(argv, "--message") },
      });
      const recordedId = caseName === "p1-deploy-first" ? REC_PRIOR_ID : REC_DEPLOY_EXISTING_ID;
      return finish(substitute(result, [[recordedId, versionId], [REC_WORKER, name]]), "deploy", state);
    }
    if (state === null && name !== null) {
      return finish(substitute(result, [[REC_WORKER, name]]), "deploy");
    }
    return finish(result, "deploy");
  }

  if (argv[0] === "versions" && argv[1] === "upload" && argv.length === 8
    && argv[2] === "--config" && argv[4] === "--tag" && argv[6] === "--message") {
    const state = loadState(ctx);
    const name = workerNameFromConfig(argv[3]);
    const result = replay(argv, "p1-versions-upload");
    if (state === null || result.exit_code !== 0) return finish(result, "versions upload");
    if (name === null) missing("cannot resolve worker name from --config", argv);
    const worker = ensureWorker(state, name);
    const versionId = `ver-${worker.versions.length + 1}`;
    worker.versions.push({
      id: versionId,
      number: worker.versions.length + 1,
      annotations: { "workers/tag": argv[5], "workers/message": argv[7] ?? null },
      metadata: { created_on: new Date().toISOString() },
    });
    return finish(substitute(result, [[REC_UPLOAD_ID, versionId], [REC_WORKER, name]]), "versions upload", state);
  }

  if (argv[0] === "versions" && argv[1] === "deploy" && argv.length === 8
    && argv[3] === "--name" && argv[5] === "--yes" && argv[6] === "--message") {
    const state = loadState(ctx);
    const versionId = argv[2].split("@")[0];
    const name = argv[4];
    const message = argv[7] ?? null;
    const result = replay(argv, "p1-versions-deploy");
    if (state === null) return finish(result, "versions deploy");
    const worker = findWorker(state, name);
    const version = worker?.versions.find((entry) => entry.id === versionId);
    if (worker === undefined || version === undefined) {
      missing(`version ${versionId} unknown to the offline world`, argv);
    }
    const prior = worker.deployments.at(-1)?.versions[0]?.version_id ?? REC_PRIOR_ID;
    if (result.exit_code === 0) {
      worker.deployments.push({
        id: `dep-${worker.deployments.length + 1}`,
        number: worker.deployments.length + 1,
        versions: [{ version_id: versionId, percentage: Number(argv[2].split("@")[1]?.replace("%", "")) || 100 }],
        created_on: new Date().toISOString(),
        annotations: { "workers/message": message },
      });
    }
    return finish(
      substitute(result, [
        [REC_PRIOR_ID, prior],
        [REC_UPLOAD_ID, versionId],
        [REC_ATTEMPT, version.annotations["workers/tag"] ?? message ?? REC_ATTEMPT],
        [REC_WORKER, name],
      ]),
      "versions deploy",
      state,
    );
  }

  if (argv[0] === "versions" && argv[1] === "view" && argv.length === 6
    && argv[3] === "--name" && argv[5] === "--json") {
    const state = loadState(ctx);
    const versionId = argv[2];
    const name = argv[4];
    const result = replay(argv, "p1-versions-view");
    if (state === null) return finish(result, null);
    const worker = findWorker(state, name);
    const version = worker?.versions.find((entry) => entry.id === versionId);
    if (worker === undefined || version === undefined) {
      missing(`version ${versionId} unknown to the offline world`, argv);
    }
    const row = version as StateVersion;
    return finish(
      {
        exit_code: result.exit_code,
        stdout: patchJson(result.stdout, (record) => {
          record.id = row.id;
          (record.metadata as Record<string, unknown>).created_on = row.metadata.created_on;
          const annotations = record.annotations as Record<string, string | null>;
          annotations["workers/tag"] = row.annotations["workers/tag"];
          annotations["workers/message"] = row.annotations["workers/message"];
        }),
        stderr: result.stderr,
      },
      null,
    );
  }

  if (argv[0] === "deployments" && argv[1] === "status" && argv.length === 5
    && argv[2] === "--name" && argv[4] === "--json") {
    const state = loadState(ctx);
    const name = argv[3];
    if (state === null) {
      const caseName = ctx.select?.(argv);
      if (caseName === undefined) {
        missing("deployments status needs world state or a scenario (WRANGLER_REPLAY_CASE)", argv);
      }
      return finish(replay(argv, caseName as string), null);
    }
    const worker = findWorker(state, name);
    const latest = worker?.deployments.at(-1);
    if (worker === undefined || latest === undefined) {
      return finish(substitute(replay(argv, "p1-deployments-status-absent"), [[REC_WORKER, name]]), null);
    }
    const result = replay(argv, "p1-deployments-status-deployed");
    const row = latest;
    return finish(
      {
        exit_code: result.exit_code,
        stdout: patchJson(result.stdout, (record) => {
          record.id = row.id;
          record.created_on = row.created_on;
          (record.annotations as Record<string, string | null>)["workers/message"] = row.annotations["workers/message"];
          record.versions = row.versions.map((entry) => ({ version_id: entry.version_id, percentage: entry.percentage }));
        }),
        stderr: result.stderr,
      },
      null,
    );
  }

  missing("no production caller", argv);
};
