# Position

The planning synthesis decided the shape; implementation is now narrow and concrete. The deliverable is one file edit (`issues/skill-shape-migration/README.md`) plus a one-paragraph addendum on `01-skill-shape-contract`'s planning brief. No `.ts`, no hook, no skill-source, no schema change. The risk surface is small and almost entirely about getting the README structure right on the first pass so subsequent updates fall into the predictable three-trigger pattern the plan committed to.

Three things deserve careful execution that the inherited `implementation/plan.md` does not yet name:

1. **The reshape of the existing `## Global Guardrails` block must be a true edit, not an append.** The current README block lists seven rules in declarative form. The synthesis decided those bullets become one-line navigational pointers. If the implementer appends new pointer bullets without removing the declarative ones, the README ends up with two parallel guardrail lists — exactly the duplication the structural rule forbids. The reshape replaces the existing block in place.

2. **Markdown-table cells cannot carry multi-line content cleanly.** The `Done evidence` and `notes` columns will get long. The execution should either keep cells short and link out to longer prose ("see notes below") or use one-line summaries. Either is fine; mixing them is not. Pick one and apply consistently.

3. **The pre-scanner skill-size snapshot belongs in this issue's planning addendum log, not in the README and not in the implementation plan body.** The plan placed it in the planning addendum log already; the implementation should leave that snapshot alone and not re-emit the numbers anywhere else.

The execution should also confirm that every numbered subfolder (`00-...` through `08-...`) has the canonical phase structure (`planning/{plan,claude,codex}.md`, `implementation/{plan,claude,codex}.md`) before issue 00's tracker references them, so the status table cannot point at missing files.

# Recommended Direction

Execute as one focused edit pass on `issues/skill-shape-migration/README.md`, in this order:

1. **Preserve the existing intro paragraph and the diagram** (`SKILL.md` / `subroutines/` / controllers). No edits.
2. **Preserve the numbered subissue list** (the `## Subissues` ordered list, items 1–9). No edits.
3. **Replace the existing `## Global Guardrails` block in place** with one-line navigational pointers. Each existing declarative bullet maps to one pointer of the form `<short label> — canonical text in <subissue link>`. The "Do not" framing collapses into the label.
4. **Append `## Subissue Status`** with a markdown table. Columns: `# | folder | purpose | depends-on | blocks | state-prefix | done-evidence`. Nine rows, one per subissue. `depends-on` and `blocks` are comma-separated issue numbers. `state-prefix` is the verbatim `consult-issue` lifecycle token reflecting the on-disk folder reality at write time.
5. **Append `## Migration Status`** with a markdown table. Columns: `skill | owning subissue | status | notes`. Six rows for the six known oversized skills. `status` initial value `oversized`. `notes` empty until issue 04 ships.
6. **Append `## Umbrella Close Criteria`** with the three clauses agreed in synthesis, each as a bulleted line.
7. **Append a one-line non-goal under the new sections** stating the tracker holds index, dependency graph, and closure criteria — never runtime behavior, never contract text.

Then a single small edit on `issues/skill-shape-migration/01-skill-shape-contract/planning/plan.md`: append one entry to the `## Addendum Log` carrying the external Claude Code documentation reference about `SKILL.md` length recommendations.

Concrete content for the new README sections:

```markdown
## Global Guardrails

- Direct Mode preservation — canonical text in [01-skill-shape-contract](./01-skill-shape-contract/planning/plan.md).
- Optional, exact subroutine targeting — canonical text in [01-skill-shape-contract](./01-skill-shape-contract/planning/plan.md).
- `SKILL.md` scope (universal rules, startup, dispatcher, navigation; obligations relocated, never deleted) — canonical text in [01-skill-shape-contract](./01-skill-shape-contract/planning/plan.md).
- Subroutines as execution procedures, not miniature blueprints — canonical text in [01-skill-shape-contract](./01-skill-shape-contract/planning/plan.md).
- Blueprints, phases, and handoffs as external controllers — canonical text in [01-skill-shape-contract](./01-skill-shape-contract/planning/plan.md).
- Existing hook validation preserved — canonical enforcement in [03-runtime-validation](./03-runtime-validation/planning/plan.md).
- Migrations gated by enforceable shape — order in [00-skill-shape-tracker](./00-skill-shape-tracker/planning/plan.md), enforcement in [03-runtime-validation](./03-runtime-validation/planning/plan.md) and [04-skill-size-scanner](./04-skill-size-scanner/planning/plan.md).
- Line count is a pressure signal, not the migration's objective. The objective is better orchestration: universal rules stay discoverable, task-specific procedures move to exact targets, and controllers select those targets without growing the user mental model.

## Subissue Status

| #  | Folder                          | Purpose                                  | Depends on    | Blocks         | State prefix | Done evidence                                                |
|----|---------------------------------|------------------------------------------|---------------|----------------|--------------|--------------------------------------------------------------|
| 00 | `00-skill-shape-tracker`        | Cross-issue tracker                      | —             | 01–08          | I-draft      | This README carries Subissue Status, Migration Status, and Umbrella Close Criteria sections. |
| 01 | `01-skill-shape-contract`       | Durable shape contract                   | 00            | 02, 03, 04, 05 | P-draft      | Contract names ownership of `SKILL.md`, subroutines, controllers; preserves whole-skill Direct Mode. |
| 02 | `02-meta-skill-enforcement`     | Generators and templates emit new shape  | 01            | 05             | P-draft      | New skills generated from templates conform to the contract by default. |
| 03 | `03-runtime-validation`         | Runtime validates skill/subroutine targeting | 01        | 05             | P-draft      | Hooks reject invocations that violate the contract; Direct Mode skill-only invocation still passes. |
| 04 | `04-skill-size-scanner`         | Line-count and shape verification        | 01            | 05, 08         | P-draft      | Scanner reports per-skill size and shape with documented exceptions. |
| 05 | `05-dev-build-astro-migration`  | Proof-case migration                     | 01, 02, 03, 04 | 06, 07, 08    | P-draft      | `dev-build-astro` migrated to new shape; Direct Mode invocation verified. |
| 06 | `06-design-skill-migrations`    | Migrate design-create-components, design-create-mockup | 05 | 08          | P-draft      | Both design skills at terminal migration status. |
| 07 | `07-test-meta-skill-migrations` | Migrate test-audit-technical-seo, meta-create-skill | 05    | 08             | P-draft      | Both skills at terminal migration status. |
| 08 | `08-remaining-skill-cleanup`    | Final cleanup and remaining normalization | 05, 06, 07   | —              | P-draft      | All scanner exceptions resolved or documented; remaining smaller skills normalized. |

## Migration Status

| Skill                            | Owning subissue | Status     | Notes |
|----------------------------------|-----------------|------------|-------|
| `dev-build-astro`                | 05              | oversized  |       |
| `design-create-components`       | 06              | oversized  |       |
| `design-create-mockup`           | 06              | oversized  |       |
| `test-audit-technical-seo`       | 07              | oversized  |       |
| `meta-create-skill`              | 07              | oversized  |       |
| `arch-design-landing-wireframe`  | 08              | oversized  |       |

`status` values: `oversized`, `in-migration`, `migrated`, `intentionally-deferred`, `exempt`. The `notes` column is reserved for scanner-confirmed line counts and exception reasons once issue 04 ships.

## Umbrella Close Criteria

- Every subissue at `D-merge` or with a recorded `intentionally-deferred` / `exempt` reason in this table.
- Every oversized skill at terminal status (`migrated`, `intentionally-deferred`, or `exempt` with reason).
- Direct Mode preservation verified and recorded by the owning subissue (03 or 05).

> Non-goal: this tracker holds the index, the dependency graph, and the close criteria — never runtime behavior, never contract text. Update only when (a) a subissue folder prefix changes on disk, (b) a skill's migration status changes, or (c) a global guardrail is added or removed.
```

The starting `state-prefix` value for issue 00 is `I-draft` because planning synthesis is approved and implementation is the next phase. All other subissues start at `P-draft`. The implementer should re-verify these against on-disk reality at write time and adjust.

# Risks

- **Append-instead-of-replace on the guardrails block.** If the implementer treats the existing `## Global Guardrails` section as preserved and adds a new section, the README ends up with two guardrail blocks. The structural rule forbids two declarative versions of the same rule. Mitigation: the edit replaces the existing block in place; verify by string-searching for the old declarative bullets afterward.
- **Markdown-table line-length problems.** Long `done-evidence` cells can wrap awkwardly in some renderers. Mitigation: keep each cell to one short clause; if a clause needs more, link to a fuller description in the owning subissue brief.
- **Subissue link rot.** The status table links to subissue planning briefs by relative path. If a subissue folder is renamed (state prefix migration, slug change), every link in the table breaks. Mitigation: link by directory path only (e.g., `./01-skill-shape-contract/planning/plan.md`), not by content anchor; the umbrella's numeric prefixes are stable for this migration.
- **State-prefix drift between the table and the actual subissue folder.** If the implementer writes `state-prefix: P-draft` for issue 01 but the on-disk folder has already advanced to `P-synth`, the tracker is wrong on day one. Mitigation: at write time, the implementer reads the on-disk reality for each subissue and copies the prefix from there. The tracker is a mirror, never a source.
- **Forgetting the addendum on `01-skill-shape-contract`.** The synthesis moved the external Claude Code documentation citation out of the tracker and into issue 01's planning brief. If that move is dropped, the rationale is lost. Mitigation: the addendum is part of the implementation deliverable, not optional follow-up. Verified by reading `01-skill-shape-contract/planning/plan.md` after the edit.
- **Markdown-table column drift between the two tables.** `Subissue Status` has seven columns; `Migration Status` has four. A reader scanning quickly might expect them to share a shape. Mitigation: name the tables and their columns explicitly, and place a short framing sentence above each.
- **Re-emitting the pre-scanner line counts.** The implementer might be tempted to put the snapshot numbers in the README's `notes` column "to be helpful." The synthesis decided against this. Mitigation: leave the `notes` column empty in the initial commit; the snapshot stays in `planning/plan.md`'s addendum log only.
- **Folder-rename pressure.** The standard `consult-issue` flow expects issue roots to carry state prefixes. The umbrella convention here uses numeric ordering prefixes instead. The implementer should not rename `00-skill-shape-tracker` to `I-draft-00-skill-shape-tracker` — that breaks the umbrella's numeric ordering and conflicts with the synthesis decision recorded in `planning/plan.md` addendum log. State for these nested subissues is tracked through the tracker's `state-prefix` column.

# Simpler Alternative

Skip `## Migration Status` entirely in the initial commit and ship only `## Subissue Status` plus `## Umbrella Close Criteria`. The migration table is provisional anyway and most of its informational content shows up later via issue 04's scanner output. This is reasonable but I do not recommend it: leaving the migration table out means the umbrella loses the cross-issue view that prompted the tracker in the first place. An executor reading the README would still have to chase six different subissue briefs to learn which skills are oversized today. The cost of including the table is small (six rows, four columns, two of them empty) and the value is real.

A second alternative: keep the existing declarative guardrails block and only append new sections (no in-place reshape). Reject. The whole point of the structural boundary is that the tracker links instead of copies; leaving the declarative block in place ships exactly the duplication the synthesis ruled against.

# Checklist

### Edit `issues/skill-shape-migration/README.md`

- [ ] Preserve lines covering the intro paragraph and the `SKILL.md` / `subroutines/` / controllers diagram unchanged.
- [ ] Preserve the `## Subissues` numbered list 1–9 unchanged (or align the existing list to numeric prefixes if it has drifted).
- [ ] Replace the existing `## Global Guardrails` block in place with eight one-line navigational pointers, including the "line count is a pressure signal" framing as the last bullet.
- [ ] Append `## Subissue Status` markdown table with columns `# | folder | purpose | depends-on | blocks | state-prefix | done-evidence` and nine rows.
- [ ] At write time, read each subissue folder's on-disk state and copy the prefix into the table; do not write a value that disagrees with the folder.
- [ ] Encode dependency edges in the table:
  - 00: depends-on —, blocks 01–08.
  - 01: depends-on 00, blocks 02, 03, 04, 05.
  - 02: depends-on 01, blocks 05.
  - 03: depends-on 01, blocks 05.
  - 04: depends-on 01, blocks 05, 08.
  - 05: depends-on 01, 02, 03, 04, blocks 06, 07, 08.
  - 06: depends-on 05, blocks 08.
  - 07: depends-on 05, blocks 08.
  - 08: depends-on 05, 06, 07, blocks —.
- [ ] Append `## Migration Status` markdown table with columns `skill | owning subissue | status | notes` and six rows for the six oversized skills, all with initial `status: oversized` and empty `notes`.
- [ ] Append a short framing sentence under `## Migration Status` listing the five permissible `status` values.
- [ ] Append `## Umbrella Close Criteria` with three bulleted clauses (terminal subissue states; terminal oversized-skill statuses; Direct Mode preservation verified by owning subissue 03 or 05).
- [ ] Append the one-line non-goal note under the new sections.

### Edit `issues/skill-shape-migration/01-skill-shape-contract/planning/plan.md`

- [ ] Append one entry to the `## Addendum Log` referencing the external Claude Code documentation about `SKILL.md` as the required overview/navigation entrypoint with a recommendation to keep it under 500 lines, framed as motivation for the framework's stricter contract.

### Verification

- [ ] Confirm `issues/skill-shape-migration/` has exactly nine numbered subfolders matching the table's `folder` column.
- [ ] Confirm every subissue has both `planning/` and `implementation/` with `plan.md`, `claude.md`, `codex.md` present.
- [ ] Confirm the README no longer contains a declarative `## Global Guardrails` block alongside the new pointer bullets (search for representative phrases from the old block).
- [ ] Confirm no `.ts`, hook, schema, or skill source file is touched by this issue.
- [ ] Confirm pre-scanner line counts appear nowhere in `README.md` and only in `00-skill-shape-tracker/planning/plan.md`'s addendum log.
- [ ] Confirm the issue 01 addendum entry exists and references the external documentation.
- [ ] Confirm relative links in the status table resolve (each `./NN-...-skill-/.../plan.md` path exists).
- [ ] Confirm the table's `state-prefix` column matches each subissue folder's actual state at the time of the commit.

### Cleanup and rollout

- [ ] No code changes, so no test runs required. Verification is read-only.
- [ ] Update `planning/plan.md`'s addendum log with one entry: "implementation completed by editing README.md and 01 contract addendum; tracker now operational."
- [ ] Do not rename `00-skill-shape-tracker` to add a state prefix; the umbrella's numeric ordering takes precedence for nested subissues. State for issue 00 itself is recorded as the `state-prefix: I-draft` cell in its own row of the new `## Subissue Status` table.

## Rebuttal Addendum

Codex's implementation position is a faithful procedural restatement of the synthesized planning brief. That is appropriate — at implementation time the shape decisions are already pinned, so most of what an implementation consultant can add is execution discipline, foot-gun prevention, and verification mechanics. Both Claude and Codex agree on the headline shape: one README edit, three new sections, fan-in dependency edges, verbatim `consult-issue` lifecycle vocabulary, six oversized skills listed by name with empty `notes` until issue 04 ships, no runtime/hook/schema/skill changes. The disagreement is narrow.

**Codex's "Edit only `issues/skill-shape-migration/README.md`" framing drops a deliverable the synthesis required.** The planning synthesis specifically moved the external Claude Code documentation citation out of the tracker and into `01-skill-shape-contract`'s planning brief addendum log. Codex's first checklist item ("Edit only `issues/skill-shape-migration/README.md` for the tracker artifact") implicitly excludes the 01 addendum and the body of Codex's brief never reintroduces it. An implementer following Codex's brief would skip that move and the rationale would be lost. Synthesis required two file edits, not one: the README extension and the 01 addendum entry. The implementation contract must include both.

**Codex names the right rules but not the mechanisms that prevent foot-guns.** Three places where this matters:

- *In-place replace vs. append for the guardrails block.* Codex says "Reshape `## Global Guardrails` into navigational pointers" but does not explicitly say "replace the existing block in place" and does not include a verification step that proves the old declarative bullets are gone. An implementer reading the bullet "Reshape" alongside "Append `## Subissue Status`" might reasonably interpret the action as "add new section, leave old alone." The README would then ship with two parallel guardrail lists — exactly the duplication the planning structural rule forbids. Mitigation: state the action as "replace in place" and add a verification grep for representative phrases from the old block (e.g., "Do not increase the user mental model", "Do not force subroutine selection in Direct Mode") to confirm they are gone.

- *Folder rename pressure.* The standard `consult-issue` workflow expects issue roots to carry state prefixes. Issue 00's folder is `00-skill-shape-tracker`, not `I-draft-00-skill-shape-tracker`. The synthesized planning brief explicitly addressed this in its addendum log: "Folder is not renamed because the umbrella `skill-shape-migration/` uses numeric ordering prefixes ... state advancement for these subissues is tracked through the addendum log and through the tracker's own `state-prefix` column once issue 00 ships." Codex's brief never mentions the folder-rename question at all. An implementer who has only read Codex's brief plus the workflow's general state-prefix rule would reasonably assume the rename is required. The implementation checklist must explicitly forbid the rename.

- *Markdown-table cell length discipline.* The `done-evidence` and `notes` columns will get long in some rows and short in others. Mixing wrapped multi-line cells with one-line cells inside the same table looks bad in some renderers and obscures readability. Codex's brief does not address this. Mitigation: pick one cell-length convention (one short clause per cell, link out for longer prose) and apply it consistently.

**Codex contributes one verification mechanic Claude should adopt.** Codex's checklist includes `git --no-pager diff -- issues/skill-shape-migration/README.md` as a verification step. That is a concrete, fast way to prove the change is tracker-only and worth pulling into the merged execution contract. Claude's checklist had a softer phrasing ("confirm no `.ts`, hook, schema, or skill source file is touched") that requires a manual scan; Codex's diff command makes the verification trivially auditable. Adopt unchanged, with a parallel diff against the 01 contract planning brief to confirm the addendum entry landed.

**Codex's caution about state-prefix initial values is genuinely sharper than Claude's default.** Claude's brief defaulted all subissues except 00 to `P-draft` with a "verify at write time" caveat. Codex's framing is better: "the initial rows should record the current durable phase state from the phase brief rather than inventing generic values like `open` or `planned`. For issue 00, the planning brief says implementation has advanced to `I-draft`; other rows should reflect their current phase state only when known from their issue files." The discipline of "say what you know, not what you assume" is more honest at write time. In practice the answer for the other eight subissues is `P-draft` (their planning consultant files are placeholders), but stating the discipline as Codex does prevents an implementer from filling in fictional state. Adopt the framing.

**Codex's "Simpler Alternative" rejection is right and worth confirming.** Codex considers shipping only `## Subissue Status` and skipping `## Migration Status` until issue 04 exists, then rejects it because the umbrella's main coordination burden is cross-issue visibility — readers need to see that known oversized skills have owners before scanner evidence is canonical. Claude reached the same conclusion. Both positions agree the tracker ships with all three sections in the initial commit. Synthesis can keep this stable.

**Net merged execution contract.** Two file edits, not one: extend `issues/skill-shape-migration/README.md` with the three new sections plus the in-place guardrails reshape, and append one entry to `issues/skill-shape-migration/01-skill-shape-contract/planning/plan.md`'s `## Addendum Log` carrying the external Claude Code documentation reference. Reshape is a true in-place replace with a grep-based verification that the old declarative bullets are gone. Folder rename is explicitly forbidden in the checklist. Cell-length discipline is one-short-clause-per-cell with link-outs for longer prose. State-prefix initial values are filled from on-disk reality, not from defaults. Verification includes `git --no-pager diff` against both edited files to confirm tracker-only and addendum-only changes. All other shape decisions from the planning synthesis carry through unchanged.

No real fork remains. Five small refinements, all on the side of "make the contract executable without ambiguity," and one accepted Codex contribution (the diff verification mechanic).

## Addendum Log

- Independent Claude implementation position written from inherited `planning/plan.md` (synthesized and approved), `implementation/plan.md`, the live `issues/skill-shape-migration/README.md`, and the live subissue folder layout under `issues/skill-shape-migration/`. Codex's implementation consultant file was not read.
- Rebuttal addendum written against Codex's independent implementation position only; Codex's rebuttal addendum was not read (it currently reads "Pending peer implementation position").
