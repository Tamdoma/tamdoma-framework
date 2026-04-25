# 00 Skill Shape Tracker Planning

## User Intent Snapshot

**Requested change:** Keep an umbrella control issue for the skill-shape migration.
**Outcome sought:** A reliable tracker records sequencing, dependencies, and closure criteria for the numbered subissues.
**Why this matters now:** The migration spans docs, templates, hooks, scanners, and individual skills.
**Constraints and exclusions:** Do not implement runtime behavior in the tracker. Preserve Direct Mode and the approved migration sequence.
**Decision trigger:** Approve the tracker as the coordination artifact before executing migration subissues.

## Scope

- Add the cross-issue tracker as appended sections on `issues/skill-shape-migration/README.md`.
- Encode the dependency graph among the nine numbered subissues.
- Encode lifecycle state per subissue and migration state per oversized skill.
- Define the closure evidence required to close the umbrella.
- Reshape the existing global guardrails into navigational pointers to their owning subissues.

## Non-Goals

- Do not edit skill runtime behavior.
- Do not migrate any individual skill.
- Do not define the contract text — issue 01 owns it.
- Do not measure or adjudicate skill sizes — issue 04 owns it.
- Do not duplicate runtime validation, scanner thresholds, or contract clauses.

## Deliverables

- Three new sections on `issues/skill-shape-migration/README.md`: `## Subissue Status`, `## Migration Status`, `## Umbrella Close Criteria`.
- Existing global-guardrails block reshaped so each bullet is a one-line navigational pointer of the form `<short label> — canonical text in <subissue link>`.
- Pre-scanner skill-size snapshot recorded once in this issue's addendum log, not in the tracker body.

## Inputs Reviewed

- `issues/skill-shape-migration/README.md`
- `issues/skill-shape-migration/00-skill-shape-tracker/implementation/plan.md`
- Subissue folder presence under `issues/skill-shape-migration/` (00 through 08)
- Live skill listing under `.claude/skills/`
- `consult-issue` lifecycle prefix vocabulary (`P-draft`, `P-synth`, `I-draft`, `I-synth`, `I-ready`, `C-ready`, `C-fix`, `D-merge`)

## Findings

The tracker is a coordination index, not an executable plan. Both planning consultants converged on this scope after one rebuttal round and one user-requested deeper round.

The dependency graph among subissues is fan-in, not linear:

- 01 depends on 00.
- 02, 03, and 04 depend on 01 and are parallel siblings of each other.
- 05 fans in from `{01, 02, 03, 04}` because the proof migration needs the contract, the meta-skill enforcement, runtime validation, and scanner output.
- 06 and 07 depend on 05 and are parallel siblings of each other.
- 08 fans in from `{05, 06, 07}` because cleanup runs only after every migration is in.

Two tables carry state in different authority classes. `Subissue Status` is an authoritative mirror of on-disk issue-folder prefixes, because those prefixes are themselves the canonical source of truth set by `consult-issue`. `Migration Status` is provisional until issue 04 ships, because the framework cannot adjudicate skill size until the scanner exists. The two classes share the README artifact but should be reconciled differently when drift appears.

The boundary that prevents the tracker from absorbing other issues' work is structural, not procedural. Folder prefix is canonical truth; the tracker is a derived view; updates fire only on three triggers (folder-prefix change, migration-status change, guardrail change); guardrails are navigational pointers, not contract clauses. These rules together prevent the most likely failure mode — tracker becoming a second implementation plan.

Codex contributions that sharpen the design beyond Claude's earlier brief: the `Done evidence` column forces concrete closure proof rather than progress mood; the `Blocks` column gives each row an upstream and downstream view; the framing "line count is a pressure signal, not the objective" prevents the migration from being silently reduced to a numerical exercise; and the authority distinction between authoritative `Subissue Status` and provisional `Migration Status` is the right reading of how the two tables differ.

## Judge Synthesis

The two positions converged on the headline shape — README as the single tracker surface, fan-in dependency graph in the table columns, lifecycle reuse from `consult-issue`, no separate `status.md`, oversized skills listed by name with a five-value status vocabulary. Four residual forks survived the second rebuttal round and resolve as follows:

- **Fan-in vs linear-chain prose.** Codex's body and checklist still described a chain (`00 → 01 → 02 → ... → 08`). The actual graph is fan-in: 02, 03, 04 are parallel after 01; 05 fans in from four predecessors; 08 fans in from three. Linear-chain prose would mislead executors who can otherwise parallelize 02–04. Decision: fan-in in prose and edge list.
- **Navigational pointers vs summarized-enforceable guardrails.** Codex's revised list still read as declarative contract clauses with a link-back appended. Two declarative versions of the same rule drift the moment issue 01 refines its text. Decision: collapse each guardrail bullet to a one-line navigational pointer.
- **Hardcoded line counts in the tracker body vs notes-only.** Codex retained the six numeric line counts as a "provisional baseline pending issue 04." That keeps two sources of size data with no synchronization mechanism. Decision: list skills by name in the migration-status table; let the `notes` column carry scanner-confirmed counts when issue 04 lands; record the pre-scanner snapshot once in this issue's addendum log.
- **External Claude Code documentation citation.** Codex placed external doc citation about `SKILL.md` length in the tracker as motivation. Motivation prose belongs to issue 01, where the contract rationale lives. Decision: drop from tracker; add the reference to `01-skill-shape-contract`'s planning brief.

Codex contributions adopted unchanged: the `Done evidence` column, the `Blocks` column, the authority distinction between authoritative `Subissue Status` and provisional `Migration Status`, the "line count is a pressure signal" framing.

Claude contributions adopted unchanged: README-only tracker surface, verbatim `consult-issue` prefix vocabulary, three update triggers, link-not-copy structural boundary, five-value migration-status vocabulary.

## Decision

Use `issues/skill-shape-migration/README.md` as the single tracker surface. Append three new sections: `## Subissue Status`, `## Migration Status`, `## Umbrella Close Criteria`. Reshape the existing global-guardrails block so each bullet is a one-line navigational pointer to its owning subissue rather than a free-standing rule. Issue 00's deliverable is the README extension only; no other file changes.

The status table uses verbatim `consult-issue` lifecycle vocabulary in the `state-prefix` column. The migration-status table uses a five-value vocabulary (`oversized`, `in-migration`, `migrated`, `intentionally-deferred`, `exempt`). Dependency edges are recorded as fan-in. Pre-scanner skill-size data lives in the addendum log, not the tracker body.

## Dependencies

- `01-skill-shape-contract` owns guardrail canonical text.
- `03-runtime-validation` owns Direct Mode preservation verification.
- `04-skill-size-scanner` owns size measurements and exception policy.
- `05-dev-build-astro-migration` owns the proof-case migration outcome and the second Direct Mode preservation demonstration.

## Detailed Checklist

### Tracker artifact (issues/skill-shape-migration/README.md)

- [ ] Preserve the existing intro paragraph and the `SKILL.md` / subroutines / controllers diagram unchanged.
- [ ] Preserve the numbered subissue list 1–9 unchanged.
- [ ] Reshape the existing `## Global Guardrails` block so each bullet is a one-line navigational pointer of the form `<short label> — canonical text in <subissue link>`.
- [ ] Append `## Subissue Status` table with columns `# | folder | purpose | depends-on | blocks | state-prefix | done-evidence`.
- [ ] Encode dependency edges in the table:
  - 00 ← (none)
  - 01 ← {00}
  - 02 ← {01}
  - 03 ← {01}
  - 04 ← {01}
  - 05 ← {01, 02, 03, 04}
  - 06 ← {05}
  - 07 ← {05}
  - 08 ← {05, 06, 07}
- [ ] Use verbatim `consult-issue` prefixes in the `state-prefix` column (`P-draft`, `P-synth`, `I-draft`, `I-synth`, `I-ready`, `C-ready`, `C-fix`, `D-merge`).
- [ ] Append `## Migration Status` table with columns `skill | owning subissue | status | notes`.
- [ ] List the six known oversized skills by name only: `dev-build-astro` (owner: 05), `design-create-components` (owner: 06), `design-create-mockup` (owner: 06), `test-audit-technical-seo` (owner: 07), `meta-create-skill` (owner: 07), `arch-design-landing-wireframe` (owner: 08).
- [ ] Set initial `status` to `oversized` for all six; leave `notes` empty until issue 04 ships.
- [ ] Append `## Umbrella Close Criteria` with three clauses:
  - Every subissue at `D-merge` or with a recorded `intentionally-deferred` / `exempt` reason.
  - Every oversized skill at terminal status (`migrated`, `intentionally-deferred`, or `exempt` with reason).
  - Direct Mode preservation verified and recorded by the owning subissue (03 or 05).
- [ ] Add a one-line non-goal beneath the new sections: tracker holds index, dependency graph, and closure criteria — never runtime behavior, never contract text.

### Authority and update discipline

- [ ] Treat `Subissue Status` as an authoritative mirror of on-disk issue-folder prefixes; never set a `state-prefix` value that does not match the on-disk folder.
- [ ] Treat `Migration Status` as provisional until issue 04 ships; do not adjudicate sizes here.
- [ ] Update the tracker only on three triggers: subissue folder-prefix change, migration-status change, guardrail change.
- [ ] Record the pre-scanner skill-size snapshot once in this issue's addendum log, not in the tracker body.

### Cross-issue coordination

- [ ] Add an addendum entry on `01-skill-shape-contract`'s planning brief carrying forward the external Claude Code documentation reference about `SKILL.md` length recommendations.
- [ ] Confirm every subissue folder under `issues/skill-shape-migration/` has both `planning/` and `implementation/` with `plan.md`, `claude.md`, `codex.md` present.

## Acceptance Criteria

- A reader can open `README.md` and answer "which subissue is next?" and "which oversized skills still need migration?" without opening any other file.
- The status-table `state-prefix` column reflects on-disk reality at the time of any tracker update.
- No contract text, runtime rule, or scanner output is duplicated inside the tracker.
- Migration-status `notes` remain empty until issue 04 (scanner) provides confirmed measurements.
- The umbrella does not close while any subissue is non-terminal or any oversized skill is non-terminal.

## Done Means

Planning is complete when this `plan.md` is the agreed coordination decision and `implementation/plan.md` (the execution brief for issue 00) can produce the README extensions described above without re-litigating shape.

## Tracker Update Imperative

Any `consult-issue`, `implement-issue`, or `check-issue` pass for this issue must update `issues/skill-shape-migration/README.md` in the same change whenever it changes this issue's durable state or folder prefix, migration status, guardrail ownership, dependency edges, or done evidence. Before finishing the pass, verify this issue's `## Subissue Status` row has the current folder link, `state-prefix`, dependencies, blocks, and done-evidence; verify any owned rows in `## Migration Status` changed by the pass. Treat a stale tracker row as a contract failure.

## Addendum Log
- Planning file restored during canonical issue-structure migration.
- Synthesized after one rebuttal round and one user-requested round-2 rebuttal. Four micro-decisions resolved on evidence: fan-in dependency graph in prose; navigational guardrail bullets; no hardcoded line counts in tracker body; external Claude Code documentation citation moved to `01-skill-shape-contract` planning brief.
- Codex contributions adopted: `Done evidence` column, `Blocks` column, authority distinction between Subissue Status and Migration Status, "line count is a pressure signal, not the objective" framing.
- Claude contributions adopted: README-only tracker surface, verbatim `consult-issue` prefix vocabulary, three update triggers, link-not-copy structural boundary, five-value migration-status vocabulary.
- Pre-scanner skill-size snapshot for traceability (will be replaced by issue 04 scanner output in the migration-status `notes` column when available):
  - `dev-build-astro` 2136 lines
  - `design-create-components` 769 lines
  - `design-create-mockup` 667 lines
  - `test-audit-technical-seo` 639 lines
  - `meta-create-skill` 612 lines
  - `arch-design-landing-wireframe` 533 lines
- Planning synthesis approved by user. Durable phase state advanced from `P-synth` to `I-draft`. Initial decision (since superseded) was to leave umbrella subissue folders unprefixed because `skill-shape-migration/` uses numeric ordering prefixes (`00-`, `01-`, ...) on subissue roots and state advancement was to be tracked through addendum logs and the tracker's own `state-prefix` column.
- Override recorded after implementation synthesis approval: user asked for the standard `consult-issue` folder rename to be applied. Folder renamed from `00-skill-shape-tracker` to `I-ready-00-skill-shape-tracker` via `git mv` in both the worktree (branch `worktree-00-skill-shape-migration`) and the main checkout (branch `main`). Numeric ordering preserved inside the new prefixed name. Other subissues 01–08 retain numeric-only folder names until their own durable states advance.
