# Review A — architecture-source-checks

Slot: A
Phase: check.review
Branch head reviewed: 69c1231c6 (test 33ee200cef -> impl 8760ee46c6 -> 4bf540fe92 -> 7283e9e4cc -> trailer chore)

## Scope check

Diff against AKROGON_BASE (e8ba3d4cd9): 55 files, +364/-1393. Every changed path sits inside the plan's owned list:
`.claude/skills/dev-build-astro/{scripts,lib/architecture,subroutines,libraries,kit,test,verification-gates.json}`,
`.claude/hooks/tests/deferred-gates-enable.test.ts`, `package.json`. No out-of-scope edits; the known-stale
unowned files (`build-verify.md`, `content-rendering-helpers.md`, `apply-change.md`, `markdown-field-coverage.md`)
were left untouched as planned.

## Verification commands run (this seat, on HEAD 69c1231c6)

- `node .claude/skills/dev-build-astro/scripts/verify-astro-architecture.js --self-test-source-checks` -> 11/11 PASS
- `node .claude/skills/dev-build-astro/scripts/generate-status-pages.mjs --self-test` -> PASS (incl. new fixture N: 404 binds noIndex + StatusPanel, imports own data, seeded copy)
- `bun .claude/skills/dev-build-astro/scripts/verify-astro-data-granularity.js --self-test` -> PASS (large-json-passes case)
- `akrogon verify` -> reuse receipt, tree b07702dffbe4bc (same tree as the recorded green verify at 7283e9e4cc)

## Criterion observations

- C1 removals: checks 10/11/12/13/24 functions deleted, runner imports and Check blocks gone, header comment
  updated, check 17 trimmed to strategy markup arms, granularity cap removed (report-only largest-JSON list).
  Grep for removed function names, `--- Check N` headers, `url-synthesis-check`, `route-source-fixtures`,
  `--max-json-kb`, `blocks[0]`, `substring(0,` across the skill: clean apart from the two leftovers under F1/F2.
- C2/C3 records: `COMPONENT-CHOICE` line lives in component-build.md "Component Output"; `EVIDENCE-CHOICE` step
  in whole-skill-default.md replaces the <50% HALT, <90% WARN kept. Instruction-bound only — report.md already
  names that no run under this leaf produced a record; no fabricated record. Matches the criterion's wording.
- C4: check 7 prints `Component coverage: N/M (X%)`, always ok:true, no `strict` coupling; kept red-proof exists
  as `coverage-ratio-normal` / `coverage-ratio-strict` cases.
- C5: `generate-status-pages.mjs` emits `src/pages/404.astro` + `src/data/pages/404.json` unconditionally as
  first target, `not-found` STATUS_COPY, `noIndex={true}` + `<StatusPanel>`, preserved-file guard kept
  (`noIndex` grep applies to 404 like form-error). Finalize Steps 2-4 collapsed into a pointer at Step 8;
  checklist updated. `404-emitted-passes` self-test proves the generated page passes checks 2/3.
- C6: named in report.md — nothing mechanical catches a truncated built page; markdown-leak-dist catches raw
  markdown only.
- C7: fail-first test commit 33ee200cef precedes implementation; intended-red recorded; this seat re-proved
  kept checks fail via the self-test cases (check1/check4/check9/check17/checks2+3 all `[FAIL]` blocks).
- Check-number preservation: surviving headers 1,2,3,4,5,7,8,9,14,15,16,17,18,19,20,21,22,23,25,26,27,28,29
  unrenumbered; gaps where removals landed.

## Findings

- F1 (Nit): `.claude/skills/dev-build-astro/test/mpa-navigation/run.js:297` still passes
  `--max-json-kb 200` to verify-astro-data-granularity.js. Dead arg — the script's positional arg parse
  never reaches it and `--dist-root` is parsed separately — but it advertises a removed flag inside a kept
  test invocation.
- F2 (Nit): `.claude/hooks/tests/build-routes.test.ts:44` `OUT_OF_SCOPE` still excludes
  `test/route-source-fixtures/fail-template-href-from-slug/`; that fixture tree was deleted in this leaf, so
  the exclusion is dead. Test still walks correctly.
- F3 (Nit): `kit/contracts.md` §D item 1 lost the `src/utils/section-content.ts` canonical-reader sentence.
  The mandate still lives in page-assembly.md and finalize, and kit/README.md still names the helper, so the
  contract is not ambiguous — noted because the deletion was collateral of the truncation sentence removal.

## Disagreement candidates

None. Removed checks were verdict REMOVED in plan.md D1 with per-check reasons; kept checks (1,4,9,17-trimmed,
2,3,5) carry literal contract/rule-text sources named in the plan.

## Verdict

**Pass.** The leaf removes exactly the sourceless checks, keeps and trims the contracted ones, moves 404
emission to the status-pages generator with a self-test proving contract conformance, and records the C6 gap.
F1-F3 are nits; none block. Repair owner may fold F1/F2 (one-line test-file edits, would need Test-Change
trailers) or leave them; they do not change verdict.
