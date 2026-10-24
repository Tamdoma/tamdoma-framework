# Brief U2: browser-policy sanctioned exception for the first-paint gate

Worktree: /home/ivan/.akrogon/worktrees/framework/hero-first-paint-u2
Leaf: hero-first-paint (framework repo)

## 1. Goal

Plan decision D6: the new dev-build-astro gate script
`.claude/skills/dev-build-astro/scripts/verify-first-paint.js` (written by
another unit — it does not exist yet in your worktree) enters the
`default-browser-policy` allowlist only under a documented exception, and the
verifier's output names it.

## 2. Acceptance criteria

1. `.claude/docs/browser-default.md` "Documented Exceptions" gains a
   `Hero first-paint gate` entry with all four fields:
   - surface: `.claude/skills/dev-build-astro/scripts/verify-first-paint.js`
   - reason: the `connectors/browser-automation` op surface has no
     pre-page-script hook and no animation playback control, and a
     server-injected stub is blocked by hashed page CSP
   - return path: when blepsis offers an init-script op and animation
     playback control through the connector, the gate migrates and the
     exception retires
   - review date: next blepsis connector release or 2027-10-21, whichever is
     first
   The "Verifier Overview" `default-browser-policy` bullet gains one clause
   stating sanctioned exceptions are named in scan output.
2. `.claude/hooks/infrastructure/default-browser-policy.ts`:
   - `ALLOWLIST_PATHS` gains the gate path with a comment citing the
     documented-exception entry.
   - A `SANCTIONED_EXCEPTIONS` const maps allowlisted path → doc anchor
     (`.claude/docs/browser-default.md#documented-exceptions`).
   - `DefaultBrowserPolicyScanResult` gains `sanctioned` —
     `{ filePath: string; doc: string }[]`, one entry per SANCTIONED path that
     was allowlisted (i.e. exists among the candidate/force-scan files and was
     skipped by the allowlist).
   - `summary` keeps its current prefix and appends the sanctioned count and
     the gate path, pointing at
     `.claude/docs/browser-default.md#documented-exceptions`.
   - No classification, negation or other allowlist behavior changes.
3. The planned test (already committed, do not edit)
   `bun test ./.claude/hooks/tests/default-browser-policy.test.ts` passes —
   its new case asserts `fs.existsSync` for the gate path. The gate file does
   NOT exist in your worktree (a parallel unit writes it), so create a minimal
   placeholder file `.claude/skills/dev-build-astro/scripts/verify-first-paint.js`
   containing only a comment and a stub `process.exit(0)` — its real
   implementation lands in the sibling unit's commit; keep your placeholder
   commit so the scan test can see the file. Wait: instead make the file a
   real stub: `#!/usr/bin/env node` + `process.exit(0)`. Your unit owns this
   path's file creation jointly with U4 — commit the stub; U4's real script
   will replace it on the lane.

## 3. Read-first list

- `.claude/hooks/infrastructure/default-browser-policy.ts` (whole file)
- `.claude/hooks/tests/default-browser-policy.test.ts` (the two new tests:
  "hero-first-paint gate is allowlisted..." and "playwright control code
  outside the documented exception still violates")
- `.claude/docs/browser-default.md` (Documented Exceptions, Verifier Overview)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces

- `default-browser-policy.ts`: add `SANCTIONED_EXCEPTIONS`, `sanctioned` on
  the result type, summary suffix, `ALLOWLIST_PATHS` entry + comment. Compute
  `sanctioned` as: candidate files (plus forceScanPaths) that matched
  `shouldAllowlist` via the `ALLOWLIST_PATHS` entry present in
  `SANCTIONED_EXCEPTIONS`. Include them even when `forceScanPaths` re-scans
  them? No — a force-scanned file is not exempt; only report a path when the
  allowlist actually skipped it.
- `.claude/docs/browser-default.md`: new `#### Hero first-paint gate`
  exception entry; one clause in the verifier bullet.
- `.claude/skills/dev-build-astro/scripts/verify-first-paint.js`: new stub
  file (shebang + `process.exit(0)`), replaced later by U4's implementation.
- Needed interface for U4: none — U4 overwrites the stub.

## 5. Do-not, reasons and exceptions

- Do not change which files are scanned, classification patterns, or other
  allowlist entries — the criterion is naming the one exception, not a
  reporting overhaul.
- Do not edit the test file — a worker writes and edits no test; a planned
  test that is wrong returns a mismatch, never a test fix.
- Do not write the real gate implementation — that is U4's scope; the stub
  exists only so the scan test sees the file (the test asserts
  `fs.existsSync`).
- Return a mismatch with evidence instead of changing scope; the exception is
  a revised brief from A authorizing that change.

## 6. Ordered steps

1. Read the test file to see the exact asserted shape (`sanctioned` entries
   `{filePath, doc}`, `summary.includes(gatePath)`, doc anchor string).
2. Edit `default-browser-policy.ts`.
3. Write the doc entry and the verifier-bullet clause.
4. Write the gate script stub.
5. `bun install --frozen-lockfile --backend=copyfile` in the worktree, then
   run the section 7 command until green.
6. Commit on the detached worktree HEAD.

Advisory size: 3 files, under 15 turns.

## 7. Commands

Targeted test (run with akrogon run-check, cite the `check <label>: <exit>
<path>` line it prints to stderr):

    akrogon run-check --name browser-policy -- bun test ./.claude/hooks/tests/default-browser-policy.test.ts

## 8. Done-when, evidence and report

Test passes; commit exists on the worktree's detached HEAD; return the commit
ID with this report filled in:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
