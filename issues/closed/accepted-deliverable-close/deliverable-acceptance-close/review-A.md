# Review A: deliverable-acceptance-close

Initial review, 2026-11-20. Base `3695f13851`, reviewed head `262cf59831` (diff `3695f13851..HEAD`, 6 files, +505/-32 across the three commits incl. the plan-era test commit). `akrogon verify` receipt on this head: green.

## What was judged

- `evaluateVerificationDisposition` excuses only when `!passed` and the problems `recordDeliverableOutcome` just saved are `length > 0 && every` accepted-current under `residueDisposition(state, id, readResidueFreshness())` on a `readHookState(true)` — the same state-read convention `residueExcused` uses (`skill-completion.ts:336`). `recordedProblems` scopes the predicate to this run's record only: stale problems of another dispatch are out, and problems the recording deleted cannot sneak into `every`. Correct scoping; the extra `readHookState(true)` after `saveTriageProblems` reads post-write state.
- The excused flow returns the same results a passing run returns (`finalize-ready`/`skip`, no `verification` field), so the verdict chain in `skill-completion.ts` is untouched per design; the conflict emit stays inside the unexcused branch and promotion's own failure still blocks (criterion 5 test proves it).
- `recordDeliverableOutcome`: `attempt` mirrors `problemRecordContext`'s shape (`problemRecordContext` builds attempt only when `handoff !== null`; here `path` is null and `attemptCurrent` treats it as current — design-explicit). Index mapping `input.failed[i] → problems[i]` holds because `buildTriageProblems` emits sections in order with `leftovers: []` and `hardBreaks: []`. Every problem incl. `unknown:` gets `bindings` — locked correction honored.
- `deliverableRefusal` passes `latest.handoff`/`latest.windowKey`: identical `attempt` and the same row `read` set as the completion path (K3), proven by the moved-file Approve test.
- `read` capture: check 1 binds the empty log; check 2 binds a file-typed `deliverable_dir`; check 3 stays read-less (fires only on absence); check 4 binds the first regular-file candidate through the shared `obligationCandidates` walk (the satisfied probe and the read probe cannot diverge); check 5 binds the scanned file on both pushes. `{}` when no regular file — locked shape.
- `applyTriageProblems` keeps the answer while replacing `bindings`, so a bindings change voids via `bindings_sha`; identical re-record keeps it. Verified live by criteria 2/3/4 tests.
- Criteria 1–6 proof logs: c1 3/3, c2 7/7, c3 placeholder 1/1 + folded same-handoff case, c4 2/2, c5 1/1, c6 1/1, touched-files 90/90, adjacent 131/131 — all on the reviewed head or its code.
- Proof-command correction N1 (criterion 3): the folded case is the same run boundary and was shown red twice (c1-c3-c5-red, TE1); equivalence guard holds — same cases, a break still fails. Acceptable.
- Test corrections `5baf3af30f`: each carries `Test-Change:` citing the real output (`residue_acceptances` swept to 0 by `deleteBlueprintPhaseRecords`; fabricated seed bound `{}` twice so no void could fire). Both are wrong-expectation/mis-seed corrections, no criterion weakened.
- AREA.md: none in the diff; `.claude/hooks/AREA.md`, `residue-triage.md`, `phase-lifecycle.md`, `validation.md` read against the changed behavior — no documented claim went stale ("verification runs before progression" still holds; the close path is the one residue-triage.md already documents).
- `learnings/LESSONS.md` untouched; no lesson claim to check.

## Findings

Verdict: **nits**.

- N1 (Nit): `scannedArtifact` stores `repoRelativePath(resolved)`; for a resolved path outside the repo root that strips the leading `/`, so `resolveDeclaredArtifact` would re-resolve the stored key against `repoRoot` — a wrong-bytes binding. Source: unreachable today (both resolvers in this file only ever yield paths under `repoRoot`/spec root; `resolveRepoRelativePath` strips `^/+` before resolving). Why deferred: no caller can produce an outside-repo resolved path; consequence today none. Promotion evidence: a scan resolver that preserves outside-repo absolutes, plus a stored key that does not resolve back.
- N2 (Nit): check 4's `obligationSatisfied` error branch pushes `failed` without `read`, so an acceptance on a resolution-error problem does not pin bytes of a co-existing candidate file. Why deferred: error-branch problems name the error as evidence (source carries the exception), the file-content acceptance story does not apply, and no criterion covers it. Promotion evidence: a real handoff whose obligation resolution throws while a candidate file exists.
- N3 (Nit): `plan.md` D6's parenthetical claims `repoRelativePath` "preserves absolute forms" — it strips leading `/` (see N1). Record-level imprecision only; the mechanism it describes is unreachable. No product consequence.
- N4 (Nit): `report.md` marks the c1 proof run "pre-commit"; the three cases ran against the final product+test code minutes before `262cf59831` and `touched-files` re-ran all 90 cases on the committed head, so no proof is stale. Wording imprecision only.

## Record

- Kept outputs: `implementation/check-c1-proof-1795207836634-492233.log`, `check-c2-proof-1795207842942-500305.log`, `check-c3-placeholder-proof-1795207846596-508117.log`, `check-c4-proof-1795207899844-575392.log`, `check-c5-proof-1795207847586-510704.log`, `check-c6-proof-1795207916356-591271.log`, `check-touched-files-1795207942585-594655.log`, `check-adjacent-suites-1795207965322-634396.log`; `akrogon verify` receipt green at `262cf59831`.
- No covered operations; no grants, env, paid or live stages involved. No AREA.md in the diff (listing step n/a).
- No `Operator actions`.
