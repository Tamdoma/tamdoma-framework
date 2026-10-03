// ad hoc U7 verify: listing vs the pre-run baseline plus per-resource read-backs of everything this run created.
// Args: <baseline inventory json> <created ids json> <out: inventory-after json>
import { readFileSync } from "node:fs";
import { cf, gh, HOST, inventory, ORG, PREFIX } from "./cf";

const after: Record<string, any[]> = await inventory();
const before: Record<string, any[]> = JSON.parse(readFileSync(process.argv[2] as string, "utf8"));
const created: Record<string, string | undefined> = JSON.parse(readFileSync(process.argv[3] as string, "utf8"));
const keys: string[] = ["scripts", "domains", "d1", "kv", "r2", "dns", "accessApps", "accessServiceTokens", "buildTokens", "githubRepos"];
const diff = Object.fromEntries(
  keys.map((k) => {
    const b = new Set((before[k] ?? []).map((x) => JSON.stringify(x)));
    const a = new Set((after[k] ?? []).map((x) => JSON.stringify(x)));
    return [k, { before: b.size, after: a.size, added: [...a].filter((x) => !b.has(x)), removed: [...b].filter((x) => !a.has(x)) }];
  }),
);
const named = JSON.stringify(after).includes(PREFIX);
const readBack = {
  worker: (await cf("GET", "/workers/scripts/" + PREFIX + "/settings")).status,
  r2Bucket: (await cf("GET", "/r2/buckets/" + PREFIX + "-emdash-media")).status,
  githubRepo: (await gh("GET", "/repos/" + ORG + "/" + PREFIX)).status,
  d1: created.d1 === undefined ? "no-id" : (await cf("GET", "/d1/database/" + created.d1)).status,
  kv: created.kv === undefined ? "no-id" : (await cf("GET", "/storage/kv/namespaces/" + created.kv)).status,
  buildsProdTrigger: created.production_trigger === undefined ? "no-id" : (await cf("GET", "/builds/triggers/" + created.production_trigger)).status,
  buildsPreviewTrigger: created.preview_trigger === undefined ? "no-id" : (await cf("GET", "/builds/triggers/" + created.preview_trigger)).status,
  buildsRepoConnection: created.connection === undefined ? "no-id" : (await cf("GET", "/builds/repos/connections/" + created.connection)).status,
  customDomainHttp: (await fetch("https://" + HOST + "/").catch((e: Error) => ({ status: "transport error: " + e.message }))).status,
};
console.log(JSON.stringify({ at: new Date().toISOString(), namedPrefixStillPresent: named, readBackStatuses: readBack, diffAgainstBaseline: diff }, null, 2));
await Bun.write(process.argv[4] as string, JSON.stringify({ at: new Date().toISOString(), ...after }, null, 2));
