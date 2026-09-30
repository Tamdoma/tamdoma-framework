# Review-A: emdash-deploy-profile

Base: `37ca7c8d231cb6d030451097d692de0b79b553c5`
Reviewed head: `3154a25d3`
Verdict: `fix`

Blind initial review. No peer review read. No AREA.md in the diff, so the area-path rule does not trigger. No lesson claims in the report, so nothing to check against evidence. `debate: no`, so missing debate artifacts are expected.

## Findings

### F1 (Fix): three prep-validation failures have no committed test

AC1 requires the project schema to reject `runtime: emdash` without `worker.emdash`. D2 requires prep to halt `INVALID_CONFIG` naming a missing `emdash_placement` or `emdash_alert_inbox`, and on packageManager versus running-bun mismatch. None of the three is covered by a committed test:

- No test asserts `validateWithSchema(projectDeploySchema, ...)` fails for emdash without the block. U1 verified it only in a deleted /tmp script.
- No test runs emdash prep with placement or inbox omitted (`deploy-core.ts:357,365`).
- No test runs emdash prep with `packageManager: bun@X` against a stubbed `bun --version` returning Y (`deploy-core.ts:548`).

Repair: add one schema-rejection assertion plus two `runPrep` halt tests (missing input naming the key; version mismatch). Cite AC1 and the untested-failure rule.

### F2 (Fix): preflight env-value halts do not point at the template

The design requires preflight halt messages to point at `data/emdash-env.template`. The two env-value halts do not mention it: the empty-sender halt in `resolveEmdashAccount` (`emdash-profile.ts`) and the empty-secret halt in `runEmdashPreflight`. Repair: include the substring `emdash-env.template` in both messages. Re-check is mechanical: grep plus the existing halt tests.

### N1 (Nit): template comment names the wrong target file

`data/emdash-env.template` says to append to "the project env file". The design says the operator appends it to the root `.env.example` after merge. One-line comment fix.

## Verification evidence (rerun at reviewed head)

- `bun run test:cf-workers-deploy` → 209 pass, 1 fail across 2 files. The failure is `prep review files leave the consumer build output unchanged`, reproduced on a clean base worktree at base (0 pass, 1 fail), so pre-existing and environmental.
- `bun run skills:typecheck` → exit 0 with both new files in the list.
- `bun run hooks:parity` → 17 pass. `bun run contracts:verify` → ok. `bun run skills:scan` → 90 compliant, 0 failures. `bun run test:schema-version-bumps` → confirmation not required.
- No `issues/` paths on the branch. Worktree clean.

## Coverage walk

- AC1: byte-identical baselines, renderer, drill contrast and INVALID_CONFIG cases all pass. Schema-rejection bullet is F1.
- AC2: checker negatives, adapter-real pass case, prep halt and no-finalizer pass all present and green.
- AC3: one test per halt with its code, including the six permission surfaces, apex strip and version mismatch. Permission-name strings are asserted literally, which is allowed as fixed references.
- AC4: runner spawn path plus cwd asserted at runner level; exact spawn sequence including bare `deploy` plus per-call cwd asserted hermetically; both pin equalities plus template names asserted. Static call-site wiring is enforced structurally: non-dry static tests pass only because the pre-check finds the shim exactly where deploy-core points it.
- AC5: archived bring-up evidence re-read: preflight paid plus sender plus wrangler 4.143.1, D1 plus KV IDs persisted, both secret names, first build success, GET / 200 in 25.8s, setup 200 without refusal, entry proof with all five bindings, preview removed with no preview uuid. R2 proven by name per C1.
- AC6: archived go-live evidence re-read: deployed site URL from settings, readiness ready. Domain 200 and workers.dev 404 were proven by contemporaneous curl during the live run; the worker and domain were deleted by AC7 before this review, so no live re-check is possible.
- AC7: independently re-verified during review: worker, D1, KV, R2 and DNS absent via API lists, repo unresolvable via gh.
- AC8: typecheck exit 0 above.

## Exclusions and contracts

- Access: list reads only, no app, policy or token mutations. No OAuth app creation, no kit files beyond the pattern-package pin, no `loadAnalyticsHeaders` export (call skipped, function unexported), no backup, health or upgrade logic.
- Frozen export names all present verbatim, including `runBringUp(handoffPath, deps = {})` which keeps the L8 literal call valid.
- Headers flow only into fetch inits; halt contexts and evidence shapes carry url and status only. Archived evidence re-scanned during review against all six secret values: clean.
- Static behavior: byte-identical test green; `shouldRestoreAfter` additions are no-ops on the static path since its git failures precede any DNS delete.
- C2 risk retired: the live static bring_up plus CI build both ran wrangler 4.143.1 green.
- `trigger_count: 1` records known-remaining triggers after the persisted-pair audit; out-of-band triggers are undiscoverable via the API and the report lists that limit.
- Bring_up last ran one commit before head; the later change touched only the settings vars mapping, which bring_up never reads, while go-live exercised the new mapping live at head. No rerun needed.
- Tests use injected fakes only at trust boundaries (client, git, spawn, fetch) as the standing design sanctions. No mocks of units under test, no prose assertions.
