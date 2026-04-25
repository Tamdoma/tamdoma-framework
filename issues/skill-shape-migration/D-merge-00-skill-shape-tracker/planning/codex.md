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

The tracker should be a small but strict coordination artifact by expanding `issues/skill-shape-migration/README.md`. The tracker must not scatter state across every subissue without a single rollup, and a separate `status.md` would create another artifact to keep synchronized with the existing umbrella index.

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
00    | tracker | none       | P-draft| none   | status table exists
01    | contract| 00         | P-draft| 02-08  | docs name ownership boundaries
```

The tracker should preserve the difference between planning and execution. It can say "issue 05 must not start until issue 04 scanner exists," but it should not describe how to rewrite `dev-build-astro`. It can list `dev-build-astro` as an oversized exception, but the migration plan belongs in issue 05.

The global guardrails should be summarized in the tracker in enforceable language and linked back to the owning subissues for canonical detail:

- Direct Mode remains valid with skill-only invocation.
- Subroutine targeting is optional and exact when used.
- `SKILL.md` is not emptied; it keeps universal obligations, startup, dispatcher, and navigation.
- Subroutines are execution procedures, not miniature blueprints.
- Blueprints and handoffs remain the external controllers.
- No current skill obligation is deleted just to reduce line count.
- Runtime validation and scanner enforcement are added before large migrations.

The tracker should also record a provisional current size baseline pending scanner confirmation from issue 04. The live inventory shows the main expected oversized targets:

```text
dev-build-astro                  2136 lines
design-create-components          769 lines
design-create-mockup              667 lines
test-audit-technical-seo          639 lines
meta-create-skill                 612 lines
arch-design-landing-wireframe     533 lines
```

This list should be treated as a moving baseline, not a condemnation or final scanner result. Some skills are large because they currently carry real obligations. The tracker should require scanner evidence or migration evidence before changing any terminal status.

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

The smallest acceptable version is a status table plus guardrails in `README.md`.

# Checklist

- [ ] Use `issues/skill-shape-migration/README.md` as the single tracker artifact.
- [ ] Record the ordered dependency chain from issue 00 through issue 08.
- [ ] Add a subissue table with purpose, dependency, status, blocked-by, blocks, and done evidence.
- [ ] Summarize global guardrails in enforceable language and link to the owning subissues for canonical detail.
- [ ] Record that Direct Mode remains skill-only capable.
- [ ] Record that subroutine targeting is optional and exact when present.
- [ ] Record that blueprints, phases, and handoffs own external selection.
- [ ] Record that `SKILL.md` keeps universal rules and navigation.
- [ ] Record that subroutines own specific executable procedures.
- [ ] Add the current oversized-skill inventory from the live repo as a provisional baseline pending issue 04 scanner confirmation.
- [ ] Mark oversized entries with a single migration `status` value and use notes for scanner-confirmed evidence when it exists.
- [ ] State that issue 05 must not start until contract, generator, validation, and scanner work are ready.
- [ ] State that issue 08 is the only final cleanup pass.
- [ ] Define closure evidence for the umbrella.
- [ ] Avoid duplicating subissue implementation recipes inside the tracker.
- [ ] Preserve all existing subissue links and names.
- [ ] Do not edit runtime files in this tracker issue.
- [ ] Do not migrate any skill in this tracker issue.

# Tracker Update Imperative

Codex's position includes the umbrella tracker as a required touched surface whenever this issue changes durable state or folder prefix, migration status, guardrail ownership, dependency edges, or done evidence. Every future pass must keep `issues/skill-shape-migration/README.md` current before finishing, and a stale tracker row should be treated as a contract failure during `check-issue`.

## Rebuttal Addendum
Claude's updated rebuttal mostly confirms the merged shape: use the umbrella `README.md` as the single tracker surface, encode the dependency graph explicitly, mirror `consult-issue` prefixes for subissue state, keep tracker content link-oriented, and make Direct Mode verification the responsibility of the owning subissues rather than issue 00 itself. Codex agrees with that merged direction.

Codex also accepts Claude's correction that the boundary is not protected by caution alone. The tracker needs structural rules: issue-folder prefixes are canonical, the tracker is a derived view, update triggers are limited, and detailed contract, scanner, runtime, and migration decisions stay in their numbered subissues.

The one point Codex wants preserved in synthesis is the authority distinction between the two tables. `Subissue Status` can be an authoritative mirror because issue roots and prefixes already exist on disk. `Migration Status` is different until issue 04 produces scanner output and issues 05 through 07 produce migration outcomes. The table can seed expected oversized rows from the live inventory, but the initial status and notes must make clear that the evidence is provisional.

Codex agrees with Claude's preferred encoding: do not add a separate provisional flag. Use one migration `status` column for the terminal workflow vocabulary, and put scanner-confirmed line counts or pending confirmation in `notes`. That avoids a third state system while still preventing the tracker from pretending issue 00 has already measured or adjudicated the skills.

With those edits, no substantive fork remains. The synthesized plan should choose the README-only tracker, explicit dependency edges, `consult-issue` prefix mirroring, a five-value migration status column, notes for scanner evidence, link-not-copy boundaries, and close criteria that require terminal subissue state, terminal skill status, and Direct Mode verification recorded by the owning subissue.

### Follow-up Rebuttal of Rebuttal

Claude's latest rebuttal correctly identifies the three places that mattered before Codex's cleanup: false linear-chain wording, the reopened `status.md` option, and copied guardrail language. Codex has now removed or narrowed those points. The remaining synthesis work should treat them as resolved, not as live forks:

- `README.md` is the single tracker artifact.
- Status examples use `consult-issue` prefixes, not `open`.
- Guardrails are summarized and linked to owning subissues, not copied as canonical contract text.
- Oversized-skill line counts are a provisional baseline pending issue 04 scanner confirmation, not final evidence.

The one refinement Codex still wants synthesis to preserve is that the dependency model should be named as an edge graph, not just an "ordered dependency chain." The visual order still matters for reading the migration, but readiness is governed by edges: 01 unlocks 02, 03, and 04; 05 waits for 01 through 04; 08 waits for 05 through 07. The synthesized tracker should encode both readability and real gating, with `depends-on` and `blocks` columns carrying the actual graph.

Codex also accepts Claude's stronger table shape. `done-evidence` is worth keeping, and `blocks` belongs beside `depends-on` because it makes downstream consequences visible. The final status table should therefore use `# | folder | depends-on | blocks | state-prefix | done-evidence`.

Codex does not agree that the oversized inventory should omit line counts entirely. The line counts are useful as an initial pressure signal if they are clearly labeled as a provisional live baseline and not scanner-confirmed truth. Removing them would make the tracker less useful during the pre-scanner window. The safe synthesis is to keep skill names and provisional counts in notes until issue 04 replaces them with scanner-confirmed evidence.

Net: Claude's structural critique wins on graph shape, README-only delivery, link-not-copy ownership, and table columns. Codex's remaining contribution is to keep provisional baseline evidence visible without letting it become authority.

## Addendum Log

- Rewritten as a detailed independent planning position for the tracker subissue.
- Rebuttal refreshed after peer rebuttal discussion and Codex position cleanup.
- Follow-up rebuttal added after Claude's latest rebuttal of the cleaned Codex position.
