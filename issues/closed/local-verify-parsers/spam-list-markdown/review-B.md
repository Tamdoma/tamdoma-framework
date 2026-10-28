# Review B: spam-list-markdown

Phase: check.review, initial blind review, 2026-10-28.

Base: `9bc689ee5452d656d6532942cd01aa215794d6f3`

Reviewed head: `ce6ec019e818119d6eff423b58e916615325c25a`

Verdict: **ready**. No Fixes, Nits, unresolved questions or operator actions.

## Scope and contracts

Reviewed the brief, design, plan, implementation report, standing design, both commits and the entire base-to-head diff. The worktree is clean. No peer review was read.

The production change uses the installed markdown-it parser to find the first `text` fence after the `Detection list` h2, stopping at the next h1/h2. Phrase splitting, trimming, lowercasing and token derivation remain unchanged. Missing sections, missing fences and zero resulting phrases refuse with the kit basename. The alternate directory flag reaches both directory enumeration and file reads through the existing CLI flag parser. The existing `RebuildRefusal` handler supplies the required exit and HALT surface.

Opened `docs/reference-index.md`, the spam-signals README and resolver index, and `subroutines/analysis/toxicity-tiering.md`. Existing documented builder invocation, kit ownership and refusal behavior remain valid. The CLI header documents the added flag. No AREA.md, index pointer, dependency, runner configuration, existing assertion or lesson changed.

## Done-criteria and evidence

| Criterion | Evidence reviewed | Result |
|---|---|---|
| 1: CRLF checks and LF parity | The boundary test compares all six output artifacts, with nonempty spam classification and an uploadable domain. The source kit files currently have LF only, verified by byte counts. The isolated-copy case converts the kit to CRLF and runs all four named checks using argv matching package.json. Its recursion sentinel skips only the copy-creating case inside that copy. | Proven on the reviewed head. |
| 2: missing/empty list refusal | Four real CLI cases cover missing section, missing fence, empty fence and whitespace-only fence, asserting exit 2, `kit_resolution_miss` and the affected basename. | Proven on the reviewed head. |
| 3: other-section fences excluded | Real CLI cases place the stray fence before and after the detection section, and verify only the detection-list host appears in disavow output. The implementation also explicitly stops at peer/higher headings. | Proven on the reviewed head. |

Read the retained logs with `akrogon log`:

- `check disavow-build: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/local-verify-parsers/spam-list-markdown/implementation/check-disavow-build-1793143020253-3681807.log` — 23 pass, 0 fail, including all new cases and the four-check CRLF copy.
- `check toxicity-spam-kits: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/local-verify-parsers/spam-list-markdown/implementation/check-toxicity-spam-kits-1793143024572-3685642.log` — kits verified.
- `check disavow-tail-build: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/local-verify-parsers/spam-list-markdown/implementation/check-disavow-tail-build-1793143025046-3685644.log` — fixtures verified.
- `check backlink-audit-spine: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/local-verify-parsers/spam-list-markdown/implementation/check-backlink-audit-spine-1793143028453-3685646.log` — 50 pass, 0 fail.

The report records `akrogon verify` green on the reviewed head. Read its retained `implementation/check-cheap-1793143048949-3688903.log`: it identifies the same base/head, runs the configured cheap checks under pinned Bun, and includes all four backlink checks and all new cases passing. There are no skipped, filtered or disabled planned cases beyond the planned inner-copy recursion guard. No proof-command correction occurred. The green runs follow the final test/helper changes, which are in the preceding test-only commit. No code changed during review, so existing current-head evidence was reused.

Read `check plan-red disavow-build tests: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/local-verify-parsers/spam-list-markdown/implementation/check-plan-red%20disavow-build%20tests-1793142907993-3657486.log`: the original parser fails the actual CRLF-copy toxicity check with `builder output differs from committed raw/toxic-links.csv`. This establishes the regression independently of the new flag's absence in the other red cases. The plan also records the deliberate unscoped-reader break producing the stray host instead of the list host.

Review traces:

- `check review-B-context: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/local-verify-parsers/spam-list-markdown/implementation/check-review-B-context-1793143088897-3701933.log`
- `check review-B-docs: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/local-verify-parsers/spam-list-markdown/implementation/check-review-B-docs-1793143093478-3702281.log`
- `check review-B-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/local-verify-parsers/spam-list-markdown/implementation/check-review-B-diff-1793143097120-3702475.log`
- `check review-B-contracts: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/local-verify-parsers/spam-list-markdown/implementation/check-review-B-contracts-1793143105377-3702876.log`
- `check review-B-final-scope: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/local-verify-parsers/spam-list-markdown/implementation/check-review-B-final-scope-1793143116876-3703521.log`

## Test-Change trailers

Checked the installed `src/test-files.ts` rule and all commits in base..HEAD. The only changed matching file is `.claude/skills/test-audit-backlink-portfolio/test/disavow-build.test.ts`.

Commit `85f97c5b5dd2ef2a322e627337ca0c11f95b06d6` carries:

> Test-Change: .claude/skills/test-audit-backlink-portfolio/test/disavow-build.test.ts added spam-list-markdown cases (CRLF kit parity, four backlink checks on a CRLF copy, missing/empty list refusal, stray-fence scoping); no existing expectation changed

Accepted: the additions map to the brief's three done-criteria and its CRLF regression source. The diff adds tests and imports without changing any prior expectation. The product commit changes no test file and needs no trailer.

## Findings

None. No reusable Nit requires a lesson entry.
