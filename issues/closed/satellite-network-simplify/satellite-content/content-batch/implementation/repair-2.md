# Repair brief R2: multi-swap assembly and AC15 test gaps

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/content-batch`. Run all commands from the worktree root. Fixes review-B F3 (reproduced live) and F5 (missing criterion-15 tests).

## 1. Goal

Make swap-mode assembly verify every applied dilutor idea on the page, and add the three missing criterion-15 tests (spanning ideas, mixed ideas, dilutor zero-occurrence rejection).

## 2. Numbered acceptance criteria

- R2.1 Assembly loops over ALL applied `dilutor_refresh` ideas in the brief: a two-swap repair body fixing only one swap refuses naming the residual `replace_url`; a body fixing both passes. Tests use real assembly runs.
- R2.2 Prep-plus-finalize test in the brief's shape: two dilutor ideas spanning pages 1-8 and 8-15 of one site yield two choice units; after valid choices, finalize applies both swaps, the shared page carries both new URLs, and verify's `dilutor_swap_pending` repairs for the set chunk in batches of at most 8 pages (drive the real repair chunking or assert group plus cap inputs to it).
- R2.3 Prep test: a refresh idea and a dilutor idea on the same page yield one page unit plus one choice unit.
- R2.4 Prep test: a dilutor idea with zero occurrences rejects `SOURCE_MISSING`, covering the placeholder URL and a link present in the manifest but absent from every current body.
- R2.5 All existing tests pass; the repro below runs green.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Leaf `review-B.md` F3 and F5, leaf `design.md` "Update cycle units" (swap-repair assembly rule)
- Repro: leaf `implementation/review-repro-multiswap.ts` (run it red before, green after)
- `scripts/assemble-page.ts` (`swapContext` and the swap branch), `test/assemble-page.test.ts` (AC5.6 block to extend), `test/prepare-briefs.test.ts` and `test/finalize-network.test.ts` (builders to reuse)
- Pattern to copy: the existing single-swap tests (extend to two ideas, do not replace).

## 4. Change list and needed interfaces

- `scripts/assemble-page.ts`: replace the first-match `swapContext` with a per-idea loop; each applied idea contributes its own residual-link and count-mismatch findings with the idea's URLs in the detail. Single-swap behavior byte-identical.
- `test/assemble-page.test.ts`: R2.1 cases.
- `test/prepare-briefs.test.ts`: R2.3 and R2.4 cases.
- `test/finalize-network.test.ts` (plus verify repair-chunk assertion where it fits): R2.2 case.

## 5. Do-not, reasons and exceptions

- Do not change single-swap outcomes, finding codes, or the swap trigger (applied outcome plus sources); only the loop cardinality changes. Exception: none.
- Do not touch finalize or verify logic; only their tests gain cases. Exception: none.
- Do not weaken existing swap assertions. Exception: none.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from B authorizing that change. Reasons restated: narrow loop change, test-only siblings, and assertion strength stay intact unless B revises this brief.

## 6. Ordered steps

1. Run the repro script; confirm the partial-repair acceptance (red).
2. Implement the loop with R2.1 tests; rerun the repro green.
3. Add R2.2, R2.3, R2.4 tests; run the skill test dir and the section 7 command.

Advisory size: about 5 files and under 20 turns; work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

```bash
export AKROGON_BASE=a96cd9eaf48495ec5b1bf7285256752d650adfed
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when R2.1-R2.5 hold with pasted red/green output.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
