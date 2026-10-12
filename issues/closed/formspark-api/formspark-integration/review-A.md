# Review A: formspark-integration

Base: `abf845de2f4d988dc01f82e38271a272b65eabd3`
Reviewed head: `1f3b3a183`
Verification: `bun test ./integrations/` 404/0, `hooks:parity` 23/0, `contracts:verify` ok, `integrations:verify` ok, `hooks:typecheck` clean; A's own live proofs (doctor, 4 provision runs incl. create `ov1MLpZJ7`, rerun, fixture PATCH, bogus-id 404 throw, DELETE+404+count restore) all recorded in `implementation/report.md`.

Docs: only `integrations/formspark/README.md` is new; its claims match the shipped behavior (invocations, env names, receipt path, resumable wording). No other doc or `AREA.md` changed; none needed (`add-integration.md` is config-driven; `.env.example` already listed the three names).

## Verdict: fix

## Fixes

### F1 — doctor reports `ready` with a fabricated `formCount: 0` when the form-count call fails

`integrations/formspark/commands/doctor.ts` (~line 182): `formCount` is initialized `0`; if `client.listAll('/forms?workspaceId=…')` throws, a `forms-check-failed` problem is pushed but `workspace` is still built as `{...found, formCount: 0}` and the `workspace` step's `ok` only checks plan/quota, so the result emits `ok:true`, `status:'ready'`, and a real-looking `formCount: 0`.

- Source: any real provider failure on `GET /forms` during a doctor run — repeated 5xx/429 past the retry budget, or a non-retryable error. A real integration path, reachable whenever the API degrades.
- Consequence today: the diagnostic command whose purpose is truthful reporting emits `status:'ready'` and `formCount:0` for a workspace that may hold forms; formspark-build-wiring or an operator gating on `status:'ready'` gets a false-healthy signal and a fabricated count.
- Criterion hit: done-criterion 1 (doctor reports the workspace's form count — `0` is not the count, it is the failed call) and criterion 6 (`status:'ready'` must mean nothing failed).
- Missing test: no doctor test covers the `listAll('/forms')` failure path; the existing tests only cover workspace-list failures.
- Repair: treat a failed count like the other failed checks — `formCount` absent/null in the result, the `workspace` step `ok:false` with the problem, and a test asserting `status:'action-needed'` + no fabricated `0`.

## Nits

- N1 `provision-run.ts` `enableProtection`: a `PATCH` 200 whose read-back is non-BOTPOISON leaves the entry `pending` with no action. Test `formspark-provision.test.ts:592` documents this as intended; the design's only defined pending action comes from the 400 path, and no provider behavior producing this state has been observed. Promoted to a Fix if a real read-back ever shows PATCH-200 without BOTPOISON.
- N2 `settings.ts` `diffApplied`: every field is guarded by `'field' in form`, so a read-back that omits a compared field silently produces no drift. Today's API returns all fields (P5 + live probe). A Fix if the provider starts omitting fields.
- N3 `receipt.ts` `saveReceipt`: atomic temp+rename per design, but no `fsync` before/after rename; a machine crash in the window could lose the last save. Acceptable under the design's durability bar (a lost save only recreates the resume state), promoted to a Fix if a real crash loses an entry.
- N4 `receipt.ts` `repoRootFromContext`: derives repo root from `ctx.artifactDir` as `<root>/.temp/integrations/<slug>` (three levels up). Correct today; silently wrong if `artifactScopedCommands` is ever added to this module, changing the dir shape. Comment documents the derivation.
- N5 `input.ts` `NAME_MAX` counts UTF-16 code units; an astral-heavy name could pass the local ≤128 check yet trip the provider's char limit, leaving a `creating` halt needing manual repair. Operator-facing names are ASCII in practice.
- N6 `provision-run.ts` `scopeProblems`: a malformed `/me` body becomes a `missing-scope` problem rather than a throw — lenient but stops the run either way; cosmetic.

## Handed to A

(none — this is the A review file)
