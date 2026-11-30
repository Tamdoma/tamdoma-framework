# Repair brief — F1 whitespace-only publisher

You are a worker repairing one review finding inside the leaf worktree you were spawned in. The regression tests are already committed red-first on your HEAD (`960b7c339b`); you write and edit no test. Make the red tests pass with the smallest product repair.

## 1. Goal

Close check.repair finding F1: a whitespace-only string must never stand as a publisher. Three surfaces:

- the pool build's observations validation (`pool-observations.schema.json`) accepts `" \t"` because `minLength: 1` counts spaces;
- the facts freeze (`scripts/topic-facts.ts` `buildTopicFactsFile`, around line 465) credits a blank publisher because `??` only skips `undefined`, so a blank citation publisher both stands as the fact's name and masks a real capture publisher;
- the `--capture --publisher` CLI path accepts a blank value and writes it into the capture record.

## 2. Acceptance criteria

1. `bun test ./.claude/skills/arch-discover-providers/test/build-pools.test.ts` — all tests pass, including the new red case `negative cases (plan C7) > citation with a whitespace-only publisher halts POOLS_SCHEMA_INVALID`.
2. `bun test ./.claude/skills/arch-discover-providers/test/topic-facts.test.ts` — all tests pass, including the new red case `a whitespace-only publisher masks nothing: the other source is credited, and blank on both halts`. That case proves: blank citation publisher does not mask the capture's real name; blank capture publisher does not mask the citation's real name; blank on both halts `TOPIC_FACTS_INVALID` naming page, URL and the `--capture --url <url> --publisher <name>` remedy, writing nothing.
3. `bun scripts/topic-facts.ts --capture --url https://example.com --publisher " \t" --output-dir <tmpdir>` exits non-zero and writes nothing. Do not fetch for real: prove this leg by reading the parse path (the rejection must fire before any network call) or by pointing the URL at something that cannot resolve — state which in your report.

## 3. Read-first list

- `.claude/skills/arch-discover-providers/scripts/topic-facts.ts` — whole file; the resolve is in `buildTopicFactsFile`, capture CLI in `parseArgs`/`runCapture`.
- `.claude/skills/arch-discover-providers/schemas/pool-observations.schema.json` — the `citationEntry` def; note the existing `"pattern": "\\S"` convention on the `reason`/`evidence` fields near line 98-102.
- `.claude/skills/arch-discover-providers/schemas/topic-facts.schema.json` — the fact `publisher` property near line 128.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owns exactly three files:

1. `schemas/pool-observations.schema.json` — the `citationEntry` `publisher` property gains the schema family's existing nonblank convention used on `reason`/`evidence`. Judge whether `minLength: 1` stays or the pattern alone carries the rule; match what the schema family does elsewhere for a string that must hold a non-space character.
2. `scripts/topic-facts.ts`:
   - In `buildTopicFactsFile`, a publisher containing no non-whitespace character counts as absent on BOTH sources independently: `citation?.publisher` first, then `capture.publisher`, blank skipped either way; when neither supplies a real name the existing halt fires unchanged (message, page key, URL and remedy exactly as now). Trim nothing — a padded real name is the printed name verbatim and passes through whole.
   - In `parseArgs`, a `--publisher` value without any non-whitespace character is a usage error in capture mode, same exit-2 path as the other argument errors, before any fetch. `buildCaptureRecord` and `runCapture` keep verbatim behavior — tests and harnesses use them to simulate legacy state on purpose.
3. `schemas/topic-facts.schema.json` — the fact `publisher` gets the same nonblank treatment so the final output validation structurally enforces what the resolve guarantees.

Chunks that must land first: none beyond HEAD. Shared test resource: none. Commit A created your worktree at: `960b7c339bb0ccbbe99990c537758329b7d19e61` — verify with `git rev-parse HEAD`. Dependencies are already installed in your worktree.

## 5. Do-not, reasons and exceptions

- Edit no test file. A test that looks wrong or stays red once the product is correct is a mismatch returned to A with evidence, never a test fix. Reason: tests are locked after planning; the exception is a revised brief from A authorizing the change.
- Change nothing outside the three owned files. No doc edits, no fixture edits, no renames. Reason: the repair scope is exactly F1; the exception is a revised brief.
- Never run any `git stash` subcommand: every worktree of a repo shares one stash and a pop can lift a sibling's edit. To check behavior on the base, use a second worktree of the base instead. Replacement for setting work aside: commit it as a WIP commit and, before returning, `git reset --soft <creation commit>` and make the unit's single returned commit.
- Run commands unattended: no command that waits on a human, no poll or sleep loop; a slow command runs once in the foreground with the tool timeout above its expected run time. Re-express a harness denial inside the same grant and identity (a simpler command or your own edit tool), never around a secret, `.env` or grant rule; when no permitted formulation answers, return a mismatch to A with the denial text verbatim. Name no env file path on a command line; a value you need that is not declared is a mismatch, not a formulation to work around. Reason: no human answers your commands and you read only this brief; there is no exception.

## 6. Ordered steps

Advisory size: 3 files, under 15 turns.

1. Read `topic-facts.ts` whole, then the two schemas. Run both targeted test commands once to see the two red cases (fast, seconds).
2. Edit the two schemas (criterion 1).
3. Edit `buildTopicFactsFile`'s resolve and `parseArgs` (criteria 2 and 3).
4. Rerun both targeted commands until green. Verify criterion 3's leg.
5. Commit once on top of HEAD with message `fix(research-sourced-facts): whitespace-only publisher never stands as a name`. Your changed files are no test files, so no `Test-Change` trailer. Return the commit id.

## 7. Commands

Targeted test commands (run through `akrogon run-check` so output is kept):

```
akrogon run-check --name u1-build-pools -- bun test ./.claude/skills/arch-discover-providers/test/build-pools.test.ts
akrogon run-check --name u1-topic-facts -- bun test ./.claude/skills/arch-discover-providers/test/topic-facts.test.ts
```

If `akrogon run-check` prints `waiting for framework/<other-leaf> land`, that is a repo land hold, not a failure: rerun the same command until it runs. Run nothing else; A runs the checks and criterion proofs.

## 8. Done-when, evidence and report

Both targeted commands green, the capture rejection proven, one commit on HEAD. Report back the commit id plus these four lines filled:

Changed files and reasons: <paths and why>
Tests run: <commands and results, citing the `check <label>: <exit> <path>` lines>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
