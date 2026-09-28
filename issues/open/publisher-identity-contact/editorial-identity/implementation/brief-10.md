# Brief U10: repair F1 supplied_facts {} mismatch + N1 doc line (check.fix round 1)

## 1. Goal

Repair review-A finding F1 (brief criterion 4 / plan D5): a legal config `supplied_facts: {}` is threaded verbatim into briefs, which reject it (`minProperties: 1`), halting `BRIEF_SCHEMA_INVALID`. Implement the plan's round-1 repair note (normalize-to-absent). Also fix N1 (both reviews): the stale allowlist provenance line in `page-kind-about.md`.

## 2. Numbered acceptance criteria

- UC1 `content-weaver-contract.ts` exports `normalizeSuppliedFacts(facts: SuppliedFacts | undefined): SuppliedFacts | undefined` returning `undefined` for `undefined` and for `{}` (no own enumerable keys), and the input unchanged otherwise. Unit tests cover all three cases.
- UC2 `siteInputs` in `prepare-briefs.ts` normalizes its `suppliedFacts` parameter at entry; `loadSite` in `verify-network.ts` normalizes at entry. No other call-site changes: `briefJson`, allowlist building, `SiteCtx`, and `repairBrief` fallbacks automatically see the normalized value.
- UC3 Regression proof: a config/site carrying `supplied_facts: {}` flows through prep producing briefs with NO `supplied_facts` key and no halt, and through a repair-brief fallback likewise. Implement at the most direct testable level (normalizer unit tests plus at least one test through the `siteInputs`→`briefJson` path and one through the `loadSite`→`repairBrief` fallback path with `{}`-originated input). Red first: prove the new tests fail on the unmodified readers.
- UC4 N1: `page-kind-about.md` `proper_noun_allowlist[]` line no longer claims entries come "from `persona_path`"; it names the brief's `proper_noun_allowlist` field (built from dossier geography, `supplied_facts.author_name`, and persona credentials/affiliations). One line only.
- UC5 No criterion weakened: config schema still accepts `{}` (D5 interface unchanged), brief schema still requires `minProperties: 1`, all existing tests pass unmodified except where the repair itself changes asserted behavior (none expected).

## 3. Read-first list

- `review-A.md` F1/N1 in the leaf folder (exact defect + reproduction)
- `plan.md` "Repair notes (check.fix round 1)" (binding decision: normalize-to-absent)
- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` (`SuppliedFacts` type, allowlist helper; copy existing helper style)
- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` (`siteInputs` entry, `briefJson` spread)
- `.claude/skills/write-satellite-content/scripts/verify-network.ts` (`loadSite` entry, `repairBrief` fallbacks)
- Skill folder `ponytail.md` at `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Open the reference index only for a gap in this list.

## 4. Change list and needed interfaces

Owned paths: `scripts/content-weaver-contract.ts` (helper + unit tests in its test file), `scripts/prepare-briefs.ts` (one-line entry normalization + regression test), `scripts/verify-network.ts` (one-line entry normalization + regression test), `subroutines/targeted/page-kind-about.md` (N1 line).

Prerequisites landed: U1-U9 (all). Consumed output: none. Shared test resource: none.

```ts
normalizeSuppliedFacts(facts: SuppliedFacts | undefined): SuppliedFacts | undefined
// undefined -> undefined; {} -> undefined; otherwise facts unchanged
```

## 5. Do-not, reasons and exceptions

- Do not touch either schema file: D5/D7 shapes are locked; `{}` stays legal config and stays rejected in briefs, with normalization bridging them. Exception: none.
- Do not strip or alter whitespace-only field values: out of scope for F1 (downstream already neuters them); only `{}` normalizes. Exception: none.
- Do not weaken any test: the repair adds passing paths, it must not loosen existing assertions. Exception: none.
- Do not touch other files (generator, planner, renderer, other docs): sibling surfaces are green. Exception: none.
- Do not change plan scope or an interface: return a mismatch with evidence to B instead. Exception: a revised brief from B authorizing the change.
- Restated: schemas stay frozen so contracts hold; whitespace stays untouched so the diff stays minimal; tests stay strict; sibling files stay clean; scope changes go back to B.

## 6. Ordered steps

1. UC1: add the helper + unit tests (red: helper missing; green: pass).
2. UC2: apply at both reader entries (two one-line edits).
3. UC3: add regression tests through both paths (red on unmodified readers: stash the UC2 edits to prove, then restore; or assert-first against a local revert).
4. UC4: fix the N1 line.
5. UC5: run the full owned test files; confirm zero modifications to existing assertions.
6. Run section 7 commands.

Advisory size: about 5 files and under 12 turns.

## 7. Commands

Run from the worktree root. Install once first: `bun install`.

- Targeted: `bun test` with `./` prefixes on `content-weaver-contract.test.ts`, `prepare-briefs.test.ts`, `verify-network.test.ts`, `content-batch-schemas.test.ts`.
- Changed-test: `export AKROGON_BASE=dfaefb46b201595bb2f136ed9a938b83f65d3175; : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`.

## 8. Done-when, evidence and report

Done when UC1-UC5 hold, both commands pass, and the worker commits only its owned paths on the detached worktree with message `editorial-identity u10: normalize empty supplied_facts, about doc line`. Return the commit id, pasted command results, and the four lines below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
