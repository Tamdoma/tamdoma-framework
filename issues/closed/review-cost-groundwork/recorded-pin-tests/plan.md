# Plan: recorded-pin-tests

Worktree: `/home/ivan/.akrogon/worktrees/framework/recorded-pin-tests`, branch `recorded-pin-tests`, built on the fable-design-pins commits (`856f21049`..`34b0efd19`). Test commit: `804682791`.

## Read first

- `docs/reference-index.md`, `.claude/hooks/AREA.md`, `.claude/guides/testing.md`
- `learnings/LESSONS.md`: `bun test` needs a `./` path prefix (2026-09-13 line); verify a pre-existing failure on base before calling it pre-existing (2026-09-12 line).
- `.claude/workflow/scripts/contracts-verify.ts:555-683` (`collectEffortOracleFindings`), `.claude/hooks/tests/contracts-verify.test.ts:232-274,442`
- `.claude/hooks/tests/declared-surfaces.test.ts:30-34,97-125` (the fable-design-pins `recordedPin` pattern, commit `886fb0ae2`)
- `.claude/hooks/tests/fixtures/client-voice-spine/replay.ts:27-53` (`sessionAt` reads `expected_child` from `meta.json`)
- Chart standing design: `/home/ivan/.akrogon/releases/5daa962e1c4ef03a80f0209a5c5520145f57ab61/skills/chart-issues/assets/standing-design.md`

Gaps: none. No credential, grant, paid call or recording edit is needed. `akrogon status` shows no `Missing:` lines and the design names no variable.

## Decisions

- D1. `skill-effort-pins.test.ts` keeps only `make-batch-slots.sh regenerates the committed slots byte-identically`, with the 11-slot count fable-design-pins set. Its two `pinField`/`expectedModel`/`expectedEffort` lines go too, because they compare regenerated slot pins with the oracle. Everything else goes: `SkillPin`, `expectedModel`, `expectedEffort`, `pinField`, `scanSkillPins`, `assertSkillPins`, the two fixture-tree tests, `live pins match the effort oracle` with its slot and unpinned lists, `scan ignores nested SKILL.md files`, `EXPECTED_SONNET_MODEL` and the `contracts-verify` import.
- D2. `test-satellite-network-blueprint.ts` loses `validateV2SkillPins`, `V2_MOVED_PIN_LINES`, `pinLines`, `gitOutput`, the `AKROGON_BASE` const and its comments (:358-362, :457-460), `satelliteV2SkillNames` (:77, used only there), the `validateV2SkillPins()` entry in `run()` (:788) and the `execFileSync` import (used only by `gitOutput`). `REPO_ROOT`, `extractFrontmatter` and `isFrontmatterError` stay because other code uses them.
- D3. Brief files, already done in `804682791`. In `client-voice-spine.test.ts` each recorded session's tier check uses the pin from its own `meta.json` (`rec.expectedChild`, which `sessionAt` reads from `meta.json` `sessions[].expected_child`, or the top-level `meta.pin`). The three `expect(rec.expectedChild).toEqual(declaredPin(...))` lines are deleted. Review (b) now asserts `rec.expectedChild` equals `meta.pin` and checks the tier at `meta.pin`. Verify (d) asserts top-level `meta.pin` equals the session `expected_child`. In `local-area-facts.test.ts`, `recordedPin('s6-review')` reads `sessions[].pin` from `local/recording/meta.json`. `declaredPin` stays in the capture scripts, per the design's Kept list.
- D4. This answers the design's open question. Other tests that check a recording's child transcript against a live `SKILL.md` pin get the same treatment. Sites: `composition-spine.test.ts:420,1607,1688,1780,1881`, `csp-spine.test.ts:406`, `finished-site-review.test.ts:150`, `schema-spine.test.ts:167`, `writer-proof.test.ts:120,202`. The rule is to use the child pin the recording's `meta.json` records (`finalize/meta.json` `session.expected_child`; `landing/meta.json` `sessions[]` by label `prep`/`compose`/`finalize`). If `meta.json` records no child pin (stage-2, stage-6, stage-10, csp stage-1, finished-site-review, schema-spine producer-*/worker, writer-proof writer/extract, where `launch`/`source`/`model` are parent pins), use a test-side `recordedPin` constant with the declared-surfaces comment. Its value is the pin the test passes with at base: design-create-compositions opus/medium, dev-extract-batch sonnet/high, dev-assemble-batch opus/medium, arch-create-analytics-config sonnet/high, test-verify opus/medium, write-batch sonnet/high, test-audit-technical-seo opus/high. Each file's now-unused `skillPin` and `extractFrontmatter` import go. Recordings are not edited.
- D5. Out of scope, with traced reasons:
  - `video-intake-recordings.test.ts:132` and `motion-probe-judgment.test.ts:72` read a committed fixture skill (`fixtures/*/skill/proof-*/SKILL.md`), not a live framework skill, so no framework pin change reaches them.
  - `check-shape-inline-trace.test.ts:29` builds a synthetic transcript at the live pin and replays no recording.
  - The capture scripts' `skillPin`/`declaredPin` make new recordings at the live pin (design: Kept).
- D6. No new script gate. `contracts:verify` (`collectEffortOracleFindings`) stays the only live-pin-vs-oracle comparison.

Design over brief: none. The brief's What matches the design.

## Waves

The units share no path, test resource or prerequisite, so they form one wave of 3. This is not serial-solo.

Wave 1:
- U1 (D1). Owns `.claude/hooks/tests/skill-effort-pins.test.ts`. Proof: `bun test --isolate ./.claude/hooks/tests/skill-effort-pins.test.ts` green with 1 test.
- U2 (D2). Owns `.claude/workflow/scripts/test-satellite-network-blueprint.ts`. Proof: `bun run test:satellite-network-blueprint` exit 0, no `v2-skill-pins` line.
- U3 (D4). Owns `.claude/hooks/tests/{composition-spine,csp-spine,finished-site-review,schema-spine,writer-proof}.test.ts`. Proof: those five files green, then the D4 live-break below stays green.

All units: `bun run hooks:typecheck` passes. Each commit that changes an existing test carries `Test-Change:` trailers. Commits have no co-author line.

Docs: no agent or human doc is affected. A grep for `skill-effort-pins`, `v2-skill-pins` and `validateV2SkillPins` in `*.md` outside `issues/` finds nothing.

## Criteria, observations and tests

### C1. Live effort change is caught by `contracts:verify`

- Boundary: `bun run contracts:verify` on the worktree tree.
- Before and after: with `write-review-copy` `effort: medium -> high`, it exits 1 with `.claude/skills/write-review-copy/SKILL.md: effort-mismatch`. Reverted, it exits 0. This must hold after U1 and U2 land.
- Product failure caught: a pin edited away from the oracle, the bug the removed tests duplicated.
- Test: the existing `contracts:verify` plus its cases in `contracts-verify.test.ts`. No new test.
- Command: `sed -i 's/^effort: medium$/effort: high/' .claude/skills/write-review-copy/SKILL.md && bun run contracts:verify; git checkout -- .claude/skills/write-review-copy/SKILL.md && bun run contracts:verify`
- Size: seconds. Rerun trigger: any edit to `contracts-verify.ts`, the oracle or a skill pin.
- Evidence at planning, before removal:
  - `check break-live-effort-contracts: 1 .../implementation/check-break-live-effort-contracts-1795099985760-2111297.log` printed `- .claude/skills/write-review-copy/SKILL.md: effort-mismatch`.
  - `check baseline-contracts: 0 .../implementation/check-baseline-contracts-1795099933007-2058291.log`
- Implement reruns both after U1 and U2.

### C2. Each recording is checked against its own `meta.json` pin

- Boundary: the replayed recording tests, `bun test --isolate ./.claude/hooks/tests/client-voice-spine.test.ts ./.claude/hooks/tests/local-area-facts.test.ts`, plus the U3 files for D4.
- Test: the edited checks in `804682791` (D3).

Live-pin break: `effort: medium -> high` in `.claude/skills/write-review-copy/SKILL.md` and `.claude/skills/test-verify/SKILL.md`. It must stay green.
- Red before the edit, which is the bug: `check break-live-effort-recorded-before: 1 .../implementation/check-break-live-effort-recorded-before-1795100003049-2112474.log`. It had 5 fails: review lanes website, landing, pitch and satellite `(b) ... live write-review-copy pin`, and local-area-facts `checkChildTier ... declared write-review-copy pin`.
- Green after: `check c2-live-pin-break: 0 .../implementation/check-c2-live-pin-break-1795100081850-2195421.log`, 193 pass.

Meta.json break: `effort -> high` in four recordings, one per pin shape. `review/website/meta.json` `pin`, `verify/website/meta.json` `sessions[0].expected_child`, `local/recording/meta.json` `sessions[5].pin` (s6-review), `landing/verify/meta.json` `sessions[0].expected_child`. It must go red.
- `check c2-meta-pin-break: 1 .../implementation/check-c2-meta-pin-break-1795100097408-2201667.log`. It had 5 fails, covering all four broken recordings: `landing verify ... PASS at its tier`, `local area facts ... pin it was recorded at`, `stage 5 review website (b)`, `stage 6 verify (c)` and `(d)`.
- Unbroken edited files: `check c2-edited-green: 0 .../implementation/check-c2-edited-green-1795100066269-2188861.log`, 193 pass. All breaks were reverted with `git checkout`, and `git status` was clean apart from the test edits.

Conditions checked:
- "Live pin changed, still pass". Decision D3/D4: no recording check reads `SKILL.md`. The violating state, the pre-edit tests, went red under the live break (log above). Case: the live-pin break run.
- "Meta.json pin changed, fails". Decision D3: the tier check reads `meta.json`, and (b)/(d) bind top-level and session pins. Case: the meta break run (red above).
- D4 constants: for recordings without a child pin in `meta.json`, the observable is a live break of each D4 skill. U3 runs it: `sed` the seven skills' `effort` to a different value, run the five files green, then revert. For finalize and landing, editing the `meta.json` `expected_child` effort must turn red. Size: minutes.
- Rerun trigger: any edit to a recording, `replay.ts`, `session-trace.ts` `checkChildTier`, or these test files.

### C3. No hand-copied pin comparison remains

- This is read by the reviewing seat. Paths: the U1, U2 and U3 diffs plus D5's traced exclusions.
- Grep aid, not proof: `grep -rnE "skillPin\(|declaredPin\(|EFFORT_ORACLE|expectedEffort|V2_MOVED_PIN_LINES" .claude --include=*.ts | grep -v node_modules`. After implement, the only remaining hits are capture scripts, `contracts-verify.ts` and its test, `check-shape-inline-trace` and the two fixture-skill tests (D5).

## Checks at implement end

- `bun test --isolate` over the eight test files plus `contracts-verify.test.ts`. Baseline: `check baseline-tests: 0 .../implementation/check-baseline-tests-1795099977823-2071380.log`, 448 pass.
- `bun run test:satellite-network-blueprint` (baseline `check baseline-satbp: 0`).
- `bun run contracts:verify`.
- `bun run hooks:typecheck`.

The repo `checks` list is empty. Setup `bun install --frozen-lockfile --backend=copyfile` must run first in a fresh worktree. Without it, every test errors on `js-yaml`.

No model stage, no recording and no grant are involved, so there are no count lines.

## Implementation notes (2026-11-19)

- The leaf's product surface is test files: the design locks the deletions (Pin-test duplicates, option a) and the recorded-pin source change. This refines D1, D3 and D4. These edits are the planned implementation, not new test cases. Every commit that touches an existing test file carries a `Test-Change:` trailer citing the design decision, and D1's batch deletion names `collectEffortOracleFindings` as what still catches the bug.
- Refresh at implement start: `origin/main` is `34b0efd19` = AKROGON_BASE, and the leaf head is `804682791`. The branch did not move.
