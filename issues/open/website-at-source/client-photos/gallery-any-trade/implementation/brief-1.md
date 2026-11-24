# Brief 1 — coverage trigger per-row (U1)

## 1. Goal

Make `comp-section-client-gallery` required for every PLB/SAB site with a SERVICE page regardless of industry (including absent), while `comp-section-service-area-grid` keeps its four-trade gate. Plan decisions D1, D2, D3, D9 (the `gap-analysis.md`/`SKILL.md` part).

## 2. Numbered acceptance criteria

1. `bun .claude/skills/design-create-components/scripts/verify-local-business-coverage.ts` exits 0: `plb-pest-control-positive` and `plb-cleaning-positive-gallery` and `plb-no-industry-positive` each yield `["comp-section-client-gallery"]` only; `plb-plumbing-positive` still yields both components; `b2b-negative-scope` and `plb-plumbing-negative-no-detail` yield `[]`.
2. `kit/contracts.md` Local-Business Coverage Contract table: gallery row Industry Trigger cell reads `Any`; grid row keeps `plumbing\|hvac\|electrical\|roofing`. Preamble and Classifier rules rewritten: `industry` is read only by rows whose Industry Trigger is not `Any`.
3. `gap-analysis.md` Step 3.7: the `industry` early-exit applies to the service-area-grid row only; gallery row needs scope PLB/SAB + a SERVICE page. Its frontmatter `business_scope`/`industry` descriptions say industry gates the grid only. Its Validation checklist line "when `business_scope`, `industry`, and `pages` satisfy the Local-Business Coverage Contract trigger" still holds verbatim (row satisfaction is defined by the table).
4. `design-create-components/SKILL.md` frontmatter `business_scope` and `industry` descriptions say the four trades trigger the service-area grid; the gallery needs scope + SERVICE pageType only.

## 3. Read-first list

- `.claude/skills/design-create-components/scripts/verify-local-business-coverage.ts` (whole file; the `runFixture` registry and `FixtureResult.negative` were already changed by the test commit — do not touch them)
- `.claude/skills/design-create-components/kit/contracts.md` (Local-Business section, lines ~110–135; the e-commerce table above uses `Any` cells as the convention to copy)
- `.claude/skills/design-create-components/subroutines/analysis/gap-analysis.md` (frontmatter, Input table `industry` row, Step 3.7, Validation checklist)
- `.claude/skills/design-create-components/SKILL.md` (frontmatter `business_scope`/`industry` descriptions only)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths (edit nothing else):

- `.claude/skills/design-create-components/scripts/verify-local-business-coverage.ts`
- `.claude/skills/design-create-components/kit/contracts.md`
- `.claude/skills/design-create-components/subroutines/analysis/gap-analysis.md`
- `.claude/skills/design-create-components/SKILL.md`

Concrete edits in the verifier:

- `interface Handoff.inputs.industry` → `industry?: string`.
- Delete `const localBusinessIndustries = new Set<string>([...])` (the table trigger already gates the grid; `triggerContains` compares full tokens).
- In `rowIsSatisfied`: keep `localBusinessScopes.has(businessScope as BusinessScope)`, `triggerContains(row.businessScopeTrigger, businessScope)`, `normalizePageType(row.pageTypeTrigger) === "service" && pageTypes.has("service")`. Replace the two industry conjuncts with a per-row guard: when `row.industryTrigger !== "Any"`, require `typeof handoff.inputs.industry === "string" && triggerContains(row.industryTrigger, handoff.inputs.industry.toLowerCase())`; an `Any` cell imposes no industry check. Keep the function a single boolean expression or extract a tiny `industrySatisfied` helper — smallest diff.
- Nothing else in the file changes: `parseContractRows`, `triggerContains`, `runFixture`, `negativeIds` (already lands in the test commit under you).

In `kit/contracts.md`:

- Gallery row cell `plumbing\|hvac\|electrical\|roofing` → `Any`.
- Preamble sentence currently reads "When `handoff.inputs.business_scope` is `PLB` or `SAB`, `handoff.inputs.industry` is one of the picker-supported local-business industries, and the IA page metadata includes at least one page with pageType `SERVICE`…" — rewrite so the shared preconditions are scope + SERVICE page, and industry is evaluated per row (grid only).
- Classifier rules: adjust the "Treat industry matches as lowercase…" and "Read only…" bullets so industry reads are row-scoped (`Any` = no industry condition).

In `gap-analysis.md`:

- Step 3.7: keep the scope exit and the SERVICE-page exit; rewrite the industry exit so it names the service-area-grid row only ("If `industry` is not `plumbing`, `hvac`, `electrical`, or `roofing`, the `comp-section-service-area-grid` row is unsatisfied; the `comp-section-client-gallery` row still applies."), and the "When all three trigger groups match" bullet becomes per-row evaluation.
- Frontmatter `description:` lines for `business_scope` and `industry` and the Input-table `industry` row: say the four trades trigger the service-area grid; the client gallery requires PLB/SAB plus a SERVICE page regardless of industry.

In `SKILL.md`: same two frontmatter `description:` strings, same wording.

Interfaces: `ContractRow` unchanged; `triggerContains(trigger, value)` unchanged; `Handoff.inputs.industry` becomes optional; `FixtureResult`/`runFixture` registry already updated in the test commit — do not edit them.

## 5. Do-not, reasons and exceptions

- Do not edit `runFixture`, `FixtureResult.negative`, `negativeIds`, the fixture list, or any fixture JSON — the test side already landed; a planned test that stays red with correct product code is a mismatch returned to A.
- Do not touch files outside the four owned paths — sibling workers own `extract-unit-specs.md`, the coherence runner, validator docs and schemas; return a mismatch instead of crossing.
- Do not renumber unrelated table rows or restyle the table.
- Never run `git stash` (shared across worktrees); to compare against base use a second worktree. To set work aside, commit as WIP, then `git reset --soft <creation commit>` and make one final commit before returning.
- Return a mismatch with evidence instead of changing scope or interfaces; the exception is a revised brief from A.

## 6. Ordered steps (≈4 files, ≈20 turns)

1. `verify-local-business-coverage.ts`: `industry?: string`, delete `localBusinessIndustries`, per-row industry guard in `rowIsSatisfied`. AC1.
2. Run `bun .claude/skills/design-create-components/scripts/verify-local-business-coverage.ts` — expect all PASS, exit 0. AC1 (was red before your change: three fixture FAILs; the run output is your fail-before/pass-after evidence).
3. `kit/contracts.md`: `Any` cell + preamble + classifier rules. AC2.
4. `gap-analysis.md`: Step 3.7 + frontmatter + Input table row. AC3.
5. `SKILL.md`: two frontmatter descriptions. AC4.
6. Re-run the verifier once (unchanged green) and `bun test --isolate ./.claude/skills/design-create-components/test/coverage-runner-aggregation.test.ts` (seed-breaking test; stays green).

## 7. Commands

- `bun .claude/skills/design-create-components/scripts/verify-local-business-coverage.ts`
- `bun test --isolate ./.claude/skills/design-create-components/test/coverage-runner-aggregation.test.ts`

Keep output via `akrogon run-check --name u1-coverage -- <cmd>` for the final green run and cite the printed `check u1-coverage: <exit> <path>` line.

## 8. Done-when, evidence and report

The verifier prints all-PASS and exits 0; the four files carry the edits above; one commit on detached HEAD at 8d6a2ab0d1. If you make WIP commits, squash them (`git reset --soft 8d6a2ab0d1` then one commit) before returning. A commit touching an existing test/fixture file needs a `Test-Change: <exact path> <source and reason>` trailer per file — your diff should touch none; if it does, cite each.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
