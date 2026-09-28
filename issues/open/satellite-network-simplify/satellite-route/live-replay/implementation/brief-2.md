# Brief-2: run script (v2 route driver)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/live-replay`. Brief path: `/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-network-simplify/satellite-route/live-replay/implementation/brief-2.md`.

## 1. Goal

Implement plan D3/D4/D5/D6/D9 (C1-C4, C9): `.claude/workflow/scripts/run-satellite-live-replay.ts`, which drives the v2 route from `foundation-init` to a pending `network-human-gate`, plants one fault, runs one repair round, invokes E2E, and writes the `TraceReceipt<SatelliteReplayExtension>`.

## 2. Numbered acceptance criteria

- AC1: `--help` exits 0; the module imports cleanly (`bun -e "await import('./.claude/workflow/scripts/run-satellite-live-replay.ts')"` with `--help`-style argv guard so import has no side effects).
- AC2: `--print-plan` (no sessions, no network) prints the 12 routed phases in manifest order, each session phase's model/effort read live from the consumer `SKILL.md` frontmatter, the fault target (page id + sentence), and the evidence dir; exits 0 on a scratch consumer. Red first (flag missing), then green.
- AC3: every `claude -p` goes through `launchSkillSession` (grep: no `Bun.spawn`/`execFileSync` argv containing `claude` except via session-trace); `consumer.env` is applied onto `process.env` before any launch; `parallelizable` phases fan out one `launchSkillSession` per slot concurrently.
- AC4: phase events recorded per design (`PhaseEvent`, `SatelliteReplayExtension` verbatim); run halts before `per-site-domain-purchase` with `network-human-gate` pending and no approval call; E2E invoked as `npm run test:e2e:satellite-live-replay` in the consumer with the section-4 env contract; receipt written to `<evidence>/receipt.json` with `label: 'live'`.
- AC5: fault path coded per D5: plant after `content-finalize`, record `{page_id, before_sha256, after_sha256}`, expect failed gate naming only that page, one one-page repair batch, finalize rerun, accepted gate `repairs: []`; gate accepting the faulted page fails the run (non-zero, no `live` receipt). Evidence: code-path walk pasted in the report (no live run in this brief).
- AC6: section-7 command passes.

## 3. Read-first list

- `ponytail.md` in this skill folder (`/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`).
- `.claude/workflow/scripts/run-batch-lane-trace.ts` (full: the shape to extend — prep, batches, finalize, gate, mutation, repair, rerun, receipt).
- `.claude/workflow/scripts/lib/session-trace.ts` (`launchSkillSession`, `TraceReceipt`, `GateRecord`) and brief-1's landed `.claude/workflow/scripts/lib/satellite-replay-consumer.ts`.
- `.claude/workspaces/seo/blueprints/satellite-network-v2.md` (phase list + close branches) and `.claude/workflow/scripts/advance-phase.ts` (`--from`, `--manifest`, `--gate-handoff`).
- Each phase subroutine's `inputs:` + existing tests for exact argv (verify, never assume).
- Open the reference index only for a gap in this list.

## 4. Change list and needed interfaces

One file: `.claude/workflow/scripts/run-satellite-live-replay.ts` (new).

Binding phase order (v2 prefix, 12 entries): `foundation-init`, `network-research`, `network-plan`, `content-prep`, `content-writing` (parallelizable), `content-finalize`, `content-verify` (repairs_with `write-satellite-batch`), `network-build`, `review-prep`, `network-rendered-review` (parallelizable), `network-review-verify` (repairs_with `test-rendered-satellite-batch`), `network-human-gate` (pending; stop).

Starting entry map (verify each argv against the live subroutine/test, keep the verified table in the report): init `arch-plan-satellite-network/scripts/init.ts`; plan `arch-plan-satellite-network/scripts/network-plan.ts`; prep `write-satellite-content/scripts/prepare-briefs.ts`; finalize `write-satellite-content/scripts/finalize-network.ts`; verify `write-satellite-content/scripts/verify-network.ts <network_id> <gate_handoff_path>`; build `dev-render-satellite/scripts/run-sites.ts` (verify name); review-prep `test-audit-satellite-network/scripts/prepare-rendered-review.ts` (verify name); review-verify `test-audit-satellite-network/scripts/verify-rendered-review.ts` (verify name); batch create/repair `_shared/scripts/batch-lane.ts` (`create`/`repair` subcommands); judgment sessions via `launchSkillSession` with prompts invoking the Skill tool on the phase handoff. Handoff shapes come from each skill's subroutine `inputs:` manifests and existing test fixtures.

Binding receipt shape (verbatim):

```ts
interface PhaseEvent { phase: string; event: 'dispatched' | 'completed' | 'failed'; at: string; tool_use_id: string }
interface SatelliteReplayExtension {
  phase_events: PhaseEvent[];
  fault: { page_id: string; before_sha256: string; after_sha256: string };
  tracked_bytes: { path: 'package.json' | 'bun.lock'; sha256: string }[];
}
```

Binding E2E env contract (writer side): set `SATELLITE_REPLAY_EVIDENCE_DIR` (abs evidence dir) and `SATELLITE_REPLAY_SITES_JSON` (abs path to JSON `{sites: [{site_id, dist_dir, depth2_path}], status_html}`) when invoking the consumer E2E script; `--output` traces land under `$SATELLITE_REPLAY_EVIDENCE_DIR/e2e`.

Fault mechanism: the `meta-jargon` rule (`test-content-quality/scripts/meta-jargon-core.ts` + `_shared/constants/meta-jargon-prohibitions.json`); read the live prohibited terms and reuse the batch-lane precedent sentence shape (`run-batch-lane-trace.ts` `MUTATION_LINE`) unless the live terms reject it. Pins: read model/effort at runtime from the consumer `SKILL.md` frontmatter (N2), never hardcoded. Log paths need a `YYYY-MM-DD-` filename prefix (spec-path lane rule).

## 5. Do-not, reasons and exceptions

- Do not run the live replay or any `claude -p` session (N1: B runs it once after commit). `--print-plan` is the runnable check. No exception.
- Do not shell `claude` directly (C1 requires the shared launcher; direct spawns bypass capture). Exception: none.
- Do not change brief-1's signatures or the section-4 binding shapes (checker and spec consume them). Exception: return a mismatch with evidence; only a revised brief from B authorizes a change.
- Do not write outside the evidence dir + consumer (fixture recorded outputs must stay untouched). Exception: none.
- Do not invent phase argv (wrong argv fails the expensive live run). Verify each against live subroutine/test; if an entry point from section 4 does not exist, use the live one and record the correction in the report (a verified correction, not a mismatch).
- Restated: shared launcher only; binding shapes stay verbatim; every argv verified live; nothing outside evidence/consumer. Only a revised brief from B authorizes a scope or interface change.

## 6. Ordered steps

1. Read `run-batch-lane-trace.ts` end to end; verify every section-4 entry point and record the verified table. (AC5 support)
2. `--help` + import guard + `--print-plan` skeleton; run red (AC1, AC2 red).
3. Implement consumer setup (brief-1 lib), env application, phase loop with events, fault/repair path, E2E invoke, receipt write. (AC3, AC4, AC5)
4. `--print-plan` green on a scratch consumer: paste output showing 12 phases, live pins, fault target, evidence dir. (AC2 green)
5. Grep evidence: no direct `claude` spawn; `launchSkillSession` the only launcher; `process.env` application before first launch. (AC3)
6. Section-7 command; paste results.

Advisory size: 1 file, under 30 turns. Work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

Run from the worktree:

```bash
AKROGON_BASE=d72d70c2fe50b9c3add18a46d9d0731a4b35a96f
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Plus the targeted `--help`/`--print-plan`/`bun -e` invocations from section 6 for red/green evidence. B runs the full suite separately.

## 8. Done-when, evidence and report

Done when AC1-AC6 hold with pasted red then green `--print-plan` output, the verified phase-entry table, the AC5 code-path walk, grep evidence, and a passing section-7 run. No end-to-end artifact is owed by this brief. Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
