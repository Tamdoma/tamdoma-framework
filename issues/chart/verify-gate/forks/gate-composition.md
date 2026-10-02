# Gate composition

## Question
Q1. What does every leaf prove on every pass (`checks`)?
- 1a: a shared baseline: hooks parity and selftest, contracts, four typecheck scopes (hooks, hook state-fixtures, skills, fingerprint), whole-repo Biome, both secret-env validators, plus `test_changed`. Duplicate registrations are removed after checking their consumers.
- 1b: today's checks deduplicated. Lint and typecheck only at merge.

Q2. Where do the big suites block?
- 2a: selected area suites at merge, chosen after rebase. The full set stays for groups with unproven selection.
- 2b: whole area suites in `checks` too.
- 2c: every retained suite at every merge (today's live config). Area selection only speeds in-leaf runs.

Q3. Where does gate membership live?
- 3a: one executable inventory of check identities and roles, read by the baseline, merge and full commands.
- 3b: package.json aliases. `framework:verify:fast` is the baseline, and `framework:verify` composes it plus the remaining groups.

### Carries
- Failed checks and named criteria always block (akrogon issues/chart/realistic-fix-bar/forks/fix-bar.md:32; current wording akrogon check-issue/SKILL.md:53, implement-issue/SKILL.md:36,38).
- Biome whole-repo, changed-files-only gating foreclosed (issues/closed/legacy-scripts-retirement/root-linter/design.md:9).
- No clock, elapsed trigger or numeric size gate, so no time budget that skips proof.
- outcome-inventory Taken 1a|2a|3a (operator 2026-10-02).
- config.yaml edits are an operator step on main.

## Findings
Exchange: slots/gate-composition-B.md, slots/gate-composition-merged.md, slots/gate-composition-rebuttal-B.md. Timings: slots/step-times-ab700d4cc.tsv.

- (A,B) Live: ab700d4cc re-added `merge_checks: verify: bun run framework:verify`. akrogon runs `checks` at implement end, at check, and at merge, and runs `merge_checks` only at merge after rebase (akrogon init-akrogon/SKILL.md:20, check-issue/SKILL.md:79, merge-issue/SKILL.md:35).
- (A) Measured 2026-10-02 in a clean worktree of ab700d4cc: all 72 segments passed one at a time, for a sum of 899 s. render-satellite takes 388 s, cf-workers-deploy 182 s, audit-satellite-network 122 s and hooks:verify:core 94 s, of which hooks:selftest is 87 s. The baseline without selftest is about 5 s. The full entry point with its guard was not run as one command (B1).
- (A) About 4-7 leaves merge per day (closed-leaf counts for 09-30 and 10-01).
- (B) `test_changed` is the worker interface (akrogon implement-issue/brief-template.md:37). contracts-verify.ts:665-696 follows literal `bun run` aliases from framework:verify.
- Research, practitioner · Graydon Hoare after Ben Elliston, not-rocket-science rule, graydon2.dreamwidth.org/1597.html via web.archive.org, read 2026-10-02 · keep a repository that always passes all tests · the merge candidate passes everything before landing. (A)
- Research, practitioner · bors, Shopify merge queue 2019, Uber SubmitQueue 2023, GitHub merge queue 2024 · changes that pass alone fail together, so the integrated candidate is tested. (B)
- Research, practitioner · Tannenbaum and Bender, SWE at Google ch. 23, read 2026-10-02 · presubmit runs "only fast, reliable" tests, and broad tests run post-submit with rollback, at Google's scale · this delays detection rather than preventing breakage. (A,B)
- Disagreement Q2: B recommends 2a once selection is proven. A recommends 2c, a judgment that 15 min of machine time per merge is affordable here. B calls 2c defensible.
- Disagreement Q3: B recommended 3a, and accepts 3b under 2c if the full alias composes the baseline alias.
- Held for reporting-main-run: the purpose of the main run is not narrowed to bypass detection (B5).

## Taken
Operator 2026-10-02, verbatim: "1a | 2c | 3b | question: how much time are these changes gonna save us?" (after two simpler restatements on request)

- Q1 1a: `checks` runs the shared baseline every pass: hooks parity and selftest, contracts, four typecheck scopes (hooks, hook state-fixtures, skills, fingerprint), whole-repo Biome, both secret-env validators, plus `test_changed`. Duplicate registrations are removed after their consumers are checked. ahrefs and migrate-deploy-workers typechecks are placed by the audit. Reason: the leaf finds shared breakage in about 90 s of measured time instead of at merge (Google ch. 23 "only fast, reliable"). Foreclosed: 1b, lint and typecheck at merge only.
- Q2 2c: every retained suite blocks at every merge (merge_checks full verify, the live config). Area selection only speeds in-leaf `test_changed` runs and never removes merge proof. Reason: not-rocket-science; the merged candidate passes everything, so no selector can miss an interaction. At 4-7 merges a day, about 15 min of machine time per merge is accepted. Foreclosed: 2a, selected area suites at merge; 2b, whole area suites every pass. B's position: 2a later if merges pile up.
- Q3 3b: package.json aliases. `framework:verify:fast` is the baseline and is named in `checks`. `framework:verify` composes it plus the remaining groups, keeps the root-state guard, and is named in merge_checks. contracts-verify alias traversal must keep working. Reason: under 2c no per-area role exists at merge, so a manifest has no consumer. Foreclosed: 3a, an executable inventory file.
- Prerequisite before the operator switches config: one full `framework:verify` run through its guard (B1).
- Operator question on time saved: answered in the round reply 2026-10-02. It asks for explanation and does not reopen the choice.
