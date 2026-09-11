# Territory map — slot B: skill-lane-rebuild

## Current state (verified against the tree)

The framework is mid-migration, not greenfield. The seed's A-steps are partially landed:

- **Done already:** `context: fork` on 61 of 69 skills (8 admin skills lack it); `disable-model-invocation` removed from every SKILL.md (seed F5/A13 applied); `pretool-skill.ts:55-58` opens the declared-output window on the Skill lane (nuisance 13 fix); `pending-log-read.ts:16-22` skips parallelizable-phase dispatches (nuisance 14); `posttool-core.ts:368-377` never auto-advances a parallelizable phase (nuisance 15); `write-content` carries `parallel_max: 2` and `units_per_agent_per_round: 8` (SKILL.md:187,195); `sync-manifest.sh` exists under `write-content/scripts/`; `deliverable_dir` satisfies file candidates inside it (validate-handoff-schema.ts:343, the A63 fix).
- **Still Agent-lane:** `skill-invocation-non-canonical` blocks every Skill call at priority 19 (engine.ts:33, rule file blocks unconditionally); `spawn-gate` is `tools: ['Agent']` only (spawn-gate.ts:360); `library-injection` is `tools: ['Agent']` only (library-injection.ts:323) and still publishes `.libraries.md` sidecars; `pretool-agent.ts` enforces `subagent_type: general-purpose` and resume-dispatch; `subagentstart-libraries.ts` exists; `parallel_phase_tracker` lives in hook-state-tracking.ts:179-216; invoke-contract.md:14 still cites upstream #17283 (closed 2026-01-10) as the reason fork cannot be used.
- **Not started:** no `inject-context.ts` under `_shared/scripts/`; zero `!` injection lines in any SKILL.md; no `*-batch` skills; no `make-batch-handoffs.sh` except none (write-content has only `sync-manifest.sh`); `batch/*` subroutines still present; `parallel_max: 5` still on arch-create-wireframe:134, design-create-components:80, design-create-compositions:24, design-create-mockup:150, dev-build-astro:314, test-audit-technical-seo:269.
- **Drift inside the seed itself:** A3 says delete `context_loading`; A15 withdraws that (injector reads it). 21 skills carry `context_loading` today. F13's fixes are not in the framework: `render-ready-prohibitions.json` has `privacy` but no `terms` (line 14-15), and `paragraph-splitter.ts` emits `kind: 'table'` but no `blockquote` kind (line 79).

## Material forks

Reuse of seed D-numbers where they match; DB codes are new.

- **D1 (seed)** — `lane: script` vs `lane: fork` per skill. Live surface: `test-content-quality`, `test-verify` subroutines with runnable scripts. The `lane` frontmatter field does not exist yet; this is a schema addition plus a per-skill audit.
- **D2 (seed)** — one `repair` object `{kind, items}` on batch unit records vs per-skill repair fields. Live surface: `write-content/subroutines/targeted/` exists; `make-repair-handoffs.sh` does not.
- **D3 (seed)** — strict phase/skill binding plus `repairs_with`, or drop the binding. Live surface: validate-handoff-schema.ts:240-259 mirror rules.
- **D4 (seed)** — one shared injector reading `context_loading` as data. This is the core mechanism of the whole epic; the reference implementation is in the consumer repo, not here.
- **D6 (seed)** — orchestrator reporting while a 2-concurrency fork queue drains.
- **D7 (seed)** — which handoff envelope fields the orchestrator authors vs the phase record supplies. Tied to D11.
- **D8 (seed)** — empty `subroutines` means "skill default route, injected" vs "agent decides." F19's operator rule already answered this ("the blueprint phase decides"), so the open residue is whether `phase-route-undeclared` gets ported — it does not exist in the framework validator today.
- **D9 (seed)** — durable per-run trace (model, effort, subroutines read). Analytics collector reads `/tmp` task output; fork transcripts live under `~/.claude/projects/`.
- **D10 (seed)** — whether `outputs.deliverable_*` survives when subroutines declare `outputs_written`.
- **D11 (seed)** — drop `handoff.subroutines` entirely; hook and injector read the route from the phase record. This is the end-state form of D7/D8.
- **D12 (seed)** — coverage paragraph unit (paragraph vs sentence). Peripheral to the lane swap; arguably belongs to a different chart.
- **DB1 — Re-baseline the seed before planning.** The seed reads as greenfield ("Status: seed, advisory. Nothing here was copied") but roughly a third of its A-steps are already applied. Every leaf brief must state which A-steps are done, or implementers will re-do applied work and miss the drift (A3 vs A15).
- **DB2 — Flip order: inject first or flip first.** Deleting `skill-invocation-non-canonical` before skills carry `!` injection produces forked workers with no libraries — the sidecar only publishes on the Agent lane (library-injection.ts:323). Injecting first leaves `context: fork` frontmatter inert but harmless. The seed's own guideline 6 says port authority to the Skill lane before removing it from the Agent lane.
- **DB3 — Spawn authority gap on the Skill lane.** `spawn-gate` is Agent-only; today a Skill call that passed the (soon-deleted) non-canonical rule would skip admission entirely. Port the ledger to Skill, or decide forked skills need no admission. This is a correctness gate, not a nuisance.
- **DB4 — Non-skill Agent uses.** "Agent lane deleted" covers skill dispatch, but the Agent tool also carries ad-hoc orchestrator work, issue-lifecycle workers, and `pretool-agent.ts`'s `subagent-skill-bypass` / `resume-dispatch` checks. Decide whether the Agent tool survives for non-skill spawns or the whole pretool/posttool-agent pair goes.
- **DB5 — Test-surface blast radius.** ~22 of 120 hook test files reference Agent-lane machinery (spawn-gate, library-injection, subagentstart, `.libraries.md`, pretool-agent fixtures). Deleting the lane rewrites or deletes all of them; `hooks:selftest` is a `&&` chain, so a half-deleted lane fails mid-suite.
- **DB6 — `parallel_max` inconsistency.** Only `write-content` carries 2; six other parallelizable skills still carry 5. The seed wants 2 everywhere (fork concurrency is 2), but that doubles wall-clock per round — a trade the operator already accepted for write-content, not yet for the rest.
- **DB7 — Batch-route conflict is this epic's problem now.** `local-business-website` `content-writing-execution` declares `subroutines: [batch/batch-writer]` (blueprint line 47-48) and `test-parallel-execution-mandate.ts` still fails on it (verified today: 15 passed, 1 failed). The sibling chart's open decision resolves by design here: A5 deletes `batch/*` subroutines and the mirror rules that require the declaration. The leaf that deletes them must also delete the test's authored-dispatch expectation for batch routes.
- **DB8 — Where the injector comes from.** Port the consumer-repo `inject-context.ts` (~60 lines, bun + js-yaml) vs write fresh. The consumer version encodes F11's fix (repo root from `import.meta.dir`, never cwd) and F19's listed-file-is-an-error rule; a fresh write risks re-learning both.

## Practitioner questions

- **Q1** Is the destination one epic with staged leaves, or does the operator want the lane flip as a single atomic change? The seed's own order (inject → flip → convert batches → teardown) implies staging.
- **Q2** Does spawn authority get ported to the Skill lane or dropped? (DB3)
- **Q3** Does the Agent tool survive for non-skill work, or is `pretool-agent.ts`/`posttool-agent.ts` deleted outright? (DB4)
- **Q4** `parallel_max: 2` everywhere, accepting 2-concurrency wall-clock, or per-skill? (DB6)
- **Q5** Do the 8 non-forked admin skills fork, stay inline, or become `lane: script`? (D1/A2)
- **Q6** Does the handoff schema drop `subroutines`/`libraries` now (A4) or only after D11 settles the phase-record route?
- **Q7** Which seed findings are in this epic's scope? F13 (validator exemptions), F21 (coverage gate), F23 (browser-core/CDP), F29 (template props), F40 (SEO phase YAML) are framework defects but not lane-swap work.

## Pitfalls

- **P1** `invoke-contract.md:14` cites upstream #17283 as the reason fork cannot be used; it closed 2026-01-10. Any leaf quoting the doc inherits a stale premise.
- **P2** Flipping the lane before `!` injection exists leaves workers with no libraries: the sidecar is Agent-only (library-injection.ts:323) and SubagentStart only fires for Agent spawns.
- **P3** `pretool-skill.ts` opens the declared-output window (line 55-58) but nothing on the Skill lane runs spawn-gate admission (spawn-gate.ts:360 is Agent-only). A naive rule deletion opens an authority hole.
- **P4** The seed's reference implementation lives in the consumer repo; `issues/history/learnings-2026-09-08/forked-skill/write-batch.SKILL.md` is the only in-repo copy. Treat it as a pattern, not a port source, per the seed's own "do not copy blindly."
- **P5** `!` expansion does not run from repo root (F11): every injected script must resolve from `import.meta.dir`. A port that uses `process.cwd()` or `CLAUDE_PROJECT_DIR` reintroduces the bug.
- **P6** Skill frontmatter is snapshotted at session start (F5): frontmatter changes apply next session, so leaf verification of a flipped lane cannot happen in the same session that edits it.
- **P7** `posttool-agent.ts:485` exits early on async Agent launches; forked skills have no PostToolUse completion event at all. Phase advancement, pending-log clearing, and window closing all need a non-PostToolUse source (A44) or they silently never fire.
- **P8** The `&&`-chained selftest means a partial teardown fails mid-suite with no signal about which later test files still reference deleted machinery (DB5).
- **P9** `batch-writer.md:55` marks `batch_id`/`manifest_path`/`batch_assignments_path` as "identity only, not read" while the hook requires them (validate-parallel-execution.ts:377). The rebuild removes the requirement; until then the declaration is load-bearing for live dispatch (L18).
- **P10** Forked skills cap at 2 concurrent regardless of `background` (nuisance 16, undocumented). Any leaf assuming `parallel_max` workers run concurrently will mis-plan wall-clock.
- **P11** `context_loading` is data for the injector per A15, but A3 still says delete it — a leaf written from A3 alone deletes the injector's input map.

## Proposed split (epic `skill-lane-rebuild`)

Ordered by dependency, not file overlap:

1. **Issue: skill-injection** (skills, `_shared/scripts`) — ship `inject-context.ts`, insert the injected block in every SKILL.md, decide D1 lane markers, convert the 8 admin skills or mark them inline. No hook changes; `context: fork` stays inert. Fast, independently checkable (replay-injection script, A41).
2. **Issue: lane-flip** (hooks pretool/enforcement, workflow docs) — port or drop spawn authority for Skill (DB3), delete `skill-invocation-non-canonical`, rewrite invoke-contract Step 6 and the F4 doc set, decide DB4 (Agent tool for non-skill spawns). Depends on issue 1.
3. **Issue: batch-model** (skills, blueprints) — `*-batch` skills per F1, prep/execution/finalize phase splits (A8), `make-batch-handoffs.sh`/`sync-manifest.sh` per parent (A10), repair lane (D2), `parallel_max` normalization (DB6), delete `batch/*` subroutines and the mirror rules (DB7). Depends on issue 2.
4. **Issue: agent-lane-teardown** (hooks, tests) — delete `pretool-agent.ts`, `posttool-agent.ts`, `library-injection`, `spawn-gate`, `subagentstart-libraries`, `parallel_phase_tracker`, sidecar publication; rewrite the ~22 Agent-lane test files. Depends on issues 2 and 3.
5. **Issue: handoff-schema-slim** (validation, handoff resolver) — D7/D10/D11: envelope fields the orchestrator still authors, `deliverable_*` vs `outputs_written`, drop `handoff.subroutines`. Can run parallel to issue 3 once D11 is answered; must precede issue 4's test rewrite if it changes validator surface.

Out of this epic (separate charts or leaves): F13 validator exemptions, F21 coverage gate, F23 browser/CDP, F29 template props, F40 SEO YAML — framework defects unrelated to the lane swap.

## Import-set recommendation (the seven candidates)

All seven join. Each describes Agent-lane batch-writer pathology the rebuild removes by design, and each supplies the cost evidence the epic's leaves cite:

- **execution-manifest-update-churn** — workers hand-editing a shared manifest; resolved by A5 ("workers never touch the manifest") + `sync-manifest.sh`.
- **execution-worker-context-load** — 100k-token pre-write read sets; resolved by `!` injection + two-turn contract (A11/A76).
- **execution-worker-exploration-instead-of-read-list** — workers discovering reads; resolved by injected read lists and per-unit spec paths.
- **libraries-injection-sidecar-size** — the `.libraries.md` sidecar itself; deleted by D4/A3.
- **tool-result-spill-files-double-cost** — multi-file `cat` spill; mitigated by injection (nothing to `cat`) though the harness spill behavior itself is out of scope.
- **killed-worker-leaves-units-in-progress** — manifest `in_progress` ambiguity; resolved by `sync-manifest.sh` deriving status from files on disk.
- **dispatch-lane-mismatch** — the sharpest fit: a composing command mandating the agent-plus-handoff lane for a unit that cannot validate on it. The rebuild's A4 (handoff carries work only) and A2 (admin-skill lane decision) are its fix surface; it also motivates DB4.
