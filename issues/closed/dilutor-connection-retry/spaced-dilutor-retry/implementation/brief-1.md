# Brief U1: dilutor probe retry spacing and transport verdict (spaced-dilutor-retry)

## 1. Goal

Implement plan decisions D1-D6 in the dilutor liveness probe: spaced retries from one exported wait list, transport failures (connection failure, timeout) read `unverified` instead of `dead` after the last attempt, and a connection-failure row keeps the socket error as `error_code`. This fixes Tamdoma/tamdoma-framework#881: the probe retried once after 50 ms, so both attempts landed inside one short connection-reset and live dilutors read `dead`, halting every site and pointing at the permanent dilutor withdrawal.

## 2. Numbered acceptance criteria

1. `export const DILUTOR_RETRY_WAITS_MS: readonly number[] = [1000, 2000]` exists in `audit-core.ts`; `DILUTOR_MAX_ATTEMPTS` and `DILUTOR_RETRY_DELAY_MS` are gone (no reference remains anywhere).
2. `AuditProbeOptions` is `{ dilutorTimeoutMs?: number; dilutorRetryWaitsMs?: readonly number[] }`.
3. `probeDilutorUrl` fetches once, then for each entry of the wait list in order: stops retrying when the attempt is not retryable, otherwise sleeps that entry's milliseconds and fetches again. Attempts = consumed list entries + 1. `dilutorRetryable` keeps its current definition unchanged: timeout, connection failure, final 5xx. No jitter.
4. `fetchDilutorOnce` keeps the caught error's `code` (stringified when the property exists) or its `name` (when it has no code) on a connection-failure attempt. A timeout attempt never carries `error_code`.
5. `dilutorOutcome` maps `timeout` and `connection_failure` kinds to outcome `unverified` with `reason` kept as the kind; redirect_loop, redirect_hop_limit, redirect_invalid_location stay `dead`; all status handling unchanged.
6. `DilutorEvidenceRow` gains optional `error_code`, present only when the final attempt is a connection failure.
7. The default flows: `checkDilutorLiveness` passes `opts?.dilutorRetryWaitsMs ?? DILUTOR_RETRY_WAITS_MS` down through `probeDilutorUrls` exactly the way `timeoutMs` travels today.
8. The planned tests (already committed on the base commit, red before your change) pass. You write and edit no test. A planned test that stays red once your code is correct is a mismatch you return, never a test fix.

## 3. Read-first list

- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:1108-1300` — the whole dilutor probe section: `DILUTOR_TIMEOUT_MS`, `AuditProbeOptions`, the two constants to delete, `fetchDilutorOnce`, `dilutorRetryable`, `dilutorOutcome`, `sleepMs`, `probeDilutorUrl`, `probeDilutorUrls`, `DilutorEvidenceRow`, `DilutorAttempt`, `checkDilutorLiveness`. This is the only file you edit.
- The existing `timeoutMs` threading (`checkDilutorLiveness` → `probeDilutorUrls` → `probeDilutorUrl` → `fetchDilutorOnce`) is the pattern to copy for the wait list.
- `ponytail.md` rules apply: smallest correct diff, reuse existing helpers, no abstraction beyond what is listed.

## 4. Change list and needed interfaces

Files you own: `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` only, and only its dilutor probe section.

Changes:
- Delete `const DILUTOR_MAX_ATTEMPTS = 2;` and `const DILUTOR_RETRY_DELAY_MS = 50;`. Add `export const DILUTOR_RETRY_WAITS_MS: readonly number[] = [1000, 2000];` beside `DILUTOR_TIMEOUT_MS` with a one-line comment in the file's existing comment style (the exported-so-tests-can-inject pattern note).
- `export interface AuditProbeOptions { dilutorTimeoutMs?: number; dilutorRetryWaitsMs?: readonly number[] }`.
- `DilutorAttempt` gains `error_code?: string`. `DilutorEvidenceRow` gains `error_code?: string`.
- In `fetchDilutorOnce`'s catch: compute the code once — the thrown error's `code` property when it exists (it may be a string already; stringify defensively with String()) else the error's `name` — and return it as `error_code` only on the `connection_failure` return, not on `timeout`. Bun's timeout error is named `TimeoutError`; if you compute the value unconditionally, do not copy it onto timeout rows.
- `probeDilutorUrl(url, citedBy, timeoutMs, waits)`: replace the `while` loop with iteration over `waits` in order; break when `!dilutorRetryable(attempt)`; `await sleepMs(wait)`; fetch again; `attempts` counts every fetch. Copy `attempt.error_code` onto the row when present.
- `probeDilutorUrls` gains a `waits` parameter beside `timeoutMs` and passes both down.
- `checkDilutorLiveness` passes `opts?.dilutorRetryWaitsMs ?? DILUTOR_RETRY_WAITS_MS` next to the timeout.
- `dilutorOutcome`: `if (attempt.kind === 'timeout' || attempt.kind === 'connection_failure') return { outcome: 'unverified', reason: attempt.kind };` replaces the blanket non-response dead mapping. The remaining non-response kinds (redirect_loop, redirect_hop_limit, redirect_invalid_location) must still map to `dead` — keep that branch for them explicitly.

Do not touch: `dilutorRetryable`, `sleepMs`, `DILUTOR_LIVENESS_REMEDY`, `attestedRows`, `dilutorCovered`, the halt precedence in `checkDilutorLiveness`, or anything outside the dilutor probe section.

Chunks that must land first: none. Shared test resource: none. Consumed output of other units: none. Creation commit: `a178771431a69bf6f449c3f6c729fcf964da0ad2` (the leaf test commit on base 044c006479; your worktree is detached there).

## 5. Do-not, reasons and exceptions

- Do not edit any test file: tests are locked after planning; a red or wrong planned test is a mismatch returned to A with evidence, never fixed by you. Exception: none.
- Do not change `dilutorRetryable`'s definition or retry 401/403/429, other 4xx, challenges or redirect defects: the locked design forbids it (auth and rate-limit statuses are never transient in a way retries fix). Exception: none.
- Do not add jitter, a fourth attempt, a timeout exception, or any configurability beyond the one injected list: the design explicitly rejected each (one client, no herd; random waits break test determinism). Exception: none.
- Do not touch `render-sites.ts`, `attest-dilutor.ts`, `predeploy-dilutor-swap.ts` or any file outside `audit-core.ts`: the design verified no consumer needs a change. Exception: none.
- Never run any `git stash` subcommand: every worktree of a repo shares one stash and a pop can lift a sibling worker's edit; to check behaviour on the base use a second worktree of the base instead. To set work aside, commit it as a WIP commit and, before returning, `git reset --soft <creation commit>` and make the unit's returned commit once.
- Do not stop processes by command-line pattern (`pkill -f`, `killall`): the pattern matches other workers' runs. Exception: `akrogon stop-run <run-id>` for a run you started.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.

Restated: tests are locked, the retryable set is locked, the attempts and jitter decisions are locked, the owned surface is one file, stash is forbidden because it is shared, process stops go through akrogon stop-run, and scope changes come back as a mismatch.

## 6. Ordered steps

1. Read the probe section (1117-1300) and the `runNamedCheck`/`runPerSite` opts flow around :411-460.
2. Apply the changes in section 4.
3. `bun install --frozen-lockfile --backend=copyfile` in your worktree if `node_modules` is absent, then run the targeted command in section 7 through `akrogon run-check` and confirm every previously red dilutor case is green.
4. Commit your change in one commit.

Advisory size: 1 file, under 15 turns.

## 7. Commands

Run from your worktree root:

```
akrogon run-check --name u1-dilutor-unit -- bun test --isolate ./.claude/skills/test-audit-satellite-network/test/dilutor-liveness.test.ts
akrogon run-check --name u1-dilutor-fixtures -- bun ./.claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only "dilutor liveness"
```

Both must end fully green (the unit file run: 30 tests passing; the fixtures run: no `fixture failures` line and exit 0). `akrogon log <path>` reads a cited log.

## 8. Done-when, evidence and report

Done when every acceptance criterion holds and both commands are green on your committed change. Commit once, message starting `feat:` or `fix:` as the repo convention shows (`git log --oneline -10`), no `Test-Change:` trailer needed since you change no test file. Return the commit ID with the report below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
