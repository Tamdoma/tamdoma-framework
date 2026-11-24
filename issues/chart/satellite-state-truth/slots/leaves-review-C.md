# Slot C leaf review — `satellite-state-truth`

Date: `2026-11-23` | HEAD: `cd021adb3d`

Disagreements only, across the five draft leaves:

1. **`build-input-truth` (`finalize-no-clock`, `build-record-no-clock`, `one-build-freshness-rule`) — wrong `sources` in `state.yaml`.**
   - *Evidence:* All three `state.yaml` files list both `Tamdoma/tamdoma-framework#860` and `#861`. Yet `INTAKE.md` and each leaf's own `brief.md` `## Why` assign `#860` strictly to the clock-churn leaves (`finalize-no-clock`, `build-record-no-clock`) and `#861` strictly to `one-build-freshness-rule`.
   - *Consequence:* `#860` stays blocked from closing until `one-build-freshness-rule` lands, and `#861` is attributed to the clock leaves. Set `sources` to `#860` on the two clock leaves and `#861` on `one-build-freshness-rule`.

2. **`one-build-freshness-rule` — incomplete `validateNetworkReadiness` contract and missing `Open for the plan:` for `failNetworkComparison`.**
   - *Evidence:* `design.md` says a `blocked` readiness doc needs run id and completion time to pass `validateNetworkReadiness`; `audit-core.ts:1622-1629` (`validateNetworkReadiness`) also requires `_schema_version: '2.0.0'`. Additionally, `failNetworkComparison` (`audit-core.ts:926-933`) catches *every* `AuditHalt` from `runNetworkComparisonStrict` (`run-fixtures.ts:2991-3198`: `no-held-payloads`, `assignment-stale`, `halted-site`, `MISSING_INPUTS`, `frozen-ledger`), where `networkDir` may not exist yet.
   - *Consequence:* Omitting `_schema_version: '2.0.0'` fails `validateNetworkReadiness`; writing readiness without ensuring `networkDir` exists (or checking whether any existing `AuditHalt` fixture asserts no readiness file) can break those cases. Add `_schema_version: '2.0.0'` and this check to `Open for the plan:`.

3. **`unit-complete-by-own-content` — `verify-network.ts` finding-code contract omitted from `design.md`.**
   - *Evidence:* `brief.md` and `design.md` replace `verify-network.ts`'s inline evidence checks with the shared validator. At HEAD, `verify-network.ts:661-678` emits three distinct finding codes asserted by `verify-network.test.ts:999,1864,1899,8730` and `readable-outbound-links-e2e.test.ts:675`: `generation_missing`, `body_hash_mismatch` (combining `evidence` and `manifest` in `'evidence,manifest body_sha256 stale: body=' + fresh`), and `anchor_judgment_body_mismatch`.
   - *Consequence:* A boolean or single-code shared validator breaks those tests when wired into `verify-network.ts`. Note in `design.md` (or `Open for the plan:`) that the shared validator returns structured per-check defects so `verify-network.ts` preserves all three codes while `unit-outcomes.ts` and `finalize-network.ts` test overall validity.

4. **`unit-complete-by-own-content` — `finalize-network.ts:410-414` flat scan and throwing parse missing from `Open for the plan:`.**
   - *Evidence:* `brief.md` and `design.md` note slugs can carry a path (`tucson-s1-areas/downtown`) and wire `finalize-network.ts` `EVIDENCE_UNSTAMPED` to the shared validator. At HEAD, `finalize-network.ts:410-414` uses a non-recursive `readdirSync(evidenceDir)`, takes `slug` from the flat filename, calls `readJsonFile` directly (throwing on malformed JSON instead of routing to `EVIDENCE_UNSTAMPED`), and never passes `pages/<slug>.md`.
   - *Consequence:* Nested-slug evidence files are silently skipped and malformed placeholder JSON crashes before `EVIDENCE_UNSTAMPED`. Add recursive evidence/keep-set iteration and non-throwing parse handling to `Open for the plan:`.

5. **`worker-file-read-scope` — leading `~/` path bypass missing from `design.md` / `Open for the plan:`.**
   - *Evidence:* Neither `pretool-read.ts` nor `validate-fork-scratch.ts:32-44` (`resolveTarget`) expands leading `~/` (`os.homedir()`). `path.resolve(repoRoot, '~/.claude/projects/...')` resolves to `<repoRoot>/~/.claude/...`, whose nearest existing ancestor is `repoRoot` (inside the allowed root). `brief.md`'s Glob `pattern` rule checks only absolute and `..` segments, not leading `~/`.
   - *Consequence:* If Claude Code expands `~/` in `Read`, `Grep`, or `Glob`, `~/Work/<sibling>/...` or `~/.claude/projects/...` bypasses the guard. Expand leading `~/` before resolving and refuse `~`-leading Glob patterns.

6. **`worker-file-read-scope` — unconditional `path.dirname(scratchpad_dir)` widens past scratch when not nested under `.../scratchpad`.**
   - *Evidence:* Real Claude Code sets `scratchpad_dir` to `/tmp/claude-1000/.../<session_id>/scratchpad` (`window-caller-identity/worker-edit.json:5`), but harnesses/tests pass other basenames (e.g. `fork-scratch.test.ts:28,53`: `path.join(TEMP_ROOT, 'scratch')`).
   - *Consequence:* Blindly allowing `path.dirname(scratchpad_dir)` opens `/tmp` or a parent folder holding sibling fixtures when `basename(scratchpad_dir) !== 'scratchpad'`. Add to `Open for the plan:` to widen to `path.dirname(scratchpad_dir)` only when its basename is `scratchpad` (else allow `scratchpad_dir` itself).
