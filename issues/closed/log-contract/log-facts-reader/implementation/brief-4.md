# Brief 4 (U4): contract injection and template de-restatement

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/log-facts-reader-u4`

## 1. Goal

Deliver the facts contract text to every writer class and remove every template restatement of the old log format (plan D7, D8, N5): `buildContext` gains a `## Log facts` section rendered by `renderLogFactsContract()`; `contracts-verify.ts` gains a freshness check on `.claude/skills/_shared/log-facts-contract.md`; `invoke-contract.md` directs positional/script writers to the contract path; 12 batch SKILL.md files, the 4 impeccable phase subroutines, `skill-log-template.md`, `execution-log.md`, `common-boilerplate.md`, `_template/SKILL.md`, `skill-shape-contract.md`, `meta-create-skill` kit, and the `test-context-probe-batch` fixture SKILL.md stop restating the format.

## 2. Numbered acceptance criteria

1. `buildContext({skillName, handoffPath})` output for a batch slot render (`buildSlotRender('meta-batch-slot-1', <batch handoff>)`) and for a routed skill contains a `## Log facts` section whose body equals `renderLogFactsContract()` exactly — proven by a test asserting the section text.
2. `contracts-verify.ts` fails when `_shared/log-facts-contract.md` differs from `renderLogFactsContract()` output — a freshness check mirroring the `skillDependencies` stale-check pattern; proven by `bun run contracts:verify` passing on the committed doc and a deliberate-diff unit assertion (mutate a copy in temp, assert stale reported — reuse the script's existing test seams or assert via the report object if exported).
3. `invoke-contract.md`: the Step 7 paragraph that recites the Route/Coverage placement rules is replaced by a pointer to `/.claude/skills/_shared/log-facts-contract.md` plus one line that logs carry frontmatter facts per the contract; the Step 6 positional and `lane: script` paragraphs gain one line: writers log per `log-facts-contract.md`.
4. `skill-log-template.md` frontmatter gains `coverage`, `units`, `inventory`, `local_plans` (with one-line comments); the body keeps only free-prose guidance — no Route/`## Summary`/Coverage placement text.
5. Each of the 12 batch SKILL.md files (`arch-template-build-batch`, `design-compose-batch`, `design-shape-extraction-batch`, `design-variant-batch`, `dev-assemble-batch`, `dev-extract-batch`, `test-check-batch`, `test-meta-tag-batch`, `test-rendered-satellite-batch`, `test-schema-batch`, `write-batch`, `write-satellite-batch`) replaces its `Log format:` block with one line: `Log: write it to the handoff's \`outputs.log_path\` per the injected \`## Log facts\` section.` Keep the `Reply with exactly:` blocks unchanged.
6. `test-audit-design-impeccable/subroutines/phases/{composition-slot-audit,rendered-satellite-review,rendered-variant-review,whole-skill-default}.md`: drop `Route: <x>` and format directives; keep log path, run-directory and record-content instructions; add one line pointing at `log-facts-contract.md`.
7. `_shared/subroutines/logging/execution-log.md`: replace Route/Coverage/Required-Sections restatements with the frontmatter contract summary + link to `log-facts-contract.md` (keep the output-location section).
8. `_shared/common-boilerplate.md:182-225` and `_template/SKILL.md:306-325`: remove the Route/`## Summary`/`Coverage:` placement rules and checklist items; keep the return-format contract (`DONE`/`PARTIAL`, `Log:` path) and link the contract file.
9. `.claude/workflow/skill-shape-contract.md:166-186`: replace the two route/coverage sections with a link to `log-facts-contract.md` (keep the anchors or redirect their text — inbound links exist, so keep the anchors as link targets with the new short text).
10. `.claude/skills/meta-create-skill/kit/partitioned-skill-template.md` log section: point at the contract file instead of restating `Summary/Deliverables` contents.
11. `.claude/hooks/tests/fixtures/context-acceptance/test-context-probe-batch/SKILL.md`: `## Work` log instruction becomes "write a run log at the handoff's outputs.log_path per the injected `## Log facts` section" (drop the inline `status: success`/`result: done` prescription — the contract carries it).
12. New `.claude/hooks/tests/log-facts-contract.test.ts`: (a) `buildContext` output contains `## Log facts` equal to `renderLogFactsContract()`; (b) `log-facts-contract.md` bytes equal the renderer output; (c) the freshness check in `contracts-verify` reports stale on a tampered doc (only if (2) exposes a callable/report seam — otherwise skip (c) and note it).
13. `bun run contracts:verify` passes; `bun test ./.claude/hooks/tests/log-facts-contract.test.ts` passes; `bun run hooks:typecheck` clean.

## 3. Read-first list

- `.claude/skills/_shared/scripts/context-build.ts` (`buildContext` at :124, section() helper :205-220, `buildSlotRender` at :306 — the contract section is emitted unconditionally so it survives `--render`)
- `.claude/hooks/infrastructure/log-facts.ts` (`renderLogFactsContract`; if absent, wait for A — U1 lands first)
- `.claude/workflow/scripts/contracts-verify.ts` (`skillDependencies` stale-check pattern, `generateYaml`/`collectSkillContracts` import seam)
- `.claude/hooks/tests/context-paging-walk.test.ts` or `slot-render-fit.test.ts` (how builds are asserted; copy the smallest pattern)
- `.claude/workflow/templates/skill-log-template.md`, `.claude/skills/_shared/subroutines/logging/execution-log.md`, `.claude/skills/_shared/common-boilerplate.md:180-230`, `.claude/skills/_template/SKILL.md:300-330`, `.claude/workflow/orchestrator/invoke-contract.md` (Step 6 :124-133, Step 7 Coverage paragraph), `.claude/workflow/skill-shape-contract.md:160-225`
- The 12 batch SKILL.md `Log format:` blocks (grep `^Log format:` under `.claude/skills/*-batch/`)
- `.claude/skills/test-audit-design-impeccable/subroutines/phases/` (4 files)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

`context-build.ts`: after the last section and before `sections.unshift`, `sections.push('## Log facts\n\n' + renderLogFactsContract().trim() + '\n')` — import `renderLogFactsContract` from `'../../../hooks/infrastructure/log-facts'` (same relative style as the existing `handoff-route` import). Verify the section lands inside the paginated build (it does — `paginate` splits `result.text`).

`contracts-verify.ts`: add a `logFactsContract: { stale: boolean; firstDiffLine: number | null }` report field (or fold into `skillDependencies` pattern): read committed `.claude/skills/_shared/log-facts-contract.md`, compare to `renderLogFactsContract()`, non-zero exit or report entry when stale, matching how the deps check surfaces. Keep the exit behavior consistent with the existing stale handling.

Doc edits are surgical line replacements — preserve surrounding structure, keep `See:`-style links where a reader needs the contract path.

## 5. Do-not, reasons and exceptions

- Do NOT touch `log-facts.ts`, gate or consumer hooks, `batch-lane.ts`, `index.ts`, or `validate-log-route.test.ts` — other units own them.
- Do NOT restate the contract anywhere: every doc links `/.claude/skills/_shared/log-facts-contract.md`, never paraphrases the field list.
- Do NOT change skill frontmatter (models, allowed-tools, routes) — instructions text only.
- Do NOT delete the batch skills' `Reply with exactly:` blocks.
- Exception request: if a doc's retired text is load-bearing for an unrelated rule (e.g. `pending_log_read` behavior), keep that line and note it in the report.
- If `contracts-verify.ts` has no usable seam for a tamper-test, skip criterion 2's deliberate-diff assertion and note it — do not refactor the script to invent one.

Reasons restated: the contract text has one source; instructions are surgical and never touch wiring.

## 6. Ordered steps

1. `context-build.ts` section + `log-facts-contract.test.ts` (fails before the section exists — record fail-first paste).
2. `contracts-verify.ts` freshness check; regen the doc if needed (`bun -e` write of `renderLogFactsContract()` output — it should already exist from U1).
3. `invoke-contract.md`, `skill-shape-contract.md`, `skill-log-template.md`, `execution-log.md`, `common-boilerplate.md`, `_template/SKILL.md`, `partitioned-skill-template.md`.
4. The 12 batch SKILL.md `Log format:` blocks + the 4 impeccable phase subroutines + `test-context-probe-batch` fixture.
5. Run `bun test ./.claude/hooks/tests/log-facts-contract.test.ts`, `bun test ./.claude/hooks/tests/context-paging-walk.test.ts ./.claude/hooks/tests/slot-render-fit.test.ts ./.claude/hooks/tests/handoff-fit.test.ts`, `bun run contracts:verify`, `bun run hooks:typecheck`, `AKROGON_BASE=09f8b8047c826a5cc98d1d02b925427b3afcc062 bun run hooks:parity`.
6. Commit: `log-facts-reader U4: inject log-facts contract, templates stop restating the format`. The new test file needs no trailer; the fixture SKILL.md edit is a test fixture — add `Test-Change: .claude/hooks/tests/fixtures/context-acceptance/test-context-probe-batch/SKILL.md log instruction now defers to the injected contract (leaf's live proof exercises this file)`.

Advisory size: ~20 files but most are one-line doc edits, under 50 turns.

## 7. Commands

```
bun test ./.claude/hooks/tests/log-facts-contract.test.ts ./.claude/hooks/tests/context-paging-walk.test.ts ./.claude/hooks/tests/slot-render-fit.test.ts ./.claude/hooks/tests/handoff-fit.test.ts
bun run contracts:verify
bun run hooks:typecheck
AKROGON_BASE=09f8b8047c826a5cc98d1d02b925427b3afcc062 bun run hooks:parity
```

`bun install --frozen-lockfile` first if `node_modules` is absent.

## 8. Done-when, evidence and report

Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
