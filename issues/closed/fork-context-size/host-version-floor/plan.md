# Plan: host-version-floor

Refuse a framework Skill call when the running Claude Code version, read from the latest `version`-stamped line of the parent session transcript, is below `HOST_VERSION_FLOOR = '2.1.280'` or cannot be read at all.

## Decisions

- D1: Trigger is `raw.transcript_path` presence on a known framework-skill call. `runAdmission` reads `transcript_path` from the hook stdin (`stdinResult.data.raw.transcript_path`); when it is a non-empty string, the floor check runs. Stdin without `transcript_path` is synthetic (tests, fixtures) and skips the check — real CC2 Skill calls always carry it.
- D2: Latest stamp wins. Scan the transcript back to front; the first line whose `version` field is a string is the running version. Lines without a stamp (`queue-operation`, `last-prompt`, `atis-latch`) are skipped. A missing file, no stamped line, or no `version` field anywhere refuses with reason `host-version-unreadable`. Missing evidence is never success.
- D3: Pure logic stays in `effort-guard.ts`. Add `evaluateHostVersion(stamp: string | null, floor?: string): EvaluateResult` — `stamp === null` blocks with `host-version-unreadable`; `compareVersions(stamp, floor ?? HOST_VERSION_FLOOR) < 0` blocks with `host-version-unreadable`... (see D4 for reason names). The optional `floor` parameter exists only so the deliberate-break unit test can lower the effective floor by one patch and prove the below-floor comparison is load-bearing; production callers never pass it.
- D4: Extend `GuardReason` with `'host-version-below-floor'` and `'host-version-unreadable'` plus matching `GUARD_FIX_LINES` entries in `pretool-skill.ts`. Refusals reuse the existing deny shape: `appendGuardDecision` (`effort-guard-decision/v1`, `slot_claimed: false`) then `{ decision: 'block', message: '[tamdoma][BLOCK][<reason>] <detail> — <fix line>' }`, exit 2.
- D5: Block messages name both versions. Below floor: `running version <stamp> is below the required host version floor 2.1.280`. Unreadable: `running version could not be read from <transcript_path>` — the reason names that reading failed, satisfying criterion 3's "reason saying the running version could not be read".
- D6: Transcript scanning lives in `effort-evidence.ts` as exported `latestVersionStamp(transcriptPath: string): string | null`, reusing the existing private `readTranscriptEntries` (returns `null` on unreadable file, skips unparseable lines). No second transcript reader.
- D7: Check placement in `runAdmission`, immediately after the effort-guard block and before `validateResumeDispatch`. Both guards run before the slot claim, so a refusal leaves no `SlotDispatch` record and creates no output directories.
- D8: No `claude --version` call. `HOST_VERSION_FLOOR` remains the single constant in `effort-guard.ts:10`, shared by evidence classification and this check. The effort guard's own floor logic in `classifyEvidence`/`mismatchReason` is untouched.
- D9: Test fixture is a real parent transcript, verbatim. Copy `~/.claude/projects/-home-ivan-Work-infra-tamdoma-framework--temp-proof-34b-consumer/53b5c1e7-812e-4424-9ffd-00f8795e59fd.jsonl` lines 1–20 (Skill tool_use at line index 19; unstamped `queue-operation`/`last-prompt`/`atis-latch` lines at 0, 1, 9, 16, 17 — verified on disk) into `.claude/hooks/tests/fixtures/host-version-floor/parent-transcript.jsonl`. Tests mutate the `version` field in JSON per variant; the checked-in file stays unmodified.
- D10: Existing test updates in `pretool-skill.test.ts`: the `noentry` fixture bumps `2.1.276` → `2.1.280`; the `notranscript` test flips to expect `host-version-unreadable` (readable-path trigger fires, file absent). All other `transcript_path` fixtures (`slot-dispatch`, `phase-advance-replays`, `session-lease-replay`) already stamp `2.1.280` — verified.

## Read-first

- `.claude/hooks/infrastructure/effort-guard.ts` — `HOST_VERSION_FLOOR`, `compareVersions`, `GuardReason`, `EvaluateResult`
- `.claude/hooks/infrastructure/effort-evidence.ts` — `readTranscriptEntries`, `TranscriptEntry` (where the scan goes)
- `.claude/hooks/pretool/pretool-skill.ts` — `runAdmission` guard block, `appendGuardDecision`, `GUARD_FIX_LINES`, `raw` stdin access
- `.claude/hooks/tests/pretool-skill.test.ts` — `runGuardedSkill`/`writeTranscriptFixture`/`expectGuardBlock` harness (already passes `transcript_path`)
- `~/.claude/projects/-home-ivan-Work-infra-tamdoma-framework--temp-proof-34b-consumer/53b5c1e7-812e-4424-9ffd-00f8795e59fd.jsonl` — fixture source
- `issues/chart/fork-context-size/forks/scope.md` — Q19 answer (19a)
- `issues/chart/fork-context-size/slots/leaf-review-B.md`, `leaf-review-C.md` — criterion-3 review notes

## Interfaces

```ts
// effort-guard.ts
export function evaluateHostVersion(stamp: string | null, floor?: string): EvaluateResult;
// GuardReason gains: 'host-version-below-floor' | 'host-version-unreadable'

// effort-evidence.ts
export function latestVersionStamp(transcriptPath: string): string | null;

// pretool-skill.ts (GUARD_FIX_LINES gains)
'host-version-below-floor': 'upgrade Claude Code to 2.1.280 or newer'
'host-version-unreadable': 'start the session on Claude Code 2.1.280 or newer'
```

## Waves

### Wave 1

- U1 — `.claude/hooks/infrastructure/effort-guard.ts` (owns: `GuardReason`, `evaluateHostVersion`; imports nothing new)
- U2 — `.claude/hooks/infrastructure/effort-evidence.ts` (owns: `latestVersionStamp`, exports nothing else new; depends on U1 for none — disjoint file, same wave)

### Wave 2

- U3 — `.claude/hooks/pretool/pretool-skill.ts` (owns: `GUARD_FIX_LINES` additions, `runAdmission` floor block via `latestVersionStamp` + `evaluateHostVersion` + `appendGuardDecision`; prerequisite U1+U2 — same-file wiring)

### Wave 3

- U4 — `.claude/hooks/tests/fixtures/host-version-floor/parent-transcript.jsonl` + `.claude/hooks/tests/pretool-skill.test.ts` (owns: fixture file, new `describe` block, `noentry`/`notranscript` updates; prerequisite U3 — tests exercise the wired hook; shared test resource: fixture consumed only by this file)

Docs: `.claude/workflow/orchestrator/invoke-contract.md:10` — add one clause noting Skill-lane refusal below the host version floor. No other doc names the effort guard.

## Verification

| Criterion | Proof | Catches | Size | Rerun |
|---|---|---|---|---|
| 1. Below-floor refused, reason names running version + 2.1.280 | `bun test --isolate ./.claude/hooks/tests/pretool-skill.test.ts` — new test: fixture edited to `2.1.279`, `runGuardedSkill` exits 2, stderr contains `host-version-below-floor`, `2.1.279` and `2.1.280`, no slot record | floor never enforced, wrong/incomplete message | seconds | any change to floor block or reasons |
| 2. At-floor and newer pass | same file — variants `2.1.280` and `2.1.281` exit 0 with allow decision | off-by-one in `compareVersions` call | seconds | same |
| 3. Unstamped lines skipped; no stamp at all refused "could not be read" | same file — fixture verbatim (unstamped tail lines present) exits 0 at `2.1.289`... wait: fixture at-floor variant stamps all lines; verbatim variant proves latest-stamp-wins + skip. No-stamp copy exits 2 with `host-version-unreadable` and "could not be read" | stamps read from wrong line type, unstamped lines treated as version | seconds | same |
| 4. Single `HOST_VERSION_FLOOR`; no `claude --version` | `grep -n "HOST_VERSION_FLOOR" .claude/hooks` shows one definition; `grep -rn "claude --version\|spawn.*claude" .claude/hooks/pretool/pretool-skill.ts` empty; `bun run hooks:typecheck` | constant duplication, shell-out regression, type break | seconds | infra/hook changes |
| Deliberate break | same file — unit test: `evaluateHostVersion('2.1.279', '2.1.279')` allows, proving lowering the comparison flips the below-floor case | comparison that can't see patch drift | seconds | same |
| Suite | `bun run hooks:parity && bun run contracts:verify` (check `test`), plus `bun test --isolate ./.claude/hooks/tests/slot-dispatch.test.ts` (touched-surface replay, `2.1.280` fixtures) | regression in peers sharing the hook | minutes | hook changes |

No `merge_checks` beyond what the brief names; `bun run hooks:selftest` optional confidence, not a criterion.

## Notes for review

- Fixture is a verbatim real transcript (20 lines) and contains session prompt text — mandated by the standing design's cheapest-sufficient-test rule; no live run needed (proven in scope round).
- Brief vs design: none conflicting. Criterion 3's unreadable refusal extended to missing file under "missing evidence is never success" (leaf-review B, C both supported this).
