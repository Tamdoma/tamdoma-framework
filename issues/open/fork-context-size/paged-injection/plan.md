# Plan: paged-injection

Debate off (`debate: "no"`); synthesized directly from brief and design.

## Decisions

- **D1 — Single owner module for paging.** New `.claude/skills/_shared/scripts/context-pages.ts` exports `PAGE_SIZE = 28000`, `PAGE_COUNT = 10`, `PAGE_USABLE` (budget for body text so body + fingerprint line <= `PAGE_SIZE`), the fingerprint format `<!-- tamdoma-context page N of 10 length=<full> sha256=<hash> -->`, `paginate()`, `fingerprintLine()`, `checkFit()`, `formatRefusal()`. Peer leaves (delivery-live-check, batch-size-fit) import this file; it is the only copy of the constants and format.
- **D2 — Pure build module.** New `.claude/skills/_shared/scripts/context-build.ts` receives today's `buildContext` body as `buildContext({skillName, handoffPath, routeArg}) -> BuildResult` (discriminated `{ok, text, routeName}` | `{fail, reason}`) plus `buildSlotRender(slotName, handoffPath) -> BuildResult`. Existing free-form `fail()` reasons keep their `inject-context:` wording; only fit failures emit the structured reason line. `inject-context.ts` becomes the thin CLI over both modules.
- **D3 — Pager algorithm.** `paginate` walks the full build; each page cut is the last line break at or under the page budget, and if no line break exists at or under the budget the walk reports `line-over-page` at the first offending line (never a hard cut). Page N's body occupies offsets [end of N-1, cut], so pages 1..10 joined after removing each fingerprint line equal the build exactly. A page past the end of content emits only its fingerprint line.
- **D4 — Fit check order.** `checkFit(skill, handoffText, build, {route|batch})` checks in order: `handoff-over-limit` (handoff text > `PAGE_COUNT * PAGE_SIZE`), then `line-over-page` (any source line > `PAGE_USABLE`), then `context-over-limit` (`pages_needed > 10`). `size` is the offending byte count in JavaScript `string.length` characters (handoff length, line length, or build length). `pages_needed` is always reported.
- **D5 — CLI.** `inject-context.ts <skill> "$ARGUMENTS" --page N` (N = 1..10, validated) prints page N to stdout, exit 0. `--render <slot> "$ARGUMENTS" --page N` prints page N of the slot render. Fit refusal: exit 1, empty stdout, one stderr line `reason=<word> skill=<skill> route=<route>|batch=<batch> size=<n> pages_needed=<n> max_pages=10` with the existing `inject-context:` prefix. `--render` requires the worker to carry exactly 10 ordered page lines (`want exactly 10`); every other line keeps the existing `$ARGUMENTS` replacement.
- **D6 — Dispatch-time fit check.** `validateHandoffSchema` gains a final step, run only when `errors.length === 0` at that point: for `isSlotSkillName(invokedSkill)` it fits `buildSlotRender`; for any other handoff skill it fits `buildContext` on the handoff file's raw text. The handoff path reaches it through `HandoffValidationContext.handoffPath`, passed by the enforcement rule from `invocation.handoffPath`. Each fit failure becomes one errors entry carrying the reason word; the rule's `pushBlock` path delivers the refusal before dispatch (12a's "before dispatch" half; page lines are the "every page line" half).
- **D7 — Page line shape.** Every SKILL.md's inject line becomes ten consecutive lines, N ascending 1..10: `` !`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" <skill> "$ARGUMENTS" --page N` ``; slot skills use `inject-context.ts" --render <slot> "$ARGUMENTS" --page N`. `make-batch-slots.sh` emits the same shape. 72 SKILL.md files (all `grep -l inject-context` SKILL.md hits, including `_template` and the 10 `meta-batch-slot-*`), no other line touched.
- **D8 — Permission via settings only.** `.claude/settings.json` `permissions.allow` gains `"Bash(bun:*)"` (34b). No per-skill `allowed-tools` change; the static check asserts the rule and `bun ` start.
- **D9 — Contract wording.** `skill-shape-contract.md`: the SKILL.md Ownership paragraph and Step 0 Library Discovery paragraph switch "single `!` line" wording to the ten-page, ordered, loud-abort contract (any missing, wrong-order, or exited-1 page line means a visibly failed fork, not a silent empty slot), the `<!-- BEGIN INJECTED LIBRARIES -->` fallback sentence is deleted (dead marker: nothing emits it), and one sentence beside the page-line rule states framework skills deliver context only under Claude Code (18a; akrogon and blepsis skills are outside).
- **D10 — Static gate in `hooks:selftest`.** The walk test enumerates every `routes:` key of every handoff skill, every blueprint phase `route:` under `.claude/workspaces/*/blueprints/` (skip `_template.md`), every extension `extension.yaml` phase binding with `blueprint+phase`, and the ten `WORKERS` fixture batch cases from `slot-render.test.ts` rebuilt the same way. Each case runs the real builder + pager; >10 pages fails naming the case; needing page 10 (>9*28000 = 252000) prints a warning naming case and count and passes. A second walk greps every injected source file's line length against `PAGE_USABLE` (principles, kit, libraries, subroutine docs, `_principles`, docs-declaration sources). Batch briefs are runtime data: the gate covers fixtures, 13a covers live batches; the test says so.
- **D11 — Spine placement.** The walk tests live under `.claude/hooks/tests/` so `bun run hooks:selftest` (the spine command) runs the build-and-page stage on the real skill set and real handoffs. No new package.json script; `hooks:selftest` and `hooks:verify:core` pick them up automatically.
- **D12 — `replay-injection.sh` unchanged.** It already runs every `^!`` line and joins output; under paging it reproduces all ten pages in order, which is the delivered context. Fingerprint lines do not match its `## ` section grep. Deliberate-break: the pager unit test asserts joined pages equal the build and fails on an off-by-one boundary.
- **D13 — Open limitation preserved.** A slot render larger than 280,000 is caught at validation only through `buildSlotRender` (D6) and on every page line; the worker-count refusal stays inside `--render`. Deny-rule refusals (`Bash(*secrets/*)`, `Bash(*credentials.json*)`) remain the host's, reported by delivery-live-check criterion 5 — out of this leaf per the brief's C note.

## Interfaces peers consume

- `context-pages.ts`: `PAGE_SIZE`, `PAGE_COUNT`, `PAGE_USABLE`, `FINGERPRINT_PATTERN`, `paginate(text): {pages: string[]} | {fail}`, `fingerprintLine(n, fullLength, sha256)`, `checkFit(...)`, `formatRefusal(...)`. Imported by delivery-live-check (live-check transcript classifier, fingerprint comparison), batch-size-fit (size helper, `emitHandoffs` backstop, `batch-lane` chunking).
- `context-build.ts`: `buildContext`, `buildSlotRender`, `BuildResult`, exported `deriveUnitMode`-compatible batch typing (reuses `check-batch-reads.deriveUnitMode`).

## Read-first paths

- `.claude/skills/_shared/scripts/inject-context.ts` — current builder and renderer (this file, all of it).
- `.claude/skills/_shared/scripts/check-batch-reads.ts` — `deriveUnitMode`.
- `.claude/skills/_shared/libraries/repo-paths/index.ts` — `resolveRepoPathWithOps`, `TEST_SPEC_ROOT_ENV`.
- `.claude/hooks/infrastructure/handoff-route.ts` — `resolveHandoffPhaseDetailed`.
- `.claude/hooks/validation/validate-handoff-schema.ts` — validator body, `HandoffValidationContext`.
- `.claude/hooks/infrastructure/enforcement/rules/handoff-schema.ts` — dispatch rule; passes `handoffPath`.
- `.claude/hooks/infrastructure/hook-state-tracking.ts:163` — `isSlotSkillName`/`SLOT_SKILL_PATTERN`.
- `.claude/hooks/tests/inject-context.test.ts`, `.claude/hooks/tests/slot-render.test.ts` — run harness shape (`Bun.spawnSync`, `TAMDOMA_TEST_SPEC_ROOT`), `WORKERS` fixture list.
- `.claude/workflow/skill-shape-contract.md` — the two paragraphs owning `!` wording (lines ~26 and ~79).
- `.claude/workflow/orchestrator.md`, `.claude/workflow/orchestrator/handoff-schema.md`, `.claude/workflow/orchestrator/invoke-contract.md`, `.claude/skills/AREA.md`, `.claude/skills/_shared/subroutines/loading/kit-quickref.md` — remaining "single `!` line" claims.
- `.claude/settings.json` — allow list.
- `.claude/skills/_shared/scripts/make-batch-slots.sh` — slot SKILL.md generator.
- `.claude/hooks/scripts/generate-checksums.ts` — run last after hook-tree edits (checksums lesson).
- `docs/reference-index.md` — area index (no edit).

## Units and waves (max 3 per wave)

### Wave 1

- **U1 pager core + build extraction + CLI.** Owns: `.claude/skills/_shared/scripts/context-pages.ts` (new), `.claude/skills/_shared/scripts/context-build.ts` (new), `.claude/skills/_shared/scripts/inject-context.ts`. Everything in D1–D5, with `EXPECTED_WORKER_PAGE_LINES` starting at `1` for the transition. Criteria 1, 2, 3 (page-line half), 4 (page half), 9 (constants single-copy half).
- **U3 contract + doc wording + settings.** Owns: `.claude/settings.json`, `.claude/workflow/skill-shape-contract.md`, `.claude/workflow/orchestrator.md`, `.claude/workflow/orchestrator/handoff-schema.md`, `.claude/workflow/orchestrator/invoke-contract.md`, `.claude/skills/AREA.md`, `.claude/skills/_shared/subroutines/loading/kit-quickref.md`. D8, D9; replaces every "single `!` line" claim. Criteria 6, 8 and the doc half of 5.

### Wave 2 (each needs U1's exported shape)

- **U4 SKILL.md page-line rewrite + generator + render-test update.** Owns: all 72 `SKILL.md` files carrying an inject line, `.claude/skills/_shared/scripts/make-batch-slots.sh`, `.claude/hooks/tests/slot-render.test.ts`, `EXPECTED_WORKER_PAGE_LINES` -> `10` in `context-pages.ts`. Mechanical replace: one inject line -> ten ordered page lines (D7). Criteria 4 (worker-count half), 5.
- **U5 validator fit check.** Owns: `.claude/hooks/validation/validate-handoff-schema.ts`, `.claude/hooks/infrastructure/enforcement/rules/handoff-schema.ts`. D6. Needs U1 for `context-build`/`context-pages` imports. Criterion 3 (before-dispatch half).
- **U6 pager unit tests.** Owns: `.claude/hooks/tests/context-pages.test.ts` (new). Join-round-trip (fingerprint stripped, byte-exact, no gap/overlap/reorder), <=28,000 chars per page including fingerprint, cuts at line breaks, page > end prints only its fingerprint line, each of the three refusal words on synthetic inputs (oversize build, single long line, oversize handoff), empty stdout / single stderr line on CLI refusal, `pages_needed`/`max_pages=10` fields, deliberate-break boundary assertion (D12). Needs U1. Criteria 1, 2, 3 (page-line half).

### Wave 3

- **U7 static gate: page-line, settings and docs shape.** Owns: `.claude/hooks/tests/page-line-contract.test.ts` (new). Asserts every handoff SKILL.md has exactly ten ordered page lines starting with `bun ` and no other inject line remains (criterion 5, 6); `.claude/settings.json` contains `"Bash(bun:*)"` (6); `skill-shape-contract.md` carries the ten-page contract + Claude-Code sentence, no `BEGIN INJECTED LIBRARIES`, no "single `!` line" (8). Needs U3, U4.
- **U8 static gate: route/phase/batch walk through the real pager.** Owns: `.claude/hooks/tests/context-paging-walk.test.ts` (new). D10 enumeration: skill routes, blueprint phases, extension bindings, ten fixture batch cases (reusing `slot-render.test.ts` fixture construction), fail >10 naming case, warn on page 10, source-line length walk. Needs U1; runs against final SKILL.md set so wave 3.
- **U9 validator fit tests.** Owns: `.claude/hooks/tests/handoff-fit.test.ts` (new) covering oversized handoff refusal before dispatch via `validateHandoffSchema` (slot render path + plain path, refusal word in errors, valid handoffs unaffected). Needs U5. A then regenerates `.claude/hooks/checksums.json` as the last lane write (checksums lesson).

Restart boundaries: each unit is one commit-able unit; the checksum regen runs after all wave-3 picks land.

## Done-criteria -> proof mapping

| # | Proof command | Catches | Size | Rerun trigger |
|---|---|---|---|---|
| 1 | `bun test ./.claude/hooks/tests/context-pages.test.ts` + `context-paging-walk.test.ts` | wrong cut, gap/overlap/reorder, >28,000 page, non-line-break cut | minutes | edit context-pages/context-build |
| 2 | `bun test ./.claude/hooks/tests/context-pages.test.ts` | missing/wrong fingerprint, missing page-past-end line | seconds | fingerprint format change |
| 3 | `bun test ./.claude/hooks/tests/context-pages.test.ts` + `handoff-fit.test.ts` | silent pass on oversize, missing reason word/fields, stdout leak | seconds | fit rules or refusal format |
| 4 | `bun test ./.claude/hooks/tests/slot-render.test.ts` + `page-line-contract.test.ts` | slot render not paged, wrong worker line count not refused | seconds | render path or page-line shape |
| 5 | `bun test ./.claude/hooks/tests/page-line-contract.test.ts` | missing/extra/unordered page line, non-`bun ` line | seconds | any SKILL.md inject line |
| 6 | `bun test ./.claude/hooks/tests/page-line-contract.test.ts` | `Bash(bun:*)` absent, page line not starting `bun ` | seconds | settings.json allow list |
| 7 | `bun test ./.claude/hooks/tests/context-paging-walk.test.ts` | real route/phase/extension/batch over 10 pages, missing near-limit warning, over-long source line | minutes | routes, blueprints, extensions, injected sources |
| 8 | `bun test ./.claude/hooks/tests/page-line-contract.test.ts` + grep | contract missing ten-page/Claude-Code sentence, marker wording survives | seconds | contract doc edits |
| 9 | `bun run hooks:selftest` | pager stage absent from spine, constants duplicated | minutes | any unit lands |

Whole-run checks the brief names: `bun run hooks:selftest` (criterion 9 spine). `bun run hooks:verify` stays the enclosing gate since `hooks:verify:core` already runs `hooks:selftest`. No `merge_checks` added.

## Acceptance and verification

- Implementation proves each criterion by the proof command above, run in the worktree; `bun run hooks:selftest` and `bun run hooks:verify` green at the end.
- No live model run in this leaf (standing design): P1 and 34b prove host delivery; context-acceptance owns live cases.
- Credential check: `akrogon status paged-injection` shows no `Missing:` vars; `readiness.yaml` lists no inputs/produces/grants. No human blocker.

## Doc checklist

Affected docs, one line each: `.claude/workflow/skill-shape-contract.md` (ten-page contract, marker deletion, Claude-Code sentence); `.claude/workflow/orchestrator.md` (single-`!` claims at lines ~9, ~32); `.claude/workflow/orchestrator/handoff-schema.md` (lines ~100, ~310); `.claude/workflow/orchestrator/invoke-contract.md` (lines ~10, ~129); `.claude/skills/AREA.md` (line ~17); `.claude/skills/_shared/subroutines/loading/kit-quickref.md` (line ~14). All 72 SKILL.md files change by page-line rewrite (criterion 5), not prose.

## Conflicts (design wins, noted for review)

None found. Brief and design agree on all surfaces.

## Implementation notes

Decided 2026-10-05 during implement (refines choices plan.md left open; changes no locked decision):

- `isSlotSkillName`/`SLOT_SKILL_PATTERN` import from `.claude/hooks/infrastructure/hook-state-tracking.ts` (`hook-state.ts` re-exports its family; validator code already imports sibling infrastructure modules).
- The validator receives the handoff file path through a new optional field `handoffPath` on `HandoffValidationContext`; the enforcement rule sets it from `invocation.handoffPath`. Callers that pass no context (`validate-handoff.ts` script, tests) skip the fit step.
- Page lines carry the route name position only for the non-render form when the skill uses one: today's lines pass no `route-name` arg, so the emitted shape is `inject-context.ts <skill> "$ARGUMENTS" --page N` everywhere; `--render <slot> "$ARGUMENTS" --page N` for slot skills.
- New hook tests land under `.claude/hooks/tests/` so `bun run hooks:selftest` (which runs `bun test --isolate ./.claude/hooks/tests`) and `hooks:verify:core` pick them up with no package.json change.
- `akrogon`'s `src/test-files.ts` path rule matches every `.claude/hooks/tests/*.test.ts` file: commits changing an existing test file end with a `Test-Change: <path> <source and reason>` trailer; new test files need none.
- U6 owns `.claude/hooks/tests/slot-render.test.ts` and (only where the page flag changes behavior) `.claude/hooks/tests/inject-context.test.ts` edits in addition to `context-pages.test.ts`; U1 commits land first, so U6's expectations match the shipped CLI.
