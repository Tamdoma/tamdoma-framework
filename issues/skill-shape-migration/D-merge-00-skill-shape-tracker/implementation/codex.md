# Position

Codex recommends implementing issue 00 as a README-only tracker update. The synthesized planning brief is more specific than the current implementation plan: it rejects a separate `status.md`, selects `issues/skill-shape-migration/README.md` as the single rollup surface, and limits this issue to tracker text only.

The existing README already contains the umbrella explanation, the nine numbered subissues, and the current global guardrails. The implementation should reshape that one file so it can answer two operational questions without opening the whole issue tree:

1. Which subissue can run next?
2. Which oversized skills still need migration evidence?

This issue should not touch runtime code, hooks, schemas, skill files, scanner logic, or tests beyond verification commands. It should not define the skill-shape contract, measure line counts, or decide scanner exceptions. Those are owned by later numbered issues. Issue 00 only creates the coordination surface that points at them.

The implementation plan should be treated as partially stale where it allows `status.md`, uses a mostly linear sequence, and asks issue 00 to record the global contract in short form. The inherited planning decision supersedes those parts: use the README, encode the fan-in dependency graph, and make guardrails navigational pointers to owning subissues.

# Recommended Direction

Update `issues/skill-shape-migration/README.md` in one scoped edit:

- Preserve the opening explanation and the current `SKILL.md` / `subroutines/` / controllers diagram.
- Preserve the numbered subissue list and folder names.
- Reshape `## Global Guardrails` so each bullet is a short pointer to the issue that owns the canonical rule, not a duplicate contract clause.
- Append `## Subissue Status`.
- Append `## Migration Status`.
- Append `## Umbrella Close Criteria`.

The `## Subissue Status` table should use this column shape:

```markdown
| # | folder | purpose | depends-on | blocks | state-prefix | done-evidence |
```

The dependency graph should be encoded as edges, not as a strict chain:

```text
00 <- none
01 <- 00
02 <- 01
03 <- 01
04 <- 01
05 <- 01, 02, 03, 04
06 <- 05
07 <- 05
08 <- 05, 06, 07
```

The `state-prefix` values should mirror the workflow lifecycle vocabulary: `P-draft`, `P-synth`, `I-draft`, `I-synth`, `I-ready`, `C-ready`, `C-fix`, `D-merge`. Because these subissue folders are currently named with numeric prefixes rather than state prefixes, the initial rows should record the current durable phase state from the phase brief rather than inventing generic values like `open` or `planned`. For issue 00, the planning brief says implementation has advanced to `I-draft`; other rows should reflect their current phase state only when known from their issue files.

The `## Migration Status` table should use this column shape:

```markdown
| skill | owning subissue | status | notes |
```

List the six known oversized skills by name only:

- `dev-build-astro`
- `design-create-components`
- `design-create-mockup`
- `test-audit-technical-seo`
- `meta-create-skill`
- `arch-design-landing-wireframe`

Initial `status` should use the planning-approved migration vocabulary: `oversized`, `in-migration`, `migrated`, `intentionally-deferred`, `exempt`. The initial status for the six known rows should be `oversized`. Leave scanner measurements out of the tracker body until issue 04 ships scanner output. The pre-scanner numeric snapshot already belongs in the planning addendum log.

The `## Umbrella Close Criteria` section should be concrete and minimal:

- Every subissue is at `D-merge` or has an explicitly recorded deferred/exempt reason.
- Every oversized skill is terminal: `migrated`, `intentionally-deferred`, or `exempt` with reason.
- Direct Mode preservation is verified and recorded by the owning subissue, expected to be issue 03 or issue 05.

# Risks

The first risk is implementing the stale `status.md` option from `implementation/plan.md`. That would conflict with the synthesized planning decision and create a second rollup artifact beside the README.

The second risk is turning guardrails into duplicated contract text. The tracker can tell readers where the rule lives, but issue 01 owns the durable skill-shape contract.

The third risk is using a false linear sequence. Issues 02, 03, and 04 are parallel after issue 01; issue 05 fans in from all four prerequisite issues. A chain table would make safe parallel work look blocked.

The fourth risk is making migration status look scanner-confirmed before issue 04 exists. The tracker should seed known oversized skill rows, but measurements and exception policy are scanner-owned.

The fifth risk is over-editing. This issue should be a small README change plus verification. If implementation touches runtime files, skill files, schemas, hooks, or scanner code, it has left scope.

# Simpler Alternative

The simpler alternative is to append only `## Subissue Status` and skip `## Migration Status` until issue 04 exists. Codex does not recommend that because the umbrella's main coordination burden is cross-issue visibility: readers need to see that known oversized skills have owners even before scanner evidence is canonical.

The smallest acceptable implementation is therefore still one README edit with all three sections. Keep the migration rows provisional and evidence-light until issue 04 can update the notes column.

# Checklist

- [ ] Edit only `issues/skill-shape-migration/README.md` for the tracker artifact.
- [ ] Preserve the existing opening explanation and shape diagram.
- [ ] Preserve the existing numbered subissue list and folder names.
- [ ] Reshape `## Global Guardrails` into navigational pointers to owning subissues.
- [ ] Add `## Subissue Status` with columns `# | folder | purpose | depends-on | blocks | state-prefix | done-evidence`.
- [ ] Encode dependency edges as fan-in, not as a strict linear chain.
- [ ] Use workflow state vocabulary from `consult-issue` for `state-prefix`.
- [ ] Add `## Migration Status` with columns `skill | owning subissue | status | notes`.
- [ ] List the six known oversized skills by name.
- [ ] Set initial migration status to `oversized`.
- [ ] Leave scanner measurements out of the tracker body until issue 04 provides output.
- [ ] Add `## Umbrella Close Criteria` with terminal subissue state, terminal skill state, and Direct Mode verification requirements.
- [ ] Do not edit source code, hook files, schemas, scanner files, or skill behavior.
- [ ] Verify all nine numbered subissue folders exist.
- [ ] Verify each subissue has `planning/plan.md`, `planning/codex.md`, `planning/claude.md`, `implementation/plan.md`, `implementation/codex.md`, and `implementation/claude.md`.
- [ ] Verify README links and folder names match the actual subissue folders.
- [ ] Run `git --no-pager diff -- issues/skill-shape-migration/README.md` and confirm the diff is tracker-only.

# Tracker Update Imperative

Codex's position includes the umbrella tracker as a required touched surface whenever this issue changes durable state or folder prefix, migration status, guardrail ownership, dependency edges, or done evidence. Every future pass must keep `issues/skill-shape-migration/README.md` current before finishing, and a stale tracker row should be treated as a contract failure during `check-issue`.

## Rebuttal Addendum
Claude's implementation position should mostly be adopted. It turns the synthesized planning decision into an execution-ready patch shape: replace the existing `## Global Guardrails` block in place, append the three tracker sections, keep Markdown table cells short, leave pre-scanner line counts out of the README, and add the external Claude Code documentation reference to `01-skill-shape-contract/planning/plan.md` instead of putting that rationale in the tracker.

Codex's original implementation position was right on the big boundary: README-only, no `status.md`, no runtime edits, fan-in dependencies, no scanner measurements in the tracker body. Claude improves it by naming the concrete edit order and by catching a subtle implementation hazard: appending new guardrail pointers while leaving the old declarative bullets would create exactly the duplicate contract surface the planning synthesis rejected. The implementation plan should explicitly say "replace the existing guardrails block," not merely "reshape" or "append."

Codex also agrees that issue 01's planning addendum is part of the implementation deliverable. The synthesized planning brief moved the external Claude Code documentation citation out of the tracker and into the contract issue. If issue 00 ships the README update without that addendum, it drops a planning decision on the floor.

The main correction Codex would make to Claude's position is the state-prefix source rule. Claude says to copy the prefix from each subissue folder's on-disk state, but this umbrella uses stable numeric subissue folders (`00-...` through `08-...`) rather than literal `P-draft-...` / `I-draft-...` roots. The planning addendum already records this exception. Implementation should not verify impossible state-prefix/folder-name equality. Instead, it should populate `state-prefix` from the active phase state recorded in each subissue's briefs/addendum logs, with issue 00 starting at `I-draft` and the other issues starting at `P-draft` unless their own briefs record a later durable state. The tracker table then becomes the visible state mirror for this numeric umbrella.

Codex would also soften the proposed "state-prefix drift between the table and actual subissue folder" verification. For this umbrella, the right verification is:

- numeric folder names in the table match the actual nine subissue folders;
- `state-prefix` values use the approved lifecycle vocabulary;
- any non-default state has evidence in that subissue's phase files or addendum log.

With that adjustment, no real fork remains. The final implementation synthesis should take Claude's concrete README content, issue 01 addendum requirement, replacement-in-place guardrail edit, and verification checklist, while preserving Codex's numeric-folder state-source correction.

## Addendum Log

- Independent Codex implementation position rewritten from `implementation/plan.md`, synthesized `planning/plan.md`, the current umbrella `README.md`, and live subissue folder verification.
- Rebuttal addendum written against Claude's independent implementation position.
