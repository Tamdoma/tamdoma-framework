# Brief 6: tuple guard, binding resolver, templates, docs

## 1. Goal

Close the second writer and publish the contract. Plan D13 (tuple guard), D15 (binding resolution), D12 part (step 5 runs entry), checklist 14-16 docs.

## 2. Numbered acceptance criteria

1. New `validate-progression-tuple.ts` reads the current `orchestrator/state.md` from disk, diffs `blueprint`, `phase`, `current_phase_index`, `phase_entered_at`, `blueprint_bindings`, and refuses an agent Write or Edit changing any of them with a message naming `advance-phase.ts` and `enter-blueprint.ts`; other fields pass, a new file passes.
2. `preWriteValidation` calls the guard for paths ending in `orchestrator/state.md` before content validators and pushes a results entry only on block.
3. `handoff-resolver.ts draft --mode blueprint` resolves a manifest input whose key is a binding key from `blueprint_bindings` with source `blueprint_binding`, beside the `blueprint_phase` source.
4. `state-template.md` runtime frontmatter block carries `phase_entered_at`; `workspace-state-template.md` untouched.
5. `admin-select-blueprint/SKILL.md` step 5 asks per declared binding and runs `enter-blueprint.ts` instead of writing state.md; acceptance rows match.
6. `parallel.md`, `orchestrator.md`, `invoke-contract.md` run `advance-phase --from <phase>` with the artifact and never edit `current_phase_index` (resolve brief line citations by content; grep every claim describing the changed surface so no second stale sentence survives).

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/phase-advance/.claude/hooks/index.ts` (`preWriteValidation` near :136)
- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/phase-advance/.claude/hooks/validation/validate-orchestrator-work.ts` (block-only result pattern)
- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/phase-advance/.claude/hooks/infrastructure/handoff-resolver.ts` (`blueprint_phase` near :729)
- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/phase-advance/.claude/skills/admin-select-blueprint/SKILL.md` (step 5 near :79)
- Copy pattern: `validate-orchestrator-work.ts` for allow-versus-block return shape.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- New `.claude/hooks/validation/validate-progression-tuple.ts`: `(filePath: string, content: string) => {allowed: boolean; reason?: string}`; disk read is the previous content; frontmatter compare on the five keys only (missing file yields allow).
- `index.ts`: insert the call for `orchestrator/state.md` paths before content validators.
- `handoff-resolver.ts`: binding-key branch using `snapshot.blueprintBindings` (brief-1) with source `'blueprint_binding'` (brief-1 union).
- Docs: `state-template.md`, `admin-select-blueprint/SKILL.md`, `parallel.md`, `orchestrator.md`, `invoke-contract.md` (brief-5 CLI usage lines for exact commands).
- Bash writes stay excluded; state that in the return for the report.

## 5. Do-not, reasons and exceptions

- Do not change progression, completion, bind, checkpoint, or CLI logic; earlier units own them. Exception: revised brief.
- Do not touch `workspace-state-template.md` or any other template; direct-mode seed has no phase tuple. Exception: none.
- Do not widen the guard to other files or fields; five keys on one path only. Exception: none.
- Do not run the full suite; section 7 only. Exception: none.
- Reasons restated: split ownership, minimal guard surface, and B-owned suite. Exceptions restated: revised brief authorizes change; otherwise return a mismatch.

## 6. Ordered steps

1. Guard plus hook wiring (criteria 1-2): validator first with bind-edit fixtures (tuple-only refused, `workflow_state`-only passes, new file passes), then the `index.ts` call.
2. Resolver plus template (criteria 3-4): binding branch beside `blueprint_phase`, one template line.
3. Docs (criteria 5-6): step 5 rewrite, then the three orchestrator passages by content grep.
4. Run section 7, paste output.
- Advisory size: about 8 files and under 20 turns; docs are one-line each, the guard plus resolver carry the weight.

## 7. Commands

Run from `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/phase-advance` only:

```sh
export AKROGON_BASE=d45be551ada54b2d95f87196f4ef8e0b94f25254
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-6 hold, guard fixture outputs are pasted, content-grep evidence for the three orchestrator docs is pasted, and section 7 output is pasted.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
