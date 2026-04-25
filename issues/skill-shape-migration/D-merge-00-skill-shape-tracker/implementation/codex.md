# Position

Codex recommends treating `00-skill-shape-tracker` as the control plane for the whole migration, not as a documentation nicety. The migration spans framework docs, meta-skills, schema validation, hook behavior, scanner enforcement, and several large skill rewrites. Without a live tracker, the work will almost certainly drift: someone will start migrating `dev-build-astro` before exact subroutine validation exists, or scanner exceptions will become permanent without anyone noticing.

The tracker should be intentionally non-runtime. It should not edit hooks, schemas, skills, or tests. Its job is to make the sequencing and readiness gates impossible to miss. The right artifact is a small `status.md` or an expanded `README.md` table under `issues/skill-shape-migration/` that records, for each subissue:

- dependency prerequisites;
- current status;
- owner or next actor;
- files/surfaces affected;
- verification gate;
- whether Direct Mode has been checked;
- whether scanner exceptions were added or removed.

The key implementation stance is: the tracker should be updated whenever a numbered subissue changes state, but it should never become a substitute for the subissue `plan.md`.

# Recommended Direction

Add a single tracker artifact:

```text
issues/skill-shape-migration/status.md
```

Use this structure:

```markdown
# Skill Shape Migration Status

## Global Contract

## Issue Sequence

| Issue | Status | Depends On | Blocks | Verification Gate |

## Skill Migration Inventory

| Skill | Current Lines | Status | Owning Issue | Exception Until |

## Global Guardrails

## Final Close Checklist
```

Status values should be narrow and mechanical:

- `planned`
- `ready`
- `active`
- `blocked`
- `implemented`
- `verified`
- `deferred`

Do not use subjective statuses like `mostly done` or `probably safe`.

The tracker should pin the agreed ordering:

1. Contract first.
2. Meta-skill generation second.
3. Runtime validation and scanner before major migrations.
4. `dev-build-astro` as proof case.
5. Design migrations.
6. Test/meta migrations.
7. Cleanup and scanner baseline closure.

The tracker should also list the global invariants that apply to every subissue:

- Direct Mode whole-skill invocation remains valid.
- Subroutine selection is optional unless a blueprint phase explicitly declares it.
- `SKILL.md` slimming means relocating obligations, not deleting them.
- Hook validation remains authoritative.
- Scanner exceptions must point to a numbered migration issue.

# Risks

1. The tracker becomes stale.

This is the main risk. A stale tracker is worse than no tracker because it gives false confidence. The mitigation is to keep it small and make every entry refer to the canonical subissue file instead of duplicating details.

2. The tracker turns into a second plan.

If implementation checklists are copied into the tracker, future edits will update one copy and forget the other. The tracker should store only status, dependency, and final acceptance information.

3. Direct Mode falls out of view.

The user specifically called out Direct Mode. The tracker should carry Direct Mode preservation as a top-level invariant so later implementation issues cannot accidentally make `subroutine` mandatory.

4. Scanner exceptions become permanent.

The tracker should require every oversized-skill exception to name the owning issue. If an exception has no owning issue, the final cleanup issue should fail.

# Simpler Alternative

Keep only the umbrella `README.md` and do not add `status.md`. This is acceptable only if the README grows a real table. Codex still prefers a separate `status.md` because the README should explain the program, while status is operational and changes more often.

# Checklist

- [ ] Create `issues/skill-shape-migration/status.md` or expand README with an explicit status table.
- [ ] Add a fixed sequence table for issues `00` through `08`.
- [ ] Add dependency mapping:
  - `02` depends on `01`.
  - `03` depends on `01`, preferably `02`.
  - `04` depends on `01`.
  - `05` depends on `01`, `02`, `03`, and `04`.
  - `06` depends on `05`.
  - `07` depends on `02`, `03`, `04`, and preferably `05`.
  - `08` depends on `05`, `06`, and `07`.
- [ ] Add the initial oversized skill inventory:
  - `dev-build-astro`
  - `design-create-components`
  - `design-create-mockup`
  - `test-audit-technical-seo`
  - `meta-create-skill`
  - `arch-design-landing-wireframe`
- [ ] Add global guardrails, including Direct Mode preservation.
- [ ] Add final close checklist requiring scanner baseline cleanup.
- [ ] Verify every numbered subissue has `plan.md`, `codex.md`, and `claude.md`.
- [ ] Verify no runtime framework files were touched in this tracker issue.

## Rebuttal Addendum

Pending peer implementation position.

## Addendum Log

- Initial Codex implementation position created with the umbrella.
