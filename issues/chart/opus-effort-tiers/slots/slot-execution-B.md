# Slot execution · independent B

Read 2026-09-23. Slot A was not read. The effort-table decisions remain locked.

## Findings

- **F1 · One execution profile covers all current workers.** The ten files with `batch:` are `arch-template-build-batch`, `design-compose-batch`, `design-shape-extraction-batch`, `design-variant-batch`, `dev-assemble-batch`, `dev-extract-batch`, `test-check-batch`, `test-meta-tag-batch`, `test-schema-batch`, and `write-batch`. Each currently pins opus-4-8/medium at `.claude/skills/<name>/SKILL.md:7-8`. The taken effort table changes their model to opus-5-5 and leaves every worker medium. High parents do not imply high workers.
- **F2 · The carrier has no execution pins.** `.claude/skills/_shared/scripts/make-batch-slots.sh:8-23` generates five forked background skills from `.claude/skills/_shared/constants/batch-slot-pool.json:2`, with neither model nor effort. Changing only the committed slot files would be undone by regeneration.
- **F3 · Rendering provides instructions, not worker execution metadata.** `.claude/skills/_shared/scripts/inject-context.ts:218-238` ignores the slot-name argument, reads the worker, requires `batch`, strips its frontmatter and prints its transformed body. Reintroducing YAML into that printed body is not documented as a way to configure the enclosing fork. The invoked skill is the slot.
- **F4 · Hooks preserve worker identity but do not propagate model/effort.** `.claude/hooks/pretool/pretool-skill.ts:110-144` claims occupancy with the slot and `handoff.skill`, runs enforcement, opens output authority and allows the call. It does not set the host's model or effort. `.claude/workflow/orchestrator/parallel.md:102-105` deliberately invokes distinct slot names while handoffs keep naming workers.
- **F5 · The pool solves a measured host limitation.** `issues/closed/batch-slot-pool/slot-pool-dispatch/brief.md:7` records same-name overlap of two versus five with distinct names. Replacing slots with concurrent calls to the canonical worker would discard that solution. Pool size is concurrency, not batch size (`.claude/workflow/orchestrator/parallel.md:85-88`).
- **F6 · Native slot frontmatter is the documented control.** [Claude Code skills](https://code.claude.com/docs/en/skills), primary docs read 2026-09-23, documents `model` setting the forked subagent's model and `effort` overriding session effort. Dynamic injection supplies content. Native declarations still need effective-runtime verification because environment overrides, model availability and policy caps can alter their effect.
- **F7 · Existing renderer tests cannot prove the executed profile.** `.claude/hooks/tests/slot-render.test.ts:58-76` compares rendered bodies after deliberately stripping frontmatter. It proves prompt equivalence, not model/effort equivalence.

## X1 · How should pooled slots run the worker's model and effort?

Research: **operator** · `forks/effort-table.md`, Taken, fixes every batch worker at opus-5-5/medium. **Primary code/docs** · F2–F6 establish that setting the invoked slot's native frontmatter is sufficient for the declared profile without changing the pool architecture.

- **A (recommended): pin the existing five slots to `model: claude-opus-5-5` and `effort: medium`, in the generator and generated files.** Keep handoffs, worker bodies, slot names, occupancy and concurrency unchanged. This exactly matches every approved worker today and adds no routing mechanism.
- **B: generate separate carrier sets per worker execution profile and route dispatch to a matching set.** This supports heterogeneous worker tiers, but none exists in the taken table. It adds naming, selection and occupancy work without improving the present outcome. If adopted, profile sets must not multiply the existing global concurrency allowance.

**Required condition for A:** verify every admitted batch worker's model/effort equals the carrier's. Carry static equality checks into effort-enforcement, with a mismatch blocked before dispatch so a later worker edit cannot silently execute at the wrong tier. This is a compatibility constraint on pooled execution, not an install-wide default replacing per-skill pins. A changed worker tier would require an explicit pool decision rather than silent inheritance.

**Verification:** regeneration preserves all five pins; existing render/dispatch checks still pass; a mismatched worker is rejected. A scratch host run starting from a different session model/effort must demonstrate the slot actually runs opus-5-5/medium, including a worker whose parent is high. Keep effective-profile evidence and override/cap handling in effort-enforcement. Do not accept worker self-report or rendered prose as proof of the host configuration.

**Pitfalls:** do not rewrite a shared slot file per invocation, rely on rereading it after a hook mutation, or change session settings around concurrent calls. Those introduce timing and shared-state dependencies. Do not invoke a second nested worker merely to activate its frontmatter. Neither is needed when all ten workers have the same approved profile.

No additional material question: heterogeneous worker tiers are outside the taken table, and effective override handling already has its own fork.
