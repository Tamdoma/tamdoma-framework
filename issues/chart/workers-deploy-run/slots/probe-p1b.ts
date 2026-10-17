// P1b pinned-build probe (workers-deploy-run remote-source-proof Q2, operator "1a | 2a |" 2026-10-16).
// Run: bun --env-file=<framework .env> p1b.ts  (prints results, never secret values)
import path from "node:path";
import { writeFileSync, appendFileSync, readFileSync } from "node:fs";

const FW = "/home/ivan/Work/infra/tamdoma/framework";
const LIB = `${FW}/.claude/skills/dev-cf-workers-deploy/scripts/libraries`;
const { load } = await import(`${FW}/node_modules/js-yaml/index.js`);
const { resolveAccount } = await import(`${LIB}/env-resolver.ts`);
const { createCfRestClient } = await import(`${LIB}/cf-rest.ts`);
const { createGithubRestClient } = await import(`${LIB}/github-rest.ts`);
const { resolveTransportRemote, pushProductionBranch, verifyRemoteProductionCommit } = await import(`${LIB}/repo-provision.ts`);
const { readSecret, redact } = await import(`${FW}/.claude/skills/_shared/libraries/secret-env/index.ts`);

const HERE = path.dirname(new URL(import.meta.url).pathname);
const SITE = path.join(HERE, "p1b-site");
const WRANGLER = path.join(HERE, "p1-site/node_modules/.bin/wrangler");
const IDS = path.join(HERE, "p1b-ids.json");
const LOG = path.join(HERE, "p1b-log.jsonl");
const OWNER = "Tamdoma";
const NAME = "wdr-probe-b-20261016";
const BRANCH = "main";
const SITE_URL = `https://${NAME}.withered-silence-050f.workers.dev/`;
const BOGUS = "0123456789abcdef0123456789abcdef01234567";

const log = (step: string, data: Record<string, unknown>): void => {
  const line = redact(JSON.stringify({ at: new Date().toISOString(), step, ...data }));
  console.log(line);
  appendFileSync(LOG, line + "\n");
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

const cfRaw = async (method: string, p: string, body?: object): Promise<{ status: number; body: any }> => {
  const response = await fetch(cfBase + p, {
    method,
    headers: { Authorization: `Bearer ${account.resolved_api_token}`, "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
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
const sh = async (cmd: string[], env?: Record<string, string>): Promise<{ code: number; out: string }> => {
  const proc = Bun.spawn({ cmd, cwd: SITE, stdout: "pipe", stderr: "pipe", env: env ?? process.env });
  const [out, err, code] = await Promise.all([new Response(proc.stdout).text(), new Response(proc.stderr).text(), proc.exited]);
  return { code, out: redact(out + err) };
};
const git = (args: string[]): Promise<{ code: number; out: string }> => sh(["git", ...args]);
const commitMarker = async (marker: string, message: string): Promise<string> => {
  writeFileSync(path.join(SITE, "public/index.html"), `<!doctype html><title>wdr probe b</title><meta name="robots" content="noindex"><p>${marker}</p>\n`);
  await git(["add", "-A"]);
  await git(["-c", "user.name=wdr-probe", "-c", "user.email=probe@invalid", "commit", "-m", message]);
  return (await git(["rev-parse", "HEAD"])).out.trim();
};
const siteMarker = async (): Promise<string> => {
  const body = await (await fetch(SITE_URL, { headers: { "cache-control": "no-cache" } })).text();
  return body.match(/marker-[ab]/)?.[0] ?? `none(${body.slice(0, 60)})`;
};
const pollBuild = async (step: string, build: string): Promise<any> => {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    const read = await cfRaw("GET", `/builds/builds/${build}`);
    const r = read.body?.result ?? {};
    if (attempt === 0 || r.build_outcome != null) log(step, { attempt, status: r.status, build_outcome: r.build_outcome, build_trigger_metadata: r.build_trigger_metadata });
    if (r.build_outcome != null) return r;
    await Bun.sleep(10000);
  }
  return null;
};

const cleanup = async (): Promise<void> => {
  if (ids.trigger_uuid !== undefined) {
    await cf.deleteBuildTrigger(ids.trigger_uuid).then(() => log("cleanup.trigger.delete", { ok: true }), (e: Error) => log("cleanup.trigger.delete", { error: e.message }));
    const triggers = await cfRaw("GET", `/builds/workers/${ids.worker_tag}/triggers`);
    log("cleanup.trigger.readback", { status: triggers.status, present: triggers.body?.result?.some?.((t: { trigger_uuid: string }) => t.trigger_uuid === ids.trigger_uuid) ?? null });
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
  const existingRepo = await gh.getRepo(OWNER, NAME);
  const existingWorker = (await cf.listWorkerScripts()).some((s: { id: string }) => s.id === NAME);
  log("precheck", { repo_exists: existingRepo !== null, worker_exists: existingWorker });
  if (existingRepo !== null || existingWorker) throw new Error("fixture name already in use; stop");

  const repoId = await gh.createRepo(OWNER, NAME, "private");
  saveId("repo_id", String(repoId));
  log("repo.create", { repo_id: repoId });

  await git(["init", "-b", BRANCH]);
  await git(["remote", "add", "origin", `https://github.com/${OWNER}/${NAME}.git`]);
  const remote = await resolveTransportRemote({ account: {}, owner: OWNER, name: NAME, project_root: SITE, production_branch: BRANCH });
  const commitA = await commitMarker("marker-a", "probe A");
  log("push.a", { pushed: await pushProductionBranch({ project_root: SITE, production_branch: BRANCH, remote, dry_run: false }), commit: commitA });
  const commitB = await commitMarker("marker-b", "probe B");
  log("push.b", { pushed: await pushProductionBranch({ project_root: SITE, production_branch: BRANCH, remote, dry_run: false }), commit: commitB });
  log("verify.tip_is_b", { equal: await verifyRemoteProductionCommit({ project_root: SITE, production_branch: BRANCH, remote, dry_run: false, expected_commit: commitB }) });

  const env = { PATH: process.env.PATH ?? "", CLOUDFLARE_API_TOKEN: account.resolved_api_token, CLOUDFLARE_ACCOUNT_ID: account.resolved_account_id };
  const deploy = await sh([WRANGLER, "deploy"], env);
  log("wrangler.deploy_local_b", { code: deploy.code, tail: deploy.out.split("\n").slice(-4).join("\n") });
  if (deploy.code !== 0) throw new Error("wrangler deploy failed");
  saveId("worker", NAME);
  await Bun.sleep(5000);
  log("site.before_build", { marker: await siteMarker() });
  const tag = (await cf.listWorkerScripts()).find((s: { id: string }) => s.id === NAME)?.tag;
  if (tag === undefined) throw new Error("worker tag not found");
  saveId("worker_tag", tag);

  const connection = await cf.connectRepository({ repo: { owner: OWNER, name: NAME, id: String(repoId) } });
  saveId("repo_connection_uuid", connection);
  const buildToken = (await cf.listBuildTokens())[0]?.build_token_uuid;
  if (buildToken === undefined) throw new Error("no build token");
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
  log("builds.setup", { repo_connection_uuid: connection, trigger_uuid: trigger });

  const pinned = await cfRaw("POST", `/builds/triggers/${trigger}/builds`, { branch: BRANCH, commit_hash: commitA });
  log("builds.pinned.start", { status: pinned.status, success: pinned.body?.success, errors: pinned.body?.errors, build_uuid: pinned.body?.result?.build_uuid, request_metadata: pinned.body?.result?.build_trigger_metadata });
  const pinnedUuid: string | undefined = pinned.body?.result?.build_uuid;
  if (pinnedUuid !== undefined) {
    saveId("pinned_build_uuid", pinnedUuid);
    const final = await pollBuild("builds.pinned.poll", pinnedUuid);
    let marker = "unread";
    for (let attempt = 0; attempt < 12; attempt += 1) {
      marker = await siteMarker();
      if (marker === "marker-a") break;
      await Bun.sleep(5000);
    }
    log("builds.pinned.final", {
      outcome: final?.build_outcome ?? "timeout",
      recorded_commit: final?.build_trigger_metadata?.commit_hash ?? null,
      requested_commit: commitA,
      branch_tip: commitB,
      record_matches_request: final?.build_trigger_metadata?.commit_hash === commitA,
      site_marker: marker,
    });
  }

  const bogus = await cfRaw("POST", `/builds/triggers/${trigger}/builds`, { branch: BRANCH, commit_hash: BOGUS });
  log("builds.bogus.start", { status: bogus.status, success: bogus.body?.success, errors: bogus.body?.errors, build_uuid: bogus.body?.result?.build_uuid });
  const bogusUuid: string | undefined = bogus.body?.result?.build_uuid;
  if (bogusUuid !== undefined) {
    saveId("bogus_build_uuid", bogusUuid);
    const final = await pollBuild("builds.bogus.poll", bogusUuid);
    log("builds.bogus.final", { outcome: final?.build_outcome ?? "timeout", recorded_commit: final?.build_trigger_metadata?.commit_hash ?? null, site_marker: await siteMarker() });
  }
} catch (error) {
  log("error", { message: redact((error as Error).message), code: (error as { code?: string }).code ?? null });
} finally {
  await cleanup();
}
