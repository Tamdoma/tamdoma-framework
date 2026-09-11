# Territory map A: skill-lane-rebuild

Live surface, framework main 2026-09-12:
- 69 skills. 61 carry `context: fork`, all 69 carry `disable-model-invocation: true` (F5: the Skill tool refuses every one of them today). 8 declare `parallelizable: true`.
- No `_shared/scripts/` (no inject-context.ts, no replay-injection.sh), no `*-batch` skills. The website repo's reference implementation has not been ported anywhere.
- Agent lane still whole: pretool/pretool-agent.ts, subagentstart/subagentstart-libraries.ts wired in settings.json, .claude/agents/_template.
- Blueprints declare `batch/*` routes in 3 places. validate-handoff-schema.ts mirrors handoff.subroutines against the phase (13 references).
- Seed size: F1 to F40, A1 to A107, D1 to D12 already drafted by the reporter. Sections F22 to F40 are per-phase findings from one client run (dr-maintenance), many of them skill-content defects rather than lane defects.

## Material forks
- D1 (seed): script-lane vs fork-lane per skill. Blocks the epic's lane inventory.
- D4/D11/D7/D8 (seed): collapse to one question, the route source. Phase record is the only source (F19 operator rule), handoff carries no `subroutines`, injector reads the record. Drop D8 as separate: an empty list cannot exist once D11 holds.
- D2/D3 (seed): repair lane shape. One `repair {kind, items}` object and `repairs_with` on gate phases.
- D10 (seed): deliverable path fields survive or not. Depends on A30/A38 parity decisions.
- DA1 (new): epic boundary. The seed mixes three kinds of work: (1) lane swap and deletion of the Agent lane, (2) dispatch contract simplification (handoff schema, validator messages, parity), (3) per-skill content defects found on dr-maintenance (F21, F23-F40). Only (1) and (2) are "turn Agent into skill". (3) is a separate import or stays as seed.
- DA2 (new): order of the swap. Cutover in one leaf (delete Agent lane and flip all skills) or two steps (Skill lane runnable while Agent lane still exists, then delete). The website repo did it live in one day but only for 4 batch phases.
- DA3 (new): default model/effort per skill (F22 says opus-5 medium already decided by operator) and whether `model` pinning stays in frontmatter only.
- DA4 (new): which of the seven leftover execution-cost reports join. They all describe Agent-lane batch-writer behaviour the swap deletes. Recommend: import as record only inside this chart (they close with the epic) except dispatch-lane-mismatch, which is about the framework-update composed command and should stay separate.

## Practitioner questions
- Q: hooks:selftest has tests for pretool-agent, subagentstart, spawn ledger, parallel-execution mandate. Deleting the Agent lane deletes those tests too. The selftest promotion from hooks-selftest-green must not be undone by this epic. Leaf criterion: selftest green after each leaf.
- Q: fork concurrency is 2 and undocumented (harness facts). Every batch math constant depends on it. Who re-probes after upgrades (A6) and where is the number recorded?
- Q: `disable-model-invocation` removal (A13) is a one-line change across 69 files but flips the meaning of the flag. Which skills stay user-only?
- Q: Skill frontmatter is snapshotted at session start, so a leaf's own verification cannot run a freshly edited skill in the same session. Verification for skill-frontmatter leaves needs a fresh session or a script check.

## Pitfalls
- pretool-bash-astro-init.ts crash on `$(...)` (A12, F8, already imported in hooks-reports-import as bash-pretool-command-substitution-crash). Two charts now touch the same file. Owner must be one of them.
- hooks-selftest-green will add a batch-route exemption to test-parallel-execution-mandate.ts and keep `batch/batch-writer` on the blueprint. This epic deletes both. Sequence: hooks-selftest-green merges first.
- F18 pre-existing failure in test-blueprint-output-declarations (enum without values) is F34/F35 territory and partly fixed by 9df4cffb8 (font-setup path_class). Check before charting it as open.

## Proposed split
Epic `skill-lane-rebuild`. Issues by destination:
1. `skill-lane-runnable`: flags off (A13), inject-context.ts ported (A15, A21), `_template` frontmatter (A16), validate-handoff.ts preflight (A32). Outcome: one framework skill dispatches through the Skill tool with injected context. Fast, no deletion.
2. `batch-skills`: the four batch skills plus generator scripts (A5, A10, A20), blueprint phase split prep/execution/finalize (A8), mockups batch (A45). Depends on 1.
3. `dispatch-contract`: route from phase record (D11), validator messages (A29, A33), parity by type (A30, A38), output dirs created by hook (A31), repair shape (A26, A27). Depends on 1, parallel with 2.
4. `agent-lane-removal`: delete pretool-agent, subagentstart, spawn ledger, sidecar, parallel_phase_tracker, docs rewrite (A1, A9). Depends on 2 and 3.
5. Per-phase skill defects F21-F40: out of this epic unless the operator wants them charted now.
