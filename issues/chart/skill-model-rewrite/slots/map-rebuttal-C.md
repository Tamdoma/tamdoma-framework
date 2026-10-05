# Slot C rebuttal: skill-model-rewrite map

Read 2026-10-05 at HEAD `debdc6494`: `map-merged.md`, `ledger-audit-B.md`, the proof forks of `map-A.md` and `map-B.md`. Disagreements only. `M:<line>` is `map-merged.md`. `AU:<line>` is `ledger-audit-B.md`.

## 1. K1 positions

### K1.1 What counts as information. I change position to B's option.

- X1 I drop my O3b ("explanations may go", `M:50`). The prototype used the same rule as "general knowledge" and it removed reasons (AU F3, F9) and also changed claims next to them (AU F7 "often rank better" became "rank for", F18 "can trigger" became "enables"). An auditor cannot check where a fact ends and an explanation starts, so the rule cannot be audited.
- X2 Recommended: B's option (`M:49`), with one addition. A reason may be shortened to one clause but not deleted. Force words count as information: AU F28 shows examples turned into rules ("Avoid" became "Never let").
- X3 Strongest objection to B's option: nobody has shown it reaches 20%. Dedupe gives about 2% (`M:31`). The 22.2% includes the 30 losses and 14 deleted checklists (`M:11`). See X14.
- X4 Strongest objection to the prototype option: `M:11` and AU F24. The tests passed with `p !== hub` gone.

### K1.2 Collision. No change: no-loss wins, percentage reported.

- X5 This question cannot be answered well before the repaired prototype is re-measured (AU R5). It also depends on K8. If the 20-30% band is for the whole corpus, a skill that saves 8% does not collide with the lock. Move the K8 denominator question into round 1 (`M:157`).

### K1.3 Proof method. I disagree with part of the merged line `M:56`.

- X6 `M:56` joins two methods that differ. B R1 (`AU:135`) wants a full fact list written from the source before the rewrite. My P23 wants the list of removed and changed lines generated from `git diff`.
- X7 Recommended: the diff list is the denominator. An independent slot gives a verdict per removed or changed hunk: kept at location X, lost, or meaning changed. No rewriter ledger is required. Add B R2 (`AU:137`): render `inject-context.ts` output per route before and after, and check each moved fact is still in the rendered text (`inject-context.ts:165-179`).
- X8 Strongest objection to the source-first fact list: a model writes it, so it can omit facts the same way the ledger did (AU F33), and nothing audits the list itself. The diff is complete by construction.
- X9 Strongest objection to the diff-only method: it finds lost text but does not record which route needs a fact. X7's render check covers that.
- X10 My cost number at `M:57` is too low. I change position. The 17% came from the prototype ledger (29,391 chars against 173,591), and AU F33 shows that ledger was too coarse. Treat 900K as a floor. The diff method scales with the size of the change, not the size of the skill.

### K1.4 Model runs. Recommended: the named set (`M:60`). `M:62` states my position correctly.

- X11 `M:59` says "on both models". I disagree. Each skill is pinned to one model (`M:8`), so a skill runs on its pinned model only. Only text that both models read needs both: `_principles`, `_shared` and batch parent text sent to Sonnet workers (`inject-context.ts:114-121,163`).
- X12 Strongest objection to runs for every skill: 55 of 92 skills have no test folder or package script (map-C Z3). There is no deterministic judge for them. Runs there need new rubrics graded by a model, which is unverified proof stacked on unverified proof, and it is new test writing outside the lock.
- X13 Strongest objection to no runs: AU F24 passed every test and changes output. No model runs in `framework:verify:core` (`map-A.md:76`).
- Smallest set I accept:
  1. `arch-create-ia`, the pilot. It has the largest known loss list and a silent parser (`render-ready-core.ts:56-77`).
  2. The 14 Sonnet-pinned skills, judged by `test:content-quality` and the `test-verify` gates. Reason: Anthropic's Sonnet 5.5 guide says it "sometimes reports a change as done without running a check" at low effort. Deleted validation checklists (`M:11`) are the text that guards this.
  3. `dev-build-astro`. It is at the 500-line cap (`scan-skill-shape.ts:130`) and is a #122 target.
  4. One Opus batch parent with its Sonnet worker, run through the existing `run-batch-lane-trace` runner (`map-A.md:76`).
- Rule for the set: a skill is in only if an existing deterministic gate judges its output. Three runs before and three after on the same fixed inputs. One run cannot separate the rewrite from normal variance (B S3). The run count is the operator's call.

## 2. Merged facts

- Y1 `M:34` E13 is attributed (A,C). The checkout fact is A's only (`map-A.md:75`). I confirmed it: `run-factory-update.ts:852` runs `git checkout --no-overlay <incoming>` on a path list. It is a per-path checkout, not a whole-tree switch. My map gave only the `--overwrite` stop.
- Y2 `M:33` E12 says worktrees exist for paged-injection and component-build-split. `git worktree list` also shows `extension-routes` and `host-version-floor`. Four #122 leaves are in flight, not two.
- Y3 `M:8` E2 says "78-79". The count is 78 skills plus one line in `_template/SKILL.md`. Pin tests use exact counts, so the leaf brief needs 78.
- Y4 `M:123` lists "C O6b" and "C O6c" as positions. They were options. My position: rewrite shared files last for size, because the saving is about 2% and `common-boilerplate.md` has 34 referrers (`M:125`). Fix contradictions in shared files first, as their own leaf.
- Y5 `M:134` "(C) Start after #122 merges". I change position to A b and B (`M:135`). Only skills that touch a file changed on a #122 branch wait. The wait list must come from `git diff main...<branch> --name-only` over the worktrees in Y2, not from memory.

## 3. Forks and order

- Y6 Missing: my Q1. The intake names no observed 5.5 failure, and Anthropic's 5.5 guides say existing prompts "should perform well without changes". K5 has no target without one. Add a round-1 question: which observed behaviours does "modernise" fix? If none, K5 reduces to "delete 4.x-era emphasis" (`_template/SKILL.md:221,238,240`).
- Y7 Order: K8 joins K1 (X5). K6 authoring path should precede K10, which the merged order already does. No other order change.
- X14 Run one probe before the first operator round: repair the prototype to X2's standard and re-measure. K1.1 and K1.2 are both guesses until that number exists. If the repaired pilot lands under 20%, the operator is choosing between the two locks, and should know that before answering.
