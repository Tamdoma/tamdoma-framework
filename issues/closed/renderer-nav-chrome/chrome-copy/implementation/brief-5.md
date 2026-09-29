# Brief U5: build-record chrome freshness

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/chrome-copy-u5

## 1. Goal

Add `chrome.json` bytes to build freshness with backward-compatible
reads (plan D10; brief criterion 5B).

## 2. Numbered acceptance criteria

1. `BuildInputHashes` gains `chrome: string`; `currentBuildInputHashes`
   hashes `04-content/chrome.json` bytes (empty-hash when absent, via
   the existing missing-file path).
2. `parseBuildRecord` accepts a recorded build without the `chrome`
   key, defaulting it to the empty sha256.
3. `staleBuildInputs` reports `chrome` after a chrome-only change.
4. Schema `build-record.schema.json` gains the optional `chrome`
   property; the required list is unchanged.
5. Extended `build-record.test.ts` is green, including an old-record
   fixture without `chrome`.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/_shared/libraries/build-record.ts` (whole file)
- `.claude/skills/_shared/libraries/build-record.schema.json`
- `.claude/skills/_shared/libraries/build-record.test.ts` (pattern to
  copy for the old-record case)

## 4. Change list and needed interfaces

Must land first: none. Owned paths: the three files above. Shared
resource: none. Consumed output: none. Interface: `chrome` is
`sha256(chrome.json bytes)` or `sha256("")` when the file is absent;
`INPUT_HASH_KEYS` gains `"chrome"` last.

## 5. Do-not, reasons and exceptions

- Do not add `chrome` to the schema required list; old records must
  validate. Exception: none.
- Do not touch the renderer, ledger, or audit; other units own them.
  Exception: none.
- Do not change `_schema_version`; this is a backward-compatible read.
  Exception: return a mismatch with evidence instead of changing
  scope; only a revised brief from B authorizes change.
- Reasons restated: backward compatibility, unit ownership, minimal
  diff.

## 6. Ordered steps

1. `build-record.ts`: type, hash reader, tolerant parse, stale keys
   (criteria 1-3).
2. Schema property (criterion 4).
3. Test: old-record parses, chrome-only edit reads stale (criterion
   5); run red first on the stale case, then green.
4. §7 gate. About 3 files, under 12 turns.

## 7. Commands

Setup once from the worktree root: `bun install` (only if
`node_modules/` is absent). Targeted evidence:
`bun test ./.claude/skills/_shared/libraries/build-record.test.ts`.
Changed-test gate, run last from the worktree root:

```bash
export AKROGON_BASE=ccf6365578f73af526dbc905b5276e1b6a78663b
bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-5 hold with pasted green output. Commit only the
three owned files with message `chrome-copy u5: build-record chrome
freshness`, return the commit id with the report.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
