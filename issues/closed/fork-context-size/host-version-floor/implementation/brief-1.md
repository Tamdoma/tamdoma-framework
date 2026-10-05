# Sub-brief 1 — host-version-floor U1

## 1. Goal

Add the host-version floor's pure decision logic to `.claude/hooks/infrastructure/effort-guard.ts` (plan D3, D4). One file, no callers yet.

## 2. Acceptance criteria

1. `GuardReason` includes `'host-version-below-floor'` and `'host-version-unreadable'`.
2. Exported `evaluateHostVersion(stamp: string | null, source: string, floor: string = HOST_VERSION_FLOOR): EvaluateResult`:
   - `stamp === null` → `{ allow: false, reason: 'host-version-unreadable', detail: 'running version could not be read from ' + source }`
   - `compareVersions(stamp, floor) < 0` → `{ allow: false, reason: 'host-version-below-floor', detail: 'running version ' + stamp + ' is below the required host version floor ' + floor }`
   - otherwise → `{ allow: true }`
3. `HOST_VERSION_FLOOR` stays the single version constant; `evaluateDispatch` and `classifyEvidence` untouched.
4. `bun run hooks:typecheck` passes in the worker worktree.

## 3. Read-first

- `.claude/hooks/infrastructure/effort-guard.ts` — target file; follow its existing docstring/block-helper style
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces

- Extend `GuardReason` union (line ~14) with the two literals.
- Add `evaluateHostVersion` next to `evaluateDispatch`, reusing the existing private `block(reason, detail)` helper and exported `compareVersions`.
- `floor` parameter exists only so a unit test can lower the effective floor by one patch (deliberate-break proof). Document that in the docstring.
- Units landing first: none. Owned path: `.claude/hooks/infrastructure/effort-guard.ts`. No shared test resource.

## 5. Do-not, reasons and exceptions

- Do not touch `evaluateDispatch`, `classifyEvidence`, `EffortObserved`, or any other file — the effort guard's own logic is out of scope per the locked design.
- Do not add transcript reading — that lives in `effort-evidence.ts` (peer unit U2).
- Do not invent a new result shape; reuse `EvaluateResult` so `pretool-skill.ts` consumes both functions uniformly.
- Any conflict with these: return a mismatch with evidence; exception is a revised brief from A.

## 6. Ordered steps

1. Read `effort-guard.ts`.
2. Extend `GuardReason` (criterion 1).
3. Add `evaluateHostVersion` (criterion 2).
4. Run `bun install` if needed, then `bun run hooks:typecheck` (criterion 4).

Advisory size: 1 file, under 10 turns.

## 7. Commands

```bash
AKROGON_BASE=debdc6494c03d745c040ae63c22228400b524bb5 bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Both type-level additions compile; changed-tests command passes. Commit only `effort-guard.ts` on the worktree's detached HEAD; report commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
