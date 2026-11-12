# Fork notes A: duplicate-row

Slot A, 2026-11-11. Written while B works blind. Paths are under `.claude/skills/design-satellite-homepage/`.

## Q1

Pick: 1a, refuse the repeat. The decision is the operator's because it changes what gets refused.

Reason: a second row for one site is never valid work, so the refusal cannot block honest output. It sits inside a check that already exists and already claims the rule ("set-exact site coverage" in the gate description, rule 1 in `network-plan.md`). It removes the mixed return value and the unused row as a class: after it every check in the validator and the reader see the same one row. The writer runs the gate itself before finishing, so the fix happens in the same session with no extra paid run.

Cost: one more reason a directions file can be sent back. An in-flight network that holds a repeat goes back to plan repair once.

Rejected:

- 1b last row wins. The validator would silently drop what the model wrote, rule 1 gets looser, and the instruction text changes (a model-facing input). It keeps the dead row in the stored file unless the validator also rewrites the file, which a checker should not do.
- 1c change nothing. Honest about the harm (none reaches a site) but leaves a mixed return value in an exported function, refusals caused by a row nobody uses (B's three-site case), and a stored file whose in-force row depends on order.

Evidence:

- better-than-training · `scripts/check-homepage-directions.ts` `validateHomepageDirections`, read and run 2026-11-11 · two rows pass, the first returned row is mixed · the fix belongs in the coverage block, where the ids are already collected.
- better-than-training · `scripts/design-prep.ts`, the `directionBySiteId` Map and the spec fields read from it, read 2026-11-11, and B's scratch run of the real prep script · last row wins and is coherent · the harm is small and the round must say so.
- better-than-training · `test/homepage-directions.test.ts` test names and B's run (25 pass) · no case holds a repeat · the refusal turns nothing red.
- operator · check-retirement Taken 1.3 and 2 (agent-latitude, 2026-10-16) and check-reduction Taken (writer-checker-rule-source, 2026-11-11) · a blocking check states its outcome and one accepted variation where it already lives, and the operator decides each change to what blocks · the pick is not A's to make.
- practitioner · Tricorder (ICSE 2015) as cited in check-retirement, not re-read · a blocking check must almost never block wrongly · met here, since no valid file has two rows for a site.

Pitfalls and what removes each:

- A length comparison as the fix: the leaf's result is stated per site id, and one result covers a repeat together with a missing site.
- Returning on the first coverage violation: a done-criterion says other violations in the same file are still reported.
- A message the repair worker cannot act on: the violation names the site and says to keep exactly one complete entry for it.
- A second uniqueness check in prep: the design names the validator as the one owner, prep gets nothing.
- The keep statement drifting into a new format: it goes into the existing `description` of the gate `homepage-directions-valid` in `verification-gates.json`.

Leaf shape if 1a:

1. In the coverage block of `validateHomepageDirections`, after the unknown and missing loops, one violation per `site_id` that appears on more than one entry. Collected with the others, no early return.
2. Results: the CLI refuses such a file with exit 1 and a line naming the site. Prep sends it back to the network-plan step with the same line in `directions_violations`. The validator never returns `valid: true` with two rows for one site. A file with one row per site in any order passes, the committed chain plan included. Other violations in the same file are still listed.
3. The gate description names the outcome prevented and the accepted variation.

What the operator gives up:

- 1a: a directions file with a leftover row is sent back once more.
- 1b: the model's earlier row disappears without a word, and the rule gets looser.
- 1c: the report stays true and a row nobody uses can still cause a refusal.

Question the fork does not ask: none. The config-side repeat (S1) is a different owner and is recorded only.
