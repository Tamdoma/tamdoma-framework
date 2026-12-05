# Fork split, slot B

2026-12-05, on framework `49106eb475`.

## Measurements

- M1 · `.claude/settings.json` names 16 hook entry files in 19 commands. Five commands carry `onFailure: block`: `index.ts` (Write, Edit), `pretool/pretool-skill.ts`, `pretool/pretool-agent.ts`, `pretool/pretool-personal-browser.ts`.
- M2 · Every validator the taken answers delete is imported by `index.ts` (`grep "from './validation/" .claude/hooks/index.ts`). None is named in settings. The checker scripts that go (`test-audit-satellite-network/scripts/check-lighthouse.ts`) are named by skill text only.
- M3 · A consumer gets settings with the payload. The updater "replaces every framework-owned path with the release snapshot" (`admin-factory-update/SKILL.md`), and `.claude/settings.json` is not one of the six shared root files (`scripts/root-files.ts`, `SHARED_ROOT_PATHS`). No settings template exists. A locally edited settings file stops the update (exit 2) instead of mixing.
- M4 · `satellite-network-config.schema.json` has `additionalProperties: false` and holds `lighthouse_floors`, `lighthouse_sample_size_per_site` and the three similarity thresholds. Network configs are consumer files.
- M5 · Ledger: `.git/tamdoma-blocks.jsonl` in the git common directory, 9,850 rows, 3.4 MB, written by `infrastructure/block-ledger.ts`, read by `.claude/scoreboard/scan.ts`.
- M6 · Conformance scans: each is imported only by its own test. `validate-handoff-fixtures.test.ts` is in `hook-guard-test-audit` (`plan.md`, T2-U1). The other two tests sit in the walk-control lock of lean-tests cut-rule 2a by my partition (`lean-tests/slots/split-B-scripts/areas.py`). The held audit's worktree has two commits (`c765fb1975`, `b8c13cabc9`).

## Q1 · Leaves

Work units. "Paired probe" means one refused and one allowed input at the real hook entry, before and after.

- U1 · Checkout guard (wrong-stops 1a). `_shared/libraries/repo-paths/index.ts`, the hook entries. Proof: the two-checkout probe in the taken answer.
- U2 · Warn-only checks out (classes 1a, admission's three `handoff-warning` branches). Six validators, their `index.ts` calls, their tests. Proof: paired probe on Write.
- U3 · Fixed caps out (classes 1a). `validate-batch.ts`, `scan-skill-shape` `checkSize`, the `pretool-read.ts` size branch. Proof: read-scope paired probe.
- U4 · Profile system out, after its reader trace. `infrastructure/validation-profile.ts`, `index.ts`.
- U5 · Admission cuts: three removed-field ids, every stale `outputs.deliverable_path` instruction, `context-embed`. `validate-handoff-schema.ts`, skill text. Proof: paired probe on Skill and Agent for missing input and `undeclared-agent`. Runs the three conformance tests.
- U6 · Fork-scratch start notice (wrong-stops 2b). `posttool/subagentstart-lifecycle.ts`. Proof: one headless helper run (paid, cents).
- U7 · Selection-writer verb list (wrong-stops 3b). `pretool/pretool-bash-lease.ts`. Proof: the 17 recorded commands and the bypass forms.
- U8 · Classes 2a members: spec-path malformed lane, pitch motion source-form branches, any other nominated branch. Proof per member from the handoff table.
- U9 · Variety review, token work and the near-copy recording (named-checks 1a). The one unit with the paid variety recording.
- U10 · Fuzzy pair metrics and their HALT line out. Proof: a fuzzy-only pair proceeds, an identical design-system slug still blocks.
- U11 · Satellite Lighthouse run out (named-checks 2a). `check-lighthouse.ts`, `run-per-site.ts`, `audit-core.ts`, schema keys, skill text.
- U12 · Small named items: 40-character floor, the impeccable dead halt with its waiver step and frontmatter phrase.

Leaves, grouped by file owner so two leaves never edit one mixed file at once.

| Leaf | Units | Blocked by |
|---|---|---|
| L1 checkout-root | U1 | none |
| L2 warn-only-out | U2, U3, U4 | L1 |
| L3 handoff-admission | U5 | L1 |
| L4 fork-notice | U6 | L1 |
| L5 selection-verbs | U7 | L1 |
| L6 form-members | U8 | L2, L3, and the operator's yes on the member table |
| L7 variety-proof | U9 | none |
| L8 satellite-metrics-out | U10, U11 | L7 |
| L9 named-small | U12 | none |

- L1 goes first. It removes the cause of all 75 crash blocks and 131 fleet stops (map E2), and it edits every entry the other hook leaves touch.
- L8 waits for L7. Deleting the fuzzy stop before the review is shown to catch a near-copy leaves a gap.
- The 2a member table is charting work, not a leaf. Standing design: "A step physically requiring the operator is a human-only prerequisite completed before the leaf opens." It must exist at the handoff review.
- Before N3: L1, L4, L5 (decided by name), L7, L8, L9, and L2, L3 if round question B is answered O1. After N3: any branch on the N3 proposal rows, and the per-word client-name split (named-checks 3a).
- Cost and risk: nine leaves, each small. The risk is a cut in a mixed file weakening a protection. The paired probe catches it, and it is a done-criterion written now (standing design: a consequential negative "is a done-criterion with one right answer written at charting").
- Proofs are records in the leaf report or a case in an existing test file. No new test file (lean-tests regrowth 1a).

## Q2 · lean-tests overlap

- Pick: this chart's leaf deletes the tests in the same diff. It is forced, not chosen: a test that imports a deleted validator turns merge verify red. It matches cut-rule 1a (tests of a deleted part hold no keep reason) and signposts 8a.
- In a test file that also covers kept branches, the leaf deletes only the cases of the cut branch and judges nothing else. Protection negatives stay untouched (1a, until N3).
- The Pending step is stale. Classes 4a says the handoff runs `akrogon start hook-guard-test-audit`. Lean-tests cut-rule 2026-12-05 item 2 says the stopped audits are superseded by new leaves under new slugs. The later answer wins: the successor leaf's brief receives the list, and the old leaf is not started.
- The list has two parts: files and cases this chart deleted, and files reserved for the N3-waiting units (tests of `validate-handoff-schema.ts`, `validate-spec-path.ts`, `pretool-read.ts`). The successor is handed off after L2, L3 and L6 merge. Lean-tests salvages the two commits in the old worktree first (M6).
- Conformance validators: admission did not settle them. `validate-handoff-fixtures` belongs to the successor of `hook-guard-test-audit`, and goes or stays with its test. `producer-consumer-bindings` and `write-lane-reachability` are locked for lean-walk-control. Until then L3 and L6 run them as catchers.

## Q3 · Shipped entry files

- No taken answer deletes or renames a file named in settings (M1, M2). Settings and payload also arrive together (M3). The failure in map E9 cannot come from this chart.
- The real mixed case is M4. If L8 removes the schema keys, every existing network config with those keys fails validation after the update. Pick: remove the keys, and the leaf proves an old config gets one named refusal that says which keys to delete (map carry B D14, signposts 8a, no migration layer). Other option: leave the keys accepted and unread for one release.
- Pick while N5 is pending: ask the operator to extend the lean-tests N5 answer to this chart's non-entry files (round question A). No stubs. A stub keeps a dead file and the wiring that names it. Each leaf report shows its diff removes or renames no path named in `settings.json`.
- What still catches: the updater's exit 2 on local edits, and the fail-closed entries.

## Q4 · Ledger and regrowth

- The ledger stays. Its sunset rule (agent-latitude check-retirement 1.5, delete when nobody reads it) is not met, because the scoreboard reads it (M5).
- The regrowth rule already exists and adds no gate. Check-retirement 1.3: each blocking check states the outcome it prevents and one valid variation it must accept, and a missing statement is a review finding. Pick: one line in `.claude/hooks/AREA.md` that joins it with the operator's 2026-12-05 words. A new blocking check needs a protection or a yes-or-no fact, a recorded failure that mattered, and that statement. A check that only warns is not added. The same line goes to Tamdoma/akrogon#187 with the test rule.
- What still catches a wrong new check: the ledger row, read at the scoreboard review.

## Operator round

- A · N5 for this chart. O1 (recommended): deletions of non-entry files ship with the normal release, with the named config refusal of Q3. O2: hold L8 and the validator deletions on N5. O3: stubs.
- B · Mixed files before N3. O1 (recommended): cut only branches that are on no row of the N3 proposal, with the paired probe. O2: hold all six mixed files (L2 in part, L3, L6) until N3. O3: answer N3 in this round. The map says "before any mixed-file cut" and the fork's Carries say "no protection branch", so the two differ.
- C · Regrowth line of Q4. O1 (recommended): the AREA.md line plus #187. O2: nothing new.

No question needed: leaf order (follows file ownership), who deletes tests (forced), the stale Pending step (later answer wins), conformance owners, the ledger (carry stands).

## Research

- S1 · I found no dated source in the window on staged removal of shipped hooks. Closest first-hand record of the failure itself: Dennisgobuild360, anthropics/claude-code #92601, 2026-09-07, https://github.com/anthropics/claude-code/issues/92601. A hook file missing at the path its registration names "retries indefinitely rather than surfacing once", "making the session effectively unusable". It supports never removing a settings-named entry file.
