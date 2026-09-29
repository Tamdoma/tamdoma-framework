# Brief-3: real-prep subject-allowlist test (U3)

## 1. Goal

Implement plan D7+D8 (AC1-AC4): a real-`prepare-briefs.ts` test proving a place-titled page gains its subject, a sibling does not, and foreign proper nouns still flag. Prerequisites: brief-1 (U1) and brief-2 (U2) landed — helper and prep merge exist at this worktree's base commit.

## 2. Numbered acceptance criteria

1. `PageSpec`/`writeSite` in `prepare-briefs.test.ts` pass optional `city`/`geo_scope` through to the sitemap page entries.
2. New test runs real `prepare-briefs.ts` (existing `makeRepo`/`writeConfig`/`writeLedger`/`writeSite`/`writePools`/`runPrep` helpers) on a site with a `service_city` page (slug `rita-ranch`, `display_title` "Rita Ranch", `city` "Rita Ranch") plus a sibling page.
3. The test asserts: rita-ranch brief `proper_noun_allowlist` contains "Rita Ranch" (AC1); sibling brief allowlist lacks it (AC2); `unknownProperNoun` from `../scripts/assemble-page` returns null for a subject-naming body against the page allowlist and non-null for a "Copper Canyon" body against both allowlists (AC3); both briefs pass `validateBriefSchema`.
4. The test is fail-first: paste red output with the U2 merge temporarily reverted and green output with it restored (revert only to demonstrate, then restore exactly).

## 3. Read-first list

- `.claude/skills/write-satellite-content/test/prepare-briefs.test.ts`: `PageSpec`/`writeSite` (~line 140-215), `runPrep`/`expectOk` (~line 300-340), and the D11 test (~line 408-428) — copy that test's structure exactly.
- `.claude/skills/write-satellite-content/scripts/assemble-page.ts` `unknownProperNoun` (~line 185, exported; import path `../scripts/assemble-page`): oracle only, do not edit.
- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` `briefJson` merge from U2 (read to know what to revert temporarily for criterion 4; restore exactly).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.
- Open the grounding index only for a gap in this list.

## 4. Change list and needed interfaces

- Owns: `.claude/skills/write-satellite-content/test/prepare-briefs.test.ts` only.
- Changes: (a) `PageSpec` gains `city?: string; geo_scope?: string;`; (b) `writeSite` sitemap mapping passes them through like `subject`; (c) new test per criteria 2-3, importing `unknownProperNoun` from `../scripts/assemble-page`.
- Consumed output: U1 helper + U2 merge (present at base).
- Shared test resource: none (this file is owned solely by this unit in its wave).

## 5. Do-not, reasons and exceptions

- Do not edit scripts, schema, or docs: scripts are U1/U2's, schema is frozen, docs are U4's. The temporary U2 revert for criterion 4 must be restored exactly before committing. Exception: a revised brief from B.
- Do not weaken the foreign-noun control or the sibling assertion to get green: AC2/AC3 are the anti-loosening guards. Exception: none.
- Do not touch `run-fixture-network.ts` or the pipeline: the prep-pattern harness with fixture config is the agreed real-prep home (D7). Exception: none.
- Do not change scope or an interface on a conflict; return a mismatch with evidence to the plan author instead. Exception: a revised brief from B authorizing that change.
- Restated: test file only with exact revert-restore, no weakened guards, no pipeline edits; every exclusion lifts only on a revised brief from B.

## 6. Ordered steps

1. Extend `PageSpec`/`writeSite` with `city`/`geo_scope` passthrough (criterion 1).
2. Add the new test per criteria 2-3 (AC1-AC4 assertions).
3. Run the file: green expected. Then temporarily revert the U2 merge hunk, rerun: the new test must fail (paste red). Restore exactly, rerun: green (paste). Verify `git diff` shows only the owned test file changed.
4. Commit only `prepare-briefs.test.ts`.

Advisory size: 1 file, under 6 turns.

## 7. Commands

```bash
bun install
bun test ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts
AKROGON_BASE=3a6ad12d27c887883cfc897e72d455c634289018 sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

`bun test` paths need the `./` prefix; a bare path matches zero tests and reports green.

## 8. Done-when, evidence and report

Done when criteria 1-4 hold with pasted red-then-green output and the commit ID of the one-file commit. No end-to-end artifact. Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
