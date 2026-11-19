# Implementation report: snapshot-page-reuse

Serial-solo run (every wave held one unit); A implemented the plan itself, no workers.

## Commits and changed files

Base: `513133c1e0e9aa8fab4de7d18913c5e4077a31ae` (`AKROGON_BASE` after the final refresh). Head: `d6106c832f35cf9134fa1601dc886f46d78797ab`.

- `5e01fea1a` (plan pass, rebased): `.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts` — C1–C6 criterion tests, :1671/:1687 rewrites per plan D12; `Test-Change` trailer.
- `f90999392` (U2): `.claude/skills/_shared/scripts/site-draws.ts` — covered-site reuse. `coveredSiteIds` computed in the `recordedSitemapPaths` scan (snapshot path wins), covered sites' `record_id`s and QA identities (question slugs, `topic_slug`, slugified `geo_scope`) seeded into the exclusion sets before the draw loop; in the loop, a covered site's `drawnSitemap` is the recorded sitemap filtered by the pre-decision emitted `planned_slug` set, `generateSitemap` is skipped (no `excluded_*`/`retained_*`/owned-stock arguments built), and the post-draw hold/exclusion accumulation, snapshot-title retitle and the unchanged emit block run as before — the emit block's `drawnSlugs` now sees the filtered set, per plan D4's equivalence. Header comment updated.
- `d6106c832` (U3): `.claude/skills/arch-plan-satellite-network/SKILL.md` — one sentence on covered-site draw reuse after the kept-persona sentence.

## Plan vs. landed diff

Every decision landed as planned. Two notes: the covered filter reads the pre-decision emitted set rather than the post-decision one — plan D4 proves them equal on recorded pages (a replay slug is already emitted; a newly planned slug never names a recorded page) — and the emit block stays in its original position because the pre-decision filter makes `drawnSitemap` available before it, so no reordering was needed. `siteOwnership` is gated off the covered path per D1 (no owned-stock argument built for a call that never happens).

## Refreshes

- Initial refresh before U2: base moved `7204a58df` → `38d6fe113`; commits renumbered (`96ed2efab` → `1e9df4da3`), no conflicts.
- Final refresh after U3: base `38d6fe113` → `513133c1e`; commits renumbered (`1e9df4da3` → `5e01fea1a`, `e89e6596e` → `f90999392`, `f454d4aaf` → `d6106c832`), no conflicts.

## Proof

Commands kept through `akrogon run-check`; logs in this folder.

- `check crit1-covered-update: 0` `check-crit1-covered-update-1795032557784-1961018.log` — criterion 1 green.
- `check crit2-owned-qa: 0` `check-crit2-owned-qa-1795032560841-1961542.log` — criterion 2 green.
- `check crit3a-record-ids: 0` `check-crit3a-record-ids-1795032561563-1961698.log` — criterion 3a green.
- `check crit3b-qa-ids: 0` `check-crit3b-qa-ids-1795032565345-1962180.log` — criterion 3b green.
- `check crit4-second-cycle: 0` `check-crit4-second-cycle-1795032566091-1962809.log` — criterion 4 green.
- `check crit5a-pool-edit: 0` `check-crit5a-pool-edit-1795032569848-1964314.log` — criterion 5, pool-edit leg green.
- `check crit5b-atomicity: 0` `check-crit5b-atomicity-1795032570519-1964625.log` — criterion 5, atomicity leg green.
- `check crit6-preview-parity: 0` `check-crit6-preview-parity-1795032571217-1964875.log` — criterion 6 green.
- `check network-plan-full: 0` `check-network-plan-full-1795032641662-1966206.log` — 119 pass, 0 fail on the full file (~68s, minutes-size).
- `check site-draws-preview: 0` `check-site-draws-preview-1795032645608-1985079.log` — 14 pass, 0 fail.
- `check crit-all-final: 0` `check-crit-all-final-1795032706170-2031392.log` — all 8 criterion tests rerun green on the rebased head `d6106c832`.
- `skills:typecheck` exit 0 (tsc `--noEmit -p tsconfig.skills.json`).
- `akrogon verify` on `d6106c832f35cf9134fa1601dc886f46d78797ab`: `verify leaf d6106c832...: green` (all configured `checks` commands, fresh checkout).

Head-red evidence for each criterion was recorded in `plan.md` ## Head-red record during plan.synthesis.

## Grants / count lines

No grants used: no paid, live or model launches; all proof is `bun test` on synthetic fixtures.

## check.fix — 2026-11-19

B handed F1: criterion-3's fixtures reserved the covered site's identities via doctored peer sitemaps, so the disjointness assertions held with the covered reservation removed (masked).

Repair (`55f8b0ebf`, test-only): rewrote both cases as sole-holder fixtures — the shared pools are shrunk to the drawn identities (`page-records.json` interleaved own/covered; the three QA pools filtered to drawn slugs/scopes), so the covered site's ids are the reservation's alone, and `topic-ownership.json` is removed in 3a because `liveOwnership` binds records to sites and masks identically. Plan corrected under `## Implementation notes` in `plan.md`.

Deliberate break (covered reservation loop removed, kept `coveredSiteIds`/reuse): `check crit3-break-reservation-final: 1` — both assertions fail on covered ids (`fixture-topic_hub-4`, `fixture-q-e-i`), log `check-crit3-break-reservation-final-1795033923087-2763687.log`. Restored product: `check crit3-restored: 0` (`check-crit3-restored-1795033931633-2764368.log`), rerun on the committed head `check crit3-on-head: 0` (`check-crit3-on-head-1795033961581-2768352.log`). `akrogon verify` on `55f8b0ebf`: green.

## Red-merge resolution — 2026-11-18

Rejected merge attempt `5677f06c-5fb9-4502-8808-2af28a6a1d49`. Rejected base: `0b8ae046ae8be815e8fdb85345c837b95f0be1b0`. Rejected and current head: `696e697f203ccd59923704385ac01343dd88f810` (unchanged; this fix made no code or test change).

### Rejected runs — exact invocations and failing evidence

Both rejected runs invoked `akrogon verify --attempt 5677f06c-5fb9-4502-8808-2af28a6a1d49` on a fresh merge worktree; the configured merge command inside is `bun run framework:verify`, scope `merge`, on sha `696e697f203ccd59923704385ac01343dd88f810`.

- Run `611088a8-25e0-4682-97f8-c3ef391c5771` (initial): kept log `check-verify-1795036309454-3565174.log`. `bun test --isolate ./.claude/skills/dev-build-astro/test/emdash-kit/`: `startLocalEmDash resolves after listen on 127.0.0.1 and localhost` failed — `bunx astro dev --background --force --host 127.0.0.1 --port 36299` exited 1 before listening; suite 140 pass, 1 fail. `bun test --isolate ./.claude/skills/write-satellite-content/test/ ./.claude/skills/_shared/libraries/ranked-window.test.ts ./.claude/skills/_shared/libraries/provider-ranking.test.ts ./.claude/skills/_shared/libraries/network-text/network-text.test.ts`: `content-forecast > content run baseline: the settled run reproduces base bytes` timed out at the suite's 5000ms cap (elapsed 444438.06ms) with unhandled `MISSING_INPUT: providers_path /var/tmp/akrogon-content-run-baseline-repo/seo/satellite-network/prep-test-2026-01/00-network/providers.json`; `forecast answers the real run per site` exit 1 missing `_content-manifest.yaml`; suite 926 pass, 2 fail, 1 error.
- Retry run `f94ec808-872b-45d1-9bab-08f8dbb89ea9`: kept log `check-verify-1795037092678-3966833.log`. Same `content run baseline` timeout (elapsed 203652.88ms) and same `forecast answers` manifest failure at `prepare-briefs.test.ts:3165/3186`. Plus `bun test --isolate ./.claude/workspaces/seo/satellite-network/test/`: `private browser boundary > after a font check ends...` failed `private browser port observed while held` at `chain-capture-private-browser.test.ts:399`; `the private launch picks CDP_BROWSER_BINARY...` failed `CHAIN_FONT_REFUSED site-2 ... ERR_CONNECTION_REFUSED`; suite 204 pass, 1 skip, 2 fail. The EmDash test passed on retry.
- `akrogon verify --attempt 5677f06c-5fb9-4502-8808-2af28a6a1d49 --known-red` exited 1: `verify known-red 696e697f2...: fail` — the base holds a whole-green merge row (`5918e9b3` on `0b8ae046a`, `bun run framework:verify` exit 0), so a green base cannot cover the red head and no base-red filing applies.

The leaf's named snapshot-page-reuse tests passed in both rejected runs.

### Narrow reruns — exact invocations, unchanged head

```sh
akrogon run-check --name repro-content-forecast2 -- bun test --isolate --timeout=300000 ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts -t 'content-forecast'
akrogon run-check --name repro-private-browser   -- bun test --isolate --timeout=300000 ./.claude/workspaces/seo/satellite-network/test/chain-capture-private-browser.test.ts -t 'private browser boundary'
```

(An earlier `repro-content-forecast` run used `--timeout` unset and a 120s shell cap; it was killed mid-test and cleared under `cleared-f89c7b1f-b305-4a14-afaf-daef897a75d9.md` — no verdict taken from it.)

- `check repro-content-forecast2: 0` (`check-repro-content-forecast2-1795037617040-467005.log`) — 4 pass, 58 filtered, 0 fail; baseline test elapsed 184713.98ms alone (29s warm — see below).
- `check repro-private-browser: 0` (`check-repro-private-browser-1795037712200-565999.log`) — 5 pass, 0 fail; both previously failing cases pass.

### Proof-command correction — `--timeout`

`bun test --timeout` sets the per-test deadline; the default is 5000ms (`bun test --help`, also recorded by B's `check b-timeout-contract: 0`, `check-b-timeout-contract-1795038056901-731654.log`). The configured failing commands (`test:satellite-content` → `bun test --isolate`, `test:satellite-network` → `bun test --isolate`) carry no `--timeout`, so the rejected runs applied 5000ms per test. My narrow commands added `--timeout=300000` — a changed proof deadline, corrected here; the earlier draft's claim that a separate internal 5000ms deadline stayed in force was wrong (`prepare-briefs.test.ts` has no per-test timeout override).

- **content-forecast — correction stands, with equivalence evidence.** Old deadline: 5000ms per test (default). New: 300000ms. Reason: `content run baseline` does real fixture work taking ~185s cold / ~29s warm, so it cannot pass under the default; the merge runner's 5000ms deadline is what the rejected logs show firing (`timed out after 5000ms`, elapsed 203–444s under suite load). Retained cases: all four `content-forecast` tests ran under the corrected command, the same `-t` scope the failing nested command covered. Deliberate break still fails under the corrected command: one byte appended to `fixtures/content-run-baseline/.../00-network/pools/name-topics.json` (restored immediately after) → `check repro-cf-break: 1` (`check-repro-cf-break-1795038249167-915941.log`), `name-topics.json differs from base` at `prepare-briefs.test.ts:3180` in 29.2s — the byte-equality assertion still discriminates; only the wall-clock budget changed.
- **private-browser — unchanged-semantics green supplied.** `--timeout=300000` was never operative (longest test ~3.4s). `repro-pb-default` at the unchanged 5000ms default red-flagged the exact same two cases B's merge run hit (`check repro-pb-default: 1`, `check-repro-pb-default-1795038281840-930291.log` — `private browser port observed while held` at :399 and `CHAIN_FONT_REFUSED ... ERR_CONNECTION_REFUSED`, 622ms — launch flakes, not deadline). Immediate rerun `repro-pb-default2` at 5000ms: `check repro-pb-default2: 0` (`check-repro-pb-default2-1795038379107-945234.log`), all 5 pass. These flakes recur standalone, so they are environmental rather than merge- or leaf-caused.

Parallel-load aggravation remains an inference for the merge context, consistent with: the baseline test needing ~29s even warm versus a 5s deadline shared by every parallel suite, and every failing file being untouched by this leaf's diff (range-diff shows all four patches unchanged across the rebase: `check merge-range-diff: 0`, `check-merge-range-diff-1795036399774-3979330.log`).

### Verification scope

`akrogon verify` on head `696e697f2` produced receipt `8d26c05d-e90a-4b46-8fc1-0c34fafcdbdc` — scope `leaf`, commands `cheap` → `bun run framework:verify:cheap`, status 0: **leaf/cheap green**. The full merge-scope `bun run framework:verify` remains red on this head in both rejected attempts and is owed in the next merge turn; these narrow greens establish no merge verdict.

No product, fixture, test, or command-semantics change was made in this resolution.

## Known limitations / unverified criteria

None. All six done-criteria proven on `55f8b0ebf`; criterion 3's disjointness half is now load-bearing on the pre-loop reservation in both cases (red under deliberate break, green restored).
