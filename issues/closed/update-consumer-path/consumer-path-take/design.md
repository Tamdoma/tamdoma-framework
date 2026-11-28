# Design: consumer-path-take

## Binding decisions, verbatim

### Seed decision from Tamdoma/tamdoma-framework#932 (forks/seed-decision-932.md, `## Taken`, copied whole)

## Operator decision (Ivan Juras, 2026-11-26)

- Drop the consumer's local `admin-mini-blueprint` version and take the release's thin `admin-mini-blueprint` entry plus `admin-design-mini-blueprint`.

seed decision from Tamdoma/tamdoma-framework#932, taken at import on 2026-11-26, not asked, decided by ivanjuras

Reason: not stated. Alternatives: not stated.

A's reading, labelled: the decision settles what the consumer keeps for this clash. The mechanism is the stop-recovery pick below. The consumer's own run in Tamdoma/yale-pest-control is outside this leaf (chart Off route).

### Stop recovery (issues/chart/update-consumer-path/forks/stop-recovery.md), A's pick under full autopilot 2026-11-26, not operator words: 1a, 2a, 3a

- 1a: delete the `consumer-path` refusal. A differing entry (HEAD present, installed absent, incoming present) becomes write + local edit: exit-2 stop with the seed line, `--overwrite` takes it, commit body lists it. Reason: removes the dead end at its cause and makes the seed decision one `--overwrite` run. Q3 stop-and-list still prevents silent overwrite, and the replaced file stays in git history. This supersedes update-ownership Q36's clause "(`--overwrite` cannot take it)" and the file-ownership design row "refusal `consumer-path`, equal or different". Foreclosed: keeping the refusal with a printed manual step, and a separate flag.
- 2a: byte-identical entry → no operation, no local edit. Reason: matches markerless `planUpdate` and root-files `planPackage`. Foreclosed: an exit-2 stop for zero changed bytes.
- 3a: non-zero exits write their text to stderr only, and exit 0 writes to stdout. Reason: CLI convention (clig.dev), the skill's sibling scripts, and fixture failure diagnostics that already read stderr. Foreclosed: split by exit code, stdout only, TTY gating.
- Binding avoidance mechanisms: uncommitted changes at a newly writable path stay refused by the existing `dirty` check. Only the marked branch of `planUpdate` changes. Changes stay inside `.claude/skills/admin-factory-update/scripts/` with node builtins only. `replay-consumer.ts` `runAdoption` reads the exit-2 stop list from stderr. The exit-2 list stays uniform, with no separate marker for newly claimed paths.

### Still in force

- framework-update-snapshot Q3 "3a": stop-and-list with the seed-issue pointer, `--overwrite` records the list in the commit body; silent overwrite foreclosed.
- #781 (closed not planned 2026-11-25): markerless `unmatched-overlap` stays an exit-1 refusal `--overwrite` cannot clear.
- Signposts (A's, 2026-11-26): fix only what #932 hits; other refusal reasons and root-files exit-1 stops keep their text; deterministic fixtures, no live consumer run, no paid run; no writes outside the framework repo.

## Standing design

/home/ivan/.akrogon/releases/562611bd309252ddcbe7a18a04a88629d0e82c0e/skills/chart-issues/assets/standing-design.md. No auth, secrets, web flow or outside call. The flow is a CLI invocation. Every proof runs the real `run-factory-update.ts` as a subprocess against temp framework and consumer repos through `test/fixture-harness.ts` (`setupPair`, `runRunner`), and `bun run test:factory-update` judges the exit code. The rewritten consumer-path fixtures are the done-criteria proofs. Each new behavior shows one deliberate break turning its fixture red (restore the refusal row; restore the stdout write). No machinery is added.

## Leaf architecture

Evidence at HEAD 5c6a01bc14. U = `.claude/skills/admin-factory-update/scripts/run-factory-update.ts`.

### Owned surfaces

- U: `planUpdate`, the `Refusal` type, `failBoth`, the top-level catch.
- `.claude/skills/admin-factory-update/SKILL.md` `## Stopped runs` (and `## Flags` `--overwrite` if its wording no longer fits): the exit-2 list includes consumer files at paths a release now ships, and `--overwrite` takes them.
- `.claude/skills/admin-factory-update/test/consumer-path.fixtures.ts`, rewritten: A1 → criterion 1, A2 → criterion 2, B (two-release) → criterion 2's retirement, plus new cases for criteria 3, 4 and 5.
- Every fixture under `.claude/skills/admin-factory-update/test/` (including `framework-history/`) that reads updater stop text from `stdout` on a non-zero exit moves that read to `stderr`. `test/replay-consumer.ts` `runAdoption` reads the exit-2 stop list from `stderr`.

### Planner change (U `planUpdate`, marked branch only)

- Remove the row `h !== undefined && i === undefined && n !== undefined` → `consumer-path` refusal, and remove `"consumer-path"` from the `Refusal` reason union.
- The equality row (`n` and `h` present and equal → nothing) now covers 2a.
- The clean-add row `h === undefined && i === undefined && n !== undefined` → write, no local edit, stays where it is, above the widened row (A,B).
- The row `n !== undefined && i !== undefined` widens to `n !== undefined`, producing a write and a local edit when `h === undefined || i === undefined || !entriesEqual(h, i)`. It is reached only after the equality and clean-add rows. The resulting invariant: with a marker, a write is a local edit iff HEAD and installed differ, where an absent HEAD entry matches only an absent installed entry, so HEAD present with installed absent is a local edit and both absent is a clean add (A,B).
- The markerless branch (`installed === null`) is unchanged.
- Consumers that rely on the changed state: `refuseWorktreeClashes` receives the new write operation, so `dirty` covers an uncommitted change at the path (criterion 4). A tracked HEAD file at a write path is not a `file-dir-clash`. The exit-2 stop at `runUpdateWithGenesis` and the commit body's "Overwrote local edits:" list read `plan.localEdits` unchanged. The `--check` branch prints `write:` and `local-edit:` from the same plan.
- Other readers (A grep 2026-11-26): the `consumer-path` reason appears only in U and `test/consumer-path.fixtures.ts`; `replay-consumer.ts` uses the words only in its usage string with another meaning. The hook importer `.claude/hooks/infrastructure/default-browser-policy.ts` does not use the `Refusal` type.

### Output stream

- `failBoth` becomes one helper that writes the message once to stderr and exits with the code. Every current caller keeps its message and code.
- The top-level catch writes `Error: <message>` once to stderr and exits 1.
- `outLine` (exit-0 output, the `--check` preview, `Updated to`, `Already at`) stays on stdout.
- Open for the plan: `runReleaseRunner` spawns the release runner with inherited stdio, so the child's streams pass through unchanged. Confirm no caller in this repo reads the updater's non-zero stdout (B found none outside tests; external consumer scripts are not inspected).

### Exclusions

- Other refusal reasons and root-files `SharedStop` text: unchanged (signpost 3a).
- The closed file-ownership design text is history and is not edited.
- No new flag, no change to `.github/workflows/release-branch.yml`, no consumer repo write.

### Unproven

- `replay-consumer.ts` needs a real consumer checkout and runs in no check. The reviewer reads its stream change.
- Gitlink entries at a consumer path are not covered.

### Dependencies

None. blocked-by: [].
