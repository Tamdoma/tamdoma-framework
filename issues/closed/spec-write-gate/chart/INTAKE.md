# Intake: spec-write-gate

## Scope
Destination: admin-select-blueprint writes /.spec/schema.md as a derived blueprint copy through the canonical Write/Edit path without a cp workaround. Standalone issue, one leaf; sibling of skill-lane-argument-kind under the same root (enforcement built for phase/deliverable skills misfires on control-plane skills).

## Provenance
- GitHub: Tamdoma/tamdoma-framework#12
- Operator: 2026-09-15 session, /chart-issues "Pick up all the issues and let's chart it out. Use slot b."

## Source: Tamdoma/tamdoma-framework#12
# admin-select-blueprint cannot write /.spec/schema.md via canonical Write/Edit — placeholder-completeness hook blocks derived blueprint copy

Source: Tamdoma/tamdoma-framework#12
URL: https://github.com/Tamdoma/tamdoma-framework/issues/12

Unverified intake.

## Observation
`admin-select-blueprint` Step 3 copies the selected blueprint to `/.spec/schema.md` with a derived header. Writing that file via the canonical Write/Edit tools is blocked:

- The placeholder-completeness Edit/Write hook (`.claude/hooks/index.ts`) scans the whole file and BLOCKS on the blueprint's own legitimate template placeholders and example text copied verbatim from the canonical blueprint. Observed block:
  ```
  BLOCKED: Found 2 placeholder(s):
  Bracketed placeholders (1): - [YYYY-MM-DD]
  Incomplete content markers (1): - lorem ipsum
  Source: 2025-12-17-astro-development-audit.md
  ```
  Placeholders such as `[YYYY-MM-DD]`, `[workspace]`, `[project]` and "lorem ipsum" example text are legitimate content of the canonical blueprint. `/.spec/schema.md` is a DERIVED copy of a blueprint, not a deliverable.
- Separately, the `pretool-bash-astro-init` hook blocks nested-interpreter (`python -c` / heredoc) writes that reference `.spec/` with:
  ```
  [tamdoma][BLOCK][spec-bash-write-unresolved] Opaque nested interpreter references .spec/; use canonical Write/Edit
  ```

Net: with the nested-interpreter path blocked AND the canonical Write/Edit path blocked by the placeholder gate, the only way to create `/.spec/schema.md` is a plain `cp`, which sidesteps the canonical Write/Edit path Step 3 implies.

## Location
`admin-select-blueprint` Step 3 (write `/.spec/schema.md`). Hooks involved: `.claude/hooks/index.ts` (placeholder-completeness Edit/Write gate) and `.claude/hooks/pretool/pretool-bash-astro-init.ts` (`spec-bash-write-unresolved`). Blueprint copied: `/.claude/workspaces/website/blueprints/local-business-website.md`.

## Reproduction
Run `/admin-select-blueprint local-business-website` (website workspace active). At Step 3, attempt to write `/.spec/schema.md` from the blueprint via Write/Edit -> blocked by placeholder gate. Attempt via a bash nested interpreter that references `.spec/` -> blocked by `spec-bash-write-unresolved`. Reproduced this session; only `cp` succeeded.

## Expected behavior
`admin-select-blueprint` should have a sanctioned way to write `/.spec/schema.md` as a derived blueprint copy. Either exempt `/.spec/schema.md` (derived blueprint copy) from the placeholder-completeness gate, or give the skill an approved write path so Step 3 does not depend on `cp`.

## Urgency
Blocks the canonical write path for blueprint selection; `/.spec/schema.md` still gets written but only via a `cp` workaround that bypasses the intended Write/Edit enforcement. Workaround: assemble the header+body in the scratchpad and `cp` it to `/.spec/schema.md`.

## Agent findings
Inspected at HEAD. `validate-placeholders.ts` header declares three path modes: `.claude/**`/`.temp/**` skip, template files must contain placeholders, `.spec/**` = deliverable and blocks on placeholders; wired at `hooks/index.ts:68` via `runProfiledCheck('placeholders', ...)`. `/.spec/schema.md` therefore falls in the deliverable mode although it is a mechanical derived copy of a blueprint that legitimately contains `[YYYY-MM-DD]`, `[workspace]`, `lorem ipsum`. `admin-select-blueprint/SKILL.md:11` already declares `output_path_pattern: /.spec/schema.md` under key derived_schema_path, and Step 3 (:71) is the copy. The `spec-bash-write-unresolved` message in the report is emitted by `classify-spec-bash-mutation.ts:976` (opaque nested interpreter), not `pretool-bash-astro-init.ts`; that block is intended and not a defect. Plain `cp` passed because `/.spec/schema.md` has no bound schema (`validate-yaml-frontmatter.ts:76-107`). The single wrong gate is the placeholder deliverable mode at `validate-placeholders.ts:135-137`, which classifies every `.spec/` path as an authored deliverable. Root is the same as skill-lane-argument-kind: the gate cannot tell an authored deliverable from a derived framework artifact. Recommended fix direction: classify derived artifacts (the skill's declared derived outputs) out of the deliverable placeholder mode rather than a bare path exemption.
