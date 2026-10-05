# Review A — host-version-floor

Base: `debdc6494c03d745c040ae63c22228400b524bb5` · Reviewed head: `ca1f44255`

## Verdict: ready

## Findings

No Fixes. No Nits.

## Criterion check

1. Below-floor refusal naming both versions — `evaluateHostVersion` produces `running version 2.1.279 is below the required host version floor 2.1.280`; test proves exit 2 + `[tamdoma][BLOCK][host-version-below-floor]` + both strings. PASS
2. At/above pass — `compareVersions >= 0` allows; tests at 2.1.280, 2.1.281, and verbatim 2.1.289 all exit 0. PASS
3. Unstamped skipped / unreadable refused — `latestVersionStamp` scans back-to-front over all parsed entries (`queue-operation`, `last-prompt`, `atis-latch` lack `version` and are skipped); null → `host-version-unreadable` with `could not be read`; missing file proven by updated `notranscript` test. PASS
4. Single constant, no shell-out — `HOST_VERSION_FLOOR` defined once at `effort-guard.ts:10`, imported by evidence + preflight; zero `claude --version` or spawn in `pretool-skill.ts`. PASS

## Traced edges

- Trigger `skillKnown && transcript_path non-empty` sits in `runAdmission` after the effort-guard block, before `validateResumeDispatch`/slot claim — refusal leaves no `SlotDispatch`, matching plan D1/D7.
- `GuardDecisionRecord` fields accept `null`; `session_id`/`tool_use_id`/`worker` are safely `typeof`-guarded.
- `input.skillKnown === false` (browser-blocked non-framework skill) skips the floor — mirrors the effort guard's own `!input.skillKnown` skip; the call still blocks downstream in enforcement. Consistent.
- `GUARD_FIX_LINES` exhaustive `Record<GuardReason,string>` holds both new keys; union extension forced it — U1 deviation justified.
- Deliberate break honored: `evaluateHostVersion` `floor` param lets the unit test prove `2.1.279` allows at `2.1.279`.
- Fixture byte-verbatim vs source (`diff` clean); unstamped tail appended in-test, fixture never mutated.
- `Test-Change:` trailer present on the test commit (required — existing `*.test.ts` path).
- Doc edit in `invoke-contract.md` is the only doc claiming Skill-lane gate behavior; claim accurate (refusal precedes handoff validation and window open).
- AREA.md surfaces: none named paths changed; `.claude/hooks/AREA.md` doesn't enumerate guard reasons — no stale pointer.
- `merge_checks`/whole-suite not run per protocol (deferred to merge).

## Verification evidence

- `bun test --isolate ./.claude/hooks/tests/pretool-skill.test.ts` — 33 pass / 0 fail (review ran at same head)
- `bun test --isolate` slot-dispatch + session-lease-replay + phase-advance-replays — 71 pass / 0 fail
- `bun run hooks:typecheck` — exit 0
- `AKROGON_BASE=debdc6494… bun run hooks:parity` — 17/17; `bun run contracts:verify` — ok (3 pre-existing warnings, unrelated)

No credentials, grants or live fixtures involved. No lessons surfaced.

## 2026-10-05 re-check after check.fix

Prior reviewed head: `ca1f44255`. New head: `d23c0807c` (B's F1 repair only).

Repair diff inspected: two conflicting-stamp cases where earlier entries carry one version and the last stamped line carries another, plus an appended unstamped `queue-operation` tail — directly proves latest-stamp-wins in both directions (admit at `2.1.280` over earlier `2.1.279`; refuse at latest `2.1.279` naming `running version 2.1.279` and floor `2.1.280`). B's fail-before evidence (oldest-stamp mutation → 2 fail, restored → 35 pass) is consistent with the code. `Test-Change:` trailer present and justified (existing `*.test.ts`; additive only). No defect introduced by the repair.

Merge-check finding: `framework:verify` red was an environment gap (leaf worktree had no `node_modules`); `bun install --frozen-lockfile` resolved `markdown-it`/astro/playwright; full verify then passed — `verify:fast` 141.58s, `verify:core` 1837.62s, zero failures. Recorded in `report.md`.

Re-verified at `d23c0807c`: `bun test --isolate ./.claude/hooks/tests/pretool-skill.test.ts` — 35 pass / 0 fail / 197 expects; `bun run hooks:typecheck` — exit 0.

Verdict: ready. No new findings.
