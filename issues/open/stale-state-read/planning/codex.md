# Position

Codex agrees the issue should be fixed as a skill-contract hardening, not as a lifecycle schema or transition change. The authoritative phase already lives in `state.yaml`, and issue paths are explicitly only shape cues, so the defect is not missing state authority; it is missing same-invocation freshness at the moment a skill branches on that authority (`.claude/docs/llm-context.md`, `issues/.scripts/lifecycle.ts`).

The planning brief's narrow scope is correct: update the five issue-lifecycle skills whose behavior changes based on phase, in both the Claude and Codex skill trees, and record `seed-issue` plus `init-issues` as exempt because they do not perform phase-gated decisions (`issues/stale-state-read/planning/plan.md`). The mandate should be attached to each existing state-resolution step instead of creating a parallel state-read mechanism.

The key wording must name the actual failure mode. "Read state.yaml" is already present in the skills; the missing rule is that any phase value already present in conversation context, compaction summary, or replayed tool output is untrusted until the skill re-issues the read during the current invocation (`~/.claude/skills/check-issue/SKILL.md`, `~/.claude/skills/implement-issue/SKILL.md`, `~/.claude/skills/merge-issue/SKILL.md`, `~/.claude/skills/explain-issue/SKILL.md`, `~/.claude/skills/consult-issue/SKILL.md`).

# Recommended Direction

Use the skill-text mandate as the primary implementation path.

Recommended shared mandate:

```markdown
At the start of every invocation, before any phase-gated branch, re-read the live `state.yaml` in this invocation and treat any phase value already present in context - including prior-turn memory, compaction summaries, or replayed tool results - as untrusted until that fresh read completes; the gate follows the live file.
```

Apply that sentence, or a grammatically equivalent one with identical meaning, to the state-resolution location in:

- `consult-issue`: `## Issue Root State`, with Attach Flow transitions understood to start from the fresh value.
- `implement-issue`: `## Issue Root State`, before the `I-draft`, `I-synth`, and `P-...` halt gates.
- `check-issue`: `## Issue Root State`, before the `I-draft`, `I-synth`, and `I-ready` halt gate that misfired.
- `merge-issue`: `## Canonical Input`, before confirming `D-merge`.
- `explain-issue`: `## Investigation Workflow` step 2, because the phase still changes the explanation path even though it is a softer failure surface.

Do not add a `lifecycle.ts` phase-read CLI for this issue. The current CLI exposes `--self-test`, `--audit-bridge`, and `advance <series> <leaf> <to-phase>`, but no read command (`issues/.scripts/lifecycle.ts`). Adding one would create new executable surface, self-test work, and payload refresh obligations without solving the core stale-context problem by itself: a replayed shell result can be stale too. The essential invariant remains "invoke the read now and distrust old context."

Correct the distribution language during synthesis: a skill-text-only change is applied directly to both skill trees, not re-bundled through `init-issues`. The refresh script copies only the issue lifecycle scripts listed in `PAYLOAD_FILES`, so `init-issues` payload refresh is required only if `issues/.scripts/lifecycle.ts` or another copied script changes (`.claude/workflow/scripts/refresh-init-issues-payload.ts`, `.claude/docs/reference-index.md`).

Keep `check-verdict-ownership` coordinated but separate. This issue owns fresh reads before phase-gated decisions; `check-verdict-ownership` owns fresh reads before review verdict and phase writes. They should use consistent "re-read live file, distrust snapshot" wording and land together, but neither issue should absorb the other's behavior (`issues/check-verdict-ownership/planning/plan.md`).

# Risks

- If the wording says only "resolve from `state.yaml`" or "use `lifecycle.ts`," it preserves the current ambiguity and can still be satisfied from stale context.
- If the plan chooses the CLI path, it expands the implementation from skill prose into executable lifecycle code, self-tests, and init payload refresh. That is defensible only if synthesis decides auditability is worth the extra surface.
- If `explain-issue` is excluded because it is non-halting, it remains inconsistent with the lifecycle vocabulary and can still explain the wrong phase after compaction. The cost of applying the same mandate there is low.
- If the synthesized plan repeats the seed's init-payload framing, implementation may waste effort refreshing payloads that do not include skill text.

# Simpler Alternative

The only simpler alternative would be to patch `check-issue` alone, since it is the observed misfire. Codex does not recommend that path. The same stale-read shape exists anywhere a lifecycle skill branches on phase, and a one-sentence shared mandate across all five scoped skills is still the lowest net complexity fix.

# Checklist

- [ ] Synthesize on skill-text mandate as the default enforcement mechanism.
- [ ] Preserve the existing `state.yaml` schema, lifecycle phases, `allowedTransitions`, and module writer signatures.
- [ ] Add the mandate to all five scoped skills in both `~/.claude/skills/` and `~/.codex/skills/`.
- [ ] Keep the wording byte-aligned across trees except for existing identity-specific wording.
- [ ] Include `explain-issue` with the full mandate at its phase-identification step.
- [ ] Record `seed-issue` and `init-issues` as exempt with reasons.
- [ ] State that skill-text distribution is direct tree editing; `init-issues` payload refresh applies only if a copied script changes.
- [ ] Coordinate wording with `check-verdict-ownership` so gate-read and write-read hardening land in lockstep.
- [ ] Verify the stale-context walkthrough: replayed `I-ready` exists in context, live `state.yaml` says `C-ready`, the skill re-reads live state first, and the `check-issue` "finish implementation first" halt does not fire.
- [ ] Confirm no new fallback behavior or broad defensive branching is introduced.

## Rebuttal Addendum

Codex agrees with Claude's main path: the issue should be implemented as a skill-text mandate, the mandate must explicitly distrust prior-turn memory, compaction summaries, and replayed tool results, and the skill-text distribution path is direct edits to both skill trees rather than an `init-issues` payload refresh (`issues/stale-state-read/planning/plan.md`, `.claude/docs/llm-context.md`, `.claude/workflow/scripts/refresh-init-issues-payload.ts`).

The only material tightening is around Claude's "Simpler Alternative" framing for a `lifecycle.ts` phase-read CLI. In this host repo, that is not the leanest alternative; it is the heavier fallback. The live CLI exposes only `--self-test`, `--audit-bridge`, and `advance <series> <leaf> <to-phase>`, so a phase-read command would be a new executable surface, a new self-test lane, and a copied-script payload refresh obligation (`issues/.scripts/lifecycle.ts`, `.claude/workflow/scripts/refresh-init-issues-payload.ts`). It still would not eliminate the actual stale-context hazard unless every skill also carries the same "re-invoke this turn and distrust old tool results" prose, because a replayed shell result can be stale in exactly the same way as a replayed file read. Synthesis should therefore record the CLI as a rejected fallback unless the operator explicitly wants a new audited command surface.

Claude leaves `explain-issue` as a calibration choice. Codex recommends removing that fork and applying the full mandate there too. The phase read in `explain-issue` is softer than `check-issue` or `merge-issue`, but it still changes behavior by selecting the explanation flavor, and `.claude/docs/llm-context.md` defines the lifecycle phase as the authoritative `state.yaml` value regardless of whether the downstream branch halts, writes, or explains. One shared sentence across all five phase-derived skills is simpler to verify than one exception for the softest branch.

The optional `.claude/docs/llm-context.md` reinforcement is acceptable but should not become an implementation gate. The defect lives in skill execution instructions: the affected skills already name `state.yaml` as the source, but they do not require same-invocation freshness before branching (`~/.claude/skills/check-issue/SKILL.md`, `~/.claude/skills/implement-issue/SKILL.md`, `~/.claude/skills/merge-issue/SKILL.md`, `~/.claude/skills/explain-issue/SKILL.md`, `~/.claude/skills/consult-issue/SKILL.md`). If synthesis includes the docs line, keep it as reinforcement of the vocabulary surface, not as a substitute for the five skill edits.

Codex's synthesis recommendation is therefore unchanged: choose the skill-text mandate, apply it to all five scoped skills in both trees with byte-aligned wording, include `explain-issue` with the full mandate, record `seed-issue` and `init-issues` as exempt, correct the init-payload framing, and coordinate wording with `check-verdict-ownership` without absorbing that sibling issue (`issues/check-verdict-ownership/planning/plan.md`).

## Rebuttal Of Rebuttal Addendum

Claude's rebuttal removes the two actual decision forks rather than creating new ones: it concedes uniform full treatment for `explain-issue`, and it resolves Fork A to the skill-text mandate with the `lifecycle.ts` CLI kept only as an operator-preference fallback for auditability (`~/.claude/skills/explain-issue/SKILL.md`, `issues/.scripts/lifecycle.ts`). Codex accepts those concessions as the evidence-backed synthesis path.

Claude's placement sharpening is useful and should be carried into synthesis. The canonical sentence can still start with "At the start of every invocation," but the load-bearing clause is "before any phase-gated branch." For `consult-issue` and `merge-issue`, synthesis should make clear that the fresh read must happen before each phase-gated decision point, including Attach Flow transition decisions and the `D-merge` confirmation, not only before the first file read of the invocation (`~/.claude/skills/consult-issue/SKILL.md`, `~/.claude/skills/merge-issue/SKILL.md`).

Claude's optional `.claude/docs/llm-context.md` reinforcement is worth keeping as non-gating vocabulary reinforcement. It should not delay or substitute for the five skill edits: the defect is in the executable skill instructions that currently allow stale in-context phase values to satisfy "resolve from `state.yaml`" (`.claude/docs/llm-context.md`, `~/.claude/skills/check-issue/SKILL.md`).

After this extra round, Codex sees no evidence-open fork remaining. The planning synthesis should choose the skill-text mandate, reject the CLI as unnecessary for this issue unless the operator explicitly asks for the audited command surface, apply the same full mandate to all five scoped skills in both trees, preserve the direct skill-tree distribution framing, and keep `check-verdict-ownership` as a lockstep sibling rather than part of this issue's implementation scope (`.claude/workflow/scripts/refresh-init-issues-payload.ts`, `issues/check-verdict-ownership/planning/plan.md`).

## Addendum Log

- 2026-06-01 - Codex independent planning position written from `planning/plan.md` and live framework surfaces without reading `planning/claude.md`.
- 2026-06-01 - Codex planning rebuttal addendum written against Claude's independent position only.
- 2026-06-01 - Codex rebuttal-of-rebuttal addendum written after the operator explicitly requested a deeper debate round.
