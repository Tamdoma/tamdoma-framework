# Review A: shared-pack-recovery

- Base: `d5f0d61912` (AKROGON_BASE)
- Reviewed head: `84c16a0f43`
- Diff: 6 files, +317/-20 — `shared-promotion.ts`, `posttool-core.ts`, `archive-unrecorded-shared-root.ts` (new), two test files (committed first with `Test-Change:` trailers), `invoke-contract.md`.
- Verification evidence: `check review-a-gate: 0 implementation/check-review-a-gate-1794996246070-759533.log` — 46 pass, 0 fail on the reviewed head; `akrogon verify` green on `84c16a0f43` (implement receipt).

## Verdict: nits

## Judgments against plan decisions

- D1: `sharedPromotionRecordState` discriminates absent / unparsable-or-non-mapping / readable exactly; `readPromotionRecord` is a one-line wrapper; `sharedRecordMatches` and `validatedPromotionRoots` keep the collapsed read (traced at call sites, unchanged).
- D2: refusal splits on state — `absent` returns `unrecordedRoot: true` with the `Recover:` suffix naming the command; `unreadable` returns the prior message verbatim with no flag. Foreign-record and stray-entry branches untouched.
- D3: `shared-promotion-archive` emit sits after `shared-promotion-recheck`, gated on `promotionResult.unrecordedRoot`, inside the branch where `params.handoffPath` is already proven non-null.
- D4/D5: the script refuses (exit 1, nothing written) before any `mkdirSync`/`renameSync` on every listed case; `renameSync` moves the root whole; stamp is fresh UTC per run; existing target refuses rather than merging; `Recheck --step` follows the `phase || skill` rule of `posttool-core.ts:259-261`.
- D6: `invoke-contract.md:127` gained the clause naming the archive command for a `promotion.yaml`-less root. `verification.md:21` unchanged and still accurate — the recheck finishes the step; the archive runs first only when named. No AREA.md in the diff. No other doc names the old refusal wording.
- Criterion 3 readers (`technical-seo-fix.md:85`, `promote-deliverable.ts:15`, `diff-vs-prior-run.md:9`, `resolve-voice-engine.md:5`, `spider-findings-triage.md:76`) all root at `.spec/shared/deliverables/`; `archived-deliverables/` is a sibling no walk enters.
- Tests: committed before product code with `Test-Change:` trailers on both files; violation demonstrations V1–V3 recorded in plan.md; every criterion proven at the real boundary (spawned hook and script processes in a temp repo); no unit under test mocked. C5's pinned refusals stay green.
- Report: `implementation/report.md` is complete — changed files, kept command logs, criterion-by-criterion proof, refresh records, known limitation.

## Fix

None.

## Nit

- N1 — `bun test ./.claude/hooks/tests/shared-promotion.test.ts -t "<describe-only filter>"` fails (`parseHandoffFile` returns null → `attempted:false`) because the describe `beforeAll` runs `git init` in the temp root after the `detectRepoRoot` cache is normally warmed by the top-level satellite tests; a describe-only filtered run hits the CLAUDE_PROJECT_DIR-vs-cwd checkout guard at `repo-paths/index.ts:75` and `parseHandoffFile`'s catch converts it to null. Reproduction: `bun test ./.claude/hooks/tests/shared-promotion.test.ts -t "derive no shared root"` — red. Verified pre-existing by worker U1 (identical red with the unmodified `shared-promotion.ts`); no cause in the leaf's diff, and every done-criterion is proven green by whole-file runs. Deferred because the fix belongs to `tests/harness/temp-project-root.ts` (e.g. `setRepoRootOverride`), a frozen test-adjacent surface outside this leaf's owned paths, and no criterion's proof depends on a filtered run. Promotes to a Fix if a leaf's only available proof of a criterion is a filtered `-t` run that cannot run green without the harness change.

## Grant/count audit

No covered operations launched; `grants[]` empty; nothing to count.

## Docs line

Only documented behavior change is the archive-recovery clause; `invoke-contract.md` updated accordingly. All other documented behavior unchanged.
