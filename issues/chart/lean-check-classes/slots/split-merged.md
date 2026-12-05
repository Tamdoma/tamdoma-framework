# Split: merged notes (A, B, C, D)

Sources: slots/split-A.md, -B.md, -C.md, -D.md.

## Agreed facts

- F1: no taken answer deletes or renames a hook entry file named in `.claude/settings.json` (16 entries, 19 commands; `onFailure: block` on `index.ts` Write and Edit, `pretool-skill.ts`, `pretool-agent.ts`, `pretool-personal-browser.ts`) (B, C, D). The settings file ships with the payload; `admin-factory-update` replaces framework-owned paths together and stops (exit 2) on local edits; no consumer settings template exists (B, C, D). The map E9 failure cannot come from this chart (B, C).
- F2: whole files deleted are internal modules imported by `index.ts` (`validate-body-blocks`, `validate-section-contract`, `validate-log-size`, `validate-tool-budget`, `skill-naming`, `validation-profile` after its trace, `enforcement/rules/context-embed`) and satellite checker scripts (`check-lighthouse`, the three fuzzy pairwise scripts, two deferred wrappers, `calibrate-similarity`) (B, C, D). Mixed files edited in place: `index.ts`, `validate-batch.ts`, `validate-yaml-frontmatter.ts`, `pretool-read.ts`, `scan-skill-shape.ts`, `validate-spec-path.ts`, `validate-handoff-schema.ts`, `enforcement/engine.ts`, `pretool-bash-lease.ts`, `subagentstart-lifecycle.ts`, `audit-core.ts` (C, D).
- F3: `satellite-network-config.schema.json` has `additionalProperties: false` and holds `lighthouse_floors`, `lighthouse_sample_size_per_site` and the three similarity thresholds; network configs are consumer files, so removing the keys makes old configs fail validation after an update (B).
- F4: the block ledger is `<git-common-dir>/tamdoma-blocks.jsonl` (9,850 rows), written by `infrastructure/block-ledger.ts`, read by `.claude/scoreboard/census.ts` and the satellite replay tools; it stays (A, B, C, D).
- F5: 13 test files in the lean-tests audit designs overlap this chart's cuts (9 in hook-guard, 1 hook-cli, 1 hook-lane, 2 satellite-render), plus shared tests importing deleted modules (`hook-syntax`, `frontmatter-fence-closure`, `write-ledger-codes`, `validation-profile`) (C). The held hook-guard worktree has two commits (B).
- F6: admission did not settle the three conformance validators (B, C, D). `validate-handoff-fixtures.test.ts` sits in hook-guard; the other two tests sit in lean-tests' walk-control lock (B, D).

## Agreed picks

- L1 checkout-root goes first; it ends the crash blocks and fleet stops and touches every entry the other hook leaves touch (A, B, C, D).
- The variety recording proves the model catches a near-copy before the fuzzy metrics go (A, B, D; C keeps them in one leaf).
- Every leaf records a refused input and an allowed neighbour at the real entry, before and after, as a done-criterion; proofs are records or cases in existing test files, no new test file (A, B, C, D).
- The leaf that deletes a check deletes its tests in the same diff; in a mixed test file only the cut branch's cases go (A, B, C, D). Forced: a test importing a deleted module turns verify red (B, C).
- The classes 4a pending step `akrogon start hook-guard-test-audit` is stale: lean-tests cut-rule 2026-12-05 supersedes the stopped audits with new leaves, so the successor's brief receives the deleted-file and reserved-case list and the old leaf is not started; its two commits are salvaged first (B, C, D).
- No stubs: a success-only stub for a protection silently disables it (B, C, D).
- The ledger stays; regrowth adds no gate (A, B, C, D).
- fork-scratch: the rule stays and the start notice is added; the probe already ran (wrong-stops 2b) (A, B, C). D's U3 re-probe and conditional removal is foreclosed by 2b.

## Disagreements

- X1 · Leaf grouping and the N3 line.
  - B: nine leaves by file owner (checkout-root; warn-only and caps and profile; handoff-admission; fork-notice; selection-verbs; form-members after the 2a table; variety-proof; satellite-metrics-out after variety; named-small). Before N3: cut every branch on no N3 proposal row, with the paired probe.
  - C: seven area leaves in two waves. Wave 1 before N3: wrong-stops hooks (checkout, fork notice, selection-writer), warn-only and dead cuts, non-satellite checker cuts, satellite Lighthouse plus variety. Wave 2 after N3: profile, YAML, read-cap mixed cuts; handoff-schema and spec-path; nominated script cuts and the client-name split.
  - D: ten leaves by entry and failure; no protection cut before N3, but N3 is not a prerequisite for unrelated cuts or evidence; serialize the two satellite leaves on `audit-core.ts`.
  - A: by kind (pure deletions, wrong-predicate fixes, 2a nominated cut, variety recording).
- X2 · `validate-handoff-fixtures` (validator and test): C deletes both here (only the Lens fixture verifier still checks fixtures); B, D hand both to the hook-guard successor, which keeps or deletes them together; D: keep until a named pre-ship equivalent or an explicit loss. `producer-consumer-bindings` and `write-lane-reachability`: kept, owned by lean-walk-control (B, D) or by this chart until lean-walk-control (C).
- X3 · Shipped deletions while N5 is pending: B extends the lean-tests N5 answer to this chart's non-entry files now (operator question); C, D hold file-deleting leaves for N5 and ship edit-only leaves first. All: the schema keys (F3) need a choice: remove them with one named refusal naming the keys to delete (B), or accept them unread for one release.
- X4 · Regrowth: one line in `.claude/hooks/AREA.md` (a new blocking check names a protection or yes-or-no fact, a recorded failure that mattered, and one valid variation it must accept; a warn-only check is not added) plus #187 (B, C; C adds registering the code in `class-table.ts` so `census.ts` stops printing it as unlabelled); D: review guidance with #187 only.

## Sources

- B: anthropics/claude-code #92601, 2026-09-07: a hook file missing at its registered path "retries indefinitely rather than surfacing once".
- C: Stylelint 18.0.0 migration guide, 2026-11-03: removed rule; "You should remove the rule from your configuration object".
- D: Rabi #883, merged 2026-10-22: "Breaking for scripts still using old commands, flags, config keys, or hook names."

## After rebuttals

- F2 corrected: `context-embed.ts` is registered in `enforcement/engine.ts`, not imported by `index.ts` (C); `calibrate-similarity.ts` is not a whole-file cut: `audit-core.ts` still calls `advisoryPairs` and `test/run-fixtures.ts` imports it, so each file's surviving readers are traced before deletion (D). L1 fixes the recorded checkout crash cause (75-76 blocks, map E2), not every fleet stop (D).
- F4 corrected (B): the ledger is read by `census.ts` through `scan.ts`.
- F1 qualified (D): the current settings name no removed entry; old or custom callers of satellite scripts are traced per file.
- Added door step (B): the classes 2a member table is charting work that must exist at the handoff review, before any leaf opens.
- "No stubs": C and D's reason is that a success-only stub silently disables a protection; B's is that no settings-named entry file is deleted, so there is nothing to stub.
- X1 narrowed: leaf count is sizing, left to the handoff (B, C, D). Agreed shape: checkout-root first and alone (D); fork-notice and selection-verbs as their own small leaves (C, D); variety-proof before satellite-metrics-out, and the fuzzy-metric and Lighthouse cuts serialized on `audit-core.ts` (B, C, D); units grouped by file owner so two leaves never edit one file at once (B, C, D). Still split, and the two sources differ (B D4): the map says N3 is needed "before any mixed-file cut", the fork's Carries say "no protection branch cut before N3". B, D: branch level, no protection branch cut before N3 and N3 no prerequisite for unrelated cuts; absence from the proposed N3 list is not clearance for an ambiguous branch (D). C: hold the four mixed protection files (`validate-yaml-frontmatter.ts`, `pretool-read.ts`, `validate-handoff-schema.ts`, `validate-spec-path.ts`) whole until N3. B's evidence: the spec-path malformed lane has 38 recorded stops and 8 of 29 sampled handoff-schema stops were wrong (map E3), and warn-only branches appear in no block log (map E4).
- X2 narrowed: C shows `findingSeverity` errors only for `dev-lens-connector` and `admin-activate-partner`; there are 0 partner fixtures and 4 Lens fixtures, all checked by `dev-lens-connector/scripts/verify-connector-fixtures.ts`. B: the scan catches little, and C's delete is the likely verdict, but admission gave no cut verdict. D: give it to the hook-guard successor unless a partner negative exists or the loss is recorded. The other two validators: owned by lean-walk-control; this chart updates them in-leaf if its cuts touch them (B, C, D).
- X3 still split. B: a deleted internal module reaches a consumer together with the `index.ts` that stopped importing it, so file deletions break no consumer; holding them and shipping edits first leaves dead validators with passing tests; extend the lean-tests N5 answer to this chart now. C, D: hold file-deleting leaves for N5. Schema keys converged against B's refusal (C, D): keep the five keys accepted and unread (dropped from templates and generators), prove an existing config still reaches the audit, old values have no effect, and an exact collision still blocks; no promised rejection without an agreed migration.
- X4 converged: one short line in `.claude/hooks/AREA.md` referencing #187: a new blocking check names a protection or yes-or-no fact with evidence of a consequential failure (not necessarily a past incident, D), and one valid variation it must accept; no warn-only check is added (A, B, C, D). Registering the code in `class-table.ts` is upkeep the line mentions, never a refusal (B, D); C wanted it in the rule.
