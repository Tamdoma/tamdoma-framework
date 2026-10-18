# Brief 1: dilutor-liveness check engine

## 1. Goal

Replace the dead `urls`-shape dilutor liveness read with a real direct-HTTP probe engine: plan decisions D1, D2, D3, D4, D5, D6, D8. Every distinct `pages[].dilutors[].url` gets one logical probe; outcomes become per-URL evidence; a dead URL, an unverifiable URL, or an unreadable manifest halts the audit.

## 2. Numbered acceptance criteria

1. `checkDilutorLiveness` reads `04-content/dilutors.json` through `loadDilutors` only; each distinct URL produces one evidence row `{ url, final_url, status, outcome, reason, cited_by, attempts }`; `details` is `stableJson` of `{ urls, distinct_urls, requests, challenge_detection }`; one request per distinct URL.
2. Final 2xx (redirect chains included) is `live` with original and final URLs kept; `cf-mitigated` containing `challenge` on any status or hop is `unverified` outcome `challenge`; final 401/403/429 is `unverified` reason `status-<n>`; anything else is `dead` with reason `status-<n>`, `timeout`, `connection_failure`, `redirect_loop`, or `redirect_hop_limit`.
3. Retry: at most 2 attempts; retried only on timeout, connection failure, or final 5xx; 50 ms between attempts. Max 5 redirect hops, followed manually with a visited set. 20 s `AbortSignal.timeout`, browser UA below, concurrency `config.dilutor_liveness_concurrency ?? 4`.
4. Any unverified → `CheckResultHalt('DILUTOR_LIVENESS_UNVERIFIED', result)`; else any dead → `CheckResultHalt('DILUTOR_LIVENESS_FAILED', result)`. All URLs probed before halting. Zero distinct URLs → `CheckResultHalt('DILUTOR_LIVENESS_FAILED')`, never a silent pass.
5. `ArtifactLoadStop` from the loader maps to `AuditHalt(e.code, e.message)` inside the check only; `dilutors.json` removed from `requiredInputPaths` so `DILUTORS_MISSING`/`DILUTORS_INVALID` surface with code+file+field.
6. You write and edit no test. The committed red tests in `run-fixtures.ts` (`dilutor liveness *` cases) and `test/dilutor-liveness.test.ts` are the proof; a test that stays red when your code is correct is a mismatch you return, never a test edit.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` — `checkDilutorLiveness` ~:1138, dispatch `runNamedCheck` ~:385, `CheckResult` ~:119, `AuditHalt`/`CheckResultHalt` ~:287, `DilutorManifest` ~:145, `requiredInputPaths` ~:839, existing import block ~:6-60
- `.claude/skills/arch-plan-satellite-network/scripts/link-plan-contract.ts` — `loadDilutors`
- `.claude/skills/arch-plan-satellite-network/scripts/link-allocator.ts` — `DilutorsFile` type :53
- `.claude/skills/_shared/libraries/artifact-contract.ts` — `ArtifactLoadStop`
- `.claude/skills/test-audit-satellite-network/test/dilutor-liveness.test.ts` and the `dilutor liveness *` block in `test/run-fixtures.ts` — your contract
- Copy pattern: `checkLinkPayload`'s `CheckResultHalt` use ~:1080 in audit-core.ts

## 4. Change list and needed interfaces

Owned paths (yours alone this wave):
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`
- `.claude/skills/test-audit-satellite-network/scripts/check-dilutor-liveness.ts`

Changes:
1. Imports: `loadDilutors` from `../../arch-plan-satellite-network/scripts/link-plan-contract`, `ArtifactLoadStop` from `../../_shared/libraries/artifact-contract`, `type DilutorsFile` from link-allocator (or via the contract file's re-export — check what it exports and reuse). Remove `DilutorManifest`.
2. `checkDilutorLiveness(siteRoot: string): Promise<CheckResult>` — load via adapter (criterion 5), collect `Map<url, cited_by[]>` from `pages[].dilutors`, probe with a worker pool of `config.dilutor_liveness_concurrency ?? 4` — pass `config` in; signature `checkDilutorLiveness(siteRoot: string, config: AuditConfig): Promise<CheckResult>`, update the call site.
3. Dispatch `runNamedCheck`: `if (checkId === 'check-dilutor-liveness') return await checkDilutorLiveness(siteRoot, config);`
4. Remove `join(siteRoot, '04-content', 'dilutors.json')` from `requiredInputPaths`.
5. `check-dilutor-liveness.ts`: update the header comment to describe direct HTTP probing and the halt codes (`DILUTOR_LIVENESS_FAILED`, `DILUTOR_LIVENESS_UNVERIFIED`, `DILUTORS_*`).

Probe semantics (exact):
- `fetch(current, { redirect: 'manual', headers: { 'user-agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36' }, signal: AbortSignal.timeout(20000) })`
- Per attempt: follow `Location` (resolve `new URL(location, current)`), track visited URLs; revisit → `redirect_loop`; >5 hops → `redirect_hop_limit`; a `cf-mitigated` header containing `challenge` on ANY hop response → `challenge` immediately.
- Error classification: `error.name === 'TimeoutError'` → `timeout`; other fetch throw → `connection_failure`. Retry-eligible: `timeout`, `connection_failure`, final status ≥500.
- `attempts` is attempts consumed (1 or 2); `requests` in details is total HTTP requests issued (server-side count must equal it in tests).

Evidence `challenge_detection` string: `cf-mitigated header only; challenges served without the header are not detected`.

Shared test resource: none (tests live in the committed lane HEAD; you run them from your worktree). No chunk must land before yours.

## 5. Do-not, reasons and exceptions

- Do not edit any test file — tests are locked; a red planned test with correct code is a mismatch return. Exception: none.
- Do not add fallback/HEAD/GET-fallback probing — the locked design rejected it. Exception: none.
- Do not soften 403/429 to pass — locked design rejected warn-and-pass. Exception: none.
- Do not write a per-URL evidence file — evidence rides `details` inside `deploy-readiness.json`. Exception: none.
- Do not change `loadDilutors`/`artifact-contract.ts`/schema — leaf architecture says shared loader unchanged. Exception: a revised brief from A.
- Do not touch `checkDilutorProvenance`/`placed_dilutor_urls` — sibling leaf territory. Exception: none.
- Do not widen `runPerSite`'s `catch` — adapter lives inside the check. Exception: none.
- Reasons restated: scope and locked design above; any conflict is a mismatch returned to A, exception is a revised brief.

## 6. Ordered steps

1. Read audit-core.ts's check + dispatch + imports; add imports, remove `DilutorManifest`.
2. Write the probe engine as small module functions inside audit-core.ts (file style: plain functions, no class): collect URLs, single-URL attempt, pool, classify, build `CheckResult`, halt per D5.
3. Convert `checkDilutorLiveness` to async + `config` arg; update dispatch; remove `dilutors.json` from `requiredInputPaths`; update `check-dilutor-liveness.ts` header comment.
4. Install deps in your worktree: `bun install --frozen-lockfile --backend=copyfile`.
5. Run the targeted tests (section 7). Fix failures inside your owned files.

Advisory size: 2 files, under 24 turns.

## 7. Commands

Run each through `akrogon run-check --name <label> -- <cmd>` from your worktree root and cite the `check <label>: <exit> <path>` line:

- `bun test ./.claude/skills/test-audit-satellite-network/test/dilutor-liveness.test.ts`
- `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only 'dilutor liveness'`

Do not run `akrogon verify` or any whole-suite command.

## 8. Done-when, evidence and report

All tests in section 7 pass; `git commit` your diff on the detached HEAD; return the commit id and the fill-in lines:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
