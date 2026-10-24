# Sub-brief 4: reject split + discard refusal (plan W2.U3)

Worktree: /home/ivan/.akrogon/worktrees/framework/satellite-predeploy-dilutor-swap-u4

## 1. Goal

Plan decision D10 (reject arm) + D13: a named open cycle entry with `baseline:'none'` is never discarded — `rejectSatelliteGate` sends it to `halt_sites`; `discardUpdate` refuses `UPDATE_BASELINE_MISSING` before any snapshot read. Depends on sub-brief 1's `cycleBaseline`, already landed.

## 2. Numbered acceptance criteria

1. `bun test ./.claude/skills/admin-satellite-discard/test/reject-branch.test.ts -t "no-baseline"` passes: no-baseline named site lands in `halt_sites`/`halted` receipt with `halt_reason` written, cycle entry stays `open`, no `update-discard` phase entries, no tree changes, gate resolves `stop`, `discard_sites` empty.
2. `bun test ./.claude/skills/admin-satellite-discard/test/discard-update.test.ts -t "no-baseline"` passes: direct discard on the none-baseline entry exits non-zero with `UPDATE_BASELINE_MISSING` (not `UPDATE_BASELINE_MISMATCH`), entry stays `open`, tree untouched.
3. Both whole files pass — the deployed-baseline discard and reject paths are unchanged.

Planned tests are committed; you write and edit no test.

## 3. Read-first list

- `.claude/skills/admin-satellite-reject/scripts/resolve-gate.ts` — intent split at `discard_sites:`/`halt_sites:` (~line 81-83).
- `.claude/skills/admin-satellite-discard/scripts/discard-update.ts` — baseline compare at ~line 82.
- `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts` — `cycleBaseline` on branch tip.
- `.claude/skills/admin-satellite-discard/test/{reject-branch.test.ts,discard-update.test.ts}` — the new tests at file end.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- `resolve-gate.ts`: where `discard_sites`/`halt_sites` are computed for the recorded intent, `discard_sites` = named ∩ open ∩ `cycleBaseline(entry) !== null`; `halt_sites` = every other named site (open-without-baseline plus not-open). Look up each named site's entry in `last.sites`; the open-entry baseline test uses `cycleBaseline`. Keep `assertReviewedBuilds` over `checked` (open minus named) and the stored-union rerun compare exactly as they are — a rerun's stored `discard_sites`+`halt_sites` union already equals the asked set, so no rerun change is needed beyond the first-intent split.
- `discard-update.ts`: immediately after `open` resolves, `if (cycleBaseline(open.site) === null) halt('UPDATE_BASELINE_MISSING', ...)` before `currentSnapshot` — use the existing `halt(code, ...)` signature and a detail that names the entry (e.g. `'cycle entry carries no baseline to restore'`).

Owned paths: the two scripts only.

## 5. Do-not, reasons and exceptions

- Do not change `writeHaltReasons`, the receipt shape, `assertReviewedBuilds`, or the rerun set-compare — the tests pin all of them.
- Do not extend the split to sites without ledger rows or non-named sites — scope is the named-site split only.
- Do not write or edit tests — committed and locked.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A. These exclusions stand because criterion 6 fixes the exact split semantics and halt code.

## 6. Ordered steps

1. `bun install`; implement the `discard-update.ts` guard (criterion 2).
2. Implement the reject split (criterion 1).
3. Run the two `-t` filters, then both whole files (criteria 1-3).

Advisory size: 2 files, under 20 turns.

## 7. Commands

- `bun test ./.claude/skills/admin-satellite-discard/test/reject-branch.test.ts`
- `bun test ./.claude/skills/admin-satellite-discard/test/discard-update.test.ts`

Keep output through `akrogon run-check --name <label> -- <cmd>` and cite the `check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report

Done when both files pass on your committed head. Commit the two scripts together; report the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
