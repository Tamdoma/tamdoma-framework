# Review A: workers-replay

Base: `eca46b05d` (origin/main). Reviewed head: `aa4de1c6e`. Debate off — no position artifacts.

## Evidence

- Read plan.md, design.md, implementation/report.md, the full diff `eca46b05d..aa4de1c6e` (6 files), and the referenced production call sites (`wrangler-runner.ts`, `r2-lifecycle.ts`, `deploy-core.ts` argv sites).
- Verified check receipts: `check u1-lane-dispatcher: 0`, `check wave2-scan: 0`, `check wave2-suite: 0` (467 pass), `verify leaf aa4de1c6ed1cd212477e6abda99817c2f3480314: green`.
- `Test-Change:` trailers present on all four commits touching test files; each cites stub recordings 1a or names the new helper — judged consistent with sources.
- Docs: no agent/human doc touched; plan named none; confirmed SKILL.md describes production behavior (unchanged). No documented behavior changed — one line.

## Criterion check

1. **C1** — every wrangler argv under test replays its pin; unrecorded argv throws `recording-missing`. Proven by `wrangler-replay.test.ts` (byte-exact per pin, ambiguity, deliberate-break argv) and the rewired suite (467 green). The `cases.json` `p2-r2-lifecycle-add` correction matches both its recorded argv and `deploy-core.ts:2968`'s production argv; production code unchanged.
2. **C2** — kv-denial test green: `EMDASH_TOKEN_PERMISSION_MISSING` `kv`, calls end at the denied `kv namespace create`, no later mutation.
3. **C3** — recorded lists drive add-exactly-once / skip / halt; the multipart abort rule never parses as expiry (unit + flow).
4. **C4** — recorded `p3-deploy-dry-run` stdout reaches `parseDryRunGzipSize` (assertion inside persist-IDs test); injected `deploy` exit 1 halts `WRANGLER_DEPLOY_FAILED` before secrets.
5. **C5** — scan green, zero unlabelled `{}` in spawn handlers; injections start from the resolved recorded answer; the go-live attach keeps its labelled typed answer.

## Findings

### Nits

- **N1 — non-wrangler argv now reach `wranglerAnswer` in four stubs.** `installWranglerReplayStub`, `installWranglerDeployFailure`, `installUploadSpawnStub`, `installUploadBringUpStubs` route every non-git argv through the dispatcher, so a future `bun`/`openssl`/other spawn under them throws `recording-missing` instead of returning the old typed `{}`. Today unreachable: production's `Bun.spawn` sites under these stubs are only `wrangler` and `git` (`git` keeps its realSpawn passthrough in the upload stubs; go-live `api_preserved` spawns nothing; the greenfield test passes because that path makes no spawns). Deferred: no current caller breaks; evidence to promote = a test or flow that spawns non-wrangler under these fakes.
- **N2 — the criterion-5 scan is a literal `{}` grep.** A `{stdout: "{}"}` inside a spawn handler is caught only when written as a literal; a hoisted `const EMPTY = "{}"` used for wrangler answers would evade it. The dispatcher tests still prove coverage, so consequence today is nil; promote if a violation is ever seen in this form.

### Fixes

None.

## Verdict: nits

The diff implements the locked design: every production wrangler argv answered from recordings, deliberate breaks in place, custom-domain attach labelled unrecorded, no production edits, all checks green on the reviewed head.
