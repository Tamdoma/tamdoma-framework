# Final-shape check: ownerless-reports (slot C)

1. **`update-local-edits.md` (`## Taken`) — `--accept` on `shared.stops` cannot safely "take the release version".**
   - *Evidence (`better-than-training`, `.claude/skills/admin-factory-update/scripts/run-factory-update.ts:998,1035,1066-1068,1114-1119`, 2026-12-01):* `shared.stops` holds both `exit: 1` hard refusals (never cleared by `--overwrite`) and `exit: 2` per-key stops (`s.key !== undefined`, formatted `path key`), and `planSharedRoot` takes a single boolean `overwrite: args.overwrite` to merge shared files (`package.json`, `.gitignore`) rather than replacing them with the release blob.
   - *Consequence:* Matching `{path, reason}` against `shared.stops` and taking the release version either clobbers consumer keys in shared root files, conflicts with `exit: 1` refusals, or is unbuildable without redefining `planSharedRoot`. Restrict `--accept` to `plan.localEdits` (covering all 90 Stopsol edits), or specify `{path, key?, reason}` for `exit === 2` `shared.stops` passed into `planSharedRoot`.

2. **`update-local-edits.md` (`## Taken`) — Mixed runs (accepted + uncovered edits) drop acceptance reasons.**
   - *Evidence (`better-than-training`, `forks/update-local-edits.md` `## Taken` and `.claude/skills/admin-factory-update/scripts/run-factory-update.ts:1113-1116,1176-1190`, 2026-12-01):* When a repo has both covered and uncovered local edits (the Stopsol case), running `--accept` alone exits 2 writing nothing; running `--overwrite` alone after seeding the uncovered edits overwrites all paths and drops every `{path, reason}` from the commit body, while combining `--accept` with `--overwrite` is unspecified.
   - *Consequence:* On mixed updates the commit body cannot record each accepted path's reason. Explicitly permit `--accept <file> --overwrite` together, listing accepted paths with reasons separately from remaining `Overwrote local edits:` paths in the commit body.

3. **`bun-test-paths.md` (`## Taken`) — Optional-value `bun test` flags (`--parallel`, `--bail`, `--changed`) break generic value-flag skipping.**
   - *Evidence (`better-than-training`, `bun test --help` on `bun 1.4.5`, 2026-12-01):* `--parallel=<val>`, `--bail=<val>`, and `--changed=<val>` take optional values (`bun test --parallel .claude/x.test.ts` has no flag value, whereas `bun test --parallel 4 ./a.test.ts` passes `4`).
   - *Consequence:* Treating optional-value flags as mandatory value-taking flags lets `bun test --parallel .claude/x.test.ts` swallow the bare dot path and bypass the refusal; treating them as booleans falsely refuses `bun test --parallel 4 ./a.test.ts`. Specify optional-value handling explicitly (e.g. `=` form only, or numeric lookahead for `--parallel`/`--bail`).

4. **`signposts.md` (`## Needs` `N8 late`) & `leaf-scope.md` (`#682`) — `#682` is parked on an unobserved `bypassPermissions` denial.**
   - *Evidence (`better-than-training`, `.claude/skills/test-audit-technical-seo/scripts/capture-page-inventory-ingest.ts:49` and `forks/signposts.md` `## Needs` `N8 late`, 2026-12-01):* The host classifier denied `stop-refusal-probe` on `--permission-mode bypassPermissions` ("Undermining Oversight"), whereas `capture-page-inventory-ingest.ts:49` sets `skipPermissions: false` (`--allowedTools Skill`, no `bypassPermissions`).
   - *Consequence:* Parking `#682` under N8 assumes a denial never observed for `capture-page-inventory-ingest.ts` (and `#848`/`#858`'s probe may similarly avoid the classifier using `--allowedTools` instead of `bypassPermissions`).

5. **`leaf-scope.md` (`## Taken` item 1, `#953`) — Missing digit boundary after comma-group branch.**
   - *Evidence (`better-than-training`, `forks/leaf-scope.md` `## Taken` item 1, 2026-12-01):* `\d{1,3}(?:,\d{3})+(?:\.\d+)?` without `(?!\d)` matches `"1,8000"` as `1800` and `0` instead of `1` and `8000`.
   - *Consequence:* A comma without a space before a 4-digit number corrupts both parsed numbers; add `(?!\d)` after `(?:,\d{3})+`.
