# Implementation report: capture-inputs-stamped

- Mode: serial-solo (plan.md: every unit shares the one criterion test). No workers, no sub-briefs.
- Base: `23039a69584787a52d925862e2ceed65d43e845b`. Refresh at pass start: `origin/main` = base, branch already up to date, no move.
- Head: `b59ef1e707180617e20685e2a3675d76d2e5f65c` (`f382e2903` plus two empty Test-Change commits). The verify receipt is on `f382e2903`, whose tree equals the head tree.
- Commits: `cbca4842f` (test + D1 exports), `264d8d2b1` (empty, Test-Change citation for `capture-website.ts`), `f382e2903` (product), then two empty commits carrying the Test-Change citations the phase guard asked for (changed and added fixture files).
- Grants: none. No paid or live run, so no count lines.

## Changed files

Root `F` = `.claude/hooks/tests/fixtures/client-voice-spine`.

- `F/website/inputs/ia/ia.md`: flat `## Page Inventory` replaced by a `## Page Hierarchy` tree. Sports Injury sits under Services, `/contact/` is `SECONDARY | SECONDARY`, and the Template Summary follows (D4).
- `F/website/inputs/page-plan.yaml`: same six routes, `offices[]` moved to `/locations/summit/`, stamped by `toYaml(stampPlan(ia, plan, []))` (D6).
- `F/website/inputs/rewrite/ia/ia.md`: tree with all five routes under Home (D5).
- `F/website/inputs/rewrite/page-plan.yaml` (new): six routes, stamped the same way (D6).
- `F/website/inputs/rewrite/meta-mapping.md`: Quick Reference Table with an H1 column. Pelvic-floor and post-surgical-rehab get invented H1s (D7).
- `F/website/inputs/rewrite/wireframes/` (new): home, location and secondary-contact stems plus `overrides.yaml` copied from the shared set (D8). The service stem lists three routes, and its stem-level `service-intro` cites `services/categories.md` (D2). Three page briefs each cite their own `services/<slug>.md` (D3).
- `F/scripts/capture-website.ts`: `PREP_HANDOFF_CASES` export, `REWRITE_ROUTES` exported, `prepHandoff` typed by the list (D1). `wireframes_path` and `page_plan_path` now come from `iaRoot` (D9).
- `.claude/hooks/tests/recording-driver-inputs.test.ts`: the criterion test (planned, committed at `cbca4842f`).
- `.claude/hooks/tests/map-unit-types.test.ts`: the editorial-names case reads the committed tree directly, expectations unchanged (D10). Commit `f382e2903` carries the Test-Change trailer.
- `F/website/README.md`: the `inputs/` and `inputs/rewrite/` bullets name the tree IA, the stamped plans, the H1 meta-mapping and the rewrite wireframes (D11).

No recording, skill text or `.claude/skills/` file changed.

## Criterion proofs

Command: `akrogon run-check --name crit-1-5 -- bun test --isolate ./.claude/hooks/tests/recording-driver-inputs.test.ts`. One test proves C1–C5.

| Criterion | Commit | Result | Evidence |
|---|---|---|---|
| C1 prep steps exit 0 for every case, create and rewrite mode | red at `cbca4842f` on base inputs, green at `f382e2903` content | red: `check c1-red-base: 1 implementation/check-c1-red-base-1795174228284-3842031.log` (`PAGE_PLAN_UNSTAMPED`, all six cases). Green: `check crit-1-5: 0 implementation/check-crit-1-5-1795174363750-4151402.log` | 6 pass, 0 fail |
| C2 rewrite mapped pages = manifest spec_path set | same | same green log | break red at planning: k3 |
| C3 no-op re-stamp | same | same green log | break red: k4 |
| C4 happy specs reproduced, Step 5c byte-identical | same | same green log | breaks red: k5 (has_child_pages), k6 (bytes) |
| C5 own service record per rewrite service page | same | same green log | break red: k1 |

The green run ran on the working tree whose content was committed unchanged as `f382e2903` (run 4151402 came before the commit, and the commit added no edits after it). `akrogon verify` below reruns the configured checks on the committed head.

The planning-time break logs (k1–k7) are listed in `plan.md`.

## Other commands

- `akrogon run-check --name neighbors -- bun test --isolate ./.claude/hooks/tests/{map-unit-types,client-voice-spine,website-rewrite,page-identity,capture-ecommerce,capture-failure-layouts,website-writer-voice}.test.ts`: `check neighbors: 0 implementation/check-neighbors-1795174378544-4151984.log`, 304 pass, 0 fail.
- `bun run hooks:typecheck`: 0 errors.

## akrogon verify (checks.cheap)

- `akrogon verify` on `f382e2903`: red, run twice (about 19 s each), same failure both times. `verify cheap: 1 implementation/check-cheap-1795174440583-4190399.log`. Only `test:satellite-fixture-network` exits 1: `STEP_FAIL chain-per-site-design-check: … RENDERER_RUNTIME_UNTESTED: renderer 1.18.1 has no expectations on Bun 1.4.5 (tested: 1.4.4)`. Every other script passes.
- `akrogon verify --known-red` (about 19 s): base `23039a695` red with the same failure (`implementation/check-cheap-1795174475354-16769.log`). Result: `verify known-red f382e2903…: pass`.
- Judgment: agree. The red is a script with no test title. Both logs show the same single failure, and the command ended on its own verdict (not killed, timed out or crashed). The head shows no failure the base lacks. The diff touches only website capture fixtures, their driver and two hooks tests, never the satellite renderer or its `runtimes.json`.
- Base red filing: already covered by open report https://github.com/Tamdoma/tamdoma-framework/issues/768 (same mechanism: `renderers/1.18.1/runtimes.json` lists only Bun 1.4.4). Lookups: my reports since 2026-11-18 (limit 40) and keyword "RENDERER_RUNTIME_UNTESTED" (limit 10). Nothing new posted.

## Notes for consumers

- `capture-local.ts` `localPrepHandoff` and `sabPrepHandoff` start from `prepHandoff('rewrite')`. They now read `page_plan_path` = `/.temp/website-inputs/rewrite/page-plan.yaml` (was the shared plan). They already override `wireframes_path`. Their inputs stay on the old wireframe layout (design: not this leaf).

## Known limitations and unverified criteria

- No criterion is unverified.
- Only the scripted prep steps and the stamper are proven. Prep's model steps first run under repeats-move-to-verify's grant.
- The rewrite recording stays stale until repeats-move-to-verify re-records it.
- Ecommerce and local/SAB capture inputs keep the stranded path, so the lesson line at `learnings/LESSONS.md:277` stays.

## 2026-11-20 check.fix (after red merge ending)

- Prior reviewed base/head: `23039a695` / `b59ef1e70`. Handed-off (rejected merge) base/head: `23039a695` / `f729db0d8a0a2957fbcc625d5b2a9556435d4073` (B's F1 repair `6120386aa`, `f729db0d8`).
- Refresh: `git fetch origin`, `origin/main` = `23039a695`. The branch did not move. Host `bun --version` = 1.4.5.
- Recorded command (merge attempt `85cd21ff-66fa-4c79-baf3-33f95785b2c9`): `bun run framework:verify`, exit 1. Failing output: `test:satellite-fixture-network … RENDERER_RUNTIME_UNTESTED: renderer 1.18.1 has no expectations on Bun 1.4.5 (tested: 1.4.4)`. Merge known-red failed because the cached green base merge receipt `c1275897-…` ran on Bun 1.4.4.
- Reproducing command (narrowest): `bun run test:satellite-fixture-network`.
  - Rejected head `f729db0d8`: red. `check fix-repro: 1 implementation/check-fix-repro-1795175211816-671886.log`.
  - Retry, same head: red. `check fix-repro-retry: 1 implementation/check-fix-repro-retry-1795175219268-690067.log`.
  - Base `23039a695` (throwaway detached worktree, since removed): red with the same failure. `check fix-repro-base: 1 implementation/check-fix-repro-base-1795175243808-736956.log`.
- Judgment: no cause in the leaf's diff. The failure is the host Bun 1.4.5 against `.claude/skills/dev-render-satellite/renderers/1.18.1/runtimes.json`, which lists only 1.4.4. The leaf touches nothing on that path. Already filed as open https://github.com/Tamdoma/tamdoma-framework/issues/768, so no new report.
- No repair is possible inside the leaf. Changing the renderer runtime list or its expectations is a `.claude/skills/` change, which the design excludes. Only a green rerun of the reproducing command returns the leaf to review, so the pass stops.
- Done-criteria on `f729db0d8`: green per B's repair evidence (`check repair-b-f1-green: 0 implementation/check-repair-b-f1-green-1795174896037-413280.log`, 6 pass). Neighbors: `check repair-b-neighbors: 0 …-1795174911897-413295.log`, 304 pass. This pass changed no code, so nothing is rerun.

### Operator blocker

- Input: host runtime (Bun) for the merge check `bun run framework:verify` / `test:satellite-fixture-network`.
- Attempted operation: rerun the reproducing command on the rejected head and on base.
- Identity: seat A on this host, no credential.
- Error: `RENDERER_RUNTIME_UNTESTED: renderer 1.18.1 has no expectations on Bun 1.4.5 (tested: 1.4.4)` on head and base.
- Owner: operator (host toolchain) / #768.
- Operator action, any one of:
  1. Run the merge on a Bun 1.4.4 host.
  2. Land the #768 fix (renderer runtime expectations for 1.4.5) on main, then re-dispatch this leaf.
  3. Invalidate the stale Bun-1.4.4 base merge receipt `c1275897-1b2f-47d6-8a21-6260cff7877c` so `akrogon verify --attempt <id> --known-red` reruns base on 1.4.5.
- Next action: re-dispatch merge-issue after the chosen action.
