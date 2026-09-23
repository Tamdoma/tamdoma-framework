import * as fs from "node:fs";
import * as path from "node:path";
import { CANONICAL_PAGE_KINDS } from "../content-weaver-contract";
import type { GenerationEvidence, GenerationRequest } from "./provider";
import { replayKey } from "./replay";

type FixtureEntry = {
  text: string;
  model_id: string;
  model_version_snapshot: string;
  wall_clock_seconds: number;
  evidence?: GenerationEvidence;
};

type FixtureCache = Record<string, FixtureEntry>;

function fixtureRequest(kind: string): GenerationRequest {
  return {
    prompt: `prompt:${kind}`,
    system: "system:content-weaver-fixture",
    seed: `seed:${kind}`,
    max_tokens: 512,
    banned_tokens: []
  };
}

function main(): void {
  const cachePath = process.argv[2] !== undefined ? path.resolve(process.cwd(), process.argv[2]) : path.join(import.meta.dir, "../../test/fixtures/llm/replay-cache.json");
  const oldCache = JSON.parse(fs.readFileSync(cachePath, "utf8")) as FixtureCache;
  const oldEntries = Object.values(oldCache);
  const rekeyed: FixtureCache = {};
  for (const kind of CANONICAL_PAGE_KINDS) {
    const entry = oldEntries.find((candidate) => candidate.text.includes(`page_kind: ${kind}\n`));
    if (entry === undefined) {
      throw new Error(`REKEY_UNMATCHED_KIND ${kind}`);
    }
    rekeyed[replayKey(fixtureRequest(kind))] = {
      ...entry,
      evidence: { source: "replay-fixture" }
    };
  }
  const sorted = Object.fromEntries(Object.entries(rekeyed).sort(([a], [b]) => (a < b ? -1 : 1)));
  fs.writeFileSync(cachePath, `${JSON.stringify(sorted, null, 2)}\n`);
}

if (require.main === module) {
  main();
}
