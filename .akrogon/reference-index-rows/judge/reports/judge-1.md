## C1

Filed: The implementation fixes the filed five-row scope: three missing test rows and two stale Purpose cells.
Collateral: no — outside item records, the branch changes only the five scoped entries in `.claude/docs/reference-index.md`.
Carry-over: wrong — the completion half accurately records the edits and audit result, but its preserved table-shape count is false.
Verdict: FINDINGS (2)

### F-J1 — LOW — LOGIC — the checkpoint records a four-column table that has three columns

- Where: `.akrogon/reference-index-rows/chunk-01.md:60` at `2da00b8596b4fc0d5ae72628f0acc7aaef4a2ecd`.
- Contract requirement: The completion checkpoint must state the item's preserved invariants accurately.
- What breaks: The completion says the reference index has a "four-column table shape," while its schema and every added row have three columns: Path, Purpose, and Related Docs. A successor treating this checkpoint as settled can preserve or demand the wrong row schema.
- Trigger: Resume from the chunk completion and use its preserved-invariant count to validate or extend these rows.
- Evidence: `sed -n '23,24p;654,656p' .claude/docs/reference-index.md` produced `| Path | Purpose | Related Docs |`, `|---|---|---|`, and three-cell rows for all three additions. The direct parser produced `"newRowColumns": 3`. `git blame -L 60,60 2da00b8596b4fc0d5ae72628f0acc7aaef4a2ecd -- .akrogon/reference-index-rows/chunk-01.md` produced `2da00b859 ... The four-column table shape ...`, so the completion commit introduced the wrong carried wording.
- Fix and acceptance: Replace "four-column" with "three-column" in the chunk goal, symbols, and completion, and in the design's row-shape statement. Accept when `rg -n 'four-column' .akrogon/reference-index-rows/{design.md,chunk-01.md}` returns no matches and a parser reports three cells for each target row.

### F-J2 — INFO — CHECKED — the five index edits satisfy the filed contract

- Where: `.claude/docs/reference-index.md:91-92,654-656` at `23413423ccccbc8df95fe2b1c007536a8fe81a0c`.
- What was checked: The three target tests each have one row, the verifier and gate Purpose cells match their sources, and the merge-base drift audit is empty.
- Evidence: The direct parser returned counts of `1` for all five target keys, `"newRowColumns": 3`, and `"purposes": "match"`. `bun issues/.scripts/audit-reference-index-drift.ts --worktree reference-index-rows` returned base `587b98de829152fa9d83c3fe458f8f9bc3c57859`, `"rows": []`, and `"unscriptable_reasons": []`. Static trace of `verify-satellite-tokens.mjs:23-27` showed `assertSameFileIdentity` at line 25 before `loadSatelliteTokens` at line 27. These changed index lines were introduced by `23413423`.
- Result: The implementation matches all five content requirements, stays in the intended implementation path, and the weakest audit premise survives.

Verification: Checkpoint audit for judge-1 was pinned from `9f3c6c518461c43fefe2fb5ff00779e35a18ed67` through terminal checkpoint revision `2da00b8596b4fc0d5ae72628f0acc7aaef4a2ecd`; its diff added the completion and corrected the item-directory pathset exclusion. Re-ran the committed drift-audit evidence line at random: `rows: []`. Direct row/purpose probe: five counts `1`, three columns, purposes match. Implementation pathset from merge base: `.claude/docs/reference-index.md`. Related tests: output-contract `6 passed, 0 failed`; edge-registration `3 passed, 0 failed`. Location-gate execution was not usable as behavior evidence because this worktree has no installed `node_modules`; Bun auto-install failed during module loading with `Missing 'default' export ... js-yaml@5.4.1`, before the verifier ran. `git diff --check 587b98de..HEAD` produced no output before report creation.

spend: USD=$1.147712, total=726734 tokens (input=92420, cache-write=0, cache-read=621824, output=12490), harness=Pi, session=01a071b1-ae82-7629-88c7-ea8997e28a4a, source=`message.usage.cost.total` and token fields summed from the session JSONL immediately before report write.
