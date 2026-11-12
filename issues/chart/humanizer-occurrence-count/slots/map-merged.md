# Merged map: humanizer-occurrence-count

Merged by A on 2026-11-11 from slots/map-A.md and slots/map-B.md, HEAD `8f33da9f14`. Tags name the slots that hold each line. V is `.claude/skills/_shared/libraries/humanizer-validator/`, C is `.claude/skills/_shared/libraries/humanizer-contract/`, K is `.claude/skills/cast-draft-changelog/`, B-audit is `.claude/skills/test-audit-backlink-portfolio/`.

## Facts

- The report is right. A match means "this pattern is present in this paragraph", not one occurrence. One paragraph of 200 words with three `—` passes (V `scripts/lib/rule-runner.ts` `matchesForParagraph`, `runPatternRule`; both slots reproduced it through the CLI) (A,B).
- All seven density rules share the fault. A paragraph cap of N needs N+1 different patterns. The two hard-fail rules are not affected (A,B).
- No fixture reaches the paragraph cap. The known-fail em-dash sample holds three dashes in seven counted words and fails on file density by either count. A per-occurrence count changes no verdict in V's 27 fixture folders (A,B, each with its own probe).
- Matching is a case-folded substring with no word boundary. `enhanced` hits `enhance`, `misrepresents` hits `represents`, `where is a` hits the hard fail `here is a`. Nested patterns count twice (`highlighting` and `highlight`, `**:` and `**`) (A,B).
- On short text the density cap refuses a single match. A 21-word changelog with one em dash exits 1 today, although the rule text says "Do not ban em dashes outright" (A, CLI run 2026-11-11; B R3).
- The date-range exception names en dashes. It holds only because the adapter lists the em dash alone. No code reads exception ids (A,B).
- One script caller blocks real output: K `scripts/humanizer-wrapper.ts` `runHumanizer`, reached from `run-dry-run.ts` and `atomic-write.ts`. Exit 1 becomes `HUMANIZER_BLOCKED` and the changelog is not written (A,B). The wrapper passes `--quiet`, so the block usually carries no evidence text (B, checked by A in `run-validator.ts`).
- The backlink audit does not call V. An agent reads C and applies it by hand, and `check-analysis-completion.ts` checks the saved verdicts. `verify-validation-fixtures.py` holds a third counter of its own. Fixing V changes none of that (B; A low confidence, not read in full).
- Website, landing, pitch and satellite copy do not run this validator (A,B).
- `test-verify` imports V's `markdown-body.ts`, `paragraph-splitter.ts` and `types.ts`. Those survive any removal (A,B).
- No recorded block was found for a real changelog. The repo holds no real changelog output (A).
- Corrected count over 1,977 saved Markdown files (B probe): em-dash only adds 0 failing files. All seven rules add 35 failing files, every one on `formatting-tells`, and the inspected ones are valid bold labels. None of those files is validated by this script today (B).
- Verify lanes: `validators:verify-fixtures` and `test:cast-draft-changelog` in rest-d, `validators:rule-consistency` in rest-b (B).

## Locks

- Signposts: the operator decides every change to what blocks. A rule a chart touches must first earn its place (names the outcome it prevents and one valid variation it accepts). A rule that does not is deleted with its check and its instruction text (A,B).
- agent-latitude check-retirement Taken 1.3 and 2: the keep test and the operator's decision on every outcome. No registry, no presence check (A,B).
- Closed leaf humanizer-exemptions: blockquotes exempt, tables scanned. Not reopened (A,B).
- client-voice-writing removed the humanizer from the four writing lanes. Nothing here puts it back (B).

## Positions

- Does the em-dash block earn its place? Both say no as it stands. A count cannot tell whether punctuation hurts a reader, the contract itself says no single signal decides, and on short text the block refuses the one valid variation it claims to accept (A,B).
- B: ask the operator to retire the em-dash block first (its O1). Do not strengthen a shared counting engine before deciding which rules should block.
- A: the narrow repair is right against the written rule and small, but it strengthens a rule that fails the keep test. Retiring is the operator's decision. A agrees the question goes to the operator first.
- Width, if the rule is kept: repair the count for the em-dash rule only. The one-line shared repair makes six other rules stricter and refuses valid bold labels (A,B).
- The other eight rules and the validator as a blocking check: candidates for framework-check-review, not this chart (A). B would group them by the fate the operator picks (its A3) and names whole-validator removal as larger than this chart (its O3).

## Forks

1. Fate of the em-dash block: retire, keep and repair for this rule only, keep and repair for all seven, or leave it for framework-check-review. A change to what blocks, so the operator's.
2. Where the other eight rules are decided: here or in framework-check-review.

## Pitfalls and what removes each

- Contract text and counting code disagree again: a fixture pair at the cap edge with independently written expected results (three dashes in a long paragraph fail, two pass). If the rule is retired the problem is gone (A,B).
- A stricter count refusing valid text: keep the repair to the one rule, or retire (A,B).
- Retirement leaving an id behind: the nine ids are hard-coded in K's wrapper, C's index, the audit subroutine and V's tests. The leaf lists every holder (B R3; the holder list is being collected by A).
- Retirement changing text a recorded model session read: the audit recordings replay saved outputs. Whether any check pins the instruction bytes is being checked by A before the round.
- Rewriting old recordings or live sites: not done. Signposts 6 (A,B).

## Open points

- Whether a retirement of the em-dash rule makes any recording stale (A, check running).
- Whether a real changelog was ever blocked. Unknown, not measurable here (A,B).

## Split

One destination. One leaf whichever way fork 1 goes, or no leaf when it is left for framework-check-review (A,B).
