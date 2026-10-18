// G4 P5: wrangler d1 create --location on a throwaway database, delete, absence read.
// Run: bun --env-file=<framework>/.env p5.ts <wrangler-bin>
const accountId = process.env.TAMDOMA_CF_ACCOUNT_ID ?? "", token = process.env.TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN ?? "";
if (accountId === "" || token === "") throw new Error("credentials missing");
const bin = process.argv[2], name = "probe-20261018-d1loc", loc = "enam";
const env = { PATH: process.env.PATH ?? "", HOME: process.env.HOME ?? "", CLOUDFLARE_ACCOUNT_ID: accountId, CLOUDFLARE_API_TOKEN: token, WRANGLER_SEND_METRICS: "false" };
const w = (args: string[]) => { const r = Bun.spawnSync([bin, ...args], { env, cwd: import.meta.dir }); return { code: r.exitCode, out: `${r.stdout}\n${r.stderr}`.replaceAll(accountId, "<account>") }; };
const api = async (p: string) => { const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${accountId}/d1/database${p}`, { headers: { Authorization: `Bearer ${token}` } }); return { status: r.status, json: await r.json() as { result?: any; errors?: Array<{ code: number }> } }; };
const list = await api(`?name=${name}`);
const pre = (list.json.result ?? []).filter((d: any) => d.name === name);
console.log(JSON.stringify({ step: "pre-absence", status: list.status, matches: pre.length }));
if (pre.length !== 0) throw new Error("name in use");
let uuid: string | null = null;
try {
  const c = w(["d1", "create", name, "--location", loc]);
  uuid = c.out.match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/)?.[0] ?? null;
  console.log(JSON.stringify({ step: "create", code: c.code, uuid, mentions_location: c.out.toLowerCase().includes(loc) || c.out.includes("ENAM") }));
  if (uuid === null) { const l2 = await api(`?name=${name}`); uuid = (l2.json.result ?? []).find((d: any) => d.name === name)?.uuid ?? null; }
  if (c.code !== 0) throw new Error(`create failed: ${c.out.slice(-800)}`);
  const g = await api(`/${uuid}`);
  const r = g.json.result ?? {};
  console.log(JSON.stringify({ step: "get", status: g.status, name: r.name, running_in_region: r.running_in_region ?? null, primary_location_hint: r.primary_location_hint ?? null, keys: Object.keys(r) }));
} finally {
  if (uuid !== null) {
    const d = w(["d1", "delete", name, "-y"]);
    const g = await api(`/${uuid}`);
    console.log(JSON.stringify({ step: "cleanup", delete_code: d.code, get_status: g.status, codes: (g.json.errors ?? []).map((e) => e.code) }));
    if (g.status !== 404) throw new Error("absence not confirmed");
  }
}
