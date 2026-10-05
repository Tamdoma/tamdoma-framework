# Sub-brief 3 — host-version-floor U3

## 1. Goal

Wire the host-version floor check into `.claude/hooks/pretool/pretool-skill.ts` `runAdmission` (plan D1, D5, D7). One file plus its imports.

## 2. Acceptance criteria

1. A framework-skill call whose stdin carries a non-empty string `transcript_path` is evaluated against the floor before the slot claim and before `validateResumeDispatch`. Refusal exits 2 through the existing `{ decision: 'block', message }` path; the worker never starts.
2. Trigger: `input.skillKnown === true` AND `typeof raw.transcript_path === 'string' && raw.transcript_path !== ''`. No `transcript_path` → check skipped (synthetic/test stdin).
3. Refusals reuse the deny shape: `appendGuardDecision` with `decision: 'block'`, `slot_claimed: false`, `session_id: typeof raw.session_id === 'string' ? raw.session_id : null`, `tool_use_id: typeof raw.tool_use_id === 'string' ? raw.tool_use_id : null`, `reason`/`detail` from the result — then message `'[tamdoma][BLOCK][' + decision.reason + '] ' + decision.detail + ' — ' + GUARD_FIX_LINES[decision.reason]` (use `\u2014` as the file already does).
4. Imports added: `evaluateHostVersion` from `../infrastructure/effort-guard` (merge into the existing value import) and `latestVersionStamp` from `../infrastructure/effort-evidence` (merge into the existing value import).
5. Effort guard still runs first: if `evaluateDispatch` blocks, its record/message is what fires.
6. `bun run hooks:typecheck` passes; existing effort-guard tests still pass (below-floor fixture `2.1.276` in `pretool-skill.test.ts` `noentry` is updated by a later unit — do not edit tests).

## 3. Read-first

- `.claude/hooks/pretool/pretool-skill.ts` — `runAdmission` (~line 205): the effort-guard `if (guard !== null)` block ends just before `const { validateResumeDispatch }`; insert there
- `.claude/hooks/infrastructure/effort-guard.ts` — `evaluateHostVersion(stamp, source, floor?)` and `GuardReason` (already landed)
- `.claude/hooks/infrastructure/effort-evidence.ts` — `latestVersionStamp(transcriptPath)` (already landed)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces

```ts
// after the effort-guard block, before validateResumeDispatch
const transcriptPath = input.skillKnown && typeof raw.transcript_path === 'string' && raw.transcript_path !== ''
  ? raw.transcript_path
  : null;
if (transcriptPath !== null) {
  const decision = evaluateHostVersion(latestVersionStamp(transcriptPath), transcriptPath);
  if (!decision.allow) {
    appendGuardDecision({ /* same fields as the effort-guard block above, decision: 'block', slot_claimed: false */ });
    return { decision: 'block', message: /* same shape */ };
  }
}
```

- Units landing first: U1 (`evaluateHostVersion`, `GuardReason`), U2 (`latestVersionStamp`) — already on the lane HEAD.
- Owned path: `.claude/hooks/pretool/pretool-skill.ts` only.
- Shared test resource: none.

## 5. Do-not, reasons and exceptions

- Do not edit `effort-guard.ts`, `effort-evidence.ts`, or any test file — tests land in U4.
- Do not gate on `guard !== null` or `session_id` — D1 gates on `transcript_path` presence alone; `GuardDecisionRecord` fields already accept `null`.
- Do not call `claude --version` or spawn anything — D8.
- Do not reorder: effort guard block stays first, this block second, `validateResumeDispatch` third.
- Any conflict: return a mismatch with evidence; exception is a revised brief from A.

## 6. Ordered steps

1. Read `runAdmission` and the two infrastructure exports.
2. Add the two imports.
3. Insert the block (criteria 1–3, 5).
4. `bun install` if needed; `bun run hooks:typecheck`; `bun test --isolate ./.claude/hooks/tests/slot-dispatch.test.ts` (floor-2.1.280 fixtures must still pass; the `noentry` test with `2.1.276` will fail — that is expected, U4 fixes it; report it, do not repair).

Advisory size: 1 file, under 12 turns.

## 7. Commands

```bash
AKROGON_BASE=debdc6494c03d745c040ae63c22228400b524bb5 bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Check wired, typecheck green, changed-tests command passes. Commit only `pretool-skill.ts`; report commit ID and the expected `noentry`/`notranscript` failures.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
