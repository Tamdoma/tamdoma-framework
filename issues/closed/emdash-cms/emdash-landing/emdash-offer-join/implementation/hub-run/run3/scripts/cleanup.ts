// ad hoc U7 cleanup: finds and deletes only resources named emdash-offer-join-u7 (plus the hub custom domain and its DNS record).
// Args: <builds trigger uuid>... (all uuids to delete, any not found are recorded as 404)  repo connection uuid via --connection=<uuid>, build token via --token=<uuid>
import { cf, gh, HOST, listAll, ORG, PREFIX, zoneId } from "./cf";

const steps: { step: string; status: number; detail: string }[] = [];
const record = (step: string, status: number, json: any): void => {
  steps.push({ step, status, detail: JSON.stringify(json?.errors ?? json?.success ?? json).slice(0, 200) });
};
const connection: string | undefined = process.argv.find((a) => a.startsWith("--connection="))?.slice("--connection=".length);
const triggers: string[] = process.argv.slice(2).filter((a) => !a.startsWith("--"));

for (const t of triggers) record("DELETE builds trigger " + t, (await cf("DELETE", "/builds/triggers/" + t)).status, (await cf("GET", "/builds/triggers/" + t)).status === 404 ? "gone" : "present");
const buildToken = process.argv.find((a) => a.startsWith("--token="))?.slice("--token=".length);
if (buildToken !== undefined) {
  const r = await cf("DELETE", "/builds/tokens/" + buildToken);
  record("DELETE builds token " + buildToken, r.status, r.json);
}
if (connection !== undefined) {
  const r = await cf("DELETE", "/builds/repos/connections/" + connection);
  record("DELETE builds repo connection " + connection, r.status, r.json);
}
for (const d of ((await cf("GET", "/workers/domains")).json.result as { id: string; hostname: string; service: string }[]).filter((d) => d.hostname === HOST || d.service === PREFIX)) {
  const r = await cf("DELETE", "/workers/domains/" + d.id);
  steps.push({ step: "DELETE custom domain " + d.hostname, status: r.status, detail: "" });
}
const zid = await zoneId();
for (const d of (await cf("GET", "/zones/" + zid + "/dns_records?name=" + HOST, undefined, false)).json.result as { id: string; type: string }[]) {
  const r = await cf("DELETE", "/zones/" + zid + "/dns_records/" + d.id, undefined, false);
  steps.push({ step: "DELETE dns " + d.type + " " + HOST, status: r.status, detail: "" });
}
for (const a of ((await cf("GET", "/access/apps")).json.result as { id: string; name: string }[]).filter((a) => a.name.includes(PREFIX))) {
  const r = await cf("DELETE", "/access/apps/" + a.id);
  record("DELETE access app " + a.name, r.status, r.json);
}
for (const t of ((await cf("GET", "/access/service_tokens")).json.result as { id: string; name: string }[]).filter((t) => t.name.includes(PREFIX))) {
  const r = await cf("DELETE", "/access/service_tokens/" + t.id);
  record("DELETE access service token " + t.name, r.status, r.json);
}
{
  const r = await cf("DELETE", "/workers/scripts/" + PREFIX + "?force=true");
  record("DELETE worker " + PREFIX, r.status, r.json);
}
for (const d of (await listAll("/d1/database")).filter((d) => d.name.startsWith(PREFIX))) {
  const r = await cf("DELETE", "/d1/database/" + d.uuid);
  record("DELETE d1 " + d.name, r.status, r.json);
}
for (const k of (await listAll("/storage/kv/namespaces")).filter((k) => k.title.startsWith(PREFIX))) {
  const r = await cf("DELETE", "/storage/kv/namespaces/" + k.id);
  record("DELETE kv " + k.title, r.status, r.json);
}
for (const b of ((await cf("GET", "/r2/buckets")).json.result.buckets as { name: string }[]).filter((b) => b.name.startsWith(PREFIX))) {
  let deleted = 0;
  for (;;) {
    const list = await cf("GET", "/r2/buckets/" + b.name + "/objects?per_page=1000");
    if (list.status !== 200) {
      record("LIST r2 objects " + b.name, list.status, list.json);
      break;
    }
    const keys: string[] = (list.json.result as { key: string }[]).map((o) => o.key);
    if (keys.length === 0) break;
    for (const key of keys) {
      const r = await cf("DELETE", "/r2/buckets/" + b.name + "/objects/" + encodeURIComponent(key));
      if (r.status !== 200) record("DELETE r2 object " + key, r.status, r.json);
      else deleted += 1;
    }
  }
  steps.push({ step: "r2 objects deleted from " + b.name, status: 200, detail: String(deleted) });
  const r = await cf("DELETE", "/r2/buckets/" + b.name);
  record("DELETE r2 bucket " + b.name, r.status, r.json);
}
{
  const r = await gh("DELETE", "/repos/" + ORG + "/" + PREFIX);
  steps.push({ step: "DELETE github repo " + ORG + "/" + PREFIX, status: r.status, detail: JSON.stringify(r.json?.message ?? "") });
}
console.log(JSON.stringify({ at: new Date().toISOString(), steps }, null, 2));
