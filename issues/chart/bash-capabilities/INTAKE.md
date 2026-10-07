# Intake: bash-capabilities

## Scope
Commands the framework itself prescribes (blepsis evidence output, Lens upload/resolve, read-only text tools) run under the .spec Bash guard, while arbitrary writes, interpreters and sed -i stay blocked, and every block names the classifier that decided it.

#131 placeholder gate is a different validator (placeholder-scope). Territory code M4 in the 2026-10-06 opening map (Stopsol build, release dbfc9b7db, framework HEAD 09f8b8047).

## Provenance
- GitHub: Tamdoma/tamdoma-framework#137
- GitHub: Tamdoma/tamdoma-framework#146
- GitHub: Tamdoma/tamdoma-framework#147
- Operator: 2026-10-06 chart-issues note "I just pulled a new series of issues that were found during the project build in a consumer repo. We need to consolidate and chart them all out." Split approved 2026-10-06.

## Source: Tamdoma/tamdoma-framework#137
# browser-automation connector entrypoint form is blocked by spec-bash-write, so impeccable audits cannot save evidence and never advance

Source: Tamdoma/tamdoma-framework#137
URL: https://github.com/Tamdoma/tamdoma-framework/issues/137

Unverified intake.

## Observation
The browser-automation connector documents its entrypoint as `node "$(git rev-parse --show-toplevel)/.claude/browser-core/scripts/browser-core.mjs"` or `ENTRY="$(...)"; node "$ENTRY"`. The spec-bash-write hook (`.claude/hooks/validation/classify-spec-bash-mutation.ts`) blocks both forms whenever `--output` points under `.spec/`, because they contain a command substitution or an unresolved variable. The literal form `node .claude/browser-core/scripts/browser-core.mjs render_html <file> --output .spec/...` is allowed (`isTrustedRunner`). This was confirmed by calling `classifySpecBashMutation` on all three forms.

test-audit-design-impeccable (default route) must write 1440/390 evidence into its run directory. Following the connector doc, it cannot. The audit saved the PNGs in the session scratchpad and logged `Coverage: residue`. `skill-completion.ts:132` treats residue as failure, so the phase never advances, and `advance-phase.ts` refuses with "this phase advances from its completion". So the phase is stuck even with `VALIDATION_OK`.

## Location
`.claude/skills/_shared/subroutines/connectors/browser-automation.md` (Runtime shape, Invocation, Typical flow, Render flow). Blueprint `local-business-website` phase design-components-impeccable-audit.

## Reproduction
1. Run test-audit-design-impeccable on a component library in blueprint mode.
2. The agent follows the connector doc to capture evidence into the run dir, and the hook blocks it.
3. The log ends `Coverage: residue`, and the phase does not advance.

Seen in Stopsol on 2026-10-05.

## Expected behavior
The connector doc uses the literal repo-relative entrypoint, so evidence writes under `.spec/` pass the hook. The local fix rewrites the doc this way. `_principles.md:177` and `write-network-link-plan` still quote the `$(git rev-parse ...)` form.

## Urgency
It blocks every default-route impeccable audit that captures evidence. Workaround: re-run the audit after the doc fix.

## Source: Tamdoma/tamdoma-framework#146
# spec-bash-write blocks the Lens publish upload and pull/resolve steps

Source: Tamdoma/tamdoma-framework#146
URL: https://github.com/Tamdoma/tamdoma-framework/issues/146

Unverified intake.

## Observation
The `spec-bash-write` hook (`classify-spec-bash-mutation.ts`) blocks the Lens publish upload that `connectors/publish` prescribes. Any command naming a path under `deliverables/` is guarded and may only use read-only tools or `bun`/`node` running a script under `.claude/`. `bun run integration lens upload --dir <deliverable_dir>/_lens-publish/round-001/` fails both tests, and the publish steps stage files inside `deliverable_dir`, so the upload can never pass. The same session also saw the hook block the Lens library writer and reader steps in pull/resolve, and `rm` of the staged `_lens-publish/` dir (the operator had to run it).

## Location
- `.claude/hooks/validation/classify-spec-bash-mutation.ts`
- `dev-lens-connector` `connectors/publish` and pull/resolve subroutines
- Mockup client review in `local-business-website`

## Reproduction
Stopsol, 2026-10-05. Run the Lens client review publish for the mockups. The upload command is blocked. Every time.

## Expected behavior
The documented Lens commands run. One option the agent proposed: trust `bun run integration lens <cmd>`, which another hook already checks.

## Urgency
Blocks Lens publish from blueprint mode. Workaround: none found in-session; the operator handled the review outside the flow.

## Source: Tamdoma/tamdoma-framework#147
# spec-bash-write blocks read-only inspection commands and names the wrong hook

Source: Tamdoma/tamdoma-framework#147
URL: https://github.com/Tamdoma/tamdoma-framework/issues/147

Unverified intake.

## Observation
The `spec-bash-write` hook blocks read-only inspection commands that name `.spec` paths. The block is reported as `script=pretool-bash-astro-init.ts`, which points at the wrong hook. Blocked in one session:
1. `grep -rhoi "[a-z0-9.-]*stopsol[a-z0-9.-]*\.\(rs\|com\)" .spec/shared ... | sort | uniq -c | head` (a plain `grep -rli` on the same paths passed)
2. `cd .claude/skills/dev-build-astro/subroutines && sed -n ... prep/x.md; ls /abs/.spec/workspaces/website/deliverables/testing/` (the same `ls` from the repo root passed)
3. `sed`/`paste` pipelines reading `.spec` files
4. Inline python or heredocs that only read `.spec` files

Skill agents now routinely work around it with throwaway scratchpad scripts.

## Location
- `.claude/hooks/validation/classify-spec-bash-mutation.ts`
- `.claude/hooks/pretool/pretool-bash-astro-init.ts` (named in the block message)

## Reproduction
Stopsol, 2026-10-05. Run the commands above. They are blocked consistently.

## Expected behavior
Commands that only read are allowed, and the block names the hook that decided.

## Urgency
Low per case, but it wastes agent turns and pushes agents into scratch-script workarounds. Workaround: the Read tool or plain grep without pipes.

## Agent findings
- Guarded mode is an executable allowlist (classify-spec-bash-mutation.ts:928-984) (A).
- #137 worse at HEAD: `blepsis render_html --output <.spec path>` blocked; no documented form writes evidence under .spec (A,B).
- #147 grep/sort/uniq/head pipeline already passes; sed/paste against deliverables fail (B).
- Lens review-state.ts has no CLI; Stopsol moved staging to .temp/lens-publish (A).
- LESSONS: special-cased command word skips shared checks (2026-09-18), classify read sources vs mutation destinations (2026-10-01), normalize before path guard (2026-09-19).
- Cross-cutting: Stopsol's local framework patches target release dbfc9b7db and several conflict with HEAD; leaves are designed from HEAD, never ported from the Stopsol diff (A,B).
