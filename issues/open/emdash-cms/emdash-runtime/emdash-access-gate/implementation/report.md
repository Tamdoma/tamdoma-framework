# Implementation report: emdash-access-gate (slot A)

Base: `384c2599f50283875587ec62d9128e34dddadc17`. Head: `759bdf2cb`.
Mode: delegated, 5 briefs in 4 waves. All worker worktrees removed. Lane clean.

## Changed files and reasons

- `scripts/libraries/halt-codes.ts`: six `ACCESS_*` codes (U1).
- `scripts/libraries/cf-rest.ts`: five Access methods plus `AccessAppInput`/`AccessDestination`/`AccessInlinePolicy`/`AccessServiceTokenCreated`/`AccessAppReadback`; `RestFailureCode` extended (U1). Live fixes (U5): `AccessAppInput.type: "self_hosted"` (API error 12130 without it); `attachCustomDomain` POST→PUT `/workers/domains` (POST is 405) returning echoed `result.hostname` (no status field exists live).
- `scripts/libraries/access-gate.ts` (new): plan builders, openGate/proveGate/closeGate, header helpers, redacted credentials (U3); `type: "self_hosted"` in all three app builders (U5).
- `scripts/run-access-gate.ts` (new): hand-parsed check|close CLI with exported `runCheck`/`runClose` (U4).
- `test/access-gate.test.ts` (new, 22 tests): body shapes, all halt paths, leak grep (U3); close-CLI plus empty-email tests appended (U4); self_hosted assertion (U5).
- `test/deploy-core.test.ts`: five fake-client stubs (U1); PUT/hostname fail-first test plus stub shape update (U5).
- `test/emdash-profile.test.ts`: five fake-client stubs (U1).
- `data/deploy-error.schema.json`: six codes in `error_code.enum`, version 1.2.0 (U1, test-enforced).
- `kit/quickref.md`: six codes in Halt Codes list (U1, test-enforced).
- `SKILL.md`: "Access gate" section (U2).
- `test/fixtures/access-gate/`: live paths-check record plus README with capture date/command (U5; A moved from repo-root `test/` where the ambiguous brief path landed it).
- `package.json`: three files added to `skills:typecheck` (U4).
- `learnings/`: one lesson plus history file (A, see below).

## Waves and worker returns (folded)

- Wave 1: U1 foundation (commit `004362c8c` after pick; worker commit `f02b72006`) and U2 docs (`1f8016d88`; worker `8b3a9b5`). U1 raised one scope conflict mid-flight (schema enum plus quickref enforced by test, owned by no brief); A verified, revised plan (N9) and brief-1, worker proceeded. Report complete.
- Wave 2: U3 library plus 20 tests (`339b12e50`; worker `d50cf8e1b`). Red (missing module) then green pasted. Report complete.
- Wave 3: U4 CLI plus 2 tests plus typecheck entry (`1fa434801`; worker `05479640b`). Red then green pasted. Report complete.
- Wave 4: U5 live proofs plus fixture (`b4455dd51` fixes, `4f885cf9a` fixture; worker `b33cf0319`, `353d203a5`). Report complete with live table below.
- A repairs on lane: fixture move (`683dbfe3b`), lesson commit (`759bdf2cb`). No empty commits.

## Commands run with results

Targeted (seconds each unless noted):

- `bun test ./.claude/skills/dev-cf-workers-deploy/test/` → 242 pass, 1 fail. The failure (`prep review files leave the consumer build output unchanged`) is pre-existing: reproduced at clean `AKROGON_BASE` with deps installed (219 pass, 1 fail, same test) in a temp worktree, since removed.
- `bun run skills:typecheck` → exit 0, zero errors (after `bun install`; 1.3s).
- `bun run skills:scan` → compliant=90, failures=0. `bun run sections:scan` → violations=0 (1 pre-existing legacy fixture finding).
- `bun run hooks:parity` → 17 pass, 0 fail. `bun run contracts:verify` → ok (pre-existing backlink-portfolio warnings).
- `bun run hooks:selftest` → 1974 pass, 0 fail, 127 files. Wall: 1m29s.
- Lane changed-tests command after every pick (`AKROGON_BASE` set, parity plus contracts) → green each time.

Live (worker U5, all `bun --env-file=/home/ivan/Work/infra/tamdoma/framework/.env`, statuses only):

- L1 zone check 0.7s → `zone_found: true`.
- L2 `bun add -d wrangler@4.143.1` 0.6s → 4.143.1.
- L3 deploy via `createWranglerRunner` 7.5s → `https://emdash-gate-proof.withered-silence-050f.workers.dev`.
- L4 worker `check` 2.8s → `ACCESS_CREATE_FAILED` 12130 (missing app type) → fix F1.
- L5 `close` on the partial record 2.7s → closed, orphan token deleted (RB2 crash rule exercised).
- L6 worker `check` rerun 8.7s → 4 checks proved, app plus token absent (criterion 2).
- L7 attach 1.3s → 405 → PUT fix → missing-status → hostname fix → retry 1.5s → attached (idempotent rerun).
- L8 paths `check` 45.4s → 11 checks proved, every app plus token absent (criterion 3). One probe needed 2 retries (~15s edge propagation); D5 budget held.
- L9 cleanup 3.4s → domain binding deleted, worker deleted, read-backs absent (criterion 5).

A's independent live verification after the wave (read-only, counts only): Access apps 0, service tokens 0, scripts 30 with `has_gate_proof=false`, domains 23 with `has_gate_domain=false`. Nothing leaked.

Artifacts: gate records pasted in the U5 worker return (transcript retained by harness); committed fixture `.claude/skills/dev-cf-workers-deploy/test/fixtures/access-gate/paths-check-record.json` (11 prove checks, `closed_at` set, 3 app IDs plus token absent; `client_id`/`client_secret`/`CF-Access` grep zero matches; contains the operator's TAMDOMA test admin email in `plan.adminEmail` by design).

## Slow-run record

- In-branch fixes: F1 self_hosted type, F2 attach PUT/hostname (both with fail-first tests, worker U5); fixture path move (A).
- Reused stages: none (no staged pipeline in this leaf; each live step ran once, plus the L4→L6 fix rerun and the idempotent attach retry).
- Blocked checks: none. The one suite failure is pre-existing at base (evidence above), not a leaf regression.

## Known limitations

- `prep review files leave the consumer build output unchanged` fails identically at clean base with deps installed; unrelated review-wrapper surface, out of scope.
- Fixture embeds the operator's TAMDOMA test admin email (real recorded record per design; secrecy rule covers only credentials).
- `attachCustomDomain` now returns the echoed hostname; the `custom_domain_results[].status` evidence field holds that string (schema: free string). A future leaf may rename the field.
- Empty admin email halts `INVALID_CONFIG` (builders take a string; no dedicated code).
- A malformed gate-record file throws SyntaxError on open (no dedicated code).

## Unverified criteria

None. All six done-criteria verified: 1 and 4 by unit tests, 2/3/5 live, 6 by green typecheck.

## Repair round 1 (check.fix, slot A)

Findings: review-B F1 (atomic record writes), F2 (full-rule read-back), F3 (paginated absence proof), F4 (field-wise destinations); review-A F1 (wire tests, intermediate-write test). One worker, brief-R1. Worker commit `d62ffee29` picked as lane `dac218de3` (before: `759bdf2cb`, after: `dac218de3`).

Changes: `writeGateRecord` via shared `writeJsonAtomic` plus new `data/access-gate-record.schema.json` at all three write sites; `AccessAppReadback.policies` carries full include rules with order-insensitive rule-value comparison ignoring extra API fields; both list methods reuse `listPaginated` (public shapes unchanged; two existing exact-URL assertions updated); field-wise destination comparison; 14 new tests (8 gate, 6 wire/pagination in emdash-profile.test.ts), all red-then-green per fix.

Live re-proof (worker, bounded): fresh placeholder deployed (7.2s), worker-plan `check` exit 0 with 5 proved checks including 1 propagation retry (26.2s), cleanup with read-back absence (6.2s). The stricter F2 comparison accepted the real API echo. Scaffolding under /tmp only, deleted.

A verification after pick: skill suite 256 pass / 1 fail (only the known pre-existing failure); `skills:typecheck` exit 0; parity 17/0 plus contracts ok after the pick; independent live recheck (Access apps 0, tokens 0, scripts 30, no gate proof). Worker worktree removed; lane clean.

Observation (non-blocking): `sameMultiset` in access-gate.ts is exact only when expected keys are distinct, which holds by construction (gate policies always differ); a future caller with duplicate keys would need a counting comparison. Nits N1, N3-N5 stay open; N2 was superseded by B-F4; N6 done in plan N11.

## Lesson added

`learnings/LESSONS.md` plus `learnings/history/2026-09-30-missing-deps-poison-tsc-baseline.md`: a worktree without `bun install` reports resolution-cascade errors as a red tsc baseline. This cost plan D12 one wrong revision (since corrected) and three rounds of worker evidence friction; the workers were right each time.
