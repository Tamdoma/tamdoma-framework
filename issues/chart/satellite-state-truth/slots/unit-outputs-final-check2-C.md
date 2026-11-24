# Slot C final-shape check 2 — `satellite-state-truth / unit-outputs`

Date: `2026-11-23` | HEAD: `cd021adb3d`

Three concrete defects in `worker-file-read-scope` against HEAD:

1. **`runningDispatches` refusal rules (`pretool-agent.ts:45-54`) break parallel workers and unnamed tests if carried over with line 10.**
   - *Evidence:* `pretool-agent.ts:45-47` refuses `agentId !== null && sessionId === null`, and `:51-54` refuses `running.length > 1` (`ambiguous-running-skill`). Meanwhile `business-read-guard.test.ts:61` and `client-voice-spine.test.ts:1142,2277` invoke `pretool-read.ts` with `agent_id` set and **no `session_id`**, and parallel batch slots (`meta-batch-slot-1..N` under `claude -p`) have `running.length > 1` unbound open dispatches simultaneously.
   - *Consequence:* Reusing `pretool-agent.ts`'s caller gate verbatim fails `business-read-guard.test.ts`, `client-voice-spine.test.ts`, and every parallel batch worker's in-repo reads. Specify that `pretool-read.ts` imports only `runningDispatches` and treats `sessionId !== null && running.length >= 1` as bound (`sessionId === null` or `0` as unbound).

2. **Unnamed fail-open stdin test (`write-lane-reachability.test.ts:475-480`) constrains line 16.**
   - *Evidence:* `write-lane-reachability.test.ts:475-480` spawns `pretool-read.ts` with stdin `'42'` and asserts exit `0` (`readHookStdinJson` at `pretool-read.ts:50-51`).
   - *Consequence:* Replacing `readHookStdinJson` with `pretool-agent.ts`'s `readRequiredHookStdinJson` breaks `write-lane-reachability.test.ts:480`. Keep `readHookStdinJson` (placing the scope check before `:156-159`'s catch) or explicitly name updating that test.

3. **Line 12 omits `rootSpecDir()` from the allowed set after mapping `/.spec/`.**
   - *Evidence:* `business-write-gate.ts:47-68` (`toAbsolute`) maps `/.spec/...` to `rootSpecDir()`, which `spec-sandbox-preload.ts:24` overrides via `TAMDOMA_TEST_SPEC_ROOT` outside `repoRoot()`.
   - *Consequence:* Checking mapped `/.spec/...` strictly against `repoRoot()` refuses `/.spec/...` whenever `TAMDOMA_TEST_SPEC_ROOT` points outside `repoRoot()`. Allow `rootSpecDir()` alongside `repoRoot()`.

Q3 sandbox cut and `## Destination [corr2]` hold; no defect there.
