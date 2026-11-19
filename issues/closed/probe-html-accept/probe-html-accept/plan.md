# Plan: probe-html-accept

Plan synthesis, slot A, 2026-11-18. Source: brief.md + design.md (Taken 3a, corr A–D), locks in `issues/chart/dilutor-liveness/forks/liveness-agreement.md`, evidence in `issues/chart/satellite-build-blockers/forks/probe-accept-header.md` (P695-1).

## Decisions

- **D1.** New file `.claude/workspaces/seo/satellite-network/lib/probe-request-headers.ts` exports `PROBE_REQUEST_HEADERS: Record<string, string> = { accept: 'text/html,application/xhtml+xml,*/*;q=0.8' }`. No User-Agent key, no `application/xml` token (design lock 2, chart rejected C's additions). Both existing lib consumers import from this directory with extensionless paths (`audit-core.ts:13-17`, `build-pools.ts:42-61` pattern); this file follows suit.
- **D2.** `fetchDilutorOnce` (`.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:1136-1146`) passes `{ headers: PROBE_REQUEST_HEADERS }` inside the existing `fetch(current, { redirect: 'manual', signal })` call, which sits inside the redirect `while` loop — the header therefore rides every hop. No retry, hop-limit, timeout, or outcome-mapping change (`dilutorRetryable`, `dilutorOutcome` untouched per liveness-agreement lock).
- **D3.** `probe-source.ts` fetch at line ~25 gains `headers: PROBE_REQUEST_HEADERS` beside the existing `signal`. Redirect follow, title read, ProbeResult shape, and usage contract unchanged.
- **D4.** Wording corrections (design corr D, assertions untouched): `dilutor-probe-identity.test.ts` header comment already rewritten in the test commit to say "the shared request identity — the request headers exported by the satellite-network lib constant"; `audit-core.ts:1087-1089` comment changes "the runtime default request identity" to "the shared request identity carried in `lib/probe-request-headers.ts`".
- **D5.** Criterion-1/2 tests live where the probe boundary already lives: the gated-Accept and redirect-hop cases in `dilutor-probe-identity.test.ts` (runs the real CLI + real `runNamedCheck` against one loopback `Bun.serve`), the always-500 case in `dilutor-liveness.test.ts`. Committed in `8b2866579` before product code.

## Read-first paths

- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` — `fetchDilutorOnce` 1136-1146, comment 1087-1089, outcome mapping 1168-1180.
- `.claude/skills/arch-discover-providers/scripts/probe-source.ts` — probe fetch ~line 25.
- `.claude/skills/test-audit-satellite-network/test/dilutor-probe-identity.test.ts` — fixture server + identity contract.
- `.claude/skills/test-audit-satellite-network/test/dilutor-liveness.test.ts` — liveness fixture and halt-shape conventions.
- `issues/chart/satellite-build-blockers/forks/probe-accept-header.md` — Taken 3a, correction note, P695-1.
- `issues/chart/dilutor-liveness/forks/liveness-agreement.md` — locks: identical header sets, no UA spoof, 5xx→dead, no bypass.

## Needed interfaces

- `PROBE_REQUEST_HEADERS` (new export, D1) imported by `audit-core.ts` and `probe-source.ts`.
- `runNamedCheck`, `CheckResultHalt`, `AuditHandoff`, `parseDilutors`, `DilutorsFile` — existing test imports, unchanged.
- Loopback `Bun.serve` fixtures — existing in both test files; `/html-gated`, `/html-gated-hop`, `/always-500` paths added in the test commit.

## Waves

Every candidate unit shares paths and test resources (both probes feed the single identity fixture; `audit-core.ts` is touched by the constant wiring and the comment fix), so the checklist is one unit — **serial-solo**: implement-issue's rule has A implement the plan itself, no workers.

### U1 — shared probe headers

- Owns: `.claude/workspaces/seo/satellite-network/lib/probe-request-headers.ts` (new), `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` (fetchDilutorOnce + comment), `.claude/skills/arch-discover-providers/scripts/probe-source.ts` (fetch).
- Shared test resources: none (loopback servers are per-test-file).
- Lands after: nothing. Test commit `8b2866579` already on the branch.

## Criterion proofs

### C1 — brief criterion 1 (HTML Accept reads live; probe reports 200)

- Mechanical behavior: gated host returns 500 to the old request shape (Bun default `accept: */*`) and 200 to the shared header; the check's evidence row reads `live`/`200`/`attempts 1` and the probe prints `http_status: 200`.
- Observation: real boundary — loopback `Bun.serve` in `dilutor-probe-identity.test.ts` answering 500 unless request `accept` contains `text/html`; before state = `CheckResultHalt DILUTOR_LIVENESS_FAILED` (row `dead`/`status-500`/`attempts 2`) and probe `http_status 500`; after state = `result.status 'pass'`, row `live`, probe `200`. Catches the #695 product failure (working source marked dead, build halted).
- Command: `bun test --isolate ./.claude/skills/test-audit-satellite-network/test/dilutor-probe-identity.test.ts` — test `a host answering 500 unless Accept holds text/html reads live through the check and 200 through the probe`.
- Size: seconds. Rerun trigger: any change to `probe-request-headers.ts`, `fetchDilutorOnce`, or `probe-source.ts`.
- Condition trace: criterion states the header must be sent by the check **and** the probe — D2/D3 cover each; it implicitly requires the header on **every** redirect hop (D2 keeps the header inside the hop loop) — case: `the liveness check sends the shared headers on every redirect hop` (`/html-gated-hop` → 302 → `/html-gated`; without hop headers the landing request 500s and the check halts dead). No retry/refusal conditions in this criterion. Both cases shown red at planning by absent behavior (log below).
- Red at planning: `check c1-identity: 1` — probe `Expected: 200, Received: 500`; check `CheckResultHalt` row `{status: 500, outcome: "dead", reason: "status-500", attempts: 2}` for both gated tests. Log: `implementation/check-c1-identity-1795032625234-1980393.log`.

### C2 — brief criterion 2 (always-500 still dead after 2 attempts)

- Mechanical behavior: retry policy unchanged — `DILUTOR_MAX_ATTEMPTS=2`, `dilutorRetryable` retries status ≥500, `dilutorOutcome` maps 5xx to `dead`, check halts `DILUTOR_LIVENESS_FAILED`.
- Observation: real boundary — same `runNamedCheck` against the loopback fixture's catch-all 500 path; row `{status: 500, outcome: 'dead', reason: 'status-500', attempts: 2}`, halt code `DILUTOR_LIVENESS_FAILED`. Catches the regression where the header "fix" also bypasses failure semantics (e.g. unverified/bypass mapping).
- Command: `bun test --isolate ./.claude/skills/test-audit-satellite-network/test/dilutor-liveness.test.ts` — test `a host that always answers 500 reads dead after 2 attempts`.
- Size: seconds. Rerun trigger: any change to `DILUTOR_MAX_ATTEMPTS`, `dilutorRetryable`, `dilutorOutcome`, or `probeDilutorUrl`.
- Condition trace: criterion pins "dead" (outcome mapping — D2 leaves `dilutorOutcome` untouched, traced: cannot break) and "after 2 attempts" (retry bound — same, but the new test is the only assertion of attempts on the 500 path, so a break is directly detectable).
- Green on current code (kept negative control); deliberate break shown red at planning: `DILUTOR_MAX_ATTEMPTS` set 2→1 in `audit-core.ts`, `check c2-break: 1` — row `attempts` received 1 vs expected 2, log `implementation/check-c2-break-1795032633203-1982274.log`. Break discarded before the test commit. Control run `check c2-liveness: 0`, log `implementation/check-c2-liveness-1795032628183-1981139.log`.

### C3 — brief criterion 3 (equal header sets, no browser UA)

- Mechanical behavior: identical header sets both probes send; no `user-agent` containing `Mozilla/`.
- Observation: existing test `probe-source.ts and the audit dilutor check send identical header sets, neither browser-styled` — unchanged assertions (design lock 3). D1 gives both sides the same imported constant, so equality holds by construction; the test remains the drift guard.
- Command: same `c1-identity` file run (test is first in the file). Passed green in the planning run — assertions unchanged and header sets equal even without the constant.
- Size: seconds. Rerun trigger: any change to either probe's request or the constant.
- Condition trace: "no browser User-Agent" — D1 exports no User-Agent key; the test asserts `user-agent` ≠ `Mozilla/*`. A User-Agent added to the constant would violate both equality-assertion and the UA check; covered.

## Doc checklist

No agent or human doc is affected: `test-audit-satellite-network/subroutines/validation/check-dilutor-liveness.md`, `SKILL.md`, and `arch-discover-providers` docs name no request identity; the only "runtime default" wording lives in code comments (D4, in-code, owned by U1).

## Environment / blockers

None. `akrogon status probe-html-accept` shows `env_names: []` and no `Missing:` lines; no credential is named by the design. All proof is loopback, no outside or paid call, no grant used.

## Run log

- `bun install --frozen-lockfile --backend=copyfile` — worktree deps (first `c1-identity` attempt hit missing `js-yaml`; not counted as a proof run).
- `check c1-identity: 1` — expected red, C1 + hop case (log above).
- `check c2-liveness: 0` — file green including new C2 test.
- `check c2-break: 1` — expected red under temporary `DILUTOR_MAX_ATTEMPTS=1`, discarded.
- Test commit `8b2866579` on `probe-html-accept` before product code.
