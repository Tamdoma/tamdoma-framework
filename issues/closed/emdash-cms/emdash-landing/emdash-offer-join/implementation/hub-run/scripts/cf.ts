// ad hoc scratch helpers for the U7 live run. Secrets are read from env and never printed.
const ACCOUNT = process.env["TAMDOMA_CF_ACCOUNT_ID"] as string;
const CF_TOKEN = process.env["TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN"] as string;
const GH_TOKEN = process.env["TAMDOMA_GITHUB_REPO_TOKEN"] as string;
export const HOST = process.env["TAMDOMA_EMDASH_HUB_HOSTNAME"] as string;
export const ORG = "Tamdoma";
export const PREFIX = "emdash-offer-join-u7";

export async function cf(method: string, path: string, body?: unknown, accountScoped = true): Promise<{ status: number; json: any }> {
  const url = "https://api.cloudflare.com/client/v4" + (accountScoped ? "/accounts/" + ACCOUNT : "") + path;
  const res = await fetch(url, { method, headers: { Authorization: "Bearer " + CF_TOKEN, "Content-Type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await res.text();
  let json: any = null;
  try { json = JSON.parse(text); } catch { json = { raw: text.slice(0, 300) }; }
  return { status: res.status, json };
}
export async function gh(method: string, path: string, body?: unknown): Promise<{ status: number; json: any }> {
  const res = await fetch("https://api.github.com" + path, { method, headers: { Authorization: "Bearer " + GH_TOKEN, Accept: "application/vnd.github+json", "User-Agent": "u7" }, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await res.text();
  let json: any = null;
  try { json = JSON.parse(text); } catch { json = { raw: text.slice(0, 300) }; }
  return { status: res.status, json };
}
export async function listAll(path: string, key?: string): Promise<any[]> {
  const out: any[] = [];
  for (let page = 1; page < 50; page++) {
    const sep = path.includes("?") ? "&" : "?";
    const r = await cf("GET", path + sep + "per_page=100&page=" + page);
    if (r.status !== 200) throw new Error("GET " + path + " " + r.status + " " + JSON.stringify(r.json).slice(0, 300));
    const result = key ? r.json.result[key] : r.json.result;
    out.push(...result);
    if (result.length < 100) break;
  }
  return out;
}
export async function zoneId(): Promise<string> {
  const r = await cf("GET", "/zones?name=" + HOST.split(".").slice(-2).join("."), undefined, false);
  return r.json.result[0].id;
}
export async function inventory(): Promise<any> {
  const zid = await zoneId();
  const scripts = (await listAll("/workers/scripts")).map((s) => ({ id: s.id, tag: s.tag }));
  const domains = (await cf("GET", "/workers/domains")).json.result.map((d: any) => ({ id: d.id, hostname: d.hostname, service: d.service }));
  const d1 = (await listAll("/d1/database")).map((d) => ({ uuid: d.uuid, name: d.name }));
  const kv = (await listAll("/storage/kv/namespaces")).map((k) => ({ id: k.id, title: k.title }));
  const r2 = (await cf("GET", "/r2/buckets")).json.result.buckets.map((b: any) => ({ name: b.name }));
  const dns = ((await cf("GET", "/zones/" + zid + "/dns_records?name=" + HOST, undefined, false)).json.result as any[]).map((d) => ({ id: d.id, name: d.name, type: d.type }));
  const accessApps = ((await cf("GET", "/access/apps")).json.result as any[]).map((a) => ({ id: a.id, name: a.name }));
  const accessServiceTokens = ((await cf("GET", "/access/service_tokens")).json.result as any[]).map((a) => ({ id: a.id, name: a.name }));
  const buildTokens = ((await cf("GET", "/builds/tokens")).json.result as any[]).map((t) => ({ uuid: t.build_token_uuid, name: t.build_token_name }));
  const repos = (await gh("GET", "/orgs/" + ORG + "/repos?per_page=100")).json.map((r: any) => ({ name: r.name, id: r.id }));
  return { scripts, domains, d1, kv, r2, dns, accessApps, accessServiceTokens, buildTokens, githubRepos: repos };
}
