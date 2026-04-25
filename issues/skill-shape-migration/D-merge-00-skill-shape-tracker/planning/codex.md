# Position

Codex's planning position is that this tracker issue should be treated as the control plane for the whole skill-shape migration, not as another implementation issue. Its job is to prevent the migration from becoming a pile of good ideas executed in the wrong order.

The umbrella already states the right high-level model:

```text
SKILL.md      = universal rules, startup contract, dispatcher, table of contents
subroutines/  = exact executable procedures for narrow targets
controllers   = blueprints, phases, handoffs, and Direct Mode choose skill + optional target
```

The tracker should make that model operational. It should answer four questions at all times:

1. Which subissue owns the next decision?
2. Which subissues are blocked by earlier contract or scanner work?
3. Which global guardrails must every subissue preserve?
4. What evidence proves the migration is finished?

This tracker should not contain runtime code plans, migration recipes, or skill-specific extraction instructions. Those belong in the numbered subissues. The tracker should be the thin, durable source of truth that keeps the nine issues from drifting apart.

The most important planning point is dependency order. The framework should not migrate large skills before the contract, generators, validation, and scanner exist. If `dev-build-astro` is migrated before the new shape is enforceable, the migration can look successful while the next generated skill recreates the same oversized pattern. The tracker must encode that sequence plainly.

My recommended order is:

```text
00 tracker
  -> 01 contract
  -> 02 meta-skill enforcement
  -> 03 runtime validation
  -> 04 size/shape scanner
  -> 05 dev-build-astro proof migration
  -> 06 design migrations
  -> 07 test/meta migrations
  -> 08 remaining cleanup
```

This is not bureaucracy. It is how the framework avoids increasing the user's mental model. The user should not have to remember which skills have the new shape, which direct invocations require subroutines, or which oversized exceptions are temporary. The tracker should keep those facts explicit for implementers while leaving the user-facing model unchanged.

# Recommended Direction

The tracker should be a small but strict coordination artifact, likely by expanding `issues/skill-shape-migration/README.md` or adding a `status.md` beside it. I recommend `status.md` if the implementation wants mutable progress separate from the stable README. Either is acceptable, but the tracker must not scatter state across every subissue without a single rollup.

The tracker should include these sections:

```text
Migration Contract
Dependency Order
Subissue Status Table
Global Guardrails
Current Oversized Skill Inventory
Temporary Exceptions
Closure Criteria
```

The subissue status table should be concrete:

```text
Issue | Purpose | Depends on | Status | Blocks | Done evidence
00    | tracker | none       | open   | none   | status table exists
01    | contract| 00         | open   | 02-08  | docs name ownership boundaries
```

The tracker should preserve the difference between planning and execution. It can say "issue 05 must not start until issue 04 scanner exists," but it should not describe how to rewrite `dev-build-astro`. It can list `dev-build-astro` as an oversized exception, but the migration plan belongs in issue 05.

The global guardrails should be copied into the tracker in enforceable language:

- Direct Mode remains valid with skill-only invocation.
- Subroutine targeting is optional and exact when used.
- `SKILL.md` is not emptied; it keeps universal obligations, startup, dispatcher, and navigation.
- Subroutines are execution procedures, not miniature blueprints.
- Blueprints and handoffs remain the external controllers.
- No current skill obligation is deleted just to reduce line count.
- Runtime validation and scanner enforcement are added before large migrations.

The tracker should also record the current size baseline. The live inventory shows the main oversized targets:

```text
dev-build-astro                  2136 lines
design-create-components          769 lines
design-create-mockup              667 lines
test-audit-technical-seo          639 lines
meta-create-skill                 612 lines
arch-design-landing-wireframe     533 lines
```

This list should be treated as a moving baseline, not a condemnation. Some skills are large because they currently carry real obligations. The tracker should require migration evidence before removing any exception.

The tracker should also name the external source behind the shape decision. Claude Code documentation describes `SKILL.md` as the required overview/navigation entrypoint, with supporting files for detailed references and a recommendation to keep `SKILL.md` under 500 lines. The tracker should cite that as motivation, while making clear that Tamdoma's stricter runtime contract still controls execution.

# Risks

The main risk is that the tracker becomes a decorative README. If it only lists subissues and does not record dependencies, exceptions, and closure evidence, it will not prevent drift.

The second risk is that the tracker becomes too detailed. If it starts repeating each subissue's implementation plan, it will become stale immediately and create duplicate documentation. The tracker must point to subissues, not absorb them.

The third risk is starting migrations before enforcement exists. That creates a one-off cleanup instead of a framework improvement. The tracker should explicitly block issue 05 until issues 01 through 04 are ready enough to guide and verify it.

The fourth risk is hiding Direct Mode under the blueprint model. The tracker should keep repeating the same rule: Direct Mode can invoke a whole skill. A subroutine target is an optimization and precision mechanism, not a new mandatory user input.

The fifth risk is treating line count as the whole objective. Line count is a useful pressure signal, but the real objective is better orchestration: universal rules stay discoverable, task-specific procedures move to exact targets, and controllers select those targets without making users think harder.

# Simpler Alternative

The simpler alternative is to keep only the current README and rely on the numbered folders to carry their own state.

I do not recommend that. This migration crosses docs, hooks, schemas, generators, scanners, and skill content. Without a single tracker, it will be easy to migrate a skill before the scanner is ready or update templates before the contract is stable.

The smallest acceptable version is a status table plus guardrails in `README.md`. A separate `status.md` is nicer, but not mandatory.

# Checklist

- [ ] Choose one tracker artifact: expanded `README.md` or new `status.md`.
- [ ] Record the ordered dependency chain from issue 00 through issue 08.
- [ ] Add a subissue table with purpose, dependency, status, blocked-by, blocks, and done evidence.
- [ ] Record global guardrails in enforceable language.
- [ ] Record that Direct Mode remains skill-only capable.
- [ ] Record that subroutine targeting is optional and exact when present.
- [ ] Record that blueprints, phases, and handoffs own external selection.
- [ ] Record that `SKILL.md` keeps universal rules and navigation.
- [ ] Record that subroutines own specific executable procedures.
- [ ] Add the current oversized-skill inventory from the live repo.
- [ ] Mark oversized entries as temporary exceptions owned by issues 05 through 08.
- [ ] State that issue 05 must not start until contract, generator, validation, and scanner work are ready.
- [ ] State that issue 08 is the only final cleanup pass.
- [ ] Define closure evidence for the umbrella.
- [ ] Avoid duplicating subissue implementation recipes inside the tracker.
- [ ] Preserve all existing subissue links and names.
- [ ] Do not edit runtime files in this tracker issue.
- [ ] Do not migrate any skill in this tracker issue.

## Rebuttal Addendum

Pending rebuttal until the peer planning position exists.

## Addendum Log

- Rewritten as a detailed independent planning position for the tracker subissue.
