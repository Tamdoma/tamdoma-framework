# Work C evidence — typed-entry (#585), dispatch-contract

Verification at HEAD aeb0b7f825a447cbbfa34158958c236261f52aa7 (clean tree except issues/ logs; untracked chart dirs only). All repo paths relative to repo root. Slot C, read-only; wrote no other files (empirical probe wrote /tmp/overlay-mbp.json, outside repo).

## Q1. Option A mechanics + precedent

### Typed-entry hook contract
- `.claude/hooks/userprompt/typed-entry.ts`: UserPromptExpansion hook. Reads `command_name`, strips `/`, resolves `resolveSkillAlias(commandName)`, looks up `nameMap`; exits allow unless `skill.argumentKind === 'handoff'`. Block reply JSON `{"decision":"block","reason":...}` is the whole user turn (probe p2 below). So: handoff-kinds refused; positional, kindless, and unknown commands pass into expansion.
- Probe evidence `issues/chart/dispatch-records/probes/EVIDENCE.md` H1: typed `/probe-skill hello` fires UserPromptSubmit then UserPromptExpansion with `command_name:"probe-skill", command_args:"hello", command_source:"projectSettings", expansion_type:"slash_command"` (rows in `probes/hook-logs/p7-typed-interactive.log`). p2 block reply ends the turn: `num_turns: 0`, "UserPromptExpansion operation blocked by hook". No PreToolUse fires on the typed path at all — the expansion itself loads the skill.
- `issues/chart/dispatch-records/probes/project/probe-skill.SKILL.md`: probe skill has NO `context: fork` — inline. Its body went into conversation; agent followed it. Confirms the mechanics A needs: typed positional inline skill → body enters main-lane conversation with full tools incl. Skill/Bash/Write.
- Repo doc: `.claude/workflow/orchestrator/invoke-contract.md` Step 6 — "For `argument-kind: positional` the argument is a name, flags, or empty" and "a positional skill carries no `!` lines and reads `$ARGUMENTS` in the body". No typed-entry doc section exists; typed path is only governed by the hook.

### Precedent for "skill body drafts handoff + dispatches via Skill tool"
REAL, VERBATIM, IN PRODUCTION — five skills carry the canonical cross-skill directive:
- `.claude/skills/admin-satellite-decommission/SKILL.md:38`, `admin-satellite-decommission-abort/SKILL.md:36`, `admin-satellite-decommission-stage2/SKILL.md:33`, `admin-satellite-publish-cadence/SKILL.md:33`, `admin-satellite-status/SKILL.md:38` — each: "Invoke `<other skill>` ... Cross to that skill through the canonical lane: draft the handoff with `.claude/hooks/infrastructure/handoff-resolver.ts` using `--mode direct` and invoke through the `Skill` tool with the handoff path as the argument."
- The sentence is a sanctioned idiom: `.claude/skills/_template/SKILL.md` (cross-skill comment block) and `.claude/workflow/skill-shape-contract.md#cross-skill-lane-annotation` (recommended wording; "handoff validation and Skill-lane enforcement remain runtime responsibilities").
- Kind/lane of precedents: all five are `argument-kind: positional`, `context: fork`, `allowed-tools` WITHOUT `Skill` (e.g. decommission: `[Read, Write, Bash]`). So a FORKED positional skill body already tells a forked worker to draft+Skill-dispatch. allowed-tools omits Skill yet the directive exists — no repo enforcement found; probes show Skill calls inside a subagent run (H2/p13 ran; p14 ran until a deny rule). The contract's defense #1 (platform docs: subagents can't spawn subagents, skill-shape-contract.md leaf-executor list) is falsified by p13 in practice.
- For option A the entry is INLINE: main lane has the Skill tool natively; allowed-tools only applies to a forked worker (skill-shape-contract.md §lane: "only apply to a forked worker"). An inline skill declaring no context:/lane: is NOT script-lane (lane: script = orchestrator runs it as Bash, requires SCRIPT_LANE_SKILLS membership); it is the probe-skill shape.
- Existing shape census: 21 positional skills: 14 forked (incl. 5 dispatchers), 7 non-fork — ALL 7 are `lane: script` (SCRIPT_LANE_SKILLS list, contracts-verify.ts:327-337). So A's entry is the FIRST inline positional dispatching skill — but every piece it uses (inline expansion, handoff-resolver, Write to /.spec, Skill call) is the orchestrator's own daily flow, and the annotated directive wording maps verbatim.
- Contract constraint: skill-shape-contract.md "Subroutines must not ... invoke another skill through the Skill tool" — binds subroutines only; SKILL.md-level dispatch directives are the sanctioned idiom above.

### Handoff drafting requirements (measured)
- Ran `bun .claude/hooks/infrastructure/handoff-resolver.ts draft admin-design-mini-blueprint --mode direct` → status MISSING; missing_fields: `operator_prompt` (source skill_manifest) and `outputs.log_path` (source handoff_contract); next_steps ask_user + provide_output.
- Re-ran with `--overlay` {inputs.operator_prompt, outputs.log_path, objective} → status RESOLVED; draft_handoff complete ($schema handoff-v1, auto UUID id, mode direct, skill set).
- Resolver TODAY fills: $schema, id, mode, skill + manifest-resolved inputs. It does NOT fill operator_prompt or outputs.log_path.
- So TODAY the entry must overlay both: `inputs.operator_prompt` (the typed free text) and `outputs.log_path` (a path it mints — convention: `/.spec/workspaces/<ws>/logs/administration/admin-design-mini-blueprint/<date>-<slug>.md` per mini-blueprint-plan.md Session-Crash Resume; no-workspace case is /.spec-rooted per invoke-contract Step 5). DEPENDENCY: issues/chart/log-path-rule/CHART.md (#594) — "the resolver fills it [outputs.log_path]" — lands right after this chart in session order; once landed the entry drops the log_path overlay. SKILL.md should isolate that line so the future cleanup is one edit.
- Planner inputs: manifest requires only `operator_prompt: string`; Step 0 needs `handoff.inputs.operator_prompt` + `handoff.outputs.log_path`. No deliverable_dir (output-type: log → getRequiredOutputKeys returns log_path only, validate-handoff-schema.ts:1128-1138). No workspace/scope inputs.
- Who writes handoff JSON on the main lane: invoke-contract Step 5 — orchestrator writes `/.spec/orchestrator/handoffs/[id].json` (no workspace) or `/.spec/workspaces/<name>/orchestrator/handoffs/[id].json`. Write tool unrestricted for .spec paths (settings deny list covers secrets/rm patterns only). Nothing forbids an inline skill body directing the same write.

### After dispatch: how the operator sees the plan
- Skill call → pretool admits (handoff kind → dispatch record + declared-output window + mkdir of output dirs, pretool-skill.ts:504-537) → forked planner writes log → posttool prints `Skill admin-design-mini-blueprint passed — log: <path>` (skill-completion.ts:176-177) → the SAME main-lane agent reads the log, runs mini-blueprint-plan.md: parse ## Phase Plan → operator approval gate → per-phase handoff-v1 writes → Skill dispatches → verification → checkpoint gates.
- Entry skill DOES need a tail step naming the runbook (`.claude/workflow/orchestrator/mini-blueprint-plan.md`) — without it the dispatch completes but nothing continues the walk. orchestrator.md:84 already routes "Returned log contains ## Phase Plan" to that runbook.

## Q2. Short name / aliases — VERDICT: alias-as-typed-command UNPROVEN; option A needs none
- 19 skills declare `aliases:`; 5 of them handoff-kind (admin-satellite-network-decommission, arch-differentiate-satellite-anatomy, cast-satellite-status-report, test-audit-satellite-network, write-satellite-content, write-satellite-publish-cadence — 6 actually).
- aliasMap consumers: typed-entry.ts (resolveSkillAlias before the kind check — refusal honors aliases), all getSkillByName callers incl. normalize.ts (agent CAN Skill-call by alias), test-satellite-network-blueprint.ts missingAliases assertion.
- typed-entry.test.ts `pickAlias()` proves the HOOK resolves an alias — not that the host offers it as a command. The hook only sees command_name after the host accepts `/alias-name`; a host refusal upstream would be invisible in these tests.
- EVIDENCE.md H1: only probed real dir name (probe-skill, no aliases declared). command_name observed = directory name minus slash. No probe/doc/test proves the host registers `aliases:` entries as typed slash commands.
- Settling probe: scratch project, skill dir probe-ali frontmatter `aliases: [probe-x]`, `claude -p "/probe-x hi"` with the log-hook → if UserPromptExpansion fires with command_name probe-x, host aliases work; unknown-command/no-expansion means they don't. ~5 min on the existing rig.
- Consequence: A uses a REAL short skill dir — no alias needed; planner keeps its long name for the agent route. No option needs alias-as-typed-name; relying on it would add an unproven host behavior as a dependency AND the long name still refuses when typed.
- Registry naming constraint: SKILL_NAME_PATTERN `<prefix>-[a-z0-9-]+` — e.g. `admin-mini-blueprint` registers (the name #586's report already assumes).

## Q3. Option B breakage (planner becomes positional+forked, plan in reply)
- Callers today: orchestrator/agent dispatches via handoff only; no blueprint phase names it (grep of workspaces blueprints: no hits). Handoff inputs beyond operator_prompt: none.
- Breakage:
  B1. Step 0 contract dead: positional $ARGUMENTS = free text, not a handoff path → "Load Handoff" step, all ten `!` page lines (inject-context.ts <skill> "$ARGUMENTS" would get free text → usage exit 2 or visibly broken fork), HALT codes, inputs manifest all rewritten.
  B2. Plan-in-reply kills the log: mini-blueprint-plan.md Plan Parsing step 1 "Read the returned execution log" has nothing to read; Session-Crash Resume (locates the on-disk log, re-parses ## Phase Plan) is destroyed — an explicit runbook feature. Plan Approval would re-parse volatile reply text.
  B3. Recordless run: positional → normalize.ts:69 sets no handoffPath → pretool opens no declared-output window and creates NO skill_dispatches record (record lives inside openDeclaredOutputWindow→hook-state-tracking.ts:261; pretool-skill.ts:504 guards on handoffPath&&handoff) → no output-window write confinement, no step-commit, no gates, no completion tracking; SubagentStop → resolveDispatchByAgent null → holdPendingStop 'held', silently.
  B4. Reply-only loses: DONE/Log: return contract (posttool parses `Log:` from output), log-facts frontmatter, verification-gates.json bindings, killed-run NO_LOG detection. What judges the reply: nothing.
  B5. Pins keep: context:fork + effort:high stays legal (contracts-verify refuses only effort-without-fork; oracle rows 528/558 valid; pretool effort-guard still evaluates the pin pre-admission). Posttool effort evidence binds to a dispatch record — recordless means partial evidence loss.
  B6. user-invocable:true becomes consistent (typed works end-to-end) — B's one clean win. Typed path: expansion → forked worker → reply = plan; main agent relays + runs the walk.
  B7. Skill-tool callers keep working with args=free text; but variant-handoff-examples.test.ts scans SKILL.md fences asserting no removed handoff fields — a rewritten body must keep its YAML examples clean; mini-blueprint-plan.md and resume-round-trip-example.md need rewrites around reply-vs-log.
- Net: B trades one refusal for a full planner+runbook+resume rewrite and removes the audit artifact (log) that gates, resume, and phase-parse all consume.

## Q4. Blast radius per option

### Dual-declared skills: exactly 3 at HEAD
- admin-design-mini-blueprint, admin-create-resume-state, dev-lens-connector (73 handoff skills total; all others omit the field). Verified: docs invoke the other two via handoff flow only — no typed-command doc trail; #585 is planner-only but the contradictory declaration is shared. Normalize all three whichever option ships.
- Per option — A: planner keeps handoff+true (entry is the typed surface); set user-invocable:false on the other two or drop the field to close the declaration lie. B: planner positional+true consistent; other two still contradictory. C: all 73 → false.

### ~70 handoff skills omitting user-invocable (exact: 70 at HEAD)
- Host behavior for omission: UNPROVEN. Fixture system-prompt says "user-invocable skills section" — omission may hide from the agent's own Skill list, not just typed commands. Satellite skills deliberately declare true (test asserts it). No hook/contracts/doc governs the field.
- Under A: nothing changes (they were never meant to be typed; only 3 ever declared invocable).
- Under B: nothing changes.
- Under C: needs user-invocable:false on all 73, OR relies on omission already hiding (unproven). One contracts-verify rule could enforce handoff⇒false going forward, but 73 edits still land. RISK: if false also removes the skill from the AGENT's listing, C breaks Skill dispatch — needs the same cheap probe.

### admin-select-extensions refusal text + test
- SKILL.md: description ("pointing at /admin-design-mini-blueprint"), :69 refusal "This attach point has already passed. Use `/admin-design-mini-blueprint` to plan the post-attach-point upgrade.", :129 acceptance row.
- extension-selection-flow.test.ts:52 asserts the literal string.
- A: :69 + description + acceptance row repoint to the entry command; test string updated.
- B: text becomes literally true again — zero diff.
- C: rephrase to agent-dispatch wording; test updated.

### typed-entry.ts + tests
- A: no hook changes; long-name typing still refused (acceptable — refusal text could optionally name the entry). Tests keep passing; could add a pass-case for the entry name.
- B: planner positional → hook passes it; that IS the option. Tests unaffected (kind-driven pickers).
- C: refusal stays as the only PROVEN guard (host honoring user-invocable:false unprobed).

### Other docs naming the planner
- mini-blueprint-plan.md (log-centric; B breaks it, A untouched), orchestrator.md:84 (routing row), resume-round-trip-example.md:8, contracts-verify.ts:528,558 (effort oracle + OPERATOR_2026_09_23 frozen list — renaming the skill triggers stale-oracle-entry/unknown-operator-basis findings), variant-handoff-examples.test.ts (fence scan), context-loading-coverage.md:11, test-satellite-network-blueprint.ts (user-invocable assertion — only if field semantics change). Workspace blueprints: zero hits.

## Q5. Inline-completion interaction
- Taken f (CHART.md): posttool completes nothing for an inline skill. At HEAD pre-f the recordless path prints `Skill <x> blocked: NO_LOG` — seed #586 documents exactly this on a skill literally named admin-mini-blueprint; A's entry inherits the bug at HEAD and f already fixes it.
- Post-f: entry Skill-called by agent → recordless (records are handoff-only: pretool-skill.ts:504 + normalize.ts:69) → no pin → completeDispatch(null,…) → f returns nothing → no completion noise. Confirmed.
- Pretool for the entry's own Skill call: reconcile passes run, effort guard builds with pinRequired=false (inline), handoff-schema rule early-returns on positional (rules/handoff-schema.ts:58), no slot/window/record/lease (isLeaseScoped: handoff-with-handoff or admin-activate-workspace only).
- Agent Skill-invoking the entry itself: recordless nested inline expansion; harmless mechanically, mildly redundant. Only real caveat: from a FORKED caller it hits the unprobed Skill-in-subagent question — same exposure the 5 satellite dispatchers already carry.
- Forked-entry alternative (if A were forked): typed run → forked receipt → receipt write + early exit; SubagentStop → held. Still no completion noise, but a fork can't reliably call Skill (leaf-executor + unprobed nesting) → inline is right.

## Other checks
- getSkillEffortPin: fork-only pins; a forked-positional planner keeps model+effort; an inline entry must NOT declare effort (contracts-verify finding) and may pin model alone.
- scan-skill-shape.ts: no required-section checks reject a thin entry (500-line budget; forked_tools only hits context:fork+AskUserQuestion — inline may ask).
- contracts-verify lane rule: new entry must NOT declare lane: script (SCRIPT_LANE_SKILLS is an audited closed set).
- userprompt-controls.ts: literal compact/checkpoint matchers only; a typed entry command passes untouched.
- Planner's ten `!` page lines MUST stay under A — entry changes nothing inside the planner.
- Handoff path the entry writes: marker-rooted `/.spec/...` (invoke-contract Step 6; native absolute unsupported); resolver already mints handoff.id; filename is caller's choice.
