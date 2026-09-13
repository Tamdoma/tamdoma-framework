# Unit 2: skill-shape-contract.md + handoff-schema.md

## 1. Goal

Update the two contract docs to route semantics and the Skill lane (plan D4, D5). Work in the worktree `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/orchestrator-docs-skill-lane`.

## 2. Acceptance criteria

1. `grep -n 'Agent tool\|subagent_type\|\.libraries\.md\|SubagentStart\|spawn ledger\|Harness Probe\|#17283' .claude/workflow/skill-shape-contract.md .claude/workflow/orchestrator/handoff-schema.md` returns nothing.
2. `skill-shape-contract.md` keeps every frozen citation anchor ID unchanged (`#skill-md-allowed-content`, `#subroutine-as-execution-procedure`, `#direct-mode-preservation`, `#whole-skill-fallback`, `#explicit-target-execution`, `#omitted-target-local-planning`, `#blueprint-phase-target-encoding`, `#intent-vs-execution-surface`, `#local-subroutine-plan-rule`, `#skill-md-as-local-entrypoint`, `#local-plan-inline-execution`, `#one-shot-local-planning`, `#mode-independent-dispatch`, `#plural-subroutines-field`, `#named-routes`, `#parallel-execution-mandate-carve-out`, `#cross-skill-lane-annotation`) — prose under them changes, IDs stay.
3. `skill-shape-contract.md` states: dispatch discriminator is the resolved route (phase `route:` → `default`), not `handoff.subroutines`; `lane: fork` (absent) = dispatched through the Skill tool with `context: fork`; `lane: script` = orchestrator runs the skill itself; the skill log contract requires a `Route:` line naming executed subroutines or `local-plan: <list>`; the cross-skill lane sentence is updated to the Skill-lane form.
4. `handoff-schema.md` describes `inject-context.ts` route-resolved injection instead of the `.libraries.md` sidecar; no "spawn authority" ledger phrasing; no `subroutines`/`libraries`/`deliverable_path` field rows.

## 3. Read-first list

- `issues/open/skill-lane-rebuild/lane-flip/orchestrator-docs-skill-lane/plan.md` (registered checkout) — D4, D5, L1.
- `.claude/hooks/validation/validate-handoff-schema.ts` — removed-field blocks (`handoff-subroutines-removed`, `handoff-ownership-removed`, `deliverable_path`), `phase-route-unknown`, route-driven manifest/ownership resolution.
- `.claude/hooks/infrastructure/handoff-route.ts`, `subroutine-registry.ts` (`resolveRouteEntries`, `resolveSubroutinePath`) — route resolution.
- `.claude/skills/_shared/scripts/inject-context.ts` — what the injector prints.
- `.claude/schemas/skill.schema.yaml` (`lane`, `routes` fields) — frontmatter contract.
- `.claude/skills/write-content/SKILL.md` — live `routes`/`context_loading`/`unit_execution` example.
- `issues/open/skill-lane-rebuild/batch-model/run-trace-and-advance/brief.md` — `Route:` line requirement source.
- This skill folder's `ponytail.md`.

## 4. Change list and needed interfaces

`.claude/workflow/skill-shape-contract.md`:
- SKILL.md Ownership: local-planning block now describes the `default` route carrying the whole-skill outcome path; the injector prints the resolved route's subroutine docs.
- Cross-Skill Lane Annotation: update the verbatim sentence to the Skill lane — e.g. "Cross to that skill through the canonical lane: draft the handoff with `.claude/hooks/infrastructure/handoff-resolver.ts` and invoke through the `Skill` tool with the handoff path as the argument." Keep the adjacency/exemption rules unchanged. Note in the doc that `scan-skill-shape.ts` still checks the old sentence (limitation L1) — one sentence noting the scanner update is tracked by the scanner-owning leaf.
- Subroutine Ownership: leaf-executor defenses — replace the `context: fork`/`#17283` defense with "forked skills' `allowed-tools` omit `Skill`"; keep platform and contract defenses reworded for the Skill lane.
- `lane` field section: `fork` (absent) = Skill tool dispatch with `context: fork`; `script` = orchestrator runs it itself (two Bash calls: run the script, read the log); script lane omits `context`/`allowed-tools`.
- Step 0 Library Discovery: replace `.libraries.md` sidecar read with the `!`-line injection contract (handoff `cat` + `inject-context.ts`).
- Mode-Independent Dispatch / Explicit-Target / Local-Planning sections: rewrite to route semantics — the resolved route's entries are the mandatory ordered execution list; `default` when the phase names no route; `handoff.subroutines` no longer exists.
- Field-Shape Relationship table: blueprint phase `route:` (name only, absent = `default`); handoff carries no subroutine field; SKILL.md `routes:` map is the catalog.
- Plural Handoff Field section: repurpose to state the handoff carries no target field; route names live on the phase.
- Named Routes section: already correct — keep, verify against `inject-context.ts` behavior (argv override → blueprint+phase+scope → phase `route:` → `default`; unknown named route is an error).
- Add the `Route:` log-line requirement to the log contract text (run-trace-and-advance owns the validator).

`.claude/workflow/orchestrator/handoff-schema.md`:
- Replace the `library-injection.ts` enforcement bullet with the `inject-context.ts` description.
- Remove "spawn authority" ledger phrasing (`user_confirmation` row and User Confirmation section: `proceed` is compatibility metadata, never authority — keep that meaning, drop ledger references).
- Parallel example: "canonical `Agent` spawn lane" → Skill lane.
- Verify no `subroutines`/`libraries`/`deliverable_path` field rows remain (the Removed Fields note stays).

## 5. Do-not, reasons and exceptions

- Do not rename or delete any `<a id=...>` anchor — frozen contract surface; exception: none.
- Do not edit `scan-skill-shape.ts` or any hook — docs only; the scanner mismatch is limitation L1, recorded in the leaf log by unit 4.
- Do not weaken the mandate carve-out — reword to routes, keep the four unit-evidence signals and `options.parallel_override` surface.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from B authorizing that change.

## 6. Ordered steps

1. Update `skill-shape-contract.md` (criteria 2, 3).
2. Update `handoff-schema.md` (criterion 4).
3. Run the greps and the changed-test command.

Advisory size: 2 files, under 25 turns.

## 7. Commands

```bash
cd /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/orchestrator-docs-skill-lane
AKROGON_BASE=5627bf042482a42b976dfb16f2b64bd348b8754f bash -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
grep -n 'Agent tool\|subagent_type\|\.libraries\.md\|SubagentStart\|spawn ledger\|Harness Probe\|#17283' .claude/workflow/skill-shape-contract.md .claude/workflow/orchestrator/handoff-schema.md
grep -n '<a id=' .claude/workflow/skill-shape-contract.md
```

## 8. Done-when, evidence and report

Criteria 1–4 pass with pasted grep output and the changed-test command result.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
