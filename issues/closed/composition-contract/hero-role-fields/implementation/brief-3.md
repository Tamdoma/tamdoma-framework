# Brief-3: U3 eyebrow-restraint contract and validators (hero-role-fields)

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/hero-role-fields-u3
Plan: /home/ivan/Work/infra/tamdoma/framework/issues/open/composition-contract/hero-role-fields/plan.md (D1, D3, D4)

## 1. Goal

Eyebrow becomes optional in framing gates, fixtures, and docs, and the section-shape contract states the writer-bound hero display rule (plan D1, D3, D4).

## 2. Numbered acceptance criteria

1. A service-area-grid section without an eyebrow passes Gate 9 and the coherence verifier; required framing is headline plus subhead. A new no-eyebrow pass fixture proves it.
2. Every fixture that requires eyebrows is deleted with its reason; the coherence suite passes: `bun run test:canonical-section-coherence`.
3. `sections:scan`, `test:section-required-fields`, and `test:composition-rules` still pass (vocabulary and required_fields untouched).
4. `test_changed` from section 7 passes.

Fixture deletions cite brief criterion 5 (framework stops forcing section eyebrows) as the contradicting source. New fixture needs no cited source.

## 3. Read-first list

- Plan D1, D3, D4 and the docs-affected lines for the owned files.
- Design "Eyebrow restraint (14b 2a)" paragraph.
- Owned files: composition-validator.md Gate 9, verify-canonical-section-coherence-fixtures.js framing block, one existing coherence fixture pair (positive plus negative) as the copy pattern, canonical-data-sources.md framing table, both canonical section docs, section-shape-contract.ts hero and service-area-grid rows, section-shape-contract.md Required-Field Enforcement.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.
- Open the repo index only for a gap in this list.

## 4. Change list and needed interfaces

Must land first: none. Paths owned: the files below, nothing else. Shared test resource: none. Wave 1 of 3.

- `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md`: Gate 9 framing text, eyebrow optional.
- `.claude/skills/design-create-compositions/scripts/verify-canonical-section-coherence-fixtures.js`: FRAMING_REQUIRED_FIELDS drops eyebrow; literal-keys halt stays for service-area-grid props.
- `.claude/skills/design-create-compositions/kit/fixtures/canonical-section-coherence/`: add no-eyebrow pass fixture; delete eyebrow-requiring fixtures with reasons.
- `.claude/docs/canonical-data-sources.md`: framing output shape marks eyebrow optional.
- `.claude/skills/design-create-components/libraries/canonical-sections/client-gallery.md` and `service-area-grid.md`: eyebrow optional framing, verifier text matches.
- `.claude/skills/_shared/schemas/section-shape-contract.ts` and `.md`: hero writer_pattern plus extractor_projection per D1/D3 (hook is the display line in the subheadline slot, props never fill missing writer lines); service-area-grid eyebrow optional. Field vocabulary and required_fields arrays stay byte-identical.

## 5. Do-not, reasons and exceptions

- Do not touch extraction code, the composer build subroutines, Gate 12, or candidate-binding code. Other units own them.
- Do not change any required_fields array or field vocabulary list. Only prose pattern/projection text and the framing-required set change.
- Do not add a literal escape for service-area-grid props. PropsSource-only stands.
- Do not change scope or an interface on a conflict. Return a mismatch with evidence instead; the exception is a revised brief from A authorizing that change.

Restated: gates plus fixtures plus docs only, vocabulary frozen, propsSource-only stands, mismatch over scope change unless A revises this brief.

## 6. Ordered steps

1. Read Gate 9, the verifier framing block, and one fixture pair (criteria 1-2).
2. Edit the verifier plus Gate 9 text; add the no-eyebrow pass fixture; delete eyebrow-requiring fixtures with reasons (criteria 1-2).
3. Edit canonical-data-sources.md plus both canonical section docs (criterion 1).
4. Edit section-shape-contract.ts plus .md prose only (criterion 3).
5. Run `bun run test:canonical-section-coherence`, `bun run sections:scan`, `bun run test:section-required-fields`, `bun run test:composition-rules`, then section 7 (criteria 2-4). Commit only this chunk.

Advisory size: about 8 files and under 24 turns.

## 7. Commands

Run from the worktree root with the supplied base (worker installs dependencies via this command before any other test):

```sh
export AKROGON_BASE=1d0f1c422d82de316c2ecaaf64b7ed20d33ce416
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

Plus the step-5 targeted checks. No other suite. Criterion proof belongs to A.

## 8. Done-when, evidence and report

Done when criteria 1-4 hold with pasted command results and deletion reasons. This repo has no `src/test-files.ts` path rule, so no Test-Change trailer applies.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
