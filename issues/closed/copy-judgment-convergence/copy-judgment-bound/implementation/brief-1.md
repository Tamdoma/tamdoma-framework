# Brief U1: verify-network.ts bounded copy cycle

## 1. Goal

`verify-network.ts` gains the bounded copy-judgment cycle per plan decisions D1-D13 and notes N1-N4: cycle state in `00-network/copy-judgment-state.json`, phase-entry gate, recheck routing by verdict `reference`, round bound 2, residual halts, operator decisions file, and accepted-residual `operator_dispositions` emission. The planned tests in `verify-network.test.ts` `describe('copy cycle bound')` must turn green; every other test in that file must keep its outcome.

## 2. Acceptance criteria

AC1 `bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts -t 'copy cycle bound'` — all 17 tests pass.
AC2 `bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts` — whole file passes (every existing consumer keeps its outcome; the file's `makeRepo` already seeds the phase entry).
AC3 Exit codes preserved: 0 emit ok, 1 halt/unmappable, 2 usage. Halt codes are `VERIFY_`-prefixed via existing `haltErr`.

## 3. Read-first

- `.claude/skills/write-satellite-content/scripts/verify-network.ts` — `collectCopyEvidence` (serialized entries, `evidence_sha256`), `loadCopyVerdict`, `routeCopyVerdict`, the `sites.length > 0` copy-gate block in `main`, `atomicWrite`, `haltErr`.
- `.claude/hooks/infrastructure/phase-actor.ts` `parseWorkspaceStateSnapshot`; `.claude/hooks/infrastructure/paths.ts` `specPath`; `.claude/skills/_shared/libraries/repo-paths` `resolveRepoPathField`.
- `.claude/skills/write-satellite-content/test/verify-network.test.ts` — `seedPhaseEntry`, `readCopyState`, `writeDecisions`, `judgedEntries`, `baselineFromEvidence`, `copyRepo`, `firstWave`, `seedResidual` inside `describe('copy cycle bound')`: read them; the state shape they assert is normative.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owns: `.claude/skills/write-satellite-content/scripts/verify-network.ts` only. No prerequisite units; shared test resource: none.

State file `00-network/copy-judgment-state.json`, written only through `atomicWrite`, shape:
```json
{"_schema_version":"1.0.0",
 "entry":{"blueprint":"satellite-network-v2","phase":"content-verify","current_phase_index":7,"phase_entered_at":1000,"network_id":"<id>"},
 "verdict_snapshot":{"bound_evidence_sha256":"...","findings":[...verdict findings verbatim...]}|null,
 "baseline":{"sites":[collected sites array with body_sha256 dropped per page]}|null,
 "rounds":0,
 "awaiting":[{"ref":"f0","finding":{verbatim},"pages":[verdict pages verbatim],"bound_pages":[{"site_id","slug","judged_entry"}],"repaired_once":false,"sent_back":false}],
 "consumed":[{"generation":1,"reference":"f0","choice":"accept","reason":"...","emitted":true}],
 "awaiting_generation":1,
 "discard":{"reason":"...","renamed_to":"copy-judgment-state.json.invalid"}  // only after a discard
}
```
Awaiting refs are `f<index>` positions into `verdict_snapshot.findings` as recorded at the halt that created them (record verbatim `{finding,pages}` at record time).

Entry identity: `{blueprint, phase, current_phase_index, phase_entered_at, blueprint_bindings.network_id}` read with `parseWorkspaceStateSnapshot(readFileSync(specPath('orchestrator','state.md'),'utf8'), path)` — do NOT use `readEffectivePhaseSnapshot` (its repo-root override resets caches mid-main; its resolution is unneeded). Gate (inside `sites.length > 0` branch): snapshot parses; `mode==='blueprint'`; `blueprint==='satellite-network-v2'`; `blueprint_bindings.network_id===networkId`; `phase==='content-verify'`; `current_phase_index`/`phase_entered_at` non-null numbers; else `VERIFY_PHASE_ENTRY: <condition>` halt naming the failing field and its value.

CLI: `[network_id, gate_handoff_path]` gains optional third positional `decisions_json_path` (args.length 2 or 3; else usage 2). Doc: `{decisions:[{reference,choice,reason}]}`, choice in `accept|repair_again|stop|discard_state`; malformed doc/shape → `VERIFY_COPY_DECISION_INVALID`.

Verdict format: `findings[].reference` optional non-negative integer index into `verdict_snapshot.findings` (validate in `loadCopyVerdict`; non-integer/out-of-shape → INVALID). Kept = `reference` present AND resolves AND `pages` is a non-empty subset of the snapshot finding's pages (`site_id`/`slug` pairs). Otherwise new.

Judged entry / changed page: per-page serialized entry minus `body_sha256` `{slug,kind,headings,opening_paragraph,client_mentions,heading_sequence,exempt_sentences}`; compare to `baseline.sites` by `site_id`/`slug`; page absent from baseline = changed. `evidence_sha256` semantics unchanged (body hash still stales the verdict).

Pipeline order inside the `sites.length > 0` branch (replacing the current verdict block):
1. `collectCopyEvidence` + atomicWrite `copy-evidence.json` (unchanged), `repeatFindings`, `headingRepeatFindings` (unchanged).
2. Entry gate.
3. State load: absent file → fresh cycle; present+parse/shape failure → `VERIFY_COPY_STATE_INVALID: ... recovery: operator decision discard state` UNLESS decisions carry `discard_state` (reference `"state"`, reason required): then rename the invalid file to `copy-judgment-state.json.invalid` (append `-1`,`-2`,… on collision; never delete), start a fresh cycle, record `discard:{reason,renamed_to}`; `discard_state` while state parses+validates → `VERIFY_COPY_DECISION_INVALID`. `entry` mismatch vs current → fresh cycle; match → resume.
4. `loadCopyVerdict` + staleness (unchanged codes, append `first judgment` or `recheck` to detail by `verdict_snapshot===null`). Missing verdict → `VERIFY_COPY_VERDICT_MISSING` only when `buckets.size===0` (existing rule).
5. Decision validation+application (needs collected judged entries for void checks): unknown ref → `VERIFY_COPY_DECISION_INVALID` naming it; conflicting re-decision for a consumed ref (same ref, different choice or reason, same generation) → `VERIFY_COPY_DECISION_INVALID`; identical repeat → no-op. `stop` → halt naming the stopped refs (persist nothing else). `accept` (reason required → else DECISION_INVALID): compare each `bound_pages` judged entry to the current collected entry — changed or absent → acceptance VOID: decision not consumed, residual stays awaiting, run halts `VERIFY_COPY_RESIDUAL` naming it (after persisting state); equal (incl. body-only changes outside judged fields) → consume. `repair_again`: requires the awaiting entry's `pages` to name ≥1 affected-site member AND `repaired_once===false` → else `VERIFY_COPY_DECISION_INVALID`; consume + mark `sent_back:true, repaired_once:true`. Consumption recorded in pending `consumed` with current `awaiting_generation`.
6. Routing: first judgment (`verdict_snapshot===null`) routes every named affected member exactly like today (incl. the direction requirement — N1: routed members need non-empty `direction`, already enforced in `routeCopyVerdict`). Recheck: each verdict finding classified kept/new; kept routes its named affected members (subset allowed, unchanged pages still route); new with zero changed named pages → `COPY_VERDICT_INVALID`; new routes only changed affected members; a finding whose routed affected members is empty → residual; consumed-accept refs are skipped; consumed sent_back refs route under normal rules but exempt from the bound once and drop from `awaiting` after routing.
7. Residual/bound: any residual → persist `awaiting` (record verbatim finding+pages+bound_pages, generation++) then `VERIFY_COPY_RESIDUAL` halt naming each ref/pages/passages; `rounds>=2` and ≥1 routable copy finding → same recording then `VERIFY_COPY_BOUND` halt naming each. Residuals take precedence over the bound check.
8. `awaiting` leftovers after a clean (non-halted) verdict → `VERIFY_COPY_RESIDUAL` halt naming them (even under `pass`).
9. Dispositions: consumed accepts with `emitted===false` become findings entries `{unit_id:ref, kind:'cross_site_copy_review', path:'00-network/copy-judgment-state.json', items:['cross_site_copy_review: <finding> accepted: <reason>'], producer:'operator', judgment:<reason>}`; verdict pass/fail computed over NON-disposition findings only.
10. Emit (unchanged `gateRepairsMain`); on success persist `nextState` (`rounds+1` iff ≥1 copy-verdict finding routed this run — floor-only runs don't count; snapshot=verdict findings; baseline=current judged entries; emitted flags set; verdict `pass` still updates snapshot/baseline). On halt paths needing recorded state, persist before throwing.

State validity = parses + object + required keys/types per the shape; a validating file with a different `entry` is a fresh cycle, not invalid.

## 5. Do-not, reasons and exceptions

- Do not add or check `direction` (sibling leaf owns it; `routeCopyVerdict` already enforces on routed members — keep that call intact). Exception: none.
- Do not touch `gate-repairs.ts`, `verify.md`, `advance-phase.ts`, tests, or fixture helpers — owned by other units or locked. A planned test that is wrong or stays red once your code is correct returns a mismatch, never a test edit.
- Do not use `readEffectivePhaseSnapshot` or `withRepoRootOverride` mid-main — they reset repo-root/workspace caches and break `resolveRepoPathField` bindings.
- Do not add fallbacks, retries or context-free defaults: missing/mismatched entry halts, invalid state halts, absent peers' judged entries stay absent (peers are read-only sources, never written).
- Keep `evidence_sha256` verdict binding unchanged; changed-page math uses judged entries only.
- Reasons restated: scope and cache safety above; mismatch is the only exit for a wrong planned test.

## 6. Ordered steps

1. Read the file's copy section (`collectCopyEvidence`..`routeCopyVerdict`, `main` copy block) and the test block's helpers (state shape assertions are normative). ~4 turns.
2. Add state types + `readCycle`/persist helpers, entry gate, decisions parse (AC1). ~6 turns.
3. Extend `loadCopyVerdict` (`reference` validation) and rewrite `routeCopyVerdict` into classify/route/residuals (AC1). ~6 turns.
4. Wire pipeline in `main` incl. dispositions, bound/residual halts, deferred state persistence (AC1). ~6 turns.
5. Run the targeted command; iterate to green; then whole file (AC2). ~6 turns.
Advisory: 1 file, ~28 turns.

## 7. Commands

- `akrogon run-check --name u1-cyclebound -- bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts -t 'copy cycle bound'`
- `akrogon run-check --name u1-verifyall -- bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts`
Run `bun install --frozen-lockfile --backend=copyfile` in the worktree first if `node_modules` is absent.

## 8. Done-when, evidence and report

All `copy cycle bound` tests green and the whole file green; commits contain only `verify-network.ts` changes; cite `check <label>: <exit> <path>` lines.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
