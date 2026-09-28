# Brief-2: progression threading (session-lease unit 2)

## 1. Goal

Gate blueprint progression on lease ownership. Plan D4, D7. Two files. Needs brief-1 `session-lease.ts` landed.

## 2. Numbered acceptance criteria

1. `completeDispatch(dispatch,ctx,held?)` computes lease scope: non-null dispatch uses `isLeaseScoped(dispatch.skill, dispatch.handoff_path!=='')`; null dispatch runs the existing direct path ungated.
2. Non-null lease-scoped dispatch runs blueprint `withProgression` inside `withLeaseOwner(dispatch.session_id, leaseNow(), held??null, ...)`; on refusal no gate, cohort, advance, or record mutation lands; effort evidence recording still runs for diagnosis.
3. Non-null non-lease-scoped dispatch runs progression directly with no lease take or check.
4. `processProgression`/`processBlueprintProgression` accept an optional lease scope `{sessionId,leaseScoped,held}` and wrap only the `withProgression` call in `withLeaseOwner`; emits stay after return; direct-mode git signals stay ungated.
5. Existing callers omitting `held` behave as today (held defaults to null, outermost acquire).

## 3. Read-first list

- `.claude/hooks/infrastructure/session-lease.ts` from brief-1 (copy its `withLeaseOwner`/`leaseNow`/`isLeaseScoped` call shape)
- `.claude/hooks/posttool/skill-completion.ts` `completeDispatch` plus `processVerifiedSkillCompletion`/`processDirectSkillCompletion`
- `.claude/hooks/posttool/posttool-core.ts` `processProgression`, `processBlueprintProgression`
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`; read before editing. Open the grounding index only on a gap.

## 4. Change list and needed interfaces

- Edit `.claude/hooks/posttool/skill-completion.ts`: `completeDispatch(dispatch:SkillDispatch|null, ctx:CompleteDispatchContext, held?: HeldLease|null)`; import `isLeaseScoped, withLeaseOwner, leaseNow` plus type `HeldLease`; compute scope per criterion 1; pass `{sessionId:dispatch.session_id, leaseScoped, held:held??null}` into the verified-completion path; record effort evidence before the gate (existing order kept).
- Edit `.claude/hooks/posttool/posttool-core.ts`: `processProgression(ctx, leaseScope?:{sessionId:string;leaseScoped:boolean;held:HeldLease|null})` and same for `processBlueprintProgression`; when `leaseScope?.leaseScoped` is true, replace `withProgression(...)` with `withLeaseOwner(sessionId, leaseNow(), held, (h)=>withProgression(...))` and return without emit on refusal (optionally one INFO naming the refusal); otherwise call `withProgression` directly. Direct mode untouched.
- No change to `hook-state-tracking.ts`, no change to effort helpers, no change to `withProgression` itself.

## 5. Do-not, reasons and exceptions

- Do not touch pretool, posttool-skill, CLI, release, refresh call sites, tests, fixtures, or checksums; those units own them. Exception: none.
- Do not gate direct-mode git signals or null-dispatch completions; the design gates only blueprint `withProgression`. Exception: none.
- Do not store lease scope on any record; compute per call per D2. Exception: none.
- Do not change scope or any interface; return a mismatch with evidence instead. Exception: a revised brief from B.
- Do not run the full suite. Exception: none.
- Restated: other call sites stay frozen because later units wire them; direct/null stays ungated because the design says so; nothing stored because scope is computed; scope changes return as mismatch unless B revises; no full suite because B runs it once at the end.

## 6. Ordered steps

1. (Criteria 1-3) Edit `skill-completion.ts` per section 4; temp smoke: lease-scoped dispatch owned runs progression, owned-by-other refuses with no mutation, non-lease-scoped runs directly.
2. (Criterion 4) Edit `posttool-core.ts` per section 4; same smoke through `processProgression`.
3. (Criterion 5) Confirm existing callers compile with omitted `held` (typecheck allowed in this step only to catch signature drift, then rely on section 7).
4. Delete any temp smoke script; confirm `git status --short` shows only the two files plus brief-1.
5. Run the section 7 command and paste results.

Advisory size: 2 files, under 10 turns.

## 7. Commands

```bash
export AKROGON_BASE=5202335b888f64b2f481ba7cead9dfc56327d0aa
bun run hooks:parity && bun run contracts:verify
```

Run from the worktree root. `bun run hooks:typecheck` is additionally allowed in step 3 only.

## 8. Done-when, evidence and report

Done when criteria 1-5 hold, temp smoke is deleted, the diff is the two files, and the section 7 result is pasted with any typecheck output from step 3. Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
