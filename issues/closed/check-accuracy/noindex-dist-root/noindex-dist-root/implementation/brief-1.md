# Sub-brief 1: noindex scan root, dist_scan evidence, BUILD_OUTPUT_MISSING

Worktree: /home/ivan/.akrogon/worktrees/framework/noindex-dist-root-u1

## 1. Goal

Implement plan decisions D1–D4 of leaf `noindex-dist-root` in
`.claude/skills/dev-cf-workers-deploy/`: both `detectAllNoindexDist` callers
read the built folder through `assetsDirectoryFor` (the same base the deploy
uses for its assets), the scan reports `missing`/`empty`/`scanned`, prep and
bring-up evidence record `dist_scan`, and a missing build folder at bring-up
is a named `BUILD_OUTPUT_MISSING` halt.

## 2. Numbered acceptance criteria

1. `detectAllNoindexDist` returns
   `{ status: "missing" | "empty" | "scanned"; allNoindex: boolean; pageCount: number }`.
   ENOENT/ENOTDIR on the root readdir gives `status: "missing"`; an existing
   directory with zero `.html` pages gives `status: "empty"`; otherwise
   `"scanned"`. Read errors and per-page halts are unchanged.
2. Prep scans `path.join(handoff.inputs.project_root, assetsDirectoryFor({ output_dir: handoff.inputs.output_dir, repo_subdirectory: normalizeRepoSubdirectory(handoff.inputs.repo_subdirectory) }))`.
   Bring-up scans `path.join(handoff.inputs.project_root, assetsDirectoryFor(config.worker))`.
3. `PrepEvidence` and `BringUpEvidence` gain `dist_scan?: { status: string; page_count: number }`;
   the prep and bring-up schema objects in `data/deploy-log.schema.json` gain
   the same optional member (`additionalProperties: false` is live). Record
   `dist_scan: { status, page_count }` on every static prep and on every
   non-dry static bring-up; emdash and dry_run record nothing.
4. `sitemap_skip` at prep and `{ skipped: true, reason: "all_noindex" }` at
   bring-up are emitted only when `allNoindex`. `assertSitemapFinalizerPair`
   and `verifyDeployedSitemap` keep their current branch conditions.
5. At bring-up, `status: "missing"` halts `BUILD_OUTPUT_MISSING` with message
   `required build output folder is missing` and context
   `{ path: <resolved scan dir> }`, phase `validation/sitemap-host`.
6. `assetsDirectoryFor`'s parameter narrows to
   `Pick<ProjectDeployConfig["worker"], "output_dir" | "repo_subdirectory">`;
   behavior, message, phase and `expected_output_dir` hint are unchanged.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `scripts/deploy-core.ts`: `assetsDirectoryFor` (~line 409),
  `normalizeRepoSubdirectory` (~398), `detectAllNoindexDist` (~752),
  prep caller/evidence (~2174 and ~2233), bring-up caller/evidence (~3035-3060),
  `halt` usage for named failures.
- `scripts/libraries/contracts.ts`: `PrepEvidence` (~462), `BringUpEvidence` (~498).
- `data/deploy-log.schema.json`: prep evidence object (~80-102) and bring-up
  evidence object (~105-190), `$defs.sitemapVerification` (~491) as the
  pattern for a new `$defs.distScan`.
- `test/deploy-core.test.ts` lines ~2725-3000 for the planned tests this code
  must satisfy; do not edit the file.

## 4. Change list and needed interfaces

Owned paths (no other unit touches them):

- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts`
- `.claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json`

Changes:

- Add `export type DistScanResult = { status: "missing" | "empty" | "scanned"; allNoindex: boolean; pageCount: number }`
  next to `detectAllNoindexDist` and return it.
- Narrow `assetsDirectoryFor` parameter to the `Pick<>` above.
- `contracts.ts`: add `dist_scan?: { status: string; page_count: number }` to
  `PrepEvidence` and `BringUpEvidence`.
- `deploy-log.schema.json`: add `$defs.distScan`
  `{ type: "object", required: ["status","page_count"], properties: { status: {enum:["missing","empty","scanned"]}, page_count: {type:"integer","minimum":0} }, additionalProperties: false }`
  and `"dist_scan": { "$ref": "#/$defs/distScan" }` on both evidence objects.
- Prep (~2174): compute the scan dir via D1's expression; keep
  `noindex.allNoindex` as the `sitemap_skip`/pair/`artifact_authority` input;
  add `dist_scan` to the written evidence.
- Bring-up (~3033): compute the scan result through `assetsDirectoryFor(config.worker)`;
  when `status === "missing"`, `halt("BUILD_OUTPUT_MISSING", "required build output folder is missing", "validation/sitemap-host", { path: scanDir })`;
  empty keeps `verifyDeployedSitemap`; record `dist_scan` in evidence.

No prerequisite units; this unit owns its three files outright.

## 5. Do-not, reasons and exceptions

- Do not edit any file under `test/` or `issues/`: planned tests are locked;
  a red or wrong test is a mismatch returned to A with the conflicting
  requirement, actual behavior and smallest brief correction.
- Do not touch `emit-deploy-config.md` or any doc: unit 2 owns it.
- Do not add `dist_scan` to emdash or dry-run evidence: the criteria require
  "absent when no scan ran".
- Do not rename `BUILD_OUTPUT_MISSING`, the phase string, or the context key:
  the committed tests assert them literally.
- Do not weaken `assertSitemapFinalizerPair` or `verifyDeployedSitemap`: the
  design forbids weakening the sensor's downstream consumers.
- Exception to all of the above: none without a revised brief from A. If a
  constraint conflicts, return a mismatch with evidence.

## 6. Ordered steps

1. Read `ponytail.md` and the read-first paths; trace both scan callers end
   to end.
2. `deploy-core.ts`: `DistScanResult`, `detectAllNoindexDist` status,
   `assetsDirectoryFor` parameter, prep caller, bring-up caller + halt.
   (acceptance 1,2,5,6)
3. `contracts.ts` + `deploy-log.schema.json`: `dist_scan` member and def.
   (acceptance 3)
4. `deploy-core.ts`: record `dist_scan` in both evidence objects.
   (acceptance 4)
5. Run the section-7 commands; repair failures inside this brief's files.

Advisory size: about 3 files and under 20 turns; clearly beyond returns a
mismatch with evidence.

## 7. Commands

Dependencies first (worktree has no install):

`flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`

Then, from the worktree root:

- `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "noindex scan root"` — all 6 planned tests must go green.
- `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "detectAllNoindexDist"` — all 3 green.
- `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "finalizer pair for an indexable or empty"` — green.
- `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "subfolder"` — green.
- `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "bring_up"` — green.
- `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "prep"` — green.
- `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "emdash"` — green.
- `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "join"` — green.
- `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "sitemap"` — green.

Keep output through `akrogon run-check --name <label> -- <cmd>`; cite the
`check <label>: <exit> <path>` lines in the report.

## 8. Done-when, evidence and report

All acceptance criteria hold, every section-7 run is green with cited check
lines, and exactly the three owned files changed, committed on the worktree's
detached HEAD in one commit. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
