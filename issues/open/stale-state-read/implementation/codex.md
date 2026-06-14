# Position

Implement the planning decision as the authorized Option B lane: add the read-only lifecycle `phase` command first, then point the shared global skill contract at that command with one identical replacement sentence across the ten carriers. The implementation brief is directionally right, but its scaffold wording still says "`status`/`phase` branch" and "a small exported read helper"; the planning brief is stricter and should win: the command is only `phase`, and the helper surface is the two-helper split `readIssuePhase` plus `readSeriesLeafPhase`. (issues/open/stale-state-read/planning/plan.md, issues/open/stale-state-read/implementation/plan.md)

The lifecycle module already has the right primitives to reshape: `parseIssueState`, `parseSeriesState`, `readConfig`, `issueDir`, `seriesDir`, `resolveControlRoot`, and the existing `transition` grammar all establish the path. No parallel parser, new config reader, or committed-snapshot read is needed. (issues/.scripts/lifecycle.ts)

# Recommended Direction

Use a two-layer implementation, with the engine read path landing before the skill contract replacement.

1. In `issues/.scripts/lifecycle.ts`, add fixed-shape exported read result types and two exported helpers:
   - `readIssuePhase(execRoot, slug)` returns `{ target: 'issue', slug, phase, stateFilePath }`.
   - `readSeriesLeafPhase(execRoot, series, leaf)` returns `{ target: 'series', series, leaf, phase, stateFilePath }`.
   - Both helpers should resolve the lifecycle control root through `resolveControlRoot`, re-read config from that control root, read the working-tree `state.yaml` with `fs.readFileSync`, and parse through the existing state parsers. (issues/.scripts/lifecycle.ts)
2. Add one `runCli` branch: `phase issue <slug>` and `phase series <series> <leaf>`. It should emit `JSON.stringify(result)` through the existing `log` callback, with no flags, selectable fields, or mutation. The current `runCli` exposes only `--self-test`, `--audit-bridge`, `advance`, and `transition`, so `phase` is a small extension of the existing command grammar rather than a new tool family. (issues/.scripts/lifecycle.ts)
3. Update the inert usage line to include `phase issue <slug>` and `phase series <series> <leaf>`. Keep the branch read-only: no `writeYaml`, no `commitCheckpoint`, no state transition. (issues/.scripts/lifecycle.ts)
4. Extend `runSelfTest` with the three planning-required cases: standalone issue phase read, series leaf phase read, and a managed-worktree stale snapshot case proving a command invoked from the worktree reads the control-root phase. The existing self-test already builds fixture repos and managed worktrees for transition behavior, so the new tests should reuse that fixture style. (issues/.scripts/lifecycle.ts)
5. Replace the old shared sentence in the ten global carrier files with the locked planning sentence, preserving surrounding structure and indentation. The repo-local `.claude/skills/` directory is not the carrier set for this issue; the live carriers are the global `.claude` and `.codex` skill roots. (issues/open/stale-state-read/planning/plan.md, C:/Users/ijura/.claude/skills/consult-issue/SKILL.md, C:/Users/ijura/.codex/skills/consult-issue/SKILL.md)

# Risks

- **Scaffold drift from the planning decision.** The implementation scaffold's "`status`/`phase` branch" wording would authorize an extra command alias the planning decision explicitly avoided. Keep the implementation contract to `phase` only. (issues/open/stale-state-read/planning/plan.md, issues/open/stale-state-read/implementation/plan.md)
- **Second control-root resolution path.** Recomputing paths by hand inside the new helpers would duplicate lifecycle authority logic. Reuse `resolveControlRoot`, then `readConfig(controlRoot)`, matching the existing `transition` branch. (issues/.scripts/lifecycle.ts)
- **Write behavior leaking into a read command.** The new command must not call `writeIssuePhase`, `transitionSeriesLeaf`, `writeYaml`, or `commitCheckpoint`; its value is that it gives the skills a cache-bypassing read, not another transition lane. (issues/.scripts/lifecycle.ts)
- **Carrier mismatch.** The configured grounding index covers repo-relative `.claude` paths, but this issue's editable skill carriers are the global `C:/Users/ijura/.claude/skills/...` and `C:/Users/ijura/.codex/skills/...` files. Verification has to target those global files. (issues/config.yaml, issues/open/stale-state-read/planning/plan.md)
- **Indented explain-issue placement.** Four skills carry the sentence as a paragraph under `## Issue Root State`; `explain-issue` carries it as an indented continuation under `## Investigation Workflow`. The replacement must preserve the surrounding markdown shape. (C:/Users/ijura/.claude/skills/explain-issue/SKILL.md, C:/Users/ijura/.codex/skills/explain-issue/SKILL.md)

# Simpler Alternative

If implementation of the `phase` verb uncovers an unexpected blocker, the strict-minimal fallback is the planning brief's Option A shape: replace only the ten skill sentences and name freshly executed absolute-path shell reads (`cat` or `Get-Content`) as the mechanism. That is not the recommended lane now, because the operator authorized Option B and the lifecycle module already has the needed parser and control-root primitives. (issues/open/stale-state-read/planning/plan.md, issues/.scripts/lifecycle.ts)

# Checklist

- [ ] In `issues/.scripts/lifecycle.ts`, define fixed return types for issue and series phase reads.
- [ ] Add `readIssuePhase(execRoot, slug)` using `resolveControlRoot`, `readConfig(controlRoot)`, `issueDir`, `fs.readFileSync`, and `parseIssueState`.
- [ ] Add `readSeriesLeafPhase(execRoot, series, leaf)` using `resolveControlRoot`, `readConfig(controlRoot)`, `seriesDir`, `fs.readFileSync`, and `parseSeriesState`.
- [ ] Add `runCli` handling for exactly `phase issue <slug>` and `phase series <series> <leaf>`.
- [ ] Emit one fixed JSON shape with `target`, identity fields, `phase`, and `stateFilePath`.
- [ ] Update the inert usage message to mention the `phase` command.
- [ ] Extend `runSelfTest` for standalone issue, series leaf, and stale managed-worktree snapshot reads.
- [ ] Run `bun issues/.scripts/lifecycle.ts --self-test`.
- [ ] Run `bun run hooks:typecheck`.
- [ ] Replace the stale contract sentence in all ten global skill carriers with the locked sentence from the planning brief.
- [ ] Verify the old sentence is gone from all ten global carriers.
- [ ] Verify the new distinctive phrase appears in exactly the intended ten global carriers.
- [ ] Diff each `.claude` / `.codex` skill mirror pair and confirm the contract sentence itself is identical.
- [ ] Verify `explain-issue` still renders the sentence as part of investigation step 2.

## Rebuttal Addendum

Claude's implementation position is directionally correct and usefully sharpens the execution order: land the engine `phase` verb before replacing the global skill sentence, so the contract never names a command that does not exist. I agree with that sequencing, the fixed JSON output, the no-flags/no-mutation constraint, and the self-test shape that proves a worktree invocation reads the control-root state rather than the inert worktree snapshot. (issues/open/stale-state-read/planning/plan.md, issues/.scripts/lifecycle.ts)

The main point I would keep from Claude's position is stronger than my first pass: the exported helpers should resolve the control root internally. My independent position already required `resolveControlRoot`, but it left room for callers to do some of that setup before invoking the helpers. Claude is right that this issue is specifically about making stale worktree reads unrepresentable. A helper that accepts an `execRoot`, calls `readConfig(execRoot)`, resolves the control root, re-reads config from that root, and then reads `state.yaml` gives both `runCli` and direct helper callers the same safety property. That matches the documented control-root/inert-snapshot split and follows the existing public-helper precedent in the module more closely than a caller-cooperation design. (.claude/docs/llm-context.md, .claude/docs/framework-overview.md, issues/.scripts/lifecycle.ts)

I would still guard one edge in synthesis: do not let the example code broaden the contract into a second command family or a looser helper API. The implementation plan scaffold still says "`status`/`phase` branch" and "a small exported read helper"; the planning decision says exactly `phase issue <slug>` / `phase series <series> <leaf>` and two helpers. Claude's examples honor that final shape, so the rebuttal is not against Claude's recommendation; it is a warning to make the synthesized execution brief delete the stale scaffold wording rather than preserving it as an alternate lane. (issues/open/stale-state-read/planning/plan.md, issues/open/stale-state-read/implementation/plan.md)

I also agree with Claude's repo-relative `stateFilePath` recommendation. The planning brief only requires the output to evidence which control-root file was parsed. Returning a normalized repo-relative path is more consistent with the module's parser/error path style than returning an absolute path, while still proving that the command read `issues/open/.../state.yaml` from the resolved control root. The contract sentence can still tell humans to use an absolute-path shell read only as the unavailable-command fallback; the JSON output does not need to expose an absolute filesystem path to satisfy traceability. (issues/.scripts/lifecycle.ts, issues/open/stale-state-read/planning/plan.md)

For synthesis, I would merge the two positions as follows: take Claude's safe-by-construction helper placement, keep Codex's explicit warning against `status` aliases and selectable output, and preserve the planning-locked carrier replacement/verifications unchanged. That gives the implementation phase one small engine addition, one identical global sentence replacement, and a verification story that directly tests the failure mode this issue exists to prevent. (issues/open/stale-state-read/planning/plan.md, issues/.scripts/lifecycle.ts)

## Addendum Log

- 2026-06-14 - Codex rebuttal addendum written against Claude's independent implementation position; peer rebuttal content not read.
- 2026-06-14 - Codex independent implementation position written after lifecycle advanced to `I-draft`; no peer implementation position read.

- 2026-06-14 — Placeholder scaffold created during seed import. Awaiting planning approval before implementation positions.
