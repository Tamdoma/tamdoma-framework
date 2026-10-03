// ad hoc: rebuild .temp/proj/dist-static from the fixture's committed approved dist,
// origin-rewritten to the workers.dev origin the emdash routes are pinned to.
// This matches run3's "ANALYTICS markup + static 404 fix": the approved static is
// the committed dist artifact (clean canonicals, shared GTM/consent scripts), not
// the astro rebuild whose format emits .html canonicals and bare offer pages.
import { cpSync, rmSync, writeFileSync, readFileSync, readdirSync, statSync, mkdirSync } from "node:fs";
import path from "node:path";
const W = "/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/emdash-offer-join-u7";
const FIXTURE_DIST = W + "/.claude/skills/dev-build-emdash/test/fixture/dist";
const PROJ = W + "/.temp/proj";
const ORIGIN = JSON.parse(readFileSync(PROJ + "/dist-static/.build-origin.json", "utf8")).site;
const FROM = "https://fixture-static.test";
rmSync(PROJ + "/dist-static", { recursive: true, force: true });
cpSync(FIXTURE_DIST, PROJ + "/dist-static", { recursive: true });
function* walk(d: string): Generator<string> {
  for (const e of readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) yield* walk(p);
    else yield p;
  }
}
let rewritten = 0;
for (const f of walk(PROJ + "/dist-static")) {
  if (!f.endsWith(".html") && !f.endsWith(".xml")) continue;
  const src = readFileSync(f, "utf8");
  if (!src.includes(FROM)) continue;
  writeFileSync(f, src.replaceAll(FROM, ORIGIN));
  rewritten++;
}
writeFileSync(PROJ + "/dist-static/.build-origin.json", JSON.stringify({ site: ORIGIN, base: "/" }));
console.log(JSON.stringify({ dist_static: "fixture committed dist", origin: ORIGIN, files_rewritten: rewritten }));
