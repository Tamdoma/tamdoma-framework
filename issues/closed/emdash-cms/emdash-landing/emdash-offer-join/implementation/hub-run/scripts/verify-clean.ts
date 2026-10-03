import { readFileSync } from "node:fs";
import { cf, gh, inventory, ORG, PREFIX } from "./cf";

const after: Record<string, any[]> = await inventory();
const before: Record<string, any[]> = JSON.parse(readFileSync(process.argv[2] as string, "utf8"));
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
  d1: (await cf("GET", "/d1/database/9b1e555f-a240-4d5d-9257-f603a71d35fc")).status,
  kv: (await cf("GET", "/storage/kv/namespaces/88c4b54eb5934b1d9d55a89fd2b8e9de")).status,
  buildsProdTrigger: (await cf("GET", "/builds/triggers/9e3c374c-dec4-48e0-a3f1-154d1a3e8f5f")).status,
  buildsPreviewTrigger: (await cf("GET", "/builds/triggers/d0f9afe4-b71e-4831-b1ab-230601a9f4fb")).status,
  buildsRepoConnection: (await cf("GET", "/builds/repos/connections/007e5667-0d32-4a39-8414-04f76c0042e7")).status,
  customDomainHttp: (await fetch("https://offer-test.tamdoma.ai/").catch((e: Error) => ({ status: "transport error: " + e.message }))).status,
};
console.log(JSON.stringify({ at: new Date().toISOString(), namedPrefixStillPresent: named, readBackStatuses: readBack, diffAgainstBaseline: diff }, null, 2));
await Bun.write(process.argv[3] as string, JSON.stringify({ at: new Date().toISOString(), ...after }, null, 2));
