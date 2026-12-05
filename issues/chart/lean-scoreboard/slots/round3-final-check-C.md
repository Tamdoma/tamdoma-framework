# Focused check after operator round 3 (slot C)

## 1. Bench cap reading (`forks/bench.md` round 3 correction)

No disagreement. Continuing past 70 up to 100 while still reporting the running total against 70 faithfully reads `"it's okay to run a bit more"`, covers B's 66–96 estimate, and keeps a real stop before runaway spend.

## 2. Class table (`forks/false-stop.md` `## Class table`)

### Protection codes hidden inside `mixed` (worst error)

1. **`spec-path` (`mixed`, 0/37) + `legacy:malformed-structured-path` (`form`, 34) — split one live check cleanly and pull protection out of `mixed`**:
   - `.claude/hooks/validation/validate-spec-path.ts` emits **no** `[tamdoma][BLOCK]` prefix on any refusal: line 569 emits `BLOCKED: Path traversal segment ".."` (protection), line 586 emits `BLOCKED: Unregistered category` (form), and line 609 emits `BLOCKED: Malformed structured ...` (form).
   - `legacy:malformed-structured-path` is **not** legacy — it is the transcript half of the exact same live `validate-spec-path.ts` check that logs as `spec-path` in the ledger. Keeping both rows splits one live check across `mixed` and `form`.
   - **Fix**: Replace both rows with a deterministic split on the diagnostic/message prefix (4a objective): `spec-path:traversal` / protected-core -> **`protection`**; `spec-path:malformed` + `spec-path:unregistered-category` -> **`form`**.
2. **`orchestrator-work` ledger collision (`orchestrator-write` `mixed` vs `user-phase-write` `protection`)**:
   - `.claude/hooks/index.ts:167` logs **every** refusal from `validateOrchestratorWork()` under ledger code `orchestrator-work`, which covers **`user-phase-write`** (N3 client-original guard, `business-write-gate.ts`) AND **`unconfirmed-termination`** (`validate-orchestrator-work.ts:384`, excluded-worker collision guard) alongside `orchestrator-write`.
   - **Fix**: Require the ledger reader to disambiguate `code == "orchestrator-work"` by `[tamdoma][BLOCK][<subcode>]` inside `diagnostic`, so `user-phase-write` and `unconfirmed-termination` are always counted as **`protection`** and never sampled under `mixed`.

### Form codes hiding real defects

3. **`log-route` marked `form` (34/6) -> should be `mixed`**:
   - `.claude/hooks/validation/validate-log-route.ts` (header + lines 93–151) explicitly states *"no body-placement rules apply here"*; it blocks logs written for **undispatched handoffs** or referencing **non-existent/hallucinated subroutine files** (`log-route-skill-unknown`, `log-route-file-missing`, `log-route-unknown`). That catches real defects that break walk-control completion judging, not mere formatting. Sample under `mixed`.
4. **`undeclared-agent` marked `form` (2/2) -> should be `mixed`**:
   - `.claude/hooks/pretool/pretool-agent.ts` (lines 5–6, 52) blocks a forked skill from spawning an undeclared nested `Agent` (preventing uncontrolled recursive spawning and unleased workers). Only 2 real rows exist — read them whole under `mixed`. Also add `pretool-agent.ts:44` `ambiguous-running-skill` as **`crash`**.

### Missing live codes & count corrections

5. **`personal-browser-forbidden` count is `2 / 0`, not `0 / 0`**: Verified 2 real subagent transcript refusals (`PreToolUse:mcp__claude-in-chrome__tabs_context_mcp hook error: personal-browser-forbidden`; 0 in ledgers because `pretool-personal-browser.ts` bypasses `block-ledger.ts`).
6. **Live protection/guard codes missing from the table** (would fall to `unlabelled`): `deploy-account` and `partner-identity` (`index.ts:191`, **`protection`** — N3 identity/target guards); `unconfirmed-termination`, `resume-dispatch`, `retired-dispatch` (`validate-orchestrator-work.ts:324,335,384`); `extension-selection-invalid` (`business-write-gate.ts:349`, seen in transcripts); live `effort-guard.ts` codes (`effort-pin-missing` [seen in transcripts], `model-not-available`, `host-version-unreadable`); `typed-entry` (`userprompt/typed-entry.ts:34`).
7. **Local ledger count**: There are **3** local consumer `.git/tamdoma-blocks.jsonl` files under `/home/ivan/Work/personal` (`119 + 19 + 4 = 142` real `test_run == null` rows), not 2 ledgers / 138 rows.

## 3. `"retired"` class and split by consumer framework version

- **`"retired"` class — agree**: Verified `spec-bash-write`, `effort-failure`, `pending-log`, and `log-collision` all have **0** non-test references in `.claude/hooks/**/*.ts` on `main`. Keeping 126 removed-check stops out of live cut targets is right. *(Note: `effort-failure` is retired, while pre-dispatch `effort-guard.ts` codes remain live and must stay separate.)*
- **Split by consumer framework version — agree with one critical trap**: Do **not** label historical transcript sessions using today's `.claude/installed-release` file on disk. A consumer that ran sessions in October (`spec-bash-write`) and ran `framework:update` in November has overwritten `.claude/installed-release`, which would misattribute retired October stops to the current release (and many consumers lack `.claude/installed-release` altogether). Resolve version at **session timestamp** via `git log -1 --before=<session_ts> -- .claude/installed-release` (falling back to `"unknown / pre-marker"` + session date range), and always separate `retired-on-main` from `live-on-main` regardless of consumer version.
