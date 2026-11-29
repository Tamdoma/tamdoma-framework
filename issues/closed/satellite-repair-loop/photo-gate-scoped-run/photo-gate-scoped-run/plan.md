# Plan: photo-gate-scoped-run

## Decisions

- D1: In `photo-gate.ts` delete the `<networkRoot>/photo-request.md` write (`writeFileSync(requestPath, request.text)` at today's line 524-525), the `requestPath` local, `PhotoGateResult.requestPath`, its two return sites, the `"photo-request.md"` seed of `written`, and the `request=` segment of the CLI summary line. `process.stdout.write(request.text)` stays byte-identical as the relay source.
- D2: In `photo-gate.ts` delete the package-site prepare branch (the `hasSitePackage` block, today's lines 537-572) with its per-site `prepareSiteDist`/`commitPackageFavicon` writes, and drop the then-unused imports `hasSitePackage`, `prepareSiteDist`, `SiteRenderHalt`, `commitPackageFavicon` (and `path` uses only it owned). Package sites fall through to the floor check `!versionLt(version, PACKAGE_MIN_RENDERER)` `continue`: folders, stdout request and `photos.json` only. Update the module docstring lines 9-14. Note for review: the brief says "Pooled sites (no site package) keep their prepare" while the design's binding line says "Pooled sites (below the package floor) keep their prepare"; the design wins — the floor decides prepare, not package presence. A sub-floor-pinned site somehow carrying a package would take the pooled prepare path; that state cannot exist in practice (a package requires a 1.12+ build, which records a package-floor pin), so the floor check alone matches the rewind state the criterion names.
- D3: `render-fixture-run.ts` line 1163: drop `requestPath: gate.requestPath` from the gate report object. The interface field `requestPath?: string` in `operator-photos-e2e.test.ts` is not leaf-owned and stays (optional, dead, no cost).
- D4: `prepareSiteDist`, `runFrozenPrepare` and `renderSitePackage`'s prepare mode stay exported: `render-bundle-entry.ts` serves frozen pooled bundles (the pooled prepare path rides them) and `runFrozenPrepare` serves the save check. `commitPackageFavicon` stays exported for `render-sites.ts:442,471` (build-time favicon commit). No export changes.
- D5: `photo-gate.md`: step 2 loses "writes `<networkRoot>/photo-request.md`" (prints only) and the package-sites prepare sentence; a package-carrying site at or above 1.12.0 lands in the same line as package-era sites without a package (folders, request and `photos.json` only). The `## Placement agent instructions` preview guidance becomes pooled-only; package-era sites with or without a package judge from page markdown and the page's photo-target catalog. `## Output` loses the "Package sites: …" bullet and the `<networkRoot>/photo-request.md` bullet. The rule sentence itself is not touched (photo-anatomy-crop edits it).
- D6: `quickref.md` photo-gate line: drop "writes + prints `<networkRoot>/photo-request.md`" to "prints the photo request on stdout" and drop "source-pipeline prepare on package sites" — every package-era site (with or without a package) gets only folders/request/`photos.json` in the gate.
- D7: The package leg of `photo-gate.test.ts` package-era criterion 2 is deleted as false expectations (gate-written package preview/favicon no longer exist); the test retitles to pooled + package-less. Committed at plan time with the other test changes.

## Read-first paths

- `.claude/skills/dev-render-satellite/scripts/photo-gate.ts` — the removal surface (lines 524-525 file write, 537-572 package branch, 145-147 result type, 621+ summary, 80/87 imports).
- `.claude/skills/dev-render-satellite/test/photo-gate.test.ts` — criterion tests; package-era `describe` holds `unpinSite`, `writeJpegIntoDrop`, `pickPlacementTargets` helpers the rewind test uses.
- `.claude/skills/dev-render-satellite/subroutines/phases/photo-gate.md` — steps 2-6, `## Placement agent instructions`, `## Output`.
- `.claude/skills/dev-render-satellite/kit/quickref.md` — line 18.
- `.claude/skills/dev-render-satellite/scripts/site-dist.ts` — `prepareSiteDist` (kept; consumers: `render-bundle-entry.ts`, `package-output-signatures.test.ts`).
- `.claude/skills/dev-render-satellite/scripts/favicon-assign.ts` — `commitPackageFavicon` (kept; consumer `render-sites.ts:442,471`).
- `docs/reference-index.md` (grounding index), `learnings/LESSONS.md` — no lesson applies to this removal (checked; the nearest is 2026-09-26 doc-gate-misses-second-changed-claim, which steers D5/D6: grep every claim about the changed surface, not one).
- `.claude/skills/test-verify/scripts/verify-photo-relevance-rule*` via `test:photo-relevance-rule` — syncs the rule sentence across `photo-gate.md`; do not touch that sentence.

## Interfaces

- `runPhotoGate(input)` returns `{ status, folders, written }` (no `requestPath`). `written` never contains `photo-request.md`; on package-era sites it contains only `06-images/photos.json` entries.
- stdout keeps `requestMessage(plans)` verbatim before any reply processing.
- No credential inputs (`env_names: []`, `akrogon status` shows no `Missing:` lines).

## Waves

Serial-solo — not by prerequisite but by verification cost and size: the leaf is a ~40-line net deletion and the wave would split one coherent edit into two units that must both pass through the same single-checkout git state. Judged one unit:

Wave 1 (one unit — the whole leaf):

- U1 `code-and-docs`: owns `.claude/skills/dev-render-satellite/scripts/photo-gate.ts`, `.claude/skills/dev-render-satellite/test/render-fixture-run.ts`, `.claude/skills/dev-render-satellite/subroutines/phases/photo-gate.md`, `.claude/skills/dev-render-satellite/kit/quickref.md`. The test file `.claude/skills/dev-render-satellite/test/photo-gate.test.ts` is committed at plan time and is not unit-owned. Verification: full criterion suite `bun test ./.claude/skills/dev-render-satellite/test/photo-gate.test.ts` green plus `bun run framework:verify:cheap` green.

## Criterion proofs

### Criterion 1 — no photo-request.md, stdout unchanged

- Proof test: `photo gate folders and request > creates drop folders for affected sites only, prints the request on stdout and writes no photo-request.md` (rewritten existing test) plus the ask-shape assertions inside `package-era gates > criterion 1` (line ~1726 flip) and inside the rewind test.
- Command: `bun test ./.claude/skills/dev-render-satellite/test/photo-gate.test.ts` (whole suite — same command proves criteria 2 and 3). Boundary: real CLI (`GATE_CLI` spawnSync, unscoped `--reply skip`) and real `runPhotoGate` invocations over the fixture network's artifact root. Before: file written and overwritten every run; stdout identical. After: absent when none existed, byte-identical sentinel when planted, stdout identical. Catches #916 (scoped run rewriting the network-wide file).
- Size: minutes (fixture build in `beforeAll`; single-test reruns reuse the same process cost). Rerun trigger: any edit to `photo-gate.ts`'s request/prepare block.
- Red evidence: `check pg-c1-red: 1` — `expect(existsSync(requestPath)).toBe(false)` received `true` (today's write); `check pg-c1ask-red: 1` — same failure on the ask shape in package-era criterion 1.
- Condition tracing:
  - "scoped or not, ask or reply": the write sits upstream of the reply branch and the `site_ids` scoping, so a single unscoped-reply CLI case proves the mechanism, and the scoped shapes are asserted in the rewind test (scoped ask, scoped done) and package-era criterion 1 (unscoped ask). Traced: after D1 no `writeFileSync(…photo-request.md)` exists on any path, so shape coverage cannot diverge. Cases: the rewrite's absence + left-alone assertions (unscoped reply), rewind test's ask/done assertions (scoped).
  - "an existing one is left alone": case — sentinel write before a CLI rerun, bytes compared after. Red naturally on today's overwrite (`pg-c1-red` fails at the earlier absence assertion; the sentinel leg never gets to run on today's code because the first run already wrote the file, and after D1 both legs pass).
  - "prints the same request message on stdout": stdout assertions ordered before file assertions; red shown by temporary edit deleting `process.stdout.write` — `check pg-t1-teeth: 1`, `expect(proc.stdout).toMatch(/layouts look better and more varied/i)` received only the summary line. Edit discarded.

### Criterion 2 — no package prepare after a rewind

- Proof test: `package-era gates > a scoped gate on a site holding a site package writes no preview, favicon or record, and placement completes` (new test, added at plan time). Fixture: `writeProbePackage("site-1")` + dropped build record — the rewind state F4 models.
- Boundary: real `runPhotoGate` invocations (scoped ask, then scoped done with placements) over the fixture site holding the homepage-chain package. Before: `06-images/preview/` written by `prepareSiteDist`, favicon PNG + record by `commitPackageFavicon`. After: none of the three paths exist and `written` carries none of their entries; placement completes: `photos.json` entries validated from page markdown bodies and the `listPhotoTargets` catalog, `_content_hashes` recorded. Catches #915 (repair runs writing preview/favicon into only the scoped sites).
- Command: same whole-suite command. Size: minutes. Rerun trigger: any edit to `photo-gate.ts`.
- Red evidence: `check pg-c2-red2: 1` — `expect(existsSync(join(imagesDir("site-1"), "preview"))).toBe(false)` received `true` at the ask. (First red recording `pg-c2-red` failed earlier on the criterion-1 line, after which the assertions were reordered so the rewind red shows its own assertion first.)
- Deleted false expectations with reason: package-era criterion 2's site-1 leg (`writeProbePackage` + package preview/favicon/record assertions) — deleted in the plan-time test commit, reason recorded inline in the test file and in D7.
- Condition tracing:
  - "in any site": the removed branch reads only per-plan state (no cross-site interaction), so a one-site proof covers the mechanism; traced, no multi-site case.
  - "placement still completes": red shown by temporary edit — the real removal simulated (branch + file write deleted) plus a contrived `continue` skipping `photos.json` writes for package sites — `check pg-t2-teeth: 1`: absence assertions passed in the simulated post-removal state (9 expect calls) and the placement read failed `ENOENT` on the unwritten `photos.json`. Edit discarded.

### Criterion 3 — pooled prepare unchanged

- Proof: the existing pooled assertions inside the same suite — `expectPrepared` in `valid canned placements …` (tokens, variant assignment, preview per slug, favicon record/PNG hash match), the invalidCases `preview/home.html` assertions, favicon-pins test (1.9.1 gains record+PNG, 1.6.3 gains none), pre-pass tests. No new test.
- Command: same whole-suite command. Before/after: byte-equal behavior — the removal touches no statement the pooled lane executes. Catches a removal that over-reaches into the pooled lane.
- Size: minutes. Rerun trigger: any edit to `photo-gate.ts`, `site-dist.ts` or `favicon-assign.ts`.
- Condition tracing: "pooled sites keep their prepare" — the removal's reach into the pooled path is nil by construction (D2 deletes only the `hasSitePackage` branch; the pooled `prepareSite`/`commitFavicon` statements are untouched text), shown by the suite staying green on the leaf head; teeth shown by temporary edit short-circuiting the pooled prepare — see T3 below.
- T3 teeth: temporary edit short-circuiting the pooled `prepareSite` body — `check pg-t3-teeth: 1`, the favicon-pins test failed with `ENOENT` on the tokens.yaml prepare would have written (a prepare loss breaks the lane before any assertion). A narrower edit skipping only the pooled favicon commit — `check pg-t3b-teeth: 1` — failed the test's favicon-record read after prepare had run, showing prepare outputs are observed independently. Both edits discarded.

### Criterion 4 — docs name no photo-request.md and no package preview

- Proof: `bun run framework:verify:cheap` (`skills:scan`, `sections:scan`, `test:photo-relevance-rule`, `lint`, typechecks) plus the reviewing seat's read of `photo-gate.md` and `quickref.md`. The content absence ("names no …") is read by the reviewing seat against the committed diff; the scan members prove structure stays valid and the synced rule sentence is untouched.
- Command: `bun run framework:verify:cheap` on the leaf head at implement end. Size: minutes. Rerun trigger: any edit to either doc.
- No red-first: doc-content criteria have no red state (the docs describing the old behavior are correct today); standing-design's red-first rule applies to behavior removals, which criteria 1-2 cover.
- What stays unproven: nothing mechanical — the scan and the reviewer read cover the criterion as written.

## Design open questions — resolved

- No other reader of a gate-written `06-images/preview/` or `06-images/favicon.png` on a package site: confirmed. Grep across `.claude/workspaces/seo` (zero hits for `photo-request`/`06-images/preview`), render scripts (writers only: `site-dist.ts` prepare, `site-package-render.ts`, `render-sites.ts` prepare docstring) and the review path (`rendered-review-verify.md` reads deployed snapshots, dist pages, `photos.json` and the original photo bytes — never the gate preview). The only `06-images/preview` reader outside the gate is `check-site-design`'s save check, which runs prepare itself on a site-root copy. Placement consumes page markdown bodies and `listPhotoTargets` — no preview input.
- `commitPackageFavicon` stays exported for `render-sites.ts`: confirmed at `render-sites.ts:442,471`; only the `photo-gate.ts` import drops.

## Overlap

`photo-anatomy-crop` edits the photo-relevance rule sentence inside the same `photo-gate.md`; this leaf's edits avoid that sentence entirely. File overlap only, no dependency.

## Doc checklist

- `.claude/skills/dev-render-satellite/subroutines/phases/photo-gate.md` — updated (D5).
- `.claude/skills/dev-render-satellite/kit/quickref.md` — updated (D6).
- No human-facing doc outside the two files above is affected; `dev-render-satellite/SKILL.md` names only the phase reference and stays accurate.

## Standing design interpretation

Both fixes are removals: each takes one red-first reproduction in the existing `photo-gate.test.ts` and deletes the tests whose expectations the removal makes false, with reasons recorded inline. No new file, no recording, no live run, no paid calls. The doc-content criterion is read, not scripted — its proof is the scans the brief names plus the reviewing seat's read, matching the brief's own proof assignment.

## Implementation notes

- 2026-11-28: Correct `dev-render-satellite/SKILL.md`'s Site Design Package instructions to reflect the brief's stdout-only request and design decision 2c removing gate prepare for saved packages. Review A F1 identified the stale contract.

- 2026-11-28: `test:photo-relevance-rule` (`check-photo-relevance-rule.ts`) treats the entire `## Placement agent instructions` bullet list in `photo-gate.md` as one paragraph and fails on any semver in it other than the rule version — not only the rule sentence. Doc edits inside that list must carry no version literal (D5 refined: write "Package-era sites" without the floor number). Discovered by a red `verify cheap` run (`check-cheap-1795896803238-2275645.log`), fixed in the amended product commit.

## Plan-time test commit

Committed on the leaf branch before product code: `.claude/skills/dev-render-satellite/test/photo-gate.test.ts` with the criterion-1 rewrite, the criterion-2 rewind test, the ask-shape flip and the package-leg deletion, carrying `Test-Change` trailers.

## Repair round 1 (review-B F1)

D2's assumption that a package always implies a package-era pin was wrong: the design workflow saves a package before the build lands the pending renderer upgrade, so a scoped repair gate meets a package-carrying site pinned below the floor. With the package branch removed, that state fell into the pooled lane and wrote preview, tokens and the frozen favicon path for a designed site. Repair: the pooled lane is skipped by package presence first (`hasSitePackage(plan.siteRoot) continue`), ahead of the pin check; the pin check now classifies only genuinely pooled sites. Pinned-package sites get no favicon verify or commit either — the whole lane is skipped, matching the package-era path. Reproduction test red-first (`check fix-repro-red: 1`, preview written on the broken head), green after the fix (`check fix-repro-green: 0`), full suite 30/30 (`check fix-suite: 0`), verify green on head 570a500dac. Docs updated: `photo-gate.md`, `quickref.md`, `SKILL.md` now state that a site carrying a package never prepares in the gate whatever its pin. Known boundary: the `ensureNetworkAssignments` pre-pass still allocates for sub-floor package-carrying sites (unchanged pre-leaf behavior, outside criterion 2's named outputs).
