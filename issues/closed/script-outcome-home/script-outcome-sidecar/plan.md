# Plan: script-outcome-sidecar

Phase: plan.synthesis, slot A. Base: `8b090776f7` (worktree at issues base; `verify-network.ts`, `batch-lane.ts`, `skill-completion.ts` inspected live there).

No paid or live calls: every proof runs offline against tmpdir fixture repos. No credential names in the design; `akrogon status` carries no `Missing:` lines. Restart boundaries: n/a (all proofs seconds-to-minutes offline test commands, each independently rerunnable).

## Resolved open questions (design "Open for the plan")

The design leaves one inventory: direct `parseLogFacts` consumers of script-written logs. Live grep at base gives the complete list; verdicts:

1. `.claude/skills/_shared/scripts/batch-lane.ts` `repair` (`:465`) — reads gate logs written by `verify-network.ts` (after this leaf), `verify-rendered-review.ts`, `prepare-rendered-review.ts` (all scripts) and by agent-authored verify skills (`test-verify`, `test-audit-design-impeccable`). **Moves to `readLogFacts`** with a context derived from the gate handoff, and skips `matchHaltSignal` on the body when a valid sidecar exists (locked correction).
2. `.claude/hooks/validation/validate-log-route.ts` (`:111`, `:146`) — gates agent Write/Edit bytes of any skill log. **Keeps `parseLogFacts`** on the proposed body bytes but skips both parses when a valid sidecar exists for the log path (locked correction); it never reads script-written disk content, it judges proposed bytes.
3. `.claude/skills/_shared/scripts/unit-outcomes.ts` `evaluateUnits` (`:490`) — reads batch-worker logs. Every unit dispatch in the system is agent-authored (`write-batch`, `write-satellite-batch` and siblings); no script lane carries `work.items`, and the record's `log_fingerprint` deliberately binds validity to the exact log bytes the evaluation saw (unit-outcomes-store lessons depend on byte identity). **Stays on `parseLogFacts`**: it can never read a script-written log because scripts carry no units.
4. `.claude/skills/_shared/scripts/unit-outcomes.ts` `wasSatelliteWriter` (`:740`) — same argument: its null-context parse is a shape check on the fingerprint-validated bytes of an agent batch-worker log. **Stays.**
5. `.claude/skills/write-review-copy/scripts/seal-copy-review.ts` (`:106`) — reads the `write-review-copy` agent reviewer's log (the comment at `:102` says so: "the reviewer finished"). Agent-authored. **Stays.**
6. `.claude/workflow/scripts/run-log-facts-proof.ts`, `run-residue-triage-proof.ts`, `run-unit-outcome-proof.ts` and their check tests — replay recorded **agent** worker dispatches. They read bytes already captured in the evidence record; no script log is involved. **Stay.**
7. `.claude/hooks/infrastructure/deliverable-verification.ts` (`:179`) — already reads through `readLogFacts` (design named it correctly). No change beyond inheriting the sidecar path for free.
8. `.claude/hooks/tests/apply-change-recordings.test.ts`, `posttool-read.test.ts`, `unit-outcome-spine.test.ts` — parse recorded or fixture agent logs. Test code, agent logs. **Stay.**
9. Test files `dev-cf-domain-purchase/test/purchase-domains.test.ts` (`:1026`), `domain-ready.test.ts` (`:466`, `:667`), `test-audit-satellite-network/test/run-fixtures.ts` (12 call sites) — read script-written logs of `writeLogFacts` callers. **Move to `readLogFacts`** per the locked correction (their fact expectations ride the sidecar after the writer change).
10. `.claude/skills/write-satellite-content/test/verify-network.test.ts` (`:5732`, `:8311` and the raw frontmatter assertion at `:6475`) — reads the verify-network gate log. **Moves to `readLogFacts`** / sidecar shape assertions.

## Decisions

- D1 (sidecar path rule, design leaves it to the plan): the sidecar for a log is the resolved log path plus the suffix `.facts.yaml` — `<log>.facts.yaml` beside the log, e.g. `verify.log` → `verify.log.facts.yaml`. The agent-facing contract never names the file. One derivation exported as `sidecarPathFor(logPath)` from `log-facts.ts`; every consumer (writer, reader, `isStaleLog`, `validate-log-route`, `batch-lane`, `pretool-skill` indirectly) uses it. No migration of existing logs (locked exclusion).
- D2 (sidecar shape): YAML mapping carrying exactly the fact keys the frontmatter carries today (`skill`, `result`, `coverage`, `units`, `inventory`, `local_plans`, optional `halt`) plus required `handoff_id` (non-empty string). Validation is the same fact parser pipeline as `parseLogFacts` applied to the mapping (`{ mapping }` instead of frontmatter extraction): same schema checks, same contradiction rules, same `UnresolvedLogFacts` fact/repair vocabulary, with the context checks driven by the read context. A missing/empty/blank `handoff_id` is unresolved naming `handoff_id`.
- D3 (write shape): `writeLogFacts(logPath, facts, body, handoffId)` gains the fourth required parameter. It writes the log file as the free body only (no frontmatter block), then validates the rendered sidecar mapping through the same parse path (schema + contradictions + context via `logFactsContextForLogPath`, exactly as today), then writes the sidecar. Order: log body first, sidecar second — the sidecar is the entry readers key on, so a reader never sees a valid sidecar whose log body is missing. A validation failure writes neither (the write happens after validation, as today). The handoff id the caller passes is stamped verbatim; validation also asserts the stamped id is non-empty.
- D4 (read shape): `readLogFacts(logPath, context)` first looks for the sidecar. When the file exists, it parses the sidecar and never reads the log body for facts. When `context?.handoff_id` is set and differs from the stamped id, the read refuses with `UnresolvedLogFacts` whose message names both ids (e.g. `handoff_id is "<sidecar>" but the dispatch is "<context>"`). When context is null or carries no `handoff_id`, no id comparison runs (the design's check is defined as "differs from the dispatch's" — a dispatch unknown to the reader has nothing to differ from). A malformed sidecar is unresolved exactly like malformed frontmatter, never a fallthrough to the body. No sidecar → today's behavior byte-for-byte (agent logs unchanged, locked).
- D5 (context): `LogFactsContext` gains optional `handoff_id?: string`; `contextFromHandoff` populates it from `handoff.id` when that is a non-empty string. `unit-outcomes.ts evaluateUnits` populates its hand-built context with the same `handoff.id` it already computes as `attemptId` — a two-field change, not a consumer migration.
- D6 (completion hook): `skill-completion.ts` `completeDispatchResult` already reads through `readLogFacts` with `contextFromHandoff` — inherits id matching for free. `isStaleLog(logPath, openedAt)` gains: when a sidecar exists for the log path, the sidecar's `mtimeMs` is compared against `openedAt` under the same 100 ms tolerance, and either file predating the dispatch open makes the log unproven (the correction's "also checks": log freshness is still required for agent-note noise not to masquerade, and sidecar freshness is required so an old outcome cannot ride a retried handoff — same-handoff retry carries the same id, so mtime is the only staleness signal there).
- D7 (repair lane): `batch-lane.ts repair` replaces `parseLogFacts(gateLog, null)` with `readLogFacts(logField, context)` where context is `contextFromHandoff(gateHandoff, gateHandoff.skill)` when the handoff carries a string `skill` (real gate handoffs always do) and null otherwise — malformed input degrades to no id check rather than crashing the lane. The `matchHaltSignal(gateLog)` body scan runs only when `validSidecarFacts(logField, context)` returns null; a sidecar verdict of FAILED or residue refuses `GATE_LOG_HALTED` exactly as today. A mismatched-id or malformed sidecar surfaces as the read's `UnresolvedLogFacts` throw (non-zero exit, never dispatched) — criterion 2 names only the `readLogFacts` refusal itself.
- D8 (log-route gate): `validate-log-route.ts validateLogRoute` — after the skill/context resolution checks it performs today, if `validSidecarFacts(filePath, context)` returns non-null, the body-facts parses (draft schema pass, `local_plans` file check on facts, context-bound pass) are skipped entirely and the write is allowed; route-entry file checks on the dispatch context stay (they judge the dispatch, not the bytes). Null or throw → today's full body-facts path. Shared helper: `validSidecarFacts(logPath, context): LogFacts | null` exported from `log-facts.ts` — null when no sidecar exists, the parsed facts when valid, throwing `UnresolvedLogFacts` when malformed or id-mismatched. batch-lane and validate-log-route both consume it, keeping "valid" one definition (signpost 4a).
- D9 (pretool collision guard): `pretool-skill.ts` replaces the `extractFrontmatter` DONE check with: `readLogFacts(resolvedLogPath, null)` in a try — `outcome` DONE or PARTIAL counts as done (PARTIAL parity: today's guard treats partial as done, matching `DONE_LOG_RESULTS`/`DONE_LOG_STATUSES`); a throw (unresolved/missing/malformed/mismatched) falls back to the raw-frontmatter `status` check so legacy `status: partial`/`status: success` logs without parseable coverage still collide exactly as today. Everything else (owner lookup, blocked-completion fallthrough, replay hint) unchanged. Null context here is correct: the guard runs before any dispatch exists, and a sidecar stamped with any id is still the finished run's outcome.
- D10 (verify-network): the hand-written frontmatter block at `:2928-2953` is deleted; the write goes through `writeLogFacts(logPath, facts, body, handoff.id)` with `result: verdict === 'halt' ? 'FAILED' : 'DONE'`, `coverage: complete`, empty units/inventory/local_plans, and on a halt verdict `facts.halt` set to the leading `VERIFY_<CODE>` parsed from `haltDetail` (`/^(VERIFY_[A-Z][A-Z0-9_]*)/` — `haltErr` prefixes `VERIFY_` and the detail follows after a colon; the rendered-review scripts already carry this exact parse pattern). `handoff` is already read at `main` (`readHandoff`) with `id` required (`:303` halts when missing). The body keeps the existing `# content-verify` markdown sections verbatim (they are the free-prose log the agent may extend). Skill name `write-satellite-content` as today.
- D11 (run-network synthesized handoffs): `run-network.ts siteHandoff` builds in-memory per-site handoffs that today carry no `id`. They gain `id: <parent handoff id>:site:<siteId>`; the type `BaseHandoff` in `dev-cf-pages-deploy/scripts/libraries/contracts.ts` gains `id: string` (it is required by handoff-v1 already — the type was under-modelled). Every other `writeLogFacts` caller passes the id of the handoff it already parses: `check-domains.ts` (its `CheckHandoff` interface gains `id` and `parseHandoff` requires it non-empty — halts INVALID_HANDOFF otherwise), `purchase-domains.ts`, `domain-ready.ts`, `deploy-core.ts` (pages, `run.handoff.id`), `run-network.ts` (parent), `dev-cf-workers-deploy/deploy-core.ts`, `setup-core.ts`, `prepare-rendered-review.ts` (`initializePrepLog` validates the handoff's `id` non-empty), `verify-rendered-review.ts` (`readGateHandoff` already requires `id`). No caller gains new behavior beyond passing a value it already holds (or deriving it deterministically for synthesized handoffs).
- D12 (contract text): `renderLogFactsContract` stops inviting residue in script-owned logs: it keeps the agent frontmatter contract unchanged (agent logs are the unchanged path) and gains one short section stating that a log written by a script carries its machine facts in a sidecar the script alone writes; the agent's notes for such a log go in the free body and must not add facts frontmatter. The committed `.claude/skills/_shared/log-facts-contract.md` is regenerated byte-identically (the sync test stands).
- D13 (verify.md): `.claude/skills/write-satellite-content/subroutines/phases/verify.md` gains one sentence in the collect/rerun narrative: the script owns the run's outcome (result, coverage, halt) recorded beside the log; the agent's notes go in the log body. It does not name the sidecar file (the contract never names it).
- D14 (no other docs): checked the doc surfaces that cite the contract — `common-boilerplate.md` (agent-log instructions: unchanged and correct as written), `docs/validation.md` (generic mention, still true), `skill-shape-contract.md` (agent-log facts: unchanged), `log-facts-contract.md` (regenerated, D12). No agent doc besides `verify.md` and `log-facts-contract.md` is affected.
- D15 (test-commit ordering): new criterion tests land in the test commit, red-recorded below. Existing assertions that ride the writer's old shape (`verify-network.test.ts` frontmatter reads, the 15 caller-side `parseLogFacts` reads) are migration edits and land in the implementation commits that change the behavior, each implementation commit touching test files carrying the `Test-Change` trailer per path. Migration assertions are green-both-ways shaped where possible (`readLogFacts` on a frontmatter log parses identically before and after).
- D16 (notes for review): (a) no brief/design conflict found. (b) File overlap warnings carried from the design: `batch-lane.ts` is also touched by `one-home-copies/specs-hold-no-copies`; `skill-completion.ts` and `pretool-skill.ts` by `per-batch-scratch` — merge-order concerns only, no plan consequence. (c) `validate-log-route`'s skip releases the `local_plans` subroutine-file check for sidecar'd logs; judged correct because script logs carry no agent `local_plans` and the units contract is enforced by the writer. (d) `seal-copy-review`, `unit-outcomes`, proof scripts staying on `parseLogFacts` is a deliberate reading of "script-written log" (Q1 inventory above), not a scope cut.

## Read-first paths

- `.claude/hooks/infrastructure/log-facts.ts` — the one writer/reader (whole file; `writeLogFacts` `:484-508`, `parseLogFacts` `:384-445`, `contextFromHandoff` `:447-466`).
- `.claude/hooks/posttool/skill-completion.ts` — `readLogFacts` consumer (`:369`), `isStaleLog` (`:1043-1049`), stale-log gate (`:283-297`).
- `.claude/skills/_shared/scripts/batch-lane.ts` — `repair` gate-log check (`:455-470`).
- `.claude/hooks/validation/validate-log-route.ts` — whole file (154 lines).
- `.claude/hooks/pretool/pretool-skill.ts` — collision guard (`:382-430`), `DONE_LOG_RESULTS`/`DONE_LOG_STATUSES` (`:51-52`).
- `.claude/skills/write-satellite-content/scripts/verify-network.ts` — log write (`:2920-2955`), halt capture (`:2860-2866`), `haltErr` (`:270-272`), `readHandoff` (`:297-321`).
- `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts` — the established `HALT_MESSAGE`/halt-fact pattern (`:819-870`) and the `writeLogFacts` caller shape.
- `.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts` — `initializePrepLog` (`:868+`), writeLogFacts caller (`:450-470`).
- `.claude/skills/dev-cf-domain-purchase/scripts/check-domains.ts`, `purchase-domains.ts` (`:630-660`), `domain-ready.ts` (`:285-315`); `.claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts` (`:400-420`, `:520-560`, `:610-620`, `:800-810`), `run-network.ts` (`:24-80`, `:270-290`), `libraries/contracts.ts` (`:85-95`); `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (`:240-290`); `.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts` (`:95-110`).
- `.claude/hooks/tests/log-facts.test.ts`, `gate-repairs-adapter.test.ts`, `validate-log-route.test.ts`, `pretool-skill.test.ts`, `completion-result-notice.test.ts` — the existing harness shapes each new case copies.
- `.claude/skills/write-satellite-content/test/verify-network.test.ts` — fixture machinery (`makeRepo`/`writeConfig`/`writeGateHandoff`/`runVerifyCli`/`readRepairs`, `:600-760` area) and the AC7.1 chain shape (`:759-811`).
- `.claude/skills/write-satellite-content/subroutines/phases/verify.md` — ownership sentence target.
- `.claude/skills/_shared/log-facts-contract.md` — regenerated file.
- Leaf brief/design: `issues/open/script-outcome-home/script-outcome-sidecar/brief.md`, `design.md`. Fork: `issues/chart/satellite-content-lane/forks/script-outcome-home.md`; corrections evidence `issues/chart/satellite-content-lane/slots/final-shape-B.md` D1/D2, `slots/leaves-review-B.md` R1-R3-sidecar.

## Interfaces

- `sidecarPathFor(logPath: string): string` — resolved log path + `.facts.yaml` (new export).
- `writeLogFacts(logPath: string, facts: LogFactsWrite, body: string, handoffId: string): Promise<void>` — new required 4th parameter.
- `readLogFacts(logPath: string, context: LogFactsContext | null): LogFacts` — signature unchanged; behavior per D4.
- `validSidecarFacts(logPath: string, context: LogFactsContext | null): LogFacts | null` — new export; null = no sidecar; throw = malformed/id-mismatch (D8).
- `LogFactsContext` gains `handoff_id?: string`; `contextFromHandoff` populates it.
- `isStaleLog(logPath: string, openedAt: number): boolean` — signature unchanged; sidecar-aware per D6.

## Units and waves

Wave analysis: every unit depends on U1 (the shared `log-facts.ts` surface they call). U2 (hooks) and U3 (batch-lane) own disjoint paths and run in parallel after U1. U4 (script writers) depends on U1 alone for its own code, but verify-network's criterion-1 chain proof exercises U3's repair lane end-to-end, so U4 lands after both wave-2 units. U2/U3 share no path and no test resource: U2's tests run in-process hook harnesses on tmpdir roots; U3's tests spawn CLIs on its own scratch repo. Not serial-solo.

### Wave 1

- U1 — log-facts core. Owned paths: `.claude/hooks/infrastructure/log-facts.ts`, `.claude/skills/_shared/log-facts-contract.md`, `.claude/hooks/tests/log-facts.test.ts`. Work: D1-D5, D12 (sidecar write/read/stamp/refusal, context `handoff_id`, contract text regeneration, core tests).

### Wave 2

- U2 — hook consumers. Owned paths: `.claude/hooks/posttool/skill-completion.ts`, `.claude/hooks/validation/validate-log-route.ts`, `.claude/hooks/pretool/pretool-skill.ts`, `.claude/hooks/tests/completion-result-notice.test.ts`, `.claude/hooks/tests/validate-log-route.test.ts`, `.claude/hooks/tests/pretool-skill.test.ts`, `.claude/skills/_shared/scripts/unit-outcomes.ts` (the `evaluateUnits` context two-field change only). Work: D6, D8, D9 + their hook-boundary tests.
- U3 — repair lane. Owned paths: `.claude/skills/_shared/scripts/batch-lane.ts`, `.claude/hooks/tests/gate-repairs-adapter.test.ts`. Work: D7 + adapter cases.

### Wave 3

- U4 — script writers and ownership doc. Owned paths: `.claude/skills/write-satellite-content/scripts/verify-network.ts`, `.claude/skills/write-satellite-content/subroutines/phases/verify.md`, `.claude/skills/write-satellite-content/test/verify-network.test.ts`, `.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts`, `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts`, `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts`, `.claude/skills/dev-cf-domain-purchase/scripts/check-domains.ts`, `.claude/skills/dev-cf-domain-purchase/scripts/purchase-domains.ts`, `.claude/skills/dev-cf-domain-purchase/scripts/domain-ready.ts`, `.claude/skills/dev-cf-domain-purchase/test/purchase-domains.test.ts`, `.claude/skills/dev-cf-domain-purchase/test/domain-ready.test.ts`, `.claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts`, `.claude/skills/dev-cf-pages-deploy/scripts/run-network.ts`, `.claude/skills/dev-cf-pages-deploy/scripts/libraries/contracts.ts`, `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`, `.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts`. Work: D10, D11, D13, D15 migrations.

Shared test resources: none — every test uses its own tmpdir fixture root. Prerequisite edges: U2←U1, U3←U1, U4←U1+U3.

Doc checklist (criterion: every affected agent/human doc one line each):
- `.claude/skills/write-satellite-content/subroutines/phases/verify.md` — ownership sentence (D13, criterion 6).
- `.claude/skills/_shared/log-facts-contract.md` — regenerated from `renderLogFactsContract` (D12).
- No other agent or human doc is affected: `common-boilerplate.md` and `skill-shape-contract.md` govern agent-authored logs (unchanged path); `docs/validation.md` names log-facts generically and stays true.

## Criteria verification

### Criterion 1 — fixture verify-network run writes sidecar with handoff id and frontmatter-less log; after an agent-style body edit with residue text or a `HALT:` line, `batch-lane.ts repair` dispatches the repairs and the completion hook completes without `LOG_RESIDUE`/`LOG_FACTS_UNRESOLVED`

- Observation: the files a real in-process `verifyMain` run writes in the fixture repo (log bytes, sidecar bytes), then the exit code and emitted handoffs of the real `batchLaneMain repair` over the agent-edited log, then `completeDispatch`'s notice over a fabricated dispatch binding the same handoff/log.
- Real boundary: the real script (`verify-network.ts` main), the real repair lane (`batch-lane.ts repair`) and the real completion hook (`completeDispatch` in `skill-completion.ts`) — no stage mocked; the agent edit is simulated as byte append (what an agent Write/Edit produces) per the brief's "agent-style edit".
- State before: verify-network hand-writes frontmatter, no sidecar exists; a `HALT:` line in the body makes repair refuse `GATE_LOG_HALTED` and residue facts would block completion. State after: sidecar carries `handoff_id: gate-1` and `result: DONE`; the log carries no facts frontmatter; repair exits 0 emitting the repair handoff(s); completion outcome is not blocked on log facts.
- Product failure it catches: #877 exactly — a script outcome rewritten by body edits blocking repair dispatch and phase close.
- Test: `.claude/skills/write-satellite-content/test/verify-network.test.ts` new chain test (fixture shape copied from AC7.1: two-page site, `unknown_proper_noun` finding → envelope with one repair; edit appends `coverage:\n  residue: [x]`-style frontmatter text and a `HALT: FAKE` line to the log body; `batchLaneMain repair` over the real emitted `repairs.json`; `completeDispatch` with a fabricated `SkillDispatch` binding the fixture handoff and log path). The completion leg additionally lands in `.claude/hooks/tests/completion-result-notice.test.ts` (sidecar DONE-complete log whose body carries residue-shaped text and a HALT line completes passed, not LOG_RESIDUE/LOG_FACTS_UNRESOLVED) so the hook boundary is proven on its own harness.
- Command: `bun test --isolate ./.claude/skills/write-satellite-content/test/verify-network.test.ts -t "sidecar"` and `bun test --isolate ./.claude/hooks/tests/completion-result-notice.test.ts -t "sidecar"`.
- Red at base: recorded below (no sidecar is written; repair refuses on the HALT line; completion reports LOG_FACTS_UNRESOLVED on the frontmatter-less body).
- Size: minutes (verify-network fixture suite is heavy; the new case is one fixture run inside it). Rerun trigger: any of the four owned surfaces or the test changes.
- Conditions traced: (a) the body edit must be irrelevant ONLY because the sidecar exists — negative variant in the same chain: delete the sidecar after the edit and repair must refuse `GATE_LOG_HALTED` again (proves the skip is sidecar-driven, not a dropped guard). (b) "log without facts frontmatter" — assertion reads the written log bytes and refuses any `coverage:`/`result:` frontmatter block. (c) the completion hook reads the same handoff id — the fabricated dispatch reuses the fixture handoff file (`gate-1`), so `contextFromHandoff` carries the same id the writer stamped; mismatch is impossible by construction here and is broken deliberately in criterion 2's case. (d) violation demo impossible pre-implementation beyond base absence: the base failure IS the missing feature; the negative variant (a) is the violation-shape case.

### Criterion 2 — FAILED sidecar makes repair refuse `GATE_LOG_HALTED`; mismatched handoff id refused by `readLogFacts` naming both ids; same-handoff retry with sidecar older than dispatch open is stale to the completion hook even when the agent touched the log

- Observation: three independent small-boundary behaviors: adapter CLI exit code + stderr, `readLogFacts` thrown error text, `completeDispatch` outcome on a fabricated retry dispatch.
- Real boundary: the real `batch-lane.ts repair` CLI spawn (existing adapter harness), the real `readLogFacts` on real files, the real `completeDispatch` (existing completion harness).
- State before: sidecars do not exist; today's frontmatter behaviors pass. State after: the three behaviors hold.
- Product failure it catches: a halted gate silently dispatching repairs; a previous dispatch's outcome impersonating the current one; a same-handoff retry passing off the earlier attempt's outcome.
- Tests/commands:
  1. FAILED sidecar → `GATE_LOG_HALTED`: `.claude/hooks/tests/gate-repairs-adapter.test.ts` new case — gate log written as free body plus a hand-written sidecar (`result: FAILED`, matching `handoff_id`); repair refuses with `GATE_LOG_HALTED`. `bun test --isolate ./.claude/hooks/tests/gate-repairs-adapter.test.ts -t "sidecar"`.
  2. id mismatch refusal: `.claude/hooks/tests/log-facts.test.ts` new cases — `writeLogFacts` roundtrip stamps `handoff_id`; `readLogFacts` with a context carrying a different `handoff_id` throws `UnresolvedLogFacts` whose message contains both ids; matching id parses; null-context reads without comparison; malformed sidecar is unresolved and never falls through to the body. `bun test --isolate ./.claude/hooks/tests/log-facts.test.ts -t "sidecar"`.
  3. stale sidecar on retry: `.claude/hooks/tests/completion-result-notice.test.ts` new case — sidecar + log written, both mtimes backdated before `opened_at`; then the log file alone is re-touched fresh (the agent-notes shape); completion outcome is `NO_LOG` (blocked, never passed). Positive control in the same file: fresh sidecar + fresh log completes. `bun test --isolate ./.claude/hooks/tests/completion-result-notice.test.ts -t "stale"`.
- Red at base: recorded below for each.
- Size: seconds (adapter/hooks cases), the log-facts cases seconds. Rerun trigger: log-facts.ts, batch-lane.ts or skill-completion.ts change.
- Conditions traced: (a) refusal names BOTH ids — assertion matches both strings in the error. (b) the stale check must be the sidecar's mtime, not the log's — the case is constructed so the log mtime is fresh and only the sidecar is old; a log-only check would wrongly pass (violation shape built into the fixture). (c) same-handoff means same id, so the id check cannot catch it — construction uses one handoff id for both attempts, forcing mtime to be the discriminator. (d) the retry verdict must never read as success — assertion on outcome `blocked`/`NO_LOG`, mirroring the existing `expectBlocked` shape.

### Criterion 3 — agent Write/Edit of free text to the body of a log with a valid sidecar allowed by `validate-log-route.ts`; second dispatch over a DONE-sidecar log refused by `pretool-skill.ts` as today

- Observation: exit codes of the real `index.ts` hook spawn (Write/Edit payloads) and the real pretool admission.
- Real boundary: the hook boundary itself — the existing `validate-log-route.test.ts` harness spawns `bun .claude/hooks/index.ts` with real PreToolUse payloads; `pretool-skill.test.ts` drives the real admission.
- State before: any non-frontmatter write blocks `log-facts-unresolved`; a DONE sidecar is invisible to the collision guard. State after: free body writes pass with a valid sidecar, still block without one; DONE sidecar blocks re-dispatch with `log-collision`.
- Product failure it catches: agents physically unable to write session notes on script-gated logs (final-shape D1); silent loss of the duplicate-dispatch guard for every script lane (same D1).
- Tests/commands:
  1. `.claude/hooks/tests/validate-log-route.test.ts`: sidecar-valid free-text Write allowed; same Write with no sidecar still blocked `log-facts-unresolved` (negative control proving the skip is sidecar-driven); Edit appending prose allowed. `bun test --isolate ./.claude/hooks/tests/validate-log-route.test.ts -t "sidecar"`.
  2. `.claude/hooks/tests/pretool-skill.test.ts`: DONE sidecar + free-body log blocks re-dispatch with `[log-collision]`; FAILED sidecar allows; legacy `status: partial` frontmatter log still blocks (fallback parity). `bun test --isolate ./.claude/hooks/tests/pretool-skill.test.ts -t "sidecar"`.
- Red at base: recorded below.
- Size: seconds each. Rerun trigger: the three hook files change.
- Conditions traced: (a) "valid" sidecar means id-matched to the dispatch context — validate-log-route's case seeds the dispatch window exactly like existing cases (the context carries the id; a mismatched sidecar falls through to body parsing, covered by the negative control's construction). (b) the allowance is only for free text — the positive case's content carries no frontmatter at all; what an agent writes with frontmatter facts under a valid sidecar remains blocked, which follows from the skip construction (facts parsing skipped ⇒ no contradiction path) — hmm, see note for review D16(c): with the skip, ANY bytes pass, including ones with fake frontmatter; accepted per D8/D16(c) since the sidecar remains authoritative for every reader. (c) pretool must treat unreadable/mismatched sidecar as not-done — covered by construction: the FAILED-sidecar case and one case with a garbage sidecar assert admission.

### Criterion 4 — agent-authored gate logs (no sidecar) keep today's halt behavior: FAILED or residue frontmatter still refuses repair with `GATE_LOG_HALTED`

- Observation: the existing adapter cases' exit codes and stderr — no new behavior.
- Real boundary: same real CLI spawns as today.
- Proof: existing tests — `gate-repairs-adapter.test.ts` halted-log case (`logs/halted.md` fixture) and the residue/FAILED gate-log repair refusals, plus `log-facts.test.ts` conversion and context cases. No new test.
- Command: `bun test --isolate ./.claude/hooks/tests/gate-repairs-adapter.test.ts` and `bun test --isolate ./.claude/hooks/tests/log-facts.test.ts` (full files) green at implement end.
- State before/after: identical — the criterion pins absence of regression. Product failure it catches: the sidecar skip accidentally swallowing agent-authored halt signals (the repair lane must scan the body whenever no sidecar exists).
- Size: minutes. Rerun trigger: batch-lane.ts or log-facts.ts change.
- Conditions traced: (a) the skip must key on sidecar EXISTENCE+validity, not log shape — the adapter's halted fixture has no sidecar by construction; combined with criterion 1's negative variant (deleted sidecar re-blocks), both directions are pinned.

### Criterion 5 — `verify-network.ts` holds no hand-written log frontmatter and writes only through `writeLogFacts` with `facts.halt` on a halt verdict; every other `writeLogFacts` caller passes its handoff id and facts read back through `readLogFacts`

- Observation: (mechanical) the verify-network source carries no literal frontmatter assembly for the log and no `writeFileSync(logAbs` block; (behavioral) the existing caller suites green with facts now read through `readLogFacts`, and the halt path stamping `halt: VERIFY_<code>` in the sidecar.
- Real boundary: real script runs in the caller suites (fixture repos), real file reads of the emitted log+sidecar.
- Proof, existing-plus-migrated tests:
  1. `verify-network.test.ts` — the existing halt case at `:6474` migrates: sidecar `result: FAILED` + `halt: VERIFY_DILUTOR_SITE_OVERLAP`, body keeps `halt_detail:`; `:5731`/`:8311` parse through `readLogFacts`; plus one static source assertion that `verify-network.ts` contains no `writeFileSync(logAbs` frontmatter assembly. Command: `bun test --isolate ./.claude/skills/write-satellite-content/test/verify-network.test.ts` at implement end (full file; the file is in `test:satellite-content`).
  2. `dev-cf-domain-purchase`: `bun run test:cf-domain-purchase` — `purchase-domains.test.ts:1026`, `domain-ready.test.ts:466,667` migrated to `readLogFacts`.
  3. `dev-cf-pages-deploy`: `bun run test:cf-pages-deploy` — deploy-core/network-deploy suites.
  4. `dev-cf-workers-deploy` + setup: `bun run test:cf-workers-deploy` (and the workers-setup suite it chains or `bun test --isolate ./.claude/skills/dev-cf-workers-setup/test/setup-core.test.ts`).
  5. rendered-review: `bun test --isolate ./.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` — hmm, run-fixtures.ts is a runner, not a bun test file: its package script is `test:audit-satellite-network:fixtures` = `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts`; use `bun run test:audit-satellite-network:unit` for the unit lane and `bun run test:audit-satellite-network:fixtures` for the fixture lane (minutes).
  6. handoff-id passing: the caller suites' fixture handoffs gain `id` where absent; the readback through `readLogFacts` with `contextFromHandoff` (id-matched) proves the stamp roundtrip — failure modes (unstamped sidecar) surface as unresolved reads.
- State before: verify-network writes frontmatter by string join; callers write facts without ids. State after: sidecar-only facts, stamped, single writer.
- Product failure it catches: two writers on one file returning; an unstamped or unverifiable outcome; a halt losing its code for the completion hook's HALT surfacing.
- Red at base: the verify-network static assertion and the migrated halt/result assertions fail (frontmatter present, no sidecar); recorded below for the representative `-t` subset.
- Size: minutes (the satellite-content file is the slowest, tens of minutes in the worst case; the rest minutes). Rerun trigger: any writer script or log-facts.ts changes.
- Conditions traced: (a) "no hand-written frontmatter" — static assertion plus the behavioral absence of any `---` block in emitted logs. (b) halt code value — assertion on the exact `VERIFY_DILUTOR_SITE_OVERLAP` string in the sidecar. (c) every caller passes ITS OWN handoff id — the synthesized per-site handoffs of run-network are the only derivation case; network-deploy.test.ts exercises the site loop and reads the per-site log facts back (existing suite, migrated where it parses facts).

### Criterion 6 — verify.md states the script owns the outcome and the agent's notes go in the log body

- Model-choice-adjacent doc criterion: no test, no script check (the brief itself names "the reviewing seat reads the text"). plan.md records the exact text the implementer writes (D13), placed in the collect/rerun narrative; the reviewing seat reads the file. Nothing stays unproven beyond the wording judgment itself, which is the seat's read by design.

## Proof-command summary (test commit → implement end)

| Criterion | Test file | Command | Red at base |
|---|---|---|---|
| 1 | verify-network.test.ts, completion-result-notice.test.ts | `bun test --isolate ./.claude/skills/write-satellite-content/test/verify-network.test.ts -t "sidecar"`; `bun test --isolate ./.claude/hooks/tests/completion-result-notice.test.ts -t "sidecar"` | yes |
| 2 | gate-repairs-adapter.test.ts, log-facts.test.ts, completion-result-notice.test.ts | `bun test --isolate ./.claude/hooks/tests/gate-repairs-adapter.test.ts -t "sidecar"`; `bun test --isolate ./.claude/hooks/tests/log-facts.test.ts -t "sidecar"`; `bun test --isolate ./.claude/hooks/tests/completion-result-notice.test.ts -t "stale"` | yes |
| 3 | validate-log-route.test.ts, pretool-skill.test.ts | `bun test --isolate ./.claude/hooks/tests/validate-log-route.test.ts -t "sidecar"`; `bun test --isolate ./.claude/hooks/tests/pretool-skill.test.ts -t "sidecar"` | yes |
| 4 | existing | `bun test --isolate ./.claude/hooks/tests/gate-repairs-adapter.test.ts`; `bun test --isolate ./.claude/hooks/tests/log-facts.test.ts` | n/a (regression pin) |
| 5 | existing migrated + static assertion | `bun test --isolate ./.claude/skills/write-satellite-content/test/verify-network.test.ts`; `bun run test:cf-domain-purchase`; `bun run test:cf-pages-deploy`; `bun run test:cf-workers-deploy`; `bun test --isolate ./.claude/skills/dev-cf-workers-setup/test/setup-core.test.ts`; `bun run test:audit-satellite-network:unit`; `bun run test:audit-satellite-network:fixtures` | yes for the migrated assertions |
| 6 | none — reviewing seat reads verify.md | n/a | n/a |

All commands use the repo's configured runner (`bun test` / `bun run` package scripts present at base `8b090776f7`); no new proof machinery — the fixture factories, hook spawns, scratch repos and in-process runners already exist in the named test files.

## Recorded red evidence (planning-time)

Filled in below during test writing, one block per new test: the command, its failing output excerpt, and for each condition case the violation demonstration or the traced reason. Migrated existing assertions are not run red (green-both-ways or implementation-coupled per D15).

## Implementation notes

(dated corrections during implementation land here)

---

## Recorded red evidence (planning-time)

Red proof captured on the unmodified base (worktree `script-outcome-sidecar`, base commit `8b090776f7`) inside red test commit `578ed0d06` (`test: script sidecar outcome red proofs for criteria 1,2,3,4,5,7,8,9`). Command, run against the base implementation inside the same commit:

```
for f in .claude/hooks/tests/log-facts.test.ts .claude/hooks/tests/gate-repairs-adapter.test.ts .claude/hooks/tests/validate-log-route.test.ts .claude/hooks/tests/pretool-skill.test.ts .claude/hooks/tests/completion-result-notice.test.ts .claude/skills/write-satellite-content/test/verify-network.test.ts; do bun test --isolate ./$f -t sidecar; done
```

Consolidated log: `implementation/check-sidecar-red-consolidated-1795645151190-3098164.log`. Richer per-file logs with the full failing excerpts: `check-sidecar-log-facts-red2-1795644902736-3001101.log`, `check-sidecar-adapter-red-1795644927331-3019297.log`, `check-sidecar-logroute-red-1795644941434-3030718.log`, `check-sidecar-pretool-red-1795644952839-3037735.log`, `check-sidecar-completion-red-1795644971288-3042744.log`, `check-sidecar-verifynet-red3-*.log` (same implementation directory).

### Criterion 1 — writeLogFacts writes the sidecar and the log keeps only the free body (U1)

```
error: the log body carries no facts frontmatter
Expected: false
Received: true
  at log-facts.test.ts:610 — writeLogFacts stamps the sidecar with the handoff id and writes the log without facts frontmatter (fail)
```

Violation demonstrated: the writer still prepends the facts block into the log file itself and never writes a sidecar; `TypeError: sidecarPathFor is not a function` in the malformed/missing-id tests demonstrates the sidecar naming contract does not exist at all.

### Criterion 2 — readLogFacts reads the sidecar; id mismatch refuses naming both ids; no-sidecar unchanged (U1)

```
readLogFacts reads the sidecar even when the log body carries contradicting prose (fail)
a matching handoff id parses; a null context reads without comparison (fail)
a halt fact round-trips through the sidecar (fail)
readLogFacts refuses a sidecar whose handoff id differs from the dispatch naming both ids (fail)
  — error: expected UnresolvedLogFacts, got Error: expected UnresolvedLogFacts, read succeeded
a log without a sidecar parses exactly as before (agent logs unchanged) (pass)
```

Violation demonstrated: frontmatter-less logs are unreadable today ("log is in neither the facts format nor the old Coverage-line format"); with no sidecar concept there is nothing to compare ids against, so the read succeeds where the test demands refusal. The no-sidecar parse test passing at base is the positive control: agent-log behavior is already correct and must not change.

### Criterion 3 — completion hook completes a residue/HALT-bodied script log passed (U2)

```
a DONE sidecar completes passed although the body carries residue text and a HALT line (fail)
```

Violation demonstrated: the frontmatter-less body is unparseable at base (`log-facts-unresolved`), so the completion cannot pass; at base the residue scan and HALT detection both read the log file where the forged lines live.

### Criterion 4 — repair lane dispatches on a DONE sidecar despite residue/HALT body (U3, U4)

```
sidecar: a DONE sidecar lets repair dispatch although the log body carries residue text and a HALT line (fail)
sidecar: deleting the sidecar re-blocks the same edit with GATE_LOG_HALTED (pass — control)
```

Violation demonstrated: at base the lane refuses `GATE_LOG_HALTED` because `matchHaltSignal` scans the body where the forged HALT line sits — exactly the #877 block. The deletion control passing at base is the discrimination proof: when the sidecar is absent the same edited log is refused at every implementation, so the positive test can only pass through a sidecar read, not through a dropped guard.

### Criterion 5 — free-text log writes allowed when the sidecar carries the facts (U2)

```
script-outcome-sidecar: free-text Write to the body of a log with a valid sidecar is allowed (fail — blocked at base)
script-outcome-sidecar: Edit appending prose to a log with a valid sidecar is allowed (fail — blocked at base)
script-outcome-sidecar: the same free-text Write without a sidecar is still blocked (pass — control)
script-outcome-sidecar: a handoff-id-mismatched sidecar falls through to body parsing (pass — control)
```

Violation demonstrated: `validate-log-route.ts` parses only the log body at base, so every facts-less write is blocked `[log-facts-unresolved]` regardless of any sidecar.

### Criterion 7 — handoff id mismatch refuses naming both ids; stale sidecar on retry unproven (U1, U2)

```
readLogFacts refuses a sidecar whose handoff id differs from the dispatch naming both ids (fail, above)
sidecar: a handoff-id-mismatched sidecar refuses the read naming both ids (gate-repairs-adapter, fail)
a same-handoff retry whose sidecar predates the dispatch open is stale even though the agent touched the log (fail)
```

Violation demonstrated (staleness): at base `isStaleLog` keys only on the log file mtime, which the retry's agent refreshes, so the completion passes where it must block `NO_LOG` — the unprovable-retake case from D6. The handoff-id sidecar pass-through control in validate-log-route already demonstrates base falls through to body parsing; after implementation it demonstrates the same fall-through with the sidecar present and mismatched.

### Criterion 8 — halted runs stamp result FAILED and facts.halt in the sidecar (U4)

```
a halt verdict stamps facts.halt in the sidecar and the log carries no frontmatter (fail)
```

Violation demonstrated: `verify-network.ts` writes frontmatter into the log by hand and no sidecar exists; there is no `halt:` fact anywhere in the written facts block.

### Criterion 9 — pretool-skill blocks re-dispatch on a DONE sidecar (U2)

```
sidecar: blocks Skill dispatch when a DONE sidecar sits beside the frontmatter-less log (fail — dispatch allowed at base)
sidecar: allows Skill dispatch when the sidecar result is FAILED (pass — control)
sidecar: allows Skill dispatch when the sidecar is malformed (pass — control)
```

Violation demonstrated: the collision guard reads only frontmatter at base, so the DONE sidecar is invisible and the destructive re-dispatch proceeds.

### End-to-end chain (criteria 1,3,4,5,7,8) (U4)

```
sidecar chain: verify writes the sidecar; an agent body edit cannot stop repair dispatch (fail)
sidecar: verify-network.ts holds no hand-written log frontmatter assembly (fail)
```

Violation demonstrated: at base the first chain assertion — the sidecar file exists beside the log — already fails because the script assembles `writeFileSync(logAbs, [...])` frontmatter by hand (verify-network.ts:2931). The full-file regression sweep (`check-sidecar-red-fullfiles` log) shows 41+52+22+54+49 pass with only the new sidecar tests failing: the RED is new-criterion failure, not harness breakage.

Criterion 6 (verify.md sentence) has no executable test by design — the reviewing seat reads the file; the exact sentence is locked in D13.

## Decision-condition tracing

Each condition the decisions can reachably break, and its case or traced reason:

- **The HALT-scan removal must not leave repair unguarded (D7).** Case: the adapter deletion control — deleting the sidecar re-blocks the same edited log with `GATE_LOG_HALTED`. A violation (scan removed, sidecar read absent or unchecked) makes the positive DONE test pass while this control fails. Permanent test, red-verified at base in the opposite direction (passes at base, fails only if the guard is wrongly dropped — the discrimination is proven because the positive test can only pass through the sidecar read).
- **The sidecar, not any relaxed body parsing, carries the outcome (D3/D4).** Case: every positive test writes a facts-less body. Any violation that relaxes body parsing instead of reading the sidecar cannot pass the mismatch tests (`readLogFacts refuses a sidecar whose handoff id differs`, validate-log-route mismatch control), because relaxed body parsing has no id to compare. Permanent tests.
- **A mismatched retry never reads the old attempt's outcome (D4/D5).** Cases: the log-facts mismatch test, the adapter mismatched-handoff test, the completion stale-sidecar test. Permanent tests.
- **writeLogFacts validates before writing (D3).** Traced reason, no case: validation is one `parseFacts` call sequenced before both writes inside the writer; a violation would write malformed sidecars, but every consumer reads through the same validation, so a malformed sidecar is unresolved-and-refused at read time — the malformed-sidecar test exercises exactly that surface. The ordering itself is internal and invisible at any boundary; the only externally visible failure shape (malformed outcome facts) is covered.
- **verify-network writes the log body before the sidecar (D10).** Traced reason, no case: the sequence is synchronous inside one process; a crash between the writes leaves a body without a sidecar, which every reader treats as unproven — the failure direction is refuse, never accept. No consumer-observable condition exists beyond what the chain test reads after completion.
- **validate-log-route must not swallow the mismatch into permissiveness (D8).** Case: the mismatched-sidecar control blocks free writes exactly as no-sidecar does — passing only if the fall-through keeps body parsing authoritative. Permanent test.
- **Completion staleness keys on the sidecar, not the log body (D6).** Case: the stale-sidecar retry test backdates both files then refreshes only the log body; passing requires the sidecar mtime to dominate. The positive control (fresh sidecar passes) shows the check is not simply always-stale. Permanent tests.

No credential variables appear anywhere in the brief or design, so the `akrogon status` missing-env check has nothing to compare; every proof command is offline.

## Implementation notes

- 2026-11-26 (implement, U3): D7's means "replaces `parseLogFacts(gateLog, null)` with `readLogFacts(logField, context)`" could not give D7's stated result — the lane also reads agent-authored gate logs whose frontmatter skill differs from the gate handoff skill (the adapter fixtures: log skill `write-batch` vs handoff `test-verify`), so a context-bound body read throws `UnresolvedLogFacts` on exactly the logs brief criterion 4 freezes as passing. Replaced means: the sidecar half of the read is consumed through `validSidecarFacts(logField, context)` (context-bound, id-mismatch refusing) while the no-sidecar body parse keeps its today-null context. Every stated result holds: sidecar verdicts decide FAILED/residue with the scan skipped, mismatched/malformed sidecars throw out of the lane, agent logs behave byte-identically. Evidence: full `gate-repairs-adapter.test.ts` 56/56 green (`check adapter-full: 0`, implementation/check-adapter-full-1795647981360-1754956.log) including the 5 sidecar tests red-before/green-after.
