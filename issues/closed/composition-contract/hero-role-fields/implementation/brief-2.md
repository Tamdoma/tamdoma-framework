# Brief-2: U2 composer instructions (hero-role-fields)

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/hero-role-fields-u2
Plan: /home/ivan/Work/infra/tamdoma/framework/issues/open/composition-contract/hero-role-fields/plan.md (D1, D4, D5)

## 1. Goal

Composer instructions carry approved visual literals by real prop names with missing-or-conflicting reporting, make service-area-grid eyebrow optional, give template workers approved evidence, and bind hero CTA without first-link invention (plan D1, D4, D5).

## 2. Numbered acceptance criteria

1. `page-composition.md` Step 6b extracts eyebrow-label and CTA literals by the component's real prop names from the approved mockup, reports a missing or conflicting literal, and never invents one.
2. Step 6c and template Step 4.5 keep the propsSource binding and require headline plus subhead, with eyebrow optional.
3. `template-composition.md` gives template workers approved component and design evidence inputs and binds hero CTA to the writer CTA line or an approved literal, never the first markdown link.
4. `test_changed` from section 7 passes, and `bun run test:composition-rules` still passes (existing composer contract unaffected).

Prose only, no test files change. Evidence is quoted post-edit text plus command output.

## 3. Read-first list

- The 2 owned files in section 4 (read fully before editing).
- Plan D1, D4, D5.
- Design "Producers (14 2a)" paragraph.
- Copy pattern: existing Step 6b extraction-rule plus binding-emission paragraphs for the new literal wording.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.
- Open the repo index only for a gap in this list.

## 4. Change list and needed interfaces

Must land first: none. Paths owned: the 2 files below, nothing else. Shared test resource: none. Wave 1 of 3.

- `.claude/skills/design-create-compositions/subroutines/build/page-composition.md`: Step 6b literal extraction (criterion 1); Step 6c eyebrow-optional framing binding (criterion 2).
- `.claude/skills/design-create-compositions/subroutines/build/template-composition.md`: worker evidence inputs (component map plus design evidence path, nullable like mockup_path), binding.shown hero guidance, Step 4.5 eyebrow-optional (criteria 2-3).

Binding shape for reference only: {consumer_id, sources, component, props: {prop: {ref} or {literal}}, shown}.

## 5. Do-not, reasons and exceptions

- Do not touch the finalize validator, Gate 12, candidate-binding code, or extraction code. Other units own them; cross-unit edits break the wave.
- Do not add a literal escape for service-area-grid props. That section keeps propsSource-only; literals apply to other custom sections.
- Do not change binding shape or the required-means-shown rule. The merged candidate-binding-check contract is frozen.
- Do not change scope or an interface on a conflict. Return a mismatch with evidence instead; the exception is a revised brief from A authorizing that change.

Restated: stay inside the 2 files, keep propsSource-only for service-area-grid, freeze binding shape, mismatch over scope change unless A revises this brief.

## 6. Ordered steps

1. Read both files fully (criteria 1-3).
2. Edit Step 6b literal extraction plus reporting (criterion 1).
3. Edit Step 6c and template Step 4.5 eyebrow-optional text (criterion 2).
4. Edit template worker evidence inputs plus hero CTA binding (criterion 3).
5. Run `bun run test:composition-rules` then section 7 (criterion 4). Commit only this chunk.

Advisory size: about 2 files and under 12 turns.

## 7. Commands

Run from the worktree root with the supplied base (worker installs dependencies via this command before any other test):

```sh
export AKROGON_BASE=1d0f1c422d82de316c2ecaaf64b7ed20d33ce416
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

Plus the step-5 targeted check. No other suite. Criterion proof belongs to A.

## 8. Done-when, evidence and report

Done when criteria 1-4 hold with quoted new text and pasted command results. This repo has no `src/test-files.ts` path rule, so no Test-Change trailer applies.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
