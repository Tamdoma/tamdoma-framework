# Territory map, slot C: release-hygiene (#447, #460, #461)

Slot C, blind. Read INTAKE.md plus the named live surfaces. No repo file changed. All runs in scratch copies under /tmp (`rh-scratch-8Wxhg8`, `rh-scratch2-gwfVTS`, `rh-fw-J4oZuN`, `rh-census-mA6QtX`), 2026-10-28, against main `867f672f9`.

Evidence tags used below: `[measured]` = I ran it in scratch today. `[code]` = read at HEAD. `[git]` = commit history. `[intake]` = A's F1 to F4 or the issue text, not re-proven by me.

One system shape covers all three issues. The framework has strong sensors inside leaf work (akrogon checks) and inside consumers (hooks:verify, updater local-edit stop), but a missing sensor at each boundary where these defects escaped: test file to verify closure, framework history to snapshot consumer, `main` tree to release tree. Each fix below is cheapest at that boundary.

## #447: site-design.test.ts is red and nothing runs it

### Mechanism

1. The file has 2 red tests out of 17, and no package.json script reaches it, so `framework:verify` and `hooks:verify` never run it. `[measured]` `bun test --isolate` in a clean archive of HEAD: 15 pass, 2 fail, 0.43s. `[intake F1]` matches.
2. Red 1, "the contact rule ... action allowed" (site-design.test.ts line 267): the last case builds a form with `action="/sent"` and expects `[]`. The product rejects any action: `checkContactForm` in site-design.ts line 482 pushes `SITE_PACKAGE_CONTACT_FORM ... form must have no action attribute`. `[code]` The rejection came in `773deea1a` 2026-10-26 "fix(renderer): reject contact form action attributes". `[git]` The written contract agrees with the product, not the test: `SITE_PACKAGE_RULES` (site-design.ts line 155) says "exactly one form with name/email/message fields and no action attribute". `[code]` A sibling test also asserts the new contract: `check-site-design.test.ts` "a contact form with an action fails the shared save check". `[code]` So the test case is stale, the product is right. Fix shape: rename the case, assert `SITE_PACKAGE_CONTACT_FORM` for `action="/sent"`. The positive side is already covered in the same file: "a valid package validates clean" uses a contact template with no action and expects `[]`. `[code]`
3. Red 2, "check-site-design CLI > a valid site exits 0" (line 333): the test builds a synthetic site (`writeSite`: sitemap plus package only) and runs the real CLI. Since `8027c954b` 2026-10-26 the CLI also renders every sitemap page through `checkPackagePagesRender`, which loads full site inputs. `[git][code]` `[measured]` The CLI output today is a crash, `SiteRenderHalt: required input missing: .../01-persona/persona.json` from `loadSiteInputs`, exit 1. The synthetic fixture can never pass the current CLI. The sibling file was already upgraded to stage a full seeded site and passes 10/10 in 0.74s. `[measured]`
4. Why nothing caught either red: the existing guard in verify-aliases.test.ts ("framework:verify closure preserves fast steps, base verify files and base verify names") only compares coverage against the base tree (`AKROGON_BASE ?? HEAD`). A file that was never covered at base is invisible. `[code][intake F2]` site-design.test.ts was created red-first for a leaf on 2026-10-26 (`dc6a73603`) and, per my script census, was never wired to any script. `[git][measured]`
5. Size of the class, so the door can scope it: approximately 750 tracked test files sit outside `issues/` (.claude 727, integrations 23). About 601 are reached by the `framework:verify` closure's `bun test` expansion, about 149 are not, and about 107 are named in no script at all. `[measured]` Python re-implementation of verify-aliases' expansion logic, scratch `rh-census-mA6QtX/census.py`, so treat counts as approximate. The uncovered set mixes genuinely orphaned tests (site-design, check-site-design, many `_shared/libraries` and `.claude/workflow/scripts` tests, `collect-all.test.ts` files), tests reached only by scripts outside verify (test:emdash-launch and 19 other test scripts), Playwright `.spec` files driven by node runners, live tests, and fixture specs that are inputs, not tests to run. `[measured][code]`

### System view

Input: leaf work writes a red-first test and runs it once through the leaf's own check command. Loop that should keep it true: `framework:verify` on later leaves. Missing sensor: nothing asserts "a new test file entered the verify closure". Two product changes on 2026-10-26 (contact rejection, CLI render stage) broke the file the same day it was created, and it stayed red because no run ever includes it. Cost already paid: the contact-form-fact leaf burned check cycles proving the red predated it. `[intake]`

### Forks

447-O1: Fix the 2 cases and wire the file in. Nothing more.
447-O2: O1 plus a new-file ratchet in verify-aliases.test.ts: fail when a test file exists in the worktree, did not exist at base, is reached by no `framework:verify` step, and is not in the existing `allowedOrphans` set (precedent: real-cloudflare smoke test, verify-aliases line 356). `[code]`
447-O3: Triage all ~149 uncovered files now (wire, delete, or exempt each).

Pick: 447-O2. O1 fixes the instance and leaves the hole that created it. O3 is the correct long-term state but unbounded here: running ~107 never-run files will surface an unknown number of reds like this one, each needing its own judgment, which breaks this chart's size. O2 stops class growth at the leaf gate with no legacy triage. It reuses machinery already in the file: `coreCoverage`, `baseTree` (full `git ls-tree` at base), `worktreeTree`, `listTestFiles`, and pure helpers like `findOrphaned` already have unit fixtures beside them (line 515), so the ratchet is one pure helper, one unit case, one assertion in the existing closure test. `[code]`

Sub-fork, red 2 fix shape:
447-O2a: Upgrade `writeSite` to stage the full seeded site (copy the sibling `check-site-design.test.ts` approach) so the synthetic case exits 0.
447-O2b: Delete the "a valid site exits 0" case from site-design.test.ts, naming the cover: sibling "the committed packages pass the save check silently" (exit 0 through the same CLI) plus "a footer chrome carrying the client link passes the save check". Standing design allows duplicate deletion with named cover. The file keeps its negative CLI cases (violating package exits 1, safety refusals) on synthetic packages. `[code]`

Pick: 447-O2b, provided the leaf wires the sibling file into the same new script. Deleting beats adding. The committed packages are a more real positive input than the synthetic one. If the door wants a synthetic-package positive kept, O2a costs one shared seed-path coupling that the sibling already pays.

Wiring shape (not a fork, detail for the planner): new script `test:site-design` running both site-design.test.ts and check-site-design.test.ts, added once to `framework:verify:cheap`. Precedent: sibling library tests each get one script (`test:landing-census`, `test:file-route`). `[code]` Cost is about 1.2s of test time inside a parallel lane. `[measured]` Consumers do not run `framework:verify:cheap`; they run `hooks:verify`, so this adds no consumer cost. `[code]`

What the picks could break later:
- Wiring one file into two scripts trips verify-aliases' double-run conflict tests. Removed by putting each file in exactly one script. `[code]`
- The ratchet false-flags future deliberate non-verify test files (new Playwright spec, live test, fixture spec). That is the intended friction: each needs one `allowedOrphans` line with a reason, reviewed in that leaf. The ratchet is vacuous where `AKROGON_BASE` is unset (base = HEAD), so consumers and plain main runs see no change. It only bites in leaf worktrees, same as the existing orphan guard. `[code]`
- The ratchet does not catch test files added by direct-to-main commits that skip leaf gates. Same limit as the existing guard. Accepted.
- Deleting red 2 (O2b) loses "synthetic valid package through CLI" as a distinct input. Named cover runs committed packages through the same CLI code path, so the lost bug class is near zero.

### Pitfalls

- 447-P1: The CLI crashes with a stack trace, not a `SITE_PACKAGE_*` line, when site inputs are missing. `[measured]` Real callers pass full site roots, so this is adjacent to #447, not part of it. Seed it separately if wanted; do not grow this leaf.
- 447-P2: `hasRule` in the test matches rule plus detail needles. The renamed contact case should assert the rule on the action detail, then be proven by a deliberate break (remove the `hasAttribute('action')` push in scratch, case goes red). Cheap and sufficient.
- 447-P3: New script key in package.json propagates to consumers through the shared-root key merge on update. Harmless: the script names files consumers also receive. `[code]`

## #460: gate-receipts provenance pin requires framework git history

### Mechanism

1. `check-gate-run-receipts.ts` (the product) is history-free: it compares `receipt.epilogue_sha256` to the hash of the `#### Repairs epilogue` section in the current worktree `test-verify/SKILL.md`, or accepts a declared drift sidecar beside the receipt. `[code]` Test 2 in the file proves replay in a gitless temp repo and rejects a patched hash. `[code]`
2. Test 3 (line 90, "receipt epilogue_sha256 matches the epilogue recorded at source_revision") runs `git show <source_revision>:.claude/skills/test-verify/SKILL.md` in `repoRoot` and requires exit 0. `[code]` Snapshot consumers hold framework files as local commits, not framework history, so the object `efe5dad5e` (receipt `source_revision`, recorded 2026-10-08) is absent and `git show` exits 128. `[intake]` `[measured]` I reproduced #460 exactly: HEAD archive in scratch, `git init`, one snapshot commit, run the test file: 2 pass, test 3 fails with the reporter's exact stderr.
3. Why the pin exists, and it is not decoration: on 2026-10-27 a leaf edited the epilogue and "fixed" replay by hand-editing `receipt.epilogue_sha256` to the new hash (`3ab005ff2`, hash `d1c34cc...` to `958d5c5...`). Review B-F1 caught it because a recording must keep the bytes the recorded run consumed. Repair `64d70cff0` restored `d1c34cc...` and added the drift sidecar. Test 3 was added in `4bd80c00` as the pin against that exact move. `[git]`
4. What test 3 uniquely proves: `[measured]` In a framework-history scratch clone I re-applied the B-F1 hand-patch (receipt hash set to the current epilogue hash `958d5c5...`). Tests 1 and 2 still pass (the checker compares against the current file, so a patched hash looks clean). Only test 3 fails. It also does not pin `source_revision` itself: a two-field patch (hash plus revision) would pass. So the pin stops the one-field patch that actually happened, nothing more. Its value is real but narrow.
5. Scope of the hazard today: test 3 is the only place in `.claude/hooks/tests` that requires a non-HEAD git object. `[code]` Search measured: the other `source_revision` consumer, check-shape-inline-trace.test.ts, expects the object to be absent in its mini-checkout. verify-aliases reads `AKROGON_BASE ?? HEAD`. So this is a one-test fix, not a class sweep.

### System view

Inputs: one recorded run (receipt plus transcript), one anti-tamper pin written after a real internal abuse. The pin was written against a framework-repo assumption (full history present). It then crossed the release boundary into snapshot consumers, whose defining property is "no framework history". The sibling test in the same file already encoded that property for the checker; the pin reintroduced the dependency at the test layer. Missing output sensor: nothing runs even one consumer-shaped `hooks:verify` file before release. The release workflow only checks `bun.lock` freshness and builds the tree. `[code]` The existing replay-consumer harness is a manual tool against a real consumer, not an automatic pre-release check. `[code]`

### Forks

460-O1: Skip test 3 when the object is absent. Probe with `git cat-file -e <source_revision>^{commit}` in `repoRoot`, the same probe test 2 already uses under its gitless env. `[code]`
460-O2: Split test 3 into its own file, exclude it from `hooks:selftest` via `--path-ignore-patterns` (precedent: backlink-audit-spine), and run it from a framework-only script in `framework:verify:cheap`.
460-O3: Ship the epilogue text (or the SKILL.md at `source_revision`) as a fixture beside the receipt and hash that instead of `git show`. Removes the git dependency everywhere.
460-O4: Delete test 3 and rely on review plus the checker.

Pick: 460-O1. `[measured]` I prototyped it in scratch (early return on failed probe, 2 lines): consumer snapshot sim goes 3 pass with the pin skipped, framework sim goes 3 pass with the pin active (expect count 10 vs 8), and the B-F1 hand-patch still turns only the pin red in the framework sim. Reasoning: consumers cannot hand-patch the upstream fixture; the only place the guarded regression can be committed is the framework repo, where the object is present and the pin stays live. Consumer repos exist to replay the recording, and tests 1 and 2 already prove replay there. This matches the standing design's recorded-output rule (proves at source, replays in consumer) and its "keep every test that guards a real past regression" line: the guard stays where the regression can recur.

Against the others: 460-O2 keeps the pin mandatory but adds a file, an ignore pattern, a script, and lane wiring, and a consumer running `framework:verify` would fail again; more parts for the same coverage. 460-O3 changes the recorder (`run-gate-receipts-live.ts` must write the fixture text on re-record) to reach roughly the same tamper resistance, since the current pin already fails against a two-field patch. 460-O4 deletes a proven regression guard with no named cover, which standing design forbids.

Planner detail: prefer a visible skip over a silent early return, so run output shows the pin did not execute. An early return counts as a pass and hides that. Either satisfies the issue; visibility is the better sensor.

What 460-O1 could break later:
- A shallow framework clone would silently lose the pin. Today no gate runs shallow: the release workflow uses `fetch-depth: 0`, and akrogon gates run in local worktrees sharing the object store. `[code]` Risk accepted and named.
- Some consumers do hold the object (release commits carry the main commit as second parent, so a deep fetch of `tamdomasource/release` brings framework history). `[code]` There the pin runs and passes on the honest fixture. Presence-keyed skipping adapts both ways; no consumer action needed.

### Pitfalls

- 460-P1: On this machine, `node_modules` is stale: package `yaml` is in package.json and the lockfile but absent on disk, so the checker fails `repair-emit-failed` and test 1 looks red for an unrelated reason. `[measured]` Leaf proof runs need `bun install` first, or the implementer will chase a ghost. With `yaml` present, the checker prints `{"pass":true}` at HEAD. `[measured]`
- 460-P2: Proof shape matters. Green in the framework repo alone proves nothing for this issue. The leaf's proof must include a consumer-shaped run (scratch snapshot repo with no framework objects) plus the framework-side deliberate break in scratch. Both are seconds and need no new machinery.
- 460-P3: Do not "fix" by re-recording the receipt. A fresh recording would set a newer `source_revision` that consumers also lack. Re-recording is a model run with its own cost rules and is not needed: the recording is honest, the test's reach is the defect.

## #461: stray session file ships in every release

### Mechanism

1. Two junk files are tracked on `main` at HEAD: `773ba851-3d2f-4491-861b-1432f9e5c45a/scratchpad/probe-dr/proj/probe-fork-done.txt` (content `FORK-DONE`) and `.claude/skills/admin-emdash-fleet/scripts/__pycache__/export-tool.cpython-314.pyc` (bytecode for the real `export-tool.py`, which runner scripts invoke as source). `[measured]` `git ls-files` shows exactly one UUID-shaped root dir and exactly one `.pyc` in the whole tree. Nothing reads the scratchpad path; the UUID string only appears inside recorded transcript fixtures as a session id. `[measured]`
2. Both entered in `ec649c713` "add issues" 2026-10-18 (5,098 files). `[git][intake F3]` Measured across all 45 "add issues" commits since 2026-10-01: only `ec649c713` carried files outside `issues/` and `learnings/` that were junk (3 others carried one deliberate framework file each). So broad-add is the input path, but this is a one-time slip, not a steady leak. `[measured]`
3. Release construction ships them by default: `release-build.ts` builds the release tree as `main` minus `RELEASE_DROPS = ["issues", ".github/workflows/release-branch.yml"]`. `[code]` The publish workflow runs it on every push to main with no other tree check. `[code]` `.gitignore` ignores neither `__pycache__/` nor root scratchpads. `[code][intake F3]`
4. The consumer pain is the updater working as designed: an incoming-owned path that the consumer deleted is planned as write plus local-edit (`planUpdate`, run-factory-update.ts lines 397-401), so update stops exit 2; `--overwrite` re-adds the file. `[code][intake]` No updater change is warranted.
5. Healing is already proven for the identical shape: once a release no longer contains the path, a consumer who kept it gets a clean remove (lines 404-412), and a consumer who deleted it gets no local-edit (lines 405-406). `[code]` The release-strip fixtures' Criterion 3 ("installed-copy-removed, hand-deleted-copy") already tests exactly these two consumer states for a dropped path. `[code]` So deleting both files from `main` heals every consumer on their next update with zero updater work.

### System view

Input: human broad-add commits straight to main, bypassing leaf gates. Transform: release equals main minus two drops, with no sensor on the output tree. Consumer-side protector (local-edit stop) converts upstream dirt into a recurring loop: update stops, `--overwrite` restores the junk, consumer deletes again. The only boundary every junk file must cross is release publish, which is why a sensor there covers even direct-to-main commits that no leaf gate sees.

### Forks

461-O1: Delete both files only.
461-O2: Delete both, plus add `__pycache__/` to `.gitignore` (inside the framework block markers, so it also ships to consumers, who run the same `export-tool.py`).
461-O3: O2 plus a narrow refusal in `release-build.ts`: before `commit-tree`, list the release tree and refuse to publish if it contains a `__pycache__` segment, a `.pyc` file, or a UUID-shaped top-level dir. Stay dependency-free (the publish job installs no packages; use the existing `git` helper). `[code]`
461-O4: Full top-level allowlist in release-build (release may contain only named top-level entries, about 28 today). `[measured]`

Pick: 461-O3. O1 and O2 leave the actual escape open: `.gitignore` cannot express "no future session scratchpad at root", and the next broad-add ships silently again. O4 is strongest but adds standing friction (every deliberate new top-level dir must edit the list) out of proportion to one observed slip in 45 commits. O3 puts one cheap sensor on the single output boundary, keyed to the two observed junk classes, and fails the publish loudly instead of taxing every consumer. It extends an existing fixture file (`release-strip.fixtures.ts`, run under `test:factory-update` in `framework:verify:rest-b`) with one refusal case; deliberate break is adding a junk path to the fixture's framework base and watching the build refuse. `[code]`

What 461-O3 could break later:
- A future fixture that legitimately commits a `.pyc` as evidence bytes under `.claude` would block publish. Today the repo tracks exactly one `.pyc`, and it is the junk itself. `[measured]` Low and visible risk.
- Publish failure is late (junk already on main), but it stops the consumer-facing output, which is the harm in #461. Framework work on main is unaffected.

### Pitfalls

- 461-P1: `.gitignore` alone does not untrack. The leaf must `git rm` both paths; ignoring `__pycache__/` only prevents re-add.
- 461-P2: Put the `.gitignore` line inside the `>>>` / `<<<` markers or consumers never receive it. `[code]` Framework-local lines below the end marker do not ship.
- 461-P3: A consumer who edited (not deleted) the stray file gets one exit-2 stop on the healing update, then `--overwrite` removes it. `[code]` Acceptable; nobody has a legitimate edit to `FORK-DONE`.
- 461-P4: Do not add the paths to `RELEASE_DROPS` instead of deleting. That hides dirt on main and leaves the files tracked forever. Deleting at the source is the removal the operator's values point at, and healing behavior is identical.

## Proposed leaf split

Three leaves, no dependencies between them, any order, parallel-safe. Only L1 touches package.json (with 460-O1 chosen), so there is no shared-file contention.

- L1, site-design tests live (#447, picks 447-O2 + O2b): site-design.test.ts (rename contact case to assert rejection; delete "a valid site exits 0" naming the sibling cover), new `test:site-design` script wired once into `framework:verify:cheap` covering site-design.test.ts and check-site-design.test.ts, and the new-file ratchet in verify-aliases.test.ts with one unit fixture. Proof: new script green; deliberate break of the action push turns the renamed case red (scratch); verify-aliases file green including a fixture where a new uncovered test file is caught.
- L2, receipt pin consumer-safe (#460, pick 460-O1): gate-receipts-live-replay.test.ts only. Proof: consumer-shaped scratch run (snapshot repo, no framework objects) 3 pass with the pin visibly skipped; framework run pin active and green; B-F1 hand-patch in a history-bearing scratch turns only the pin red. Run `bun install` first (460-P1).
- L3, release tree junk (#461, pick 461-O3): `git rm` the UUID dir and the `.pyc`, `__pycache__/` inside the `.gitignore` framework block, narrow refusal in release-build.ts, one refusal case in release-strip.fixtures.ts. Proof: `git ls-files` shows both paths gone; `test:factory-update` green; deliberate junk in the fixture framework base makes the build refuse (scratch or fixture). Consumer healing needs no new proof: release-strip Criterion 3 already covers both consumer states.

If the door wants to shrink further, the ratchet in L1 and the release refusal in L3 are the two additions; dropping either still closes its GitHub issue but leaves the escape that created it. That trade is the door's call, priced above.

## Bottom line

All three are one-boundary fixes with no product-behavior change: correct one stale test expectation and delete one duplicate (#447), make one provenance pin presence-aware (#460), delete two tracked junk files (#461). The two optional sensors (new-file ratchet, release-tree refusal) are the smallest additions that stop each class at the boundary it escaped through. Three independent leaves, no ordering, total added verify cost about 1.2 seconds.
