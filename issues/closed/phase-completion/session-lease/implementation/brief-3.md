# Brief-3: admission plus binding (session-lease unit 3)

## 1. Goal

Take-or-refuse at admission and gate forked-receipt binding. Plan D3, D4, D7. Two files. Needs brief-1 and brief-2 landed.

## 2. Numbered acceptance criteria

1. `pretool-skill.ts` refreshes via `refreshLease(sessionId,leaseNow())` after stdin parse when `sessionId` is non-null, never throwing.
2. Lease-scoped Skills enter `withLeaseAdmission(sessionId,leaseNow(),body)` before pending-inline reconcile and hold it through `openDeclaredOutputWindow`; non-lease-scoped Skills and non-Skill tools skip the wrapper; `hasHandoff` is `invocation.handoff!==null`.
3. The admission body returns `AdmissionOutcome` (allow or block with message) instead of exiting; pretool calls `exitAllow`/`exitBlock` only after the wrapper returns and the lock is released; a refusal changes no slot, window, dispatch, cohort, or progression state.
4. Refusal message names the owner, last-seen ISO time, and `release-session-lease.ts`.
5. `reconcilePendingInline(sessionId,toolUseId,held)` receives `held` and passes it to `completeDispatch(...,held)`; calls without context acquire normally.
6. `posttool-skill.ts` refreshes after stdin parse; forked-receipt binding computes `isLeaseScoped(skillName,argsPath!=='')`; lease-scoped binds inside `withLeaseOwner(receiptSession,leaseNow(),null,...)` with no held-stop completion on refusal and no record change; non-lease-scoped binds directly, including while another session owns the lease.

## 3. Read-first list

- `.claude/hooks/pretool/pretool-skill.ts` reconcile, slot claim, `runEnforcement`, declared-output allocation (resolve by content, not brief line numbers)
- `.claude/hooks/posttool/posttool-skill.ts` forked-receipt path plus `bindDispatchAgent` call
- `.claude/hooks/infrastructure/session-lease.ts` (copy its admission/owner call shape)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`; read before editing. Open the grounding index only on a gap.

## 4. Change list and needed interfaces

- Edit `.claude/hooks/pretool/pretool-skill.ts`: import `refreshLease, withLeaseAdmission, isLeaseScoped, leaseNow`; after `captureHookStdin`, `try{refreshLease(...)}catch{}`; compute scope after `normalizeInvocation` via `isLeaseScoped(skillName, invocation.handoff!==null)`; when false run the existing body unchanged; when true wrap the body from reconcile through `openDeclaredOutputAuthority` in `withLeaseAdmission`, converting inner `exitAllow`/`exitBlock` to `return {decision:...}` and exiting after; `reconcilePendingInline` and `reconcileOneInline` gain `held:HeldLease` and pass it to `completeDispatch`.
- Edit `.claude/hooks/posttool/posttool-skill.ts`: import `refreshLease, withLeaseOwner, isLeaseScoped, leaseNow`; refresh after parse; in the forked path compute scope, branch per criterion 6; `completeDispatch` calls pass no `held` (null default).
- Confirm `.claude/hooks/pretool/declared-output-window.ts` needs no logic change and runs inside the held section.
- Refusal text: `[tamdoma][BLOCK][session-lease] Session <owner> holds the orchestration lease (last seen <ISO>); run bun .claude/workflow/scripts/release-session-lease.ts to release it`.

## 5. Do-not, reasons and exceptions

- Do not touch progression internals, CLI, release, other refresh sites, tests, fixtures, or checksums; those units own them. Exception: none.
- Do not store lease scope or add a dispatch field; compute per call. Exception: none.
- Do not let the admission body exit the process; the wrapper must release the lock first. Exception: none.
- Do not change scope or any interface; return a mismatch with evidence instead. Exception: a revised brief from B.
- Do not run the full suite. Exception: none.
- Restated: other surfaces stay frozen because their units own them; nothing stored because scope is computed; no inner exit because the lock must release; scope changes return as mismatch unless B revises; no full suite because B runs it once at the end.

## 6. Ordered steps

1. (Criteria 1-5) Edit `pretool-skill.ts` per section 4; temp smoke on a temp repo (mkdtemp, `CLAUDE_PROJECT_DIR`, never live cwd): A takes, B refused with no state change, non-lease-scoped allowed.
2. (Criterion 6) Edit `posttool-skill.ts` per section 4; same temp smoke: lease-scoped late bind refused, non-lease-scoped binds while owned.
3. Delete temp smoke; confirm `git status --short` shows only the two files plus earlier briefs.
4. Run the section 7 command and paste results.

Advisory size: 2 files, under 12 turns.

## 7. Commands

```bash
export AKROGON_BASE=5202335b888f64b2f481ba7cead9dfc56327d0aa
bun run hooks:parity && bun run contracts:verify
```

Run from the worktree root. This is the only suite command for this unit.

## 8. Done-when, evidence and report

Done when criteria 1-6 hold via temp-repo smoke (deleted after), the diff is the two files, and the section 7 result is pasted. Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
