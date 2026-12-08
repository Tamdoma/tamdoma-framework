# review-A.md — scripted-class-cut

Slot A, check.review, 2026-12-04. Base `a68771f027cb807fdd90e9891556d4f9f59483f2`, reviewed head `4726897681aa0f3478a50fa189bd500543b011eb` (one commit). Reviewed blind; no contact with the peer seat.

## Verdict: ready

## What was reviewed

The whole initial diff (38 deletions, 2 file edits) against brief done-criteria 1–4, plan D1–D11, the design's approved list, exclusions and ledger note, and `implementation/report.md` with its kept logs.

## Checks performed (all on the live worktree, independent re-execution)

1. **Deletion set exactness**: `git diff --no-renames --name-status a68771f027...HEAD` matches the approved 35 + 3 exclusive fixtures exactly, programmatically compared. Modified files: `package.json` and `.claude/workflow/scripts/run-docs-identity-proof.ts` only. No other test file deleted or edited — confirmed: the two modifications are not test files under akrogon's `test-files.ts` classification (verified `scripts/` segment absence, no `.test.`/`.spec.` basename).
2. **package.json consistency**: valid JSON; `test:residue-close-docs` removed; every `test:*` token remaining in `framework:verify:rest-d` resolves to a script (no dangling names); diff is exactly two lines.
3. **run-docs-identity-proof.ts diff**: comment-only rewording, 2 lines, no behavior change. Within leaf scope: criterion 3 requires no surviving reference, the reference was a comment in this kept runner, and the criterion-1 edit ban covers test files only.
4. **Reference freedom**: import/require-pattern grep for every deleted file stem across `*.ts/*.js/*.mjs` (excluding recordings/timings) — zero surviving import or require references. Typecheck green (`check typecheck-postdelete: 0`). `akrogon verify` green receipt on the reviewed head (`verify leaf 4726897681aa…: green`; setup 0, cheap 0).
5. **Classifier evidence**: `classifier-classes.json` (pre) lists all 35 approved files in their classes — zero retained exceptions, matching the report. `classifier-classes-post.json` shows `STILL-MEMBER: none`. The four unapproved members are untouched in the diff, per plan D2.
6. **Trailer completeness**: replicated akrogon `requireTestChangeCitations` over `origin/main..HEAD` — every testFile-classified deleted path carries a `Test-Change` trailer citing the operator approval (34 trailers; the 4 `run-*-proof.ts` runners correctly carry none as they are not testFile-classified). `check trailers-verify: 0`.
7. **Fixture judgment**: spot-verified the two implement-time audit corrections. `halt-missing-page-map` stays because `verify-fixtures.ts` line 40 collects fixtures by `readdirSync` over the whole `kit/fixtures/` root — correct retention. The `test-context-probe*` folders stay because `lib/context-acceptance-consumer.ts` lines 306–311 copy them at runtime by composed path — correct retention. The 3 deleted fixtures have no surviving reader (grep confirms; `combined-parent.jsonl` and `scratch-hook.ts` correctly retained).
8. **Ledger (criterion 2)**: read the three per-class ledgers. The P1 ledger's claim that gate commands named in the deleted `verify-fail-blocks` pins are executed by kept `gate-repairs-adapter.test.ts`/`phase-advance-replays.test.ts` verified by inspection. The `MISSING_BUSINESS_DATA: team` halt exists at runtime (`business-facts.ts:302`) with kept coverage (`business-facts-check.test.ts`, `business-record-lane*.test.ts`), matching the design's ledger note. P2's held-dependents logic matches the classifier output. Ledger content is a model choice read here: evidence is consistent, gaps are stated as accepted per the locked operator trade (signposts 4a, split 3a). No contradiction found.
9. **Docs/AREA.md**: no `AREA.md` in the diff, no doc surfaces changed; documented behavior unchanged — the deleted files were tests and unwired runners only. No lesson lines touched.

## Proof-command correction found and applied during review (A, no commit needed)

The implement-time grep proof (`grep-no-refs-2`, plan D8) used needles stripped of only the final extension — `verify-fail-blocks.test`, `scaffold.test` — so extensionless references to the deleted files (the exact shape of a Bun import or a bare mention, e.g. `verify-fail-blocks` in `gate-repairs-adapter.test.ts` test titles) were invisible to it. The command was wrong for the criterion's intent ("no surviving code references a deleted file"): it could not observe the result it claimed.

Corrected command run during this review: needles stripped at `.test.` for test files (`verify-fail-blocks`, `scaffold`), full final-extension strip otherwise, same exclusion scope — `check grep-corrected: 0 implementation/check-grep-corrected-1796393246866-715224.log`. Equivalence guard evidence: the corrected command runs the same sweep over the same deleted set with strictly wider needles (it observes a superset of the old command's hits — the old needle `X.test` is a substring-match subset of new needle `X`... in grep-fixed-string terms: needle `X` matches every line needle `X.test` would match, plus extensionless references); a deliberate break check is inherent — the corrected command DID fire on real hits (see below), proving it detects. Correction recorded here per the plan.synthesis proof-command rule (no branch file changed, so no commit).

Result of the corrected sweep: all hits are non-references — (a) comment/test-title mentions of the deleted leaf name in kept tests (`verify-fail-blocks criterion 1` in `gate-repairs-adapter.test.ts:796,837`, `phase-advance-replays.test.ts:2413`; `reader-focused-copy plan D4` in `cross-site-copy-rule.test.ts:33`) — citations of the original leaf a deleted test belonged to, not code references to the file, and editing kept test files is forbidden by criterion 1; (b) common-word noise (`scaffold`, `collect-all`, `schema-plan`, `pool-smell`, `check-context-acceptance`) where surviving product files share the stem — not references to the deleted tests, verified file by file. No import/require reference exists anywhere (check 4 above). Criterion 3 holds on the corrected proof.

Noted as the correction's own record: old command `needle="${base%.*}"`, new command `case *.test.* strip at .test.`, reason: old needle cannot observe extensionless references the criterion targets. This correction changes no branch file; it is recorded here and in this file only, per the rule's allowance that a correction needing no commit is recorded in the review file.

## Nits

- Nit 1: the implement report's criterion-1 evidence sentence conflates the pre-commit deletion-diff record (39 entries) with the final commit (40 files) — the comment repair landed after the record. No correctness impact: the commit diff itself is fully accounted for in check 1 above. Deferred: the evidence chain is complete and independently reproducible; promotion would need a material mismatch, none exists.

## Operator actions

None.

## Evidence citations

- `check classify-predelete2: 0 implementation/check-classify-predelete2-1796392393632-621613.log`
- `check deletion-diff: 0 implementation/check-deletion-diff-1796392615135-639322.log`
- `check grep-no-refs-2: 0 implementation/check-grep-no-refs-2-1796392721312-644273.log` (superseded narrow proof, see correction above)
- `check grep-corrected: 0 implementation/check-grep-corrected-1796393246866-715224.log`
- `check typecheck-postdelete: 0 implementation/check-typecheck-postdelete-1796392733304-646468.log`
- `check classify-postdelete: 0 implementation/check-classify-postdelete-1796392753673-648579.log`
- `check trailers-verify: 0 implementation/check-trailers-verify-1796392788917-653725.log`
- `verify leaf 4726897681aa0f3478a50fa189bd500543b011eb: green` (setup/cheap logs in implementation/)
