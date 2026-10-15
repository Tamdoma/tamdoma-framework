# Review A — spec-path-open-categories

Base `5870a83d16328d25fd878834351dea6dce837eb6`, reviewed head `3e49482df` (implementation diff `5870a83d1..3e49482df`, plus red tests at `14c3e1c1b`).

## Verification evidence

- Read: plan.md (incl. Implementation notes), design.md, brief.md, implementation/report.md, full diff of the 6 changed files.
- `bun test ./.claude/hooks/tests/validate-spec-path.test.ts` — 11 pass / 0 fail (own rerun).
- `bun test ./.claude/hooks/tests/write-lane-reachability.test.ts` — 31 pass / 0 fail (own rerun).
- `bun run hooks:typecheck` — clean.
- `! grep -nE 'loadKnownAgents|getKnownAgents|reloadKnownAgents|suggestAgentCorrection|orchestratorPath' .claude/hooks/validation/validate-spec-path.ts` — no matches.
- Checks: `test_changed` PASS (~110 scripts), `selftest` PASS 3741/0, `cheap` PASS — logs under `implementation/`.
- Traced: reserved skip fires only for root-scope category-extracting patterns; `shared/` lanes keep their own patterns first; `user/` lookahead mirrors the workspace-layout rule; `validate-handoff-schema.ts` `specPathFamily` call site signature unchanged; `index.ts` advisory flow-through at :297 consumes `result.advisory` unmodified.
- Docs: `handoff-schema.md:775` and `workspace-activation.md:16` already name the shared-deliverables lane — no documented behavior changed (decision names in `orchestrator.md` untouched per plan). No `AREA.md` in the reviewed diff.
- Test-Change trailers: each changed frozen file carries the trailer on the commit that touched it (verified against `state.yaml` frozen list; `step-commit.test.ts` and `check-gate-run-receipts.ts` carry theirs on `3e49482df`).

## Findings

### Fix

- **F1 — `collectSubroutineProbes` reports the `outputs_written` array index as the violation `source.line`, not the file line.** In `.claude/hooks/validation/validate-write-lane-reachability.ts` the hits are built as `{ file, line: index + 1, raw }` where `index` is the position inside the `outputs_written` frontmatter array. Realistic source: the live scan over real subroutine files — e.g. `.claude/skills/design-create-design-system/subroutines/finalize/brand-tokens.md` declares `outputs_written:` at line 10 with its first path at line 11; a deliberate block there reports `line: 1`. Consequence today: the blocking violation names a wrong line, misleading the operator to the file's header instead of the declaration. Criterion 7 requires the selftest to name "the source file, line and probed path". Fix: compute the file line (e.g., `content.indexOf(raw)` position) when collecting hits.

### Nits

- **N1 — `categoryParentFor` takes a `normalized` parameter it never uses.** Reproduction: signature in `validate-spec-path.ts`. Deferred: cosmetic, no behavior change; a lint pass or the next edit can drop it. Promoted if a lint rule starts flagging unused params.
- **N2 — Non-`.spec` subroutine `outputs_written` literals produce vacuous probes.** `analysis/link-grades.json` becomes a `subroutine-output` probe that `decideSpecPath` allows unconditionally (no `.spec/` segment → unmatched path → allowed). Deferred: harmless extra evaluation, never blocks, and the "placeholder-rooted" count definition in the design intentionally includes no-`.spec`-root paths only when a placeholder exists — literal non-spec paths are probe-able no-ops. Promote to Fix only if probe noise is ever surfaced to an operator.

## Verdict

`fix` — F1 alone is reachable today with a real source and hits criterion 7's named fields; everything else verified clean.
