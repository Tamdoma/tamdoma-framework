// G4c follow-up: does any authenticated read show a Builds repo connection before delete? Repo + connection only.
import { createCfRestClient } from "/home/ivan/Work/infra/tamdoma/framework/.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts";
import { resolveAccount } from "/home/ivan/Work/infra/tamdoma/framework/.claude/skills/dev-cf-workers-deploy/scripts/libraries/env-resolver.ts";
const NAME = "probe-20261018-bringup-2";
const registry = Bun.YAML.parse(await Bun.file("/home/ivan/Work/infra/tamdoma/framework/.spec/shared/infrastructure/deploy-accounts.yaml").text()) as never;
const account = resolveAccount(registry, { account_label: "tamdoma-primary" } as never);
const client = createCfRestClient(account, false);
const ghToken = process.env.TAMDOMA_GITHUB_REPO_TOKEN ?? "";
if (ghToken === "") throw new Error("TAMDOMA_GITHUB_REPO_TOKEN missing");
const cfBase = `https://api.cloudflare.com/client/v4/accounts/${account.resolved_account_id}`;
const cf = (path: string, init: RequestInit = {}) => fetch(cfBase + path, { ...init, headers: { authorization: `Bearer ${account.resolved_api_token}`, "content-type": "application/json" } });
const gh = (path: string, init: RequestInit = {}) => fetch("https://api.github.com" + path, { ...init, headers: { authorization: `Bearer ${ghToken}`, accept: "application/vnd.github+json" } });
const log = (step: string, data: Record<string, unknown>) => console.log(JSON.stringify({ step, ...data }));
const reads = async (uuid: string, repoId: string, label: string) => {
  for (const p of [`/builds/repos/connections/${uuid}`, `/builds/repos/github/224952403/${repoId}`, `/builds/repos/connections?provider_type=github`]) {
    const r = await cf(p); const t = await r.text();
    log(`${label}.read`, { path: p.replace(uuid, "<uuid>"), status: r.status, hasUuid: t.includes(uuid), body: t.slice(0, 220) });
  }
};
let repoMade = false; let uuid = "";
try {
  log("pre.repo", { status: (await gh(`/repos/Tamdoma/${NAME}`)).status });
  const cr = await gh("/orgs/Tamdoma/repos", { method: "POST", body: JSON.stringify({ name: NAME, private: true, auto_init: true }) });
  const repo = (await cr.json()) as { id: number; name: string };
  repoMade = cr.status === 201; log("repo.create", { status: cr.status, id: repo.id });
  await Bun.sleep(5000);
  uuid = await client.connectRepository({ repo: { id: String(repo.id), name: repo.name } } as never);
  log("connection.put", { uuid });
  await reads(uuid, String(repo.id), "before");
  const d = await cf(`/builds/repos/connections/${uuid}`, { method: "DELETE" });
  log("connection.delete", { status: d.status });
  await reads(uuid, String(repo.id), "after");
  const d2 = await cf(`/builds/repos/connections/${uuid}`, { method: "DELETE" });
  log("connection.delete.again", { status: d2.status, body: (await d2.text()).slice(0, 200) });
} finally {
  if (repoMade) {
    log("repo.delete", { status: (await gh(`/repos/Tamdoma/${NAME}`, { method: "DELETE" })).status });
    log("repo.absence", { status: (await gh(`/repos/Tamdoma/${NAME}`)).status });
  }
}
