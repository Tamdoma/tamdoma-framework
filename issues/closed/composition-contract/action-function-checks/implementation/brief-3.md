# Sub-brief 3: validator Gate 13 + rule-removal in verifiers and fixtures

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/action-function-checks-u3

## 1. Goal

Rewrite the finalize validator's Composition Structure gate (geo only), add Gate 13 Action Function, and remove the terminal rule from both fixture verifiers, the aggregation test, and the composition-rules fixtures. Implements plan D1, D9, D10-first-half.

## 2. Numbered acceptance criteria

1. `composition-validator.md`: Gate 10 drops item 1 (CTA-terminal), keeps the geo-surface item; report Composition Structure section drops the CTA line, keeps geo; validation checklist drops the terminal item. New Gate 13 Action Function documents the CLI invocation `bun .claude/skills/design-create-compositions/scripts/check-candidate-bindings.js <composition> <content_path> <component_map> <asset_root> <ia_pages> [--phone V] [--email V] [--forms-config P] [--intake-root R]`, the rule list (`placeholder-target`, `contact-mismatch`, `action-missing`, `form-provenance`, fragment `unresolved-ref`), the per-member-page loop, `delivery-unverified` record semantics (printed, never a finding, exit 0), business-contact sourcing (agent reads the business profile lane per `_shared/business-data-discovery.md`, e.g. `business/info.md`), plus report + checklist additions.
2. `verify-composition-rules-fixtures.js`: `validateCtaTerminal` + its call + `CTA_TERMINAL_MISSING` docs assertion + the two fixture names removed; all other validators byte-identical in behavior.
3. `verify-canonical-section-coherence-fixtures.js`: `CTA_TERMINAL_MISSING` dropped from the docs-code list; nothing else changes.
4. `test/aggregation.test.ts`: `cta-terminal-negative` swapped for `geo-surface-multiple-negative` in both the break list and the output assertion (two-failure aggregation property preserved).
5. `kit/fixtures/composition-rules/`: `cta-terminal-negative.json` and `conditional-cta-negative.json` deleted (assert the removed rule 17; absence now legal). Three new `expectedHalt: null` positives added: early-form contact page (form section order 2, details sections after), hero-only-action page (sole CTA props on the hero section), policy page with no sales CTA. Each new fixture keeps geo/orphan/background clean so it passes for the right reason.
6. `bun run test:composition-rules`, `bun run test:canonical-section-coherence`, and `bun test ./.claude/skills/design-create-compositions/test/aggregation.test.ts` all exit 0. `grep -rnE "rule 17|Rule 17|CTA_TERMINAL_MISSING"` over all owned paths returns nothing.

## 3. Read-first

- Leaf `plan.md` D1, D8–D10.
- `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md` (Gates 10/12, report, checklist).
- Both verifier scripts + `test/aggregation.test.ts` + one kept fixture (e.g. `positive.json`) as the JSON shape pattern.
- Ponytail: `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owns (U3 only):
- `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md`
- `.claude/skills/design-create-compositions/scripts/verify-composition-rules-fixtures.js`
- `.claude/skills/design-create-compositions/scripts/verify-canonical-section-coherence-fixtures.js`
- `.claude/skills/design-create-compositions/test/aggregation.test.ts`
- `.claude/skills/design-create-compositions/kit/fixtures/composition-rules/` (2 deletes, 3 adds)

CLI invocation quoted from this brief §2.1 (plan-fixed; U1 implements it). Wave: 1 of 2. Must land first: nothing. Shared test resource: none.

## 5. Do-not, reasons and exceptions

- Do not touch guidance docs (U2), modules/CLI (U1), or the action-check suite (U4). Return a mismatch with evidence instead.
- Do not weaken geo/orphan/background validators or fixtures.
- Do not add new negatives to the composition-rules suite — unwired/placeholder/broken-target negatives belong to U4's suite.
- Reasons: single-owner surfaces; composition-rules suite proves structure only. Exception to any: a revised brief from A authorizing the change.

## 6. Ordered steps

1. Read the read-first files. (AC all)
2. Edit the validator doc per AC1. (AC1)
3. Edit both verifiers + aggregation test per AC2–4. (AC2–4)
4. Delete the 2 fixtures (record reasons in the report), add the 3 positives per AC5. (AC5)
5. Run AC6 commands + section 7 command. (AC6)

Advisory size: ~9 files, ~36 turns.

## 7. Commands

Changed-tests command (run in the worktree):
`AKROGON_BASE=08a6c3a0de7de59c3dccbacaabbee0e68f7523a0 bun run hooks:parity && bun run contracts:verify`

Plus the AC6 commands. Install first if `node_modules` is absent: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile'`.

## 8. Done-when, evidence and report

All changes committed on detached HEAD, AC1–6 hold with pasted outputs. Commit: `feat(action-function-checks): Gate 13 and terminal-rule removal from validator and fixtures` with `Test-Change:` trailers for `.claude/skills/design-create-compositions/test/aggregation.test.ts` (swapped one named negative fixture, no expectation change), `kit/fixtures/composition-rules/cta-terminal-negative.json` (deleted: asserted removed rule 17), and `kit/fixtures/composition-rules/conditional-cta-negative.json` (deleted: same). Report the four lines.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
