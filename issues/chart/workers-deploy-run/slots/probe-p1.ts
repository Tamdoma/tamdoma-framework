// P1 push-and-build probe (workers-deploy-run needs sheet, approved 2026-10-16).
// Run: bun --env-file=<framework .env> p1.ts  (prints results, never secret values)
import path from "node:path";
import { writeFileSync, appendFileSync } from "node:fs";
const { load } = await import("/home/ivan/Work/infra/tamdoma/framework/node_modules/js-yaml/index.js");
import { readFileSync } from "node:fs";

const FW = "/home/ivan/Work/infra/tamdoma/framework";
const LIB = `${FW}/.claude/skills/dev-cf-workers-deploy/scripts/libraries`;
const { resolveAccount } = await import(`${LIB}/env-resolver.ts`);
const { createCfRestClient } = await import(`${LIB}/cf-rest.ts`);
const { createGithubRestClient } = await import(`${LIB}/github-rest.ts`);
const { resolveTransportRemote, pushProductionBranch, verifyRemoteProductionCommit } = await import(`${LIB}/repo-provision.ts`);
const { readSecret, redact } = await import(`${FW}/.claude/skills/_shared/libraries/secret-env/index.ts`);

const HERE = path.dirname(new URL(import.meta.url).pathname);
const SITE = path.join(HERE, "p1-site");
const IDS = path.join(HERE, "p1-ids.json");
const LOG = path.join(HERE, "p1-log.jsonl");
const OWNER = "Tamdoma";
const NAME = "wdr-probe-20261016";
const BRANCH = "main";
const WORKERS_DEV = `https://${NAME}.withered-silence-050f.workers.dev/`;

const log = (step: string, data: Record<string, unknown>): void => {
  const line = JSON.stringify({ at: new Date().toISOString(), step, ...data });
  console.log(redact(line));
  appendFileSync(LOG, redact(line) + "\n");
};
const ids: Record<string, string> = {};
const saveId = (key: string, value: string): void => {
  ids[key] = value;
  writeFileSync(IDS, JSON.stringify(ids, null, 2));
};

const registry = load(readFileSync(`${FW}/.spec/shared/infrastructure/deploy-accounts.yaml`, "utf8"));
const account = resolveAccount(registry, { account_label: "tamdoma-primary" });
const cf = createCfRestClient(account, false);
const repoTokenRead = readSecret("TAMDOMA_GITHUB_REPO_TOKEN");
if (!repoTokenRead.ok) throw new Error("TAMDOMA_GITHUB_REPO_TOKEN missing");
const repoToken: string = repoTokenRead.value;
const gh = createGithubRestClient(repoToken, false);
const cfBase = `https://api.cloudflare.com/client/v4/accounts/${account.resolved_account_id}`;

const cfRaw = async (method: string, p: string): Promise<{ status: number; body: any }> => {
  const response = await fetch(cfBase + p, { method, headers: { Authorization: `Bearer ${account.resolved_api_token}` } });
  const text = await response.text();
  return { status: response.status, body: text.length > 0 ? JSON.parse(text) : null };
};
const ghRaw = async (method: string, p: string): Promise<number> => {
  const response = await fetch(`https://api.github.com${p}`, {
    method,
    headers: { Accept: "application/vnd.github+json", Authorization: `Bearer ${repoToken}`, "X-GitHub-Api-Version": "2022-11-28" },
  });
  await response.text();
  return response.status;
};
const sh = async (cmd: string[], cwd: string, env?: Record<string, string>): Promise<{ code: number; out: string }> => {
  const proc = Bun.spawn({ cmd, cwd, stdout: "pipe", stderr: "pipe", env: env ?? process.env });
  const [out, err, code] = await Promise.all([new Response(proc.stdout).text(), new Response(proc.stderr).text(), proc.exited]);
  return { code, out: redact(out + err) };
};
const git = (args: string[]): Promise<{ code: number; out: string }> => sh(["git", ...args], SITE);
const haltCode = async (fn: () => Promise<unknown>): Promise<string> => {
  try {
    await fn();
    return "no-halt";
  } catch (error) {
    return (error as { code?: string }).code ?? `error: ${(error as Error).message}`;
  }
};
const wranglerEnv = { PATH: process.env.PATH ?? "", CLOUDFLARE_API_TOKEN: account.resolved_api_token, CLOUDFLARE_ACCOUNT_ID: account.resolved_account_id };

const cleanup = async (): Promise<void> => {
  if (ids.trigger_uuid !== undefined) {
    await cf.deleteBuildTrigger(ids.trigger_uuid).then(() => log("cleanup.trigger.delete", { ok: true }), (e: Error) => log("cleanup.trigger.delete", { error: e.message }));
    const triggers = ids.worker_tag === undefined ? null : await cfRaw("GET", `/builds/workers/${ids.worker_tag}/triggers`);
    log("cleanup.trigger.readback", { status: triggers?.status, present: triggers?.body?.result?.some?.((t: { trigger_uuid: string }) => t.trigger_uuid === ids.trigger_uuid) ?? null });
  }
  if (ids.repo_connection_uuid !== undefined) {
    const del = await cfRaw("DELETE", `/builds/repos/connections/${ids.repo_connection_uuid}`);
    log("cleanup.connection.delete", { status: del.status, success: del.body?.success, errors: del.body?.errors });
    const again = await cfRaw("DELETE", `/builds/repos/connections/${ids.repo_connection_uuid}`);
    log("cleanup.connection.readback_second_delete", { status: again.status, errors: again.body?.errors });
  }
  if (ids.worker !== undefined) {
    const del = await cfRaw("DELETE", `/workers/scripts/${NAME}?force=true`);
    log("cleanup.worker.delete", { status: del.status, success: del.body?.success, errors: del.body?.errors });
    const scripts = await cf.listWorkerScripts();
    log("cleanup.worker.readback", { present: scripts.some((s: { id: string }) => s.id === NAME) });
  }
  if (ids.repo_id !== undefined) {
    log("cleanup.repo.delete", { status: await ghRaw("DELETE", `/repos/${OWNER}/${NAME}`) });
    log("cleanup.repo.readback", { status: await ghRaw("GET", `/repos/${OWNER}/${NAME}`) });
  }
};

try {
  // Stop line: names must not exist yet.
  const existingRepo = await gh.getRepo(OWNER, NAME);
  const existingWorker = (await cf.listWorkerScripts()).some((s: { id: string }) => s.id === NAME);
  log("precheck", { repo_exists: existingRepo !== null, worker_exists: existingWorker });
  if (existingRepo !== null || existingWorker) throw new Error("fixture name already in use; stop");

  const repoId = await gh.createRepo(OWNER, NAME, "private");
  saveId("repo_id", String(repoId));
  log("repo.create", { repo_id: repoId });

  writeFileSync(path.join(SITE, "public/index.html"), `<!doctype html><title>wdr probe</title><meta name="robots" content="noindex"><p>wdr-probe commit one</p>\n`);
  await git(["init", "-b", BRANCH]);
  await git(["remote", "add", "origin", `https://github.com/${OWNER}/${NAME}.git`]);
  await git(["add", "-A"]);
  await git(["-c", "user.name=wdr-probe", "-c", "user.email=probe@invalid", "commit", "-m", "probe one"]);
  const one = (await git(["rev-parse", "HEAD"])).out.trim();

  const remote = await resolveTransportRemote({ account: {}, owner: OWNER, name: NAME, project_root: SITE, production_branch: BRANCH });
  log("transport.resolve", { mode: remote.mode });
  log("push.first", { pushed: await pushProductionBranch({ project_root: SITE, production_branch: BRANCH, remote, dry_run: false }) });
  log("verify.first", { equal: await verifyRemoteProductionCommit({ project_root: SITE, production_branch: BRANCH, remote, dry_run: false, expected_commit: one }) });
  log("push.repeat", { pushed: await pushProductionBranch({ project_root: SITE, production_branch: BRANCH, remote, dry_run: false }) });

  writeFileSync(path.join(SITE, "public/index.html"), `<!doctype html><title>wdr probe</title><meta name="robots" content="noindex"><p>wdr-probe commit two</p>\n`);
  await git(["-c", "user.name=wdr-probe", "-c", "user.email=probe@invalid", "commit", "-am", "probe two"]);
  const two = (await git(["rev-parse", "HEAD"])).out.trim();
  log("push.second", { pushed: await pushProductionBranch({ project_root: SITE, production_branch: BRANCH, remote, dry_run: false }) });
  log("verify.second", { equal: await verifyRemoteProductionCommit({ project_root: SITE, production_branch: BRANCH, remote, dry_run: false, expected_commit: two }) });
  log("verify.stale_expected", { halt: await haltCode(() => verifyRemoteProductionCommit({ project_root: SITE, production_branch: BRANCH, remote, dry_run: false, expected_commit: one })) });

  await git(["reset", "--hard", one]);
  writeFileSync(path.join(SITE, "public/index.html"), `<!doctype html><title>wdr probe</title><meta name="robots" content="noindex"><p>wdr-probe diverged</p>\n`);
  await git(["-c", "user.name=wdr-probe", "-c", "user.email=probe@invalid", "commit", "-am", "probe diverged"]);
  log("push.diverged", { halt: await haltCode(() => pushProductionBranch({ project_root: SITE, production_branch: BRANCH, remote, dry_run: false })) });
  const remoteTip = (await git(["ls-remote", "--heads", "origin", BRANCH])).out.trim().split(/\s+/)[0];
  log("push.diverged.remote_unchanged", { equal_two: remoteTip === two });
  await git(["reset", "--hard", two]);

  const deploy = await sh([path.join(SITE, "node_modules/.bin/wrangler"), "deploy"], SITE, wranglerEnv);
  log("wrangler.deploy", { code: deploy.code, tail: deploy.out.split("\n").slice(-6).join("\n") });
  if (deploy.code !== 0) throw new Error("wrangler deploy failed");
  saveId("worker", NAME);
  const tag = (await cf.listWorkerScripts()).find((s: { id: string }) => s.id === NAME)?.tag;
  if (tag === undefined) throw new Error("worker tag not found");
  saveId("worker_tag", tag);

  const connection = await cf.connectRepository({ repo: { owner: OWNER, name: NAME, id: String(repoId) } });
  saveId("repo_connection_uuid", connection);
  log("builds.connect", { repo_connection_uuid: connection });
  const tokens = await cf.listBuildTokens();
  const buildToken = tokens[0]?.build_token_uuid;
  if (buildToken === undefined) throw new Error("no build token");
  log("builds.token", { count: tokens.length });
  const trigger = await cf.createBuildTrigger({
    external_script_id: tag,
    repo_connection_uuid: connection,
    build_token_uuid: buildToken,
    trigger_name: "Deploy production",
    build_command: "npm run build",
    deploy_command: "npx wrangler deploy",
    root_directory: "/",
    branch_includes: [BRANCH],
    branch_excludes: [],
    path_includes: ["*"],
    path_excludes: [],
  });
  saveId("trigger_uuid", trigger);
  log("builds.trigger", { trigger_uuid: trigger });

  const build = await cf.triggerBuild(trigger, BRANCH);
  saveId("build_uuid", build);
  log("builds.start", { build_uuid: build });
  let final: any = null;
  for (let attempt = 0; attempt < 60; attempt += 1) {
    const read = await cfRaw("GET", `/builds/builds/${build}`);
    const r = read.body?.result ?? {};
    if (attempt === 0 || r.build_outcome != null) log("builds.poll", { attempt, status: r.status, build_outcome: r.build_outcome, build_trigger_metadata: r.build_trigger_metadata });
    if (r.build_outcome != null) {
      final = r;
      break;
    }
    await Bun.sleep(15000);
  }
  log("builds.final", {
    outcome: final?.build_outcome ?? "timeout",
    commit_hash: final?.build_trigger_metadata?.commit_hash ?? null,
    pushed_head: two,
    commit_matches: final?.build_trigger_metadata?.commit_hash === two,
    result_keys: final === null ? null : Object.keys(final),
  });
  const page = await fetch(WORKERS_DEV);
  log("site.read", { status: page.status, has_commit_two: (await page.text()).includes("commit two") });
} catch (error) {
  log("error", { message: redact((error as Error).message), code: (error as { code?: string }).code ?? null });
} finally {
  await cleanup();
}
