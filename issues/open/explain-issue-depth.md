# Seeded Framework Issue

Slug: `explain-issue-depth`

## User Intent Snapshot

- **Requested change:** Make the `explain-issue` skill consistently produce the
  depth, zero-knowledge grounding, and teaching quality of one specific run the
  operator endorsed (the `consent-lifecycle-gap` explanation), across both the
  Claude and Codex copies of the skill.
- **Outcome sought:** The skill's contract *guarantees* the moves that made that
  output land for a true beginner, instead of leaving them to the agent to
  improvise.
- **Why this matters now:** The operator got an exceptional explanation once and
  wants it to be the floor, not a lucky ceiling — surgically, without bloating
  the skill or changing its structure.
- **Constraints and exclusions:** Surgical, additive edits only; no rewrite of
  the existing skill structure; both skill copies must stay byte-identical.

## Observed Symptom

The `explain-issue` skill produced a markedly high-quality explanation for the
`consent-lifecycle-gap` issue: it defined every real-world domain primitive from
zero (e.g. "what is a tracker," "what is consent," "what is the framework"),
walked one concrete example end-to-end through the pipeline and pointed at the
exact step that breaks, and annotated the failure points directly inside the
ASCII diagram. The operator wants that quality reliably, but nothing in the
skill *requires* those three moves — the current run delivered them by
improvisation, so the next run is not guaranteed to.

The operator initially suspected the Codex copy was a thin one-line adapter
(`agents/openai.yaml`). Investigation showed the real Codex variant is a full
`SKILL.md` that is byte-for-byte identical to the Claude `SKILL.md`. So the gap
is not drift between the two copies; it is an under-specification shared by both.

## Expected Behavior

The `explain-issue` contract should make the noob-grade teaching moves
*mandatory output elements*, so any agent running either copy reliably:

1. Defines the non-framework, real-world domain primitives the issue touches,
   from zero, before using them — not only framework jargon.
2. Includes at least one concrete, end-to-end worked example that traces the
   smallest thing moving through the system and shows exactly where it fails.
3. Annotates the exact failure points inline in the runtime ("before") ASCII
   diagram, so the diagram itself shows what breaks.

Both copies should receive identical edits and remain byte-identical afterward.

## Violated Framework Intent

The skill's stated Core Intent is to explain "as if I were a complete noob …
reason from first principles." The skill already encodes *structure* for this
(Default Output Shape, ASCII Mental Model Standard, Quality Bar, Preferred Tone
Pattern) and mandates verbatim definitions for *framework* terms. But the intent
"assume zero background" is only partially enforced: the contract guarantees the
shape of the explanation, not the specific teaching acts that convert that shape
into genuine zero-background understanding. The endorsed run honored the full
intent; the contract only guarantees part of it.

## Why This Is Framework-Owned

The defect is entirely in framework-authored skill definitions
(`explain-issue/SKILL.md`, present identically under both the `~/.claude` and
`~/.codex` skill homes). No consumer-app internals are involved; the framework
can close the gap by editing its own skill contract. This is framework-owned.

## Broken Systemic Contract

`explain-issue` specifies the *container* of a good explanation but not its
*teaching payload*. Three high-value moves that the Core Intent implies are left
optional:

- **Domain-primitive grounding.** `## Anchor Capture Format` requires pulling
  *framework* term definitions verbatim, and `## Explanation Rules` says "define
  jargon the first time it appears." Neither requires defining the real-world,
  non-framework concepts the issue is built on. For a true beginner, that
  omission is the difference between "structured" and "understood."
- **Concrete worked example.** The `grill-with-docs` lineage names
  "concrete-scenario verification" as an *internal* grounding technique, but no
  output rule requires the finished explanation to *contain* a worked example.
  The endorsed run's "walk it through with a real order" step is exactly this,
  and it is currently incidental.
- **Inline failure annotation.** `## ASCII Mental Model Standard` says to label
  boxes and arrows, but not to mark the failure points inside the diagram. The
  endorsed run's inline break markers tied the picture directly to the problem
  list; the contract does not ask for that.

Secondary contract observation (in-scope as a constraint, not a separate fix):
the two `SKILL.md` copies are duplicated across two agent homes with no
automated parity guard, so any edit risks silent drift. The fix must therefore
be applied to both copies and verified byte-identical.

## Scope Of The Framework Problem

In scope:

- The `explain-issue` skill contract (`SKILL.md`) under both agent homes.
- Promoting the three teaching moves above from implicit/optional to required
  output elements, integrated into the existing sections.
- Keeping both copies byte-identical.

Out of scope:

- Any change to the skill's existing structure, section order, or output shape.
- Changes to other issue-lifecycle skills (`consult-issue`, `seed-issue`, etc.).
- Building an automated cross-home parity guard (note it; do not build it here).
- The thin `agents/openai.yaml` interface adapter (it is an interface stub, not
  the skill body, and is not the source of the gap).

## Recommended Direction

Make three surgical, additive edits to `explain-issue/SKILL.md`, then mirror
them verbatim into the second copy.

1. **Domain-primitive grounding rule.** In `## Explanation Rules` (and/or
   `## Anchor Capture Format`), add a rule: the explanation must define the
   real-world, non-framework primitives the issue depends on, from zero, before
   using them — not only framework jargon. Define the domain, then the system,
   then the bug.
2. **Required worked example.** In `## Default Output Shape` and `## Quality
   Bar`, require at least one concrete end-to-end worked example that traces the
   smallest moving thing through the system and names the exact step where it
   fails. Place it where it best supports `What the problem is` /
   `What this issue does about it`.
3. **Inline failure annotation in the diagram.** In `## ASCII Mental Model
   Standard`, add: the runtime/"before" diagram should annotate the exact
   failure points inline (e.g. break markers tying each failure to the problem
   list), so the diagram shows what breaks, not just the clean flow.

Apply the identical diff to both `~/.claude/skills/explain-issue/SKILL.md` and
`~/.codex/skills/explain-issue/SKILL.md`. Keep each addition to a few lines
inside the existing section — no new top-level sections, no structural rewrite.

## Acceptance Criteria

- `explain-issue/SKILL.md` requires defining non-framework domain primitives
  from zero before use.
- It requires at least one concrete end-to-end worked example that names the
  failing step.
- Its ASCII standard requires inline failure annotation on the runtime diagram.
- All additions are integrated into existing sections; no section was removed or
  reordered and no new top-level section was added.
- Both skill copies are byte-identical after the change (verifiable with a diff).
- Re-running `explain-issue` on an existing issue (e.g. `consent-lifecycle-gap`)
  visibly exercises all three required moves.

## Constraints And Exclusions

- Surgical and additive only; preserve the existing structure and tone.
- Do not duplicate guidance already present; extend the relevant section in place.
- Edit both copies in lockstep and verify byte-parity; do not leave them drifted.
- Do not build new tooling (parity guards, validators) under this issue.

## Sanitized Evidence Summary

- The endorsed explanation (for `consent-lifecycle-gap`) demonstrated three
  teaching moves — zero-knowledge domain definitions, a concrete end-to-end
  worked example, and inline-annotated failure points in the ASCII diagram —
  that the skill contract describes only the container for, not the moves
  themselves.
- The Claude and Codex skill bodies (`explain-issue/SKILL.md` under
  `~/.claude/skills/` and `~/.codex/skills/`) were confirmed byte-identical
  (217 lines each, empty diff), so the gap is a shared under-specification, not
  variant drift.
- The `agents/openai.yaml` adapter is a one-line interface stub and is not the
  skill body; it is not the source of the quality gap.

## Framework Context Anchors

### Skills

- `~/.claude/skills/explain-issue/SKILL.md` — Claude copy of the skill contract.
- `~/.codex/skills/explain-issue/SKILL.md` — Codex copy; confirmed identical.
- `~/.claude/skills/explain-issue/agents/openai.yaml` — interface adapter stub
  (not the skill body).

### Documentation

- None consulted this turn beyond the skill bodies themselves.

### Workflow

- None consulted this turn.

### Principles

- None consulted this turn.

### Root Artifacts

- `issues/config.yaml` — grounding configuration confirming an initialized issue
  lifecycle for this seed's destination.

## Doc/Code Tensions

1. **Stated intent (doc) vs enforced contract (skill) — diverged.** The Core
   Intent promises "assume zero background … reason from first principles," but
   the enforced output rules guarantee only the explanation's structure, not the
   three teaching moves that deliver zero-background understanding. The endorsed
   run met the intent; the contract under-guarantees it.
2. **Single skill contract (intent) vs duplicated bodies (install layout) —
   latent.** One logical skill exists as two byte-identical `SKILL.md` files
   across two agent homes with no parity guard, so the single-source intent is
   maintained only by manual lockstep editing.
