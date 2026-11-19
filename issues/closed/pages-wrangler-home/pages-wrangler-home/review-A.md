# Review A: pages-wrangler-home

Base `a7062d76d`, reviewed head `c410deed4` (7 commits: test `e8b126b5f`, learnings `1e81bf89b`, U1 `a9b020ae8`, U2 `ba37e7259`, U3 `23e41cc93`, test correction `cc52791e7`, docs `c410deed4`). Verify receipt on this head: `verify leaf c410deed46ce3502e7dc03870cd0f3f0a411dbf2: green`.

## What was checked

Full diff read file by file against `brief.md` (7 What items, 6 done-criteria), `design.md` (taken 1a/2a/3a + both 2026-11-18 corrections, exclusions), `plan.md` D1–D9, and `implementation/report.md` proofs.

- D1/brief-1: tool manifest is exactly `{private, devDependencies.wrangler: "4.54.0"}`; tool `bun.lock` tracks and pins `wrangler@4.54.0`; root `package.json` drops only the wrangler line; root `bun.lock` drops wrangler's closure (incidental version bumps are `bun install --lockfile-only` output, not hand edits). `.claude/tools/` sits outside `skills/` — scanner can't reach it; `node_modules/` ignored, `bun.lock` tracked (check-ignore verified).
- D2/brief-2: `pagesWranglerRoot(root)` pure; `wranglerRoot()` = `TAMDOMA_WRANGLER_ROOT` as-is ?? `pagesWranglerRoot(repoRoot())`; `wranglerBin`/`resolveWrangler` signatures unchanged; workers lane untouched (diff confirms zero workers files).
- D3/brief-3: both halts name `bun install --frozen-lockfile --cwd ${root}` where `root = wranglerRoot()`; `failed`-probe branch keeps `redact(stderr)`; spawn comment updated.
- D4/brief-4: `seamFromState`, `prepareLiveWrangler`, `assertLiveWrangler`, `installLiveKillShim` (destination), `restoreLiveWrangler` all go through `pagesWranglerRoot(consumerRoot)`; `materialize` installs the tool folder with `consumer.env` before `installOfflineCloudflare(..., toolRoot)` and is exported with the `consumerOptions` pass-through; `applyConsumerEnv` deletes the override after the consumer-env merge. `satellite-replay-consumer.ts` untouched (exclusion). Replay never calls bare `wranglerRoot()` — an inherited override cannot redirect the seam.
- D5–D7/brief-5: fixture `binDir`s retargeted; env-unset case proves tool-folder resolution via `setRepoRootOverride` with root-`.bin` decoy reporting 9.9.9 (its marker proves both non-selection and non-spawn); real-install case runs the shipped manifest from `fixture.root`; replay `materialize` test hides the real binary, preserves decoy + sentinel byte-identically, round-trips prepare/assert.
- D8/brief-6: AREA.md line names both lanes (40 lines, sections intact); SKILL.md recovery sentence after `## Stopped runs`, matching the design's "site's own version spec from the site's history" wording.
- Criterion proofs: all 7 criteria have green `check <label>: 0` lines on the reviewed head (see report). `checks` (`cheap`) green; verify receipt green. No `advisory`, `env_names`, or grants — the leaf's only outside call is the unauthenticated npm registry, needing no grant. Paid count: 0 vs 0 `grants[]`.
- AREA.md path listing: all named paths exist except `.claude/tools/pages-wrangler/node_modules/.bin` — correctly absent (installed product, not tracked; the line describes the resolution path, not a checked-in file).
- `Test-Change:` trailers present on both test-touching commits (`e8b126b5f` lists all 7 files; `cc52791e7` cites the real ENOENT output and the allowed-expectation-correction exception).
- `learnings/LESSONS.md` gains a line — an addition, not a removal, so no Retire-bar check needed; history file present.

## Findings

No Fixes. Two Nits:

1. `assertLiveWrangler` detail text still says "update left the consumer without the pinned devDependency" — after this leaf the missing artifact is the tool-folder install, not a devDependency. Consequence: a misleading message in a replay-stage diagnostic only. Deferred: production user-facing output unaffected; updating it is one line but out of the leaf's tested surface. Promotion evidence: a replay consumer missing its tool folder reports a message that sends the operator toward `package.json` instead of `bun install --frozen-lockfile --cwd <tool>`.
2. `installLiveKillShim` copies the shim from `consumerRoot/.claude/workflow/scripts/fixtures/...`, inside `CONSUMER_EXCLUDED_DIRS` — archived consumers never carry the source, so the live kill-shim stage has been unreachable since `9646c4ba8`. Pre-existing, excluded by design (leaf moves the destination only); recorded in `plan.md` and `report.md`. Promotion evidence: any `stageLive` run that reaches the kill-shim step fails ENOENT on the copy source — worth its own issue.

Docs check: every doc the diff touches is consistent; no documented behavior beyond the leaf's changed behavior. No other doc surfaces name the old path (workers docs correctly say project-local).

## Verdict

`nits`
