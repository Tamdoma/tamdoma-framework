# Brief U7: audit cross-site chrome repeat check

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/chrome-copy-u7

## 1. Goal

Fail network comparison when any normalized chrome string repeats
across two sites, peers included (plan D12; brief criterion 6).

## 2. Numbered acceptance criteria

1. New `scripts/chrome-repeat.ts` exports a pure compare plus
   `checkChromeRepeat(payloadPaths, payloads)` that reads each
   payload site's `04-content/chrome.json` from disk.
2. Any equal normalized string across a site pair halts
   `CHROME_COPY_REPEAT` naming both sites, the field path(s), and the
   string; distinct chrome passes silently.
3. Missing or unparseable `chrome.json` halts `CHROME_COPY_UNREADABLE`
   naming the site (fail-closed; the audit never silently skips).
4. `runNetworkComparisonStrict` calls the check beside
   `buildPairwiseResults`, covering all payload sites including
   read-only peers.
5. No `Payload` schema change; existing audit fixtures still pass.
6. New unit test for the check is green, including a same-string
   different-field case.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/_shared/libraries/chrome-copy.ts` (U1 output:
  `parseChromeJson`, `normalizeChromeString`, `chromeStrings`; reuse)
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`
  (`runNetworkComparisonStrict`, `inferSiteRootFromPayloadPath`,
  `networkQAChecks` disk-read precedent, `AuditHalt`)
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts`
  (how the fixture suite runs; do not restructure it)

## 4. Change list and needed interfaces

Must land first: U1 (shared lib). Owned paths:
`test-audit-satellite-network/scripts/chrome-repeat.ts` (new),
`test-audit-satellite-network/scripts/audit-core.ts` (call site
only, a few lines),
`test-audit-satellite-network/test/chrome-repeat.test.ts` (new).
Site roots resolve exactly like `networkQAChecks` does (reuse
`inferSiteRootFromPayloadPath` by export or a 3-line equivalent).
Normalization is U1 `normalizeChromeString`; comparison is over the
flattened U1 `chromeStrings` multisets per site; on a hit name both
sites, both field paths when they differ, and the raw string.

## 5. Do-not, reasons and exceptions

- Do not change `Payload`, payload versions, or freshness logic;
  chrome is covered via the dist hash. Exception: none.
- Do not touch per-site checks or `pairwiseResults`. Exception: none.
- Do not restructure `run-fixtures.ts`; the new unit test stands
  alone. Exception: return a mismatch with evidence instead of
  changing scope; only a revised brief from B authorizes change.
- Reasons restated: minimal audit surface, unit ownership, smallest
  diff.

## 6. Ordered steps

1. `chrome-repeat.ts` check (criteria 1-3).
2. `audit-core.ts` call site (criterion 4).
3. Unit test red then green (criterion 6).
4. `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts`
   still passes (criterion 5), then §7 gate. About 3 files, under
   14 turns.

## 7. Commands

Setup once from the worktree root: `bun install` (only if
`node_modules/` is absent). Targeted evidence:
`bun test ./.claude/skills/test-audit-satellite-network/test/chrome-repeat.test.ts`.
Changed-test gate, run last from the worktree root:

```bash
export AKROGON_BASE=ccf6365578f73af526dbc905b5276e1b6a78663b
bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-6 hold with pasted green output. Commit only
owned files with message `chrome-copy u7: audit chrome repeat
check`, return the commit id with the report.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
