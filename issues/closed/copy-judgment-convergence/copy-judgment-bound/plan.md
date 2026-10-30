# Plan: copy-judgment-bound

One content-verify phase entry is a bounded copy cycle: first judged verdict is a full judgment, later judged passes are rechecks resolving findings by `reference` into the stored verdict snapshot, copy repair rounds count to bound 2, and residuals resolve through an operator decisions file. State lives in `00-network/copy-judgment-state.json`, written only by `verify-network.ts` through `atomicWrite`.

## Decisions

- D1 Cycle identity = snapshot fields only: `{blueprint, phase, current_phase_index, phase_entered_at, blueprint_bindings.network_id}` from `parseWorkspaceStateSnapshot(specPath('orchestrator','state.md'))` in `hooks/infrastructure/phase-actor.ts`. `readEffectivePhaseSnapshot` is deliberately not used: its resolution result is not needed for identity and its `withRepoRootOverride` path resets the repo-root cache mid-main. Answers design open: which snapshot fields form the identity.
- D2 Entry gate conditions (all required, else `VERIFY_PHASE_ENTRY` halt naming the condition, before the copy gate): snapshot parses; `mode === 'blueprint'`; `blueprint === 'satellite-network-v2'`; `blueprint_bindings.network_id === <network_id arg>`; `phase === 'content-verify'`; `current_phase_index` and `phase_entered_at` non-null numbers.
- D3 State file `00-network/copy-judgment-state.json` shape: `{_schema_version: '1.0.0', entry, verdict_snapshot: {bound_evidence_sha256, findings} | null, baseline: {sites: [collected sites minus body_sha256]} | null, rounds: number, awaiting: [{ref, finding, pages, bound_pages: {site_id,slug,judged_entry}[] , repaired_once, sent_back}], consumed: [{generation, reference, choice, reason, emitted}], awaiting_generation: number, discard?: {reason, renamed_to}}`. Validated by shape check; a parse or shape failure halts `VERIFY_COPY_STATE_INVALID` naming `discard state` as the recovery. Absent file = fresh cycle; mismatched `entry` = fresh cycle re-initialized; matching entry = resume. Answers design open: state shape.
- D4 Verdict field: `findings[].reference`, a non-negative integer index into `verdict_snapshot.findings`. Kept = reference resolves AND `pages` is a non-empty subset of the snapshot finding's pages. Anything else is new. Answers design open: field name; first vs recheck is decided by `verdict_snapshot !== null`, not by a verdict field; the MISSING/STALE exit detail appends `first judgment` or `recheck` so the session knows the mode.
- D5 CLI: `verify-network.ts <network_id> <gate_handoff_path> [decisions_json_path]`. Decisions doc: `{decisions: [{reference, choice, reason}]}`, choice in `accept | repair_again | stop | discard_state`. `discard_state` uses reference `"state"` plus reason, honored only while state fails parse/validate; on valid state it halts. Answers design open: decision CLI form. `verify.md` documents the form; the subroutine inputs block gains no key (decisions are a rerun-time argument, not a phase input).
- D6 Round accounting: `rounds` counts routed copy repair waves, charged at successful emit (`rounds` +1 when the run routed ≥1 copy finding). The run that would route while `rounds >= 2` halts `VERIFY_COPY_BOUND` with no `repairs.json`, records every live finding as `awaiting` (refs `f<index>` = snapshot positions), and persists state before halting. A residual = a live finding routing to zero affected pages; any residual halts `VERIFY_COPY_RESIDUAL` the same way.
- D7 Decision application (verdict processed first): `stop` refs halt naming the stopped refs; every other decision-rule violation (unknown ref, discard while valid, second repair_again, repair_again on a zero-routing residual, conflicting re-decision) halts `VERIFY_COPY_DECISION_INVALID` naming the condition and ref; `accept` (requires reason) compares each stored `bound_pages` judged entry against the current collected judged entry — any change or absence voids (decision NOT consumed, residual stays awaiting, run halts `VERIFY_COPY_RESIDUAL` naming it); `repair_again` requires a stored `pages` entry with ≥1 affected member and `repaired_once === false` (else halt) and marks the awaiting entry `sent_back: true, repaired_once: true`. Consumed decisions are recorded and identical re-submissions are no-ops; a different choice/reason for a consumed ref halts. A run halting leaves unprocessed decisions unconsumed; consumed accepts carry `emitted` and are emitted once.
- D8 A sent-back finding routes under normal rules (subset-of-named affected) but the wave is exempt from the bound once; a consumed `sent_back` ref is skipped by later routing and `awaiting` drops it after the wave routes.
- D9 Disposition emission: accepted findings emit as finding entries `{unit_id: ref, kind: 'cross_site_copy_review', path: '00-network/copy-judgment-state.json', items: [...], producer: 'operator', judgment: reason}` in the findings doc; `gate-repairs.ts` mapFindings extends its disposition predicate to `(route === 'content-verify' && kind === 'cross_site_copy_review') || (route === 'development-render-verify' && kind === 'rendered_review')` and `ROUTE_KINDS['content-verify']` gains `'cross_site_copy_review'`. `verify-network` computes verdict pass/fail over non-disposition findings only (dispositions never turn a pass envelope into fail).
- D10 Changed-page rule: judged entry = serialized page entry `{slug, kind, headings, opening_paragraph, client_mentions, heading_sequence, exempt_sentences}` (no `body_sha256`), compared against `baseline.sites` per `site_id/slug`; absent page = changed; `body_sha256` stays in `copy-evidence.json`/`evidence_sha256` unchanged.
- D11 Invalid-state recovery: on valid `discard_state` decision, rename the invalid file to `copy-judgment-state.json.invalid` (suffix `-<n>` on collision, never delete), initialize a fresh cycle in the current entry, record `{reason, renamed_to}` in state.
- D12 Unanswered awaiting residuals: a run whose `awaiting` still has entries after decisions halt `VERIFY_COPY_RESIDUAL` naming them — even under a fresh `pass` verdict. A new findings verdict replaces the snapshot and re-records residuals.
- D13 Pipeline order inside the copy gate (`sites.length > 0` branch only; a no-sites run keeps current behavior): collect+write evidence → floor findings → entry gate → state load+discard handling → verdict load (MISSING/STALE/INVALID as today, mode-named) → decision validation+application → first-judgment routing or recheck classification → residual/bound checks → dispositions into findings doc → emit → persist state on success.

## Read-first

- `.claude/skills/write-satellite-content/scripts/verify-network.ts` — `collectCopyEvidence` (serialized page entries, `evidence_sha256`), `loadCopyVerdict`, `routeCopyVerdict`, `main` copy-gate block, `atomicWrite`.
- `.claude/skills/write-satellite-content/subroutines/phases/verify.md` — Collect/Judge/Verdict/Rerun contract.
- `.claude/skills/_shared/scripts/gate-repairs.ts` — `mapFindings` disposition predicate, `ROUTE_KINDS`.
- `.claude/skills/_shared/scripts/repairs-envelope.ts` — envelope `operator_dispositions` shape (`unit_id`, `judgment`).
- `.claude/skills/_shared/scripts/batch-lane.ts` — disposition printing and exclusion from batches.
- `.claude/workflow/scripts/advance-phase.ts` `checkGateRule` — relied on unchanged (no `repairs.json` refuses; `repairs:[]` closes).
- `.claude/hooks/infrastructure/phase-actor.ts` `parseWorkspaceStateSnapshot` + `.claude/hooks/infrastructure/paths.ts` `specPath`/`activeWorkspace`/`resetWorkspaceCache`.
- `.claude/skills/write-satellite-content/test/verify-network.test.ts` — `makeRepo`, `writeVerdict`, `runVerify/runVerifyOnce`, `twoSiteArticles`.
- `.claude/workspaces/seo/satellite-network/test/v2-close-order.test.ts` — `seedGateRecord`, `runCloseOrder`.
- `.claude/hooks/tests/harness/state-fixtures.ts` — seeded frontmatter shape reference.
- `learnings/LESSONS.md` — no lesson changes this plan's shape; run isolation uses `--isolate` already.

## Interfaces

- `CopyCycleState` (new): parse/validate `copy-judgment-state.json`; `readCycle(entry, decisions)` → `{cycle, fresh} | halt`.
- `judgedEntry(page)` → serialized entry minus `body_sha256`; `changedPages(baseline, collected)` → Set<site_id/slug>.
- `loadCopyVerdict` extends: optional `reference` integer validated.
- `routeCopyVerdict` replaces routing: returns `{routed: [{finding, members}], residuals: [...]}` under recheck rules; first-judgment path routes all named affected members.
- `applyDecisions(state, decisions, collectedEntries)` → consumed marks / voids / sent-back / halts.
- verify.md: Collect + Rerun gain the decisions argument; Judge gains recheck reference rules; Verdict gains `reference`.

## Implementation checklist

### Wave 1 (this pass, before product code)
- `verify-network.test.ts`: new `describe('copy cycle bound')` cases + `seedPhaseEntry(repo, enteredAt?)` helper writing `.spec/orchestrator/state.md` (`workspace: seo`) and `.spec/workspaces/seo/orchestrator/state.md` (mode blueprint, blueprint satellite-network-v2, phase content-verify, current_phase_index 7, phase_entered_at, bindings network_id) + `resetWorkspaceCache()`; the existing `copy verdict routing` test drops the inert `peer-only pair` finding (it is a residual under the new rule).
- `v2-close-order.test.ts`: `describe('content-verify operator dispositions')` — close refused without `repairs.json`; closes on `repairs: []` + `operator_dispositions`; refused on `repairs:[]` + floor repair entry.

### Wave 2
- U1 `.claude/skills/write-satellite-content/scripts/verify-network.ts` — cycle state read/validate/persist, entry gate, decisions, recheck classification, residual/bound halts, disposition entries, verdict-mode naming. Owns the file.
- U2 `.claude/skills/_shared/scripts/gate-repairs.ts` — `ROUTE_KINDS` + disposition predicate. Disjoint.
- U3 `.claude/skills/write-satellite-content/subroutines/phases/verify.md` — recheck rules, decision step, operator choices, bound/residual exits. Disjoint.

### Wave 3
- U4 Fixture seeds for every remaining `verify-network` invoker: `expected-work.test.ts`, `content-batch-negative.test.ts`, `readable-outbound-links-e2e.test.ts` (each `runOpts`/repo helper seeds phase entry), `workspaces/seo/satellite-network/test/rework-content-review.test.ts` (`placeControl` seeds ws content-verify state). Depends on U1 only to confirm the seeded fields match the gate; seed format fixed by D1 so it could run in Wave 2, kept separate to stay under the 3-unit wave cap. No shared test resource.

Docs affected: `verify.md` only (U3). No agent doc affected.

## Criterion observations

### C1 — cycle bound to phase entry

- Observation: `copy-judgment-state.json` `rounds`/`entry` after two routing runs under different `gate-1`/`gate-2` handoffs (bound reached) and after `writePhaseEntry(repo, newEnteredAt)` (fresh cycle, rounds 0, snapshot null). Boundary: the state file itself before/after. Command: `akrogon run-check --name <label> -- bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts -t <name>`. Size: seconds. Rerun trigger: any change to verify-network routing or state.
- Conditions checked: (a) count survives new handoff id / rerun / changed evidence hash — new behavior, red by absence (no state file is written today; assert `copy-judgment-state.json` exists post-run → fails). (b) new entry → fresh cycle — red by absence. (c) missing or mismatched entry halts — red by absence (fixtures carry no state.md today → runs pass today; the seeded-mismatch case cannot halt today). (d) invalid state halts naming `discard state`; discard honored while invalid; refused while valid — red by absence (usage exit 2 today on decisions arg). No temporary edits needed: the violations exist at base.

### C2 — recheck routing

- Observations at `repairs.json` `unit_id` sets + stderr codes; boundary: verdict file (hand-written) → routed envelope.
- (a) kept-by-reference subset routes to the named subset's affected pages incl. unchanged — red by absence (today a `reference` field is ignored → routes to all named pages; assert subset-only units + state file exists → fails).
- (b) new finding naming only unchanged pages → `VERIFY_COPY_VERDICT_INVALID` — red by absence (today it routes).
- (c) new finding on a changed page routes only changed affected pages — red by absence.
- (d) body-only change outside judged fields does not count as changed (kept finding still routes after rebind; a new finding on that page is INVALID) — red by absence.
- (e) page absent from baseline counts as changed — red by absence (needs state).
- Cases run in the same invocation that reads the verdict (process boundary: verify-network main).

### C3 — bound and residual halt

- (a) third wave: run with `rounds === 2` and a live finding halts `VERIFY_COPY_BOUND`, writes no `repairs.json` in the gate run dir, records awaiting refs, and `advance-phase` refuses (asserted via missing file matching checkGateRule's refusal condition) — red by absence.
- (b) residual routes-to-no-page: kept finding whose named subset is peers-only, or new finding on changed peer only → halt `VERIFY_COPY_RESIDUAL`, no `repairs.json`, each residual named with ref/pages/passages in stderr — red by absence.
- (c) `repairs.json` absent ⇒ advance refuses: existing `v2-close-order` `gateRefused` pattern already proves the mechanism; new test asserts the halted-run shape (no file) directly. Red by absence.

### C4 — accept path

- (a) rerun with `--decisions` accepts every residual → envelope `operator_dispositions` carries `{unit_id: ref, judgment: reason}`, `repairs: []`, exit 0 — red by absence (decisions arg exits 2; dispositions never emitted).
- (b) advance closes on that envelope — v2-close-order seed case, red by absence.
- (c) floor item on an accepted page still routes; close refused — verify-network case (floor `cross_site_sentence_repeat` on the accepted page stays in `repairs`) + v2-close-order seed case. Red by absence for the disposition coexistence.

### C5 — decision semantics

- (a) accept void on judged-entry change (page heading changed → halt naming the residual, no `repairs.json`, decision unconsumed) — red by absence.
- (b) accept kept on body-only change (disposition emitted) — red by absence.
- (c) decision naming a ref outside `awaiting` halts — red by absence.
- (d) exact-repeat decision is a no-op (second identical decisions run succeeds identically); different choice/reason for a consumed ref halts — red by absence.
- (e) `repair_again` allows exactly one further bounded attempt (routes once; a second `repair_again` halts); `repair_again` on a zero-routing residual halts — red by absence.
- (f) `stop` halts with no `repairs.json` — red by absence.

### Proof commands (existing suites, direct)

- `bun run test:satellite-content` — whole suite; every existing consumer keeps its outcome via seeded state.
- `bun test --isolate ./.claude/workspaces/seo/satellite-network/test/v2-close-order.test.ts` — close cases.
- Per-test during synthesis: `akrogon run-check --name <label> -- bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts -t '<test name>'`.

Recorded at synthesis: `check plan-red-cyclebound: 1` — 16 of 17 `copy cycle bound` tests red at base, each failing on the absent behavior (`cycle state written` null, `VERIFY_PHASE_ENTRY`/`VERIFY_COPY_STATE_INVALID`/`VERIFY_COPY_BOUND`/`VERIFY_COPY_RESIDUAL`/`VERIFY_COPY_DECISION_INVALID` absent from stderr, dispositions absent); `check plan-red-cyclebound3: 1` — the absent-from-baseline case anchored red on `cycle state exists`; `check plan-red-v2close: 0` — the two v2-close-order disposition cases are green at base because they seed envelopes and prove existing `checkGateRule`/`parseRepairsEnvelope` machinery the design relies on unchanged (documented, not red by absence of new code). No temporary-edit deliberate breaks needed: every new-behavior condition's violation exists at base, shown by the runs above.

Open limitation recorded for review: whether a real judging session writes valid `reference` fields is unproven — verdicts are hand-written fixtures; no live judge call (standing-design interpretation).

## Implementation notes (2026-10-30)

- N1 Sibling leaf `copy-repair-directions` landed on base (`ce988010eb`): every member routed a copy repair requires a non-empty `direction`, carried verbatim into the routed item detail. This leaf adds and checks no directions (locked exclusion) but relies on that base enforcement: recheck verdicts carry `direction` on members they route, stored `verdict_snapshot` findings are verbatim, and residual/disposition members need none (not routed). Test fixture pages carry a generated direction via the `COLLIDING` helper.
- N2 Bound-halt naming: `VERIFY_COPY_BOUND` for the third routed wave; `VERIFY_COPY_RESIDUAL` for routes-to-no-page, unanswered awaiting and voided accepts; `VERIFY_COPY_DECISION_INVALID` for every other decision-rule violation (unknown ref, discard while valid, second repair_again, repair_again on a zero-routing residual, conflicting re-decision); `VERIFY_COPY_STATE_INVALID` for unparseable/shape-failing state naming `discard state`; `VERIFY_PHASE_ENTRY` for missing/mismatched phase entries.
- N3 `rounds` increments only when the run routed ≥1 copy-verdict finding (floor-only runs do not count), charged at successful emit into `nextState` and persisted after `gateRepairsMain` succeeds; a failed or exited run persists nothing.
- N4 A `stop` halt and every residual halt persist `awaiting`/state before throwing; unconsumed decisions stay unconsumed so resubmission retries identically.
