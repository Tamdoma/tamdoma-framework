# Implementation report: review-edit-guards

Seat A, implement, 2026-11-22. Delegated run (`implement: subagents`), plan waves W1 → W2.

## Base and head

- Refreshed base: `79ddb36cf274e794dc52a7617dc735103143c688` (fetch + rebase at pass start; branch had been on `9c9a9f63d7`, prior head `caab81b309` → `cf1205e34f` after rebase).
- Committed head: `1f2e7485f5` `feat(review-edit-guards): blank-section finding and website input-hash guard`.
- Branch commits: `cf1205e34f` tests (plan pass) → `2aca451308` module → `d44de90c7f` writer check → `1f2e7485f5` review check.

## Changed files and reasons

| File | Why |
|------|-----|
| `.claude/skills/_shared/libraries/page-sections/index.ts` (new) | D1: shared section split + body predicate; single owner of the blank rule. |
| `.claude/skills/test-verify/scripts/check-writing-pages.ts` | D2: `structureIssues` derives split from `page-sections`; blank rule is `!hasSectionBody` (heading-only sections now report `section is blank`); `sectionBody` + `[\w-]+` scan deleted. |
| `.claude/skills/write-review-copy/scripts/check-review-edit.ts` | D3–D6: `blank_sections` on `WebsitePage`, `section_blank` finding; `input_hashes` on website `LaneRecord` via `collectWebsiteInputs`; `compareLane` missing-map error + `input_changed` diff; `record` CLI dangling-`spec_path` refusal. |

Test files were changed and committed in the plan pass (`cf1205e34f`, trailers recorded there): new `review-edit-guards.test.ts` plus conversions in `check-writing-pages.test.ts`, `check-review-edit-selection.test.ts`, `review-copy-edit.test.ts`, `client-voice-spine.test.ts`, `website-rewrite.test.ts`, `local-area-facts.test.ts`. No test was edited during implement.

## Worker returns folded

- U1 (W1): commit `1a6836d4` (cherry-picked as `2aca451308`), module only, typechecks clean. Noted `hooks:typecheck` doesn't cover `.claude/skills` — `skills:typecheck` is the real proof and is clean.
- U2 (W2): commit `554e6e29` (as `d44de90c7f`), `check-writing-pages` only, 47/47 green. Accepted deviations: shared marker regex `[a-z0-9-]+` vs old `[\w-]+` (zero non-conforming committed ids — the plan's open question resolved); first-occurrence body map preserving old `indexOf` dedupe.
- U3 (W2): commit `9a9d3583` (as `1f2e7485f5`), `check-review-edit` only, 11/11 criterion + 29/29 regression green. Notable: `collectWebsiteInputs` binds `setRepoRootOverride` to the target's `.spec` project root so `/.spec` paths resolve inside the target's own checkout when a spawned CLI carries no env.

## Commands run (kept via `akrogon run-check` / `akrogon verify`)

| Command | Result | Evidence |
|---------|--------|----------|
| `bun test ./.claude/hooks/tests/review-edit-guards.test.ts` | 11 pass 0 fail | `check impl-guards: 0` `check-impl-guards-1795358016521-1469456.log` — criteria 1b, 2, 3 |
| `bun test ./.claude/hooks/tests/check-writing-pages.test.ts` | 47 pass 0 fail | `check impl-writing: 0` `check-impl-writing-1795358016478-1469459.log` — criterion 1a |
| `bun test` selection + reviewed-pages-stay-complete + review-copy-edit | 29 pass 0 fail | `check impl-regressions: 0` `check-impl-regressions-1795358029801-1478907.log` |
| `bun test website-rewrite -t r3` | pass | `check impl-replays: 0` `check-impl-replays-1795358027701-1478910.log` — criterion 4 |
| `bun test ./.claude/hooks/tests/local-area-facts.test.ts` | 5 pass 0 fail | `check impl-local: 0` `check-impl-local-1795358033555-1483507.log` — criterion 4 |
| `bun test client-voice-spine -t 'compareLane finds no invariant change between'` | 4 pass | `check impl-spine-c: 0` `check-impl-spine-c-1795358037060-1483509.log` — criterion 4 |
| `bun test client-voice-spine -t 'the real check-review-edit check'` | 4 pass | `check impl-ecom: 0` `check-impl-ecom-1795358037830-1483518.log` — criterion 4 |
| `akrogon verify` on `1f2e7485f5` | `verify leaf: green` | receipt above; wall ~2 min (seconds-to-minutes run recorded) |
| `bun run skills:typecheck` | 0 | `check skills-typecheck` logs ×3 (workers) |

Worker-kept logs: `check-typecheck-…-807604`, `check-skills-typecheck-…-824215/-1065724/-1390355`, `check-check-writing-pages-tests-…-1064192`, `check-review-edit-guards-…-1388868`, `check-review-edit-regressions-…-1382075`.

## Criterion → proof

1. `impl-guards` section_blank trio + `impl-writing` 47/47 — heading-only fails both checkers, body passes both.
2. `impl-guards` input_changed sextet — spec/business/meta-mapping changed, added, removed via `sh -c`; clean when unchanged.
3. `impl-guards` error pair — `record` exits 1 naming the spec_path (no file written); `check` exits non-zero naming `input_hashes`.
4. `impl-replays`/`impl-local`/`impl-spine-c`/`impl-ecom` — all four website replays regenerate before records through the real `record` CLI over temp projects and reproduce recorded outcomes.

## Docs

No doc changes: `content-writing-coverage.md` and `write-review-copy` prose keep the same finding kinds/contract; no AREA.md affected (module is a library folder imported by path, no index to update).

## Limitations / unverified

- `setRepoRootOverride` in `collectWebsiteInputs` rebinds the repo root only when the target sits under a `.spec` segment; `.temp` targets keep ambient env resolution — verified consistent by the converted replays.
- `input_hashes` is required for website lanes only; committed non-website before records stay readable.
- No unverified criteria; no paid runs; no env vars needed; no lessons applied.

## check.fix (2026-11-22)

- Prior reviewed base `79ddb36cf274e794dc52a7617dc735103143c688`, prior reviewed head `1f2e7485f5df04ae445ca169706f565deca30d59`. Refresh: fetched `origin`, `origin/main` unchanged at `79ddb36cf2` — no rebase needed. Handed-off base `79ddb36cf274e794dc52a7617dc735103143c688`, handed-off head `2a37f7335b`.
- B repaired F2 in check.repair (`f4c8119802` reproduction, `7ac79cabf8` dotfile fix). A repaired the two `Handed to A` items:

**F1 (r3 baseline).** `website-rewrite.test.ts` r3 now recovers the capture's pre-review pages from the review transcript's `cat -n` tool result, pins each recovered page's sha256 to the committed `rewrite-before.json`, writes them before the recorded `record` argv, and restores the post-review tree before `check`. Commit `2a37f7335b` (`Test-Change` trailer citing criterion 4 and review-B.md F1). `check fix-f1-r3: 0` (`check-fix-f1-r3-1795358793159-2157877.log`), `check fix-f1-rewrite: 0` 20/20 (`check-fix-f1-rewrite-1795358809380-2163987.log`).

**F3 (proof-command corrections).** plan.md's proof table lists `bun test .claude/hooks/tests/…` without the `./` prefix; bun in this checkout selects zero files and exits 1 for the unprefixed form (`check-review-b-planned-filters-1795358292342-1681673.log`). Corrections under the plan.synthesis proof-command rule — every corrected command covers the same planned cases; B's repaired-head runs (`check-repair-b-proofs-1795358565053-1938367.log`) plus the F1 rerun stand as the current runs:

| Planned command | Corrected command | Why | Coverage |
|---|---|---|---|
| `bun test .claude/hooks/tests/check-writing-pages.test.ts` | `bun test ./.claude/hooks/tests/check-writing-pages.test.ts` | bun requires `./`-prefixed paths | 47/47, all criterion-1a cases |
| `bun test .claude/hooks/tests/review-edit-guards.test.ts -t blank` (and `-t` siblings for criteria 2/3) | `bun test ./.claude/hooks/tests/review-edit-guards.test.ts` (+ `-t` filters) | same prefix rule | 11/11: 3 blank, 8 input/error cases |
| `bun test .claude/hooks/tests/client-voice-spine.test.ts -t 'compareLane'` / `-t 'check-review-edit'` | `bun test ./.claude/hooks/tests/client-voice-spine.test.ts -t <same>` | same prefix rule | 10 + 5 selected cases |
| `bun test .claude/hooks/tests/website-rewrite.test.ts -t 'r3'` | `bun test ./.claude/hooks/tests/website-rewrite.test.ts -t 'r3'` | same prefix rule | r3 after F1 fix |
| `bun test .claude/hooks/tests/local-area-facts.test.ts -t compareLane` | `bun test ./.claude/hooks/tests/local-area-facts.test.ts -t compareLane` | same prefix rule | 1 selected case |
| `bun test .claude/hooks/tests/check-review-edit-selection.test.ts .claude/hooks/tests/reviewed-pages-stay-complete.test.ts .claude/hooks/tests/review-copy-edit.test.ts` | same files, each `./`-prefixed | same prefix rule | 29/29 |

- Proof state on head `2a37f7335b`: all planned groups green — B's `check-repair-b-proofs-1795358565053-1938367.log` ran on `7ac79cabf8`, which differs from head only by the F1 test commit; the one file that commit touches (`website-rewrite.test.ts`) was rerun in full (20/20, `check fix-f1-rewrite: 0`). `bun run hooks:typecheck` clean.
- `akrogon verify` on `1535f7619f` was red on `lint` only: the F1 commit's `reRecord!` non-null assertions and an unsafe `input?.command` optional chain (`check-cheap-1795358885336-2182957.log`). Both restructured (restore wrapped in `runRecord`, command bound to a `const`), commit amended to `2a37f7335b`; `bunx biome lint` on the file reports zero errors/warnings, `check fix-f1-rewrite-2: 0` 20/20.
- `akrogon verify` on `2a37f7335b`: `verify leaf green`, `check cheap: 0` (`check-cheap-1795359025502-2545777.log`).
