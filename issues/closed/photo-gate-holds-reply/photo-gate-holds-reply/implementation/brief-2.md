# Sub-brief 2: consumer floors in render-sites and design-prep plus fixture sweep verification (unit U2)

## 1. Goal

Implement plan decisions D6 and D7 of the photo-gate-holds-reply leaf: the two consumer floors that stop design and build work for a target at or above `PHOTO_MIN_VERSION` with no `06-images/photos.json`, each naming the site and the route to answer the gate. Then verify the fixture sweep: the suites the leaf's new seeding collateral touches must stay green.

Worker worktree: `/home/ivan/.akrogon/worktrees/framework/photo-gate-holds-reply-u2` (already created, detached HEAD). Base commit: `17dc0def67`. This unit's prerequisite — U1's `PHOTO_MIN_VERSION` export in `.claude/skills/dev-render-satellite/scripts/photos-file.ts` — has already landed; import it from `./photos-file` in render-sites.ts and from `../../dev-render-satellite/scripts/photos-file` in design-prep.ts.

## 2. Acceptance criteria

1. `render-sites.ts` floor: inside `renderSites`, in the before-write pre-pass immediately after `const versionBySiteId = await resolveTargetVersions(...)` resolves (~line 649) and before the favicon plan, loop targets in order; for any target where `!versionLt(version, PHOTO_MIN_VERSION)` and `<siteArtifactRoot>/06-images/photos.json` does not exist, throw `new RenderNetworkHalt("PHOTOS_FILE_MISSING", siteId, "site " + siteId + " resolved renderer " + version + " but has no 06-images/photos.json; answer the network-photo-gate phase (dev-render-satellite photo-gate route) first")`. The floor runs in BOTH audited and `dev_source` mode, exactly like the site-package pre-pass below it — so it is outside the `if (!devSource)` guard. Like the sibling pre-passes, when a throw escapes and `!devSource`, `await recordPrepassFailure(networkId, error, targets, options.frozen_time_iso)` before rethrow — copy the exact try/catch shape of the site-package pre-pass at ~lines 714-746. Missing file only: a schema-invalid file is `loadPhotosFile`'s existing job inside the render, never this floor's. Targets below `PHOTO_MIN_VERSION` are exempt.
2. `design-prep.ts` floor: after `loadNetwork()` resolves (the destructuring at ~line 446) and before ANY write — concretely before the `mkdirSync(networkRel/handoffsDir/specsDir)` lines at ~449-451, so also before the `emitPlanOnly` path — loop the affected sites (the same `siteIds` the script resolved: config sites under `--root`, `affectedSites(ledger, config)` in production). For each, resolve the renderer with `resolveRendererVersion({ siteRoot, siteId, upgrade })` where siteRoot is `join(artifactRoot, siteId)` and `upgrade` is the parsed `00-network/renderer-upgrade.json` ONLY when that file already exists at this point (it is rewritten later in the run; when absent pass no upgrade). When `!versionLt(version, PHOTO_MIN_VERSION)` and `<siteRoot>/06-images/photos.json` is absent, write to stderr `PHOTOS_FILE_MISSING: site <id> resolved renderer <v> but has no 06-images/photos.json; answer the network-photo-gate phase (dev-render-satellite photo-gate route) before running design-prep` and `process.exit(1)` — matching the script's existing stderr+exit refusal shape (see the `RENDERER_UPGRADE_INVALID` refusals at ~line 990). Import `versionLt` and `resolveRendererVersion` — both are already imported or re-exported in this file's existing import of render-sites (~line 53); check what is already there and reuse. `PHOTO_MIN_VERSION` imports from `../../dev-render-satellite/scripts/photos-file`.
3. The planned floor tests pass: the two `photo floor` cases in `run-render-sites.test.ts` and the two `PHOTO_MIN_VERSION` cases in `design-prep.test.ts` (commands in § 7).
4. Sweep verification: run the collateral suites in § 7 and report each result. A suite red ONLY because its fixture builds a network without photos.json (the floor halts a render or prep the leaf's seeding should have covered) is a mismatch returned to A — you do not edit fixtures or tests. A suite red for any other reason is also a mismatch with the output pasted.
5. `bun x tsc --noEmit -p tsconfig.skills.json` clean for the files you touch.

## 3. Read-first list

- `.claude/skills/dev-render-satellite/scripts/render-sites.ts` — `versionLt` at ~line 108, `resolveTargetVersions` at ~line 210, `versionBySiteId` resolution at ~line 649, the pre-pass block ~lines 655-760 (favicon plan, homepage-design pre-pass, site-package pre-pass with its `recordPrepassFailure` shape, liveness), `recordPrepassFailure` at ~line 533.
- `.claude/skills/design-satellite-homepage/scripts/design-prep.ts` — `loadNetwork` and the destructuring at ~line 446, the mkdir/write ordering at ~449-451, `emitPlanOnly` at ~465, the existing stderr+exit refusals ~lines 985-1000, the existing render-sites import at ~line 53.
- `.claude/skills/dev-render-satellite/scripts/photos-file.ts` — the `PHOTO_MIN_VERSION` export U1 added.
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts` — `RenderNetworkHalt` constructor shape `(code, siteId, message)`.
- The planned tests (do not edit): the two `photo floor` cases at the end of `.claude/skills/dev-render-satellite/test/run-render-sites.test.ts` and the `design-prep photo floor` describe block at the end of `.claude/skills/design-satellite-homepage/test/design-prep.test.ts` — read them; they are the precise contract.
- `ponytail.md` at `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned paths (yours alone):
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts` (floor)
- `.claude/skills/design-satellite-homepage/scripts/design-prep.ts` (floor)

Prerequisite landed: U1 (`PHOTO_MIN_VERSION` export). No shared test resource. Interfaces are in § 2 verbatim. Note: in design-prep, a site pinned below 1.2.0 whose package first becomes upgrade-eligible THIS run cannot be seen by the pre-write floor (the upgrade list is computed after emission); the plan accepts this — the two test cases pin the contract and both pass with resolution from record state.

## 5. Do-not, reasons and exceptions

- Do not edit any test file or fixture file — a planned test red or a fixture needing the photos.json seed is a mismatch returned to A with evidence, never a fix in your worktree. Reason: tests are locked after planning; exception: none in your power.
- Do not change `loadPhotosFile`, the lenient readers (site-dist.ts, satellite-review-records.ts, network-text, verify-rendered-review.ts), the hook or the blueprint. Exception: none.
- Do not widen the floors: a schema-invalid file is not your concern, read-only peers (sites outside the affected/target set) are never checked, and deployed snapshot reads stay lenient.
- Do not run `git stash` in any form — every worktree shares one stash. To set work aside: commit as WIP and before returning `git reset --soft <creation commit>` and make one final commit.
- Do not run any command that waits on a human, no poll or sleep loops; run slow commands once in the foreground with a generous timeout. A harness denial of a command is a formulation problem: re-express it simpler inside the same identity; if no formulation answers, return a mismatch with the denial text verbatim. Never name an env file path on a command line. Reason: no human answers a seat's command; there is no exception.
- Restated: return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.

## 6. Ordered steps

1. Read the planned test cases first — they are the contract.
2. Implement the render-sites floor (§ 2.1). Run the render-sites floor cases.
3. Implement the design-prep floor (§ 2.2). Run the design-prep floor cases.
4. Run the sweep suites one at a time (§ 7). For each red, judge: caused by missing fixture photos.json seeding or something else — either way a mismatch report with the output, do not fix.
5. tsc check.
6. Commit the floor implementation as ONE commit with message `feat(photo-gate-holds-reply): photos.json consumer floors in render-sites and design-prep` — the commit must contain ONLY the two script files; sweep results go in your report, not the commit.

Advisory size: 2 files, under 40 turns (the sweep dominates).

## 7. Commands

Each through `akrogon run-check --name <label> -- <cmd>`, citing the printed `check <label>: <exit> <path>` line:

Floor proofs:
- `akrogon run-check --name u2-render-floor -- bun test --isolate --timeout=300000 -t "photo floor" ./.claude/skills/dev-render-satellite/test/run-render-sites.test.ts` — expect both pass (first run builds the fixture seed, minutes).
- `akrogon run-check --name u2-prep-floor -- bun test --isolate -t "PHOTO_MIN_VERSION" ./.claude/skills/design-satellite-homepage/test/design-prep.test.ts` — expect both pass.
- `akrogon run-check --name u2-prep-full -- bun test --isolate ./.claude/skills/design-satellite-homepage/test/design-prep.test.ts` — full design-prep suite, expect green.

Sweep verification (each expect green; a red is a mismatch report, not a fix):
- `akrogon run-check --name u2-sweep-newpooled -- bun test --isolate ./.claude/skills/dev-render-satellite/test/new-pooled-refusal.test.ts`
- `akrogon run-check --name u2-sweep-dilutor -- bun test --isolate ./.claude/skills/dev-render-satellite/test/dilutor-liveness-prepass.test.ts`
- `akrogon run-check --name u2-sweep-jsonld -- bun test --isolate --timeout=300000 ./.claude/skills/dev-render-satellite/test/jsonld-slot-fill.test.ts`
- `akrogon run-check --name u2-tsc -- bun x tsc --noEmit -p tsconfig.skills.json`

Do NOT run `photo-gate.test.ts`, `operator-photos-e2e.test.ts` or the full `run-render-sites.test.ts` — A owns those heavy runs.

If a run-check prints `waiting for <repo>/<leaf> land`, that is a queue wait, not a failure: let the command sit and finish.

## 8. Done-when, evidence and report

Done when: floor cases pass, design-prep full suite green, sweep results reported (green or mismatch-with-evidence), tsc clean, one commit on the worktree HEAD containing only the two scripts. Report the commit ID, pasted `check <label>: <exit> <path>` lines, per-suite sweep verdicts, and fill in:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
