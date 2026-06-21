# Position

The execution is a single additive edit to `.claude/docs/reference-index.md`: seven new pipe-table rows directly under the existing `r0-intel-method/INDEX.md` row (line 180). The ordered structure in `implementation/plan.md` is already correct; my independent position does not reshape it, it hardens the two steps that actually decide pass/fail and pins the live table contract I confirmed this turn.

The live index is a strict three-column table — `` | `<path>` | <Purpose> | <Related Docs> | `` — where the Related Docs cell is either `---` (none) or semicolon-separated backtick paths (`.claude/docs/reference-index.md` lines 160–193). The seven new rows must match that exact shape. The two highest-leverage execution facts, both inherited from the approved planning synthesis, are: (1) the path cell must be backtick-wrapped or `parseReferenceIndexRows` skips the row and the gate stays red (`issues/.scripts/audit-reference-index-drift.ts`); (2) the drift audit is a git diff, so it must run against this issue's real base/head pair, not an arbitrary one, or it can read green for the wrong reason.

This is a documentation-registration edit, not a code change. No new abstraction, parser, config, or file is needed — the per-file row is the established primitive (e.g. lines 170, 192, 193), so the absence-of-new-primitive test is satisfied by reuse.

# Recommended Direction

- **Source each Purpose cell from the component doc's own content**, not from the `INDEX.md` Related Docs enumeration. Read `brief-intake.md`, `harvest-to-saturation.md`, `voc-mining.md`, `input-distillation.md`, `recon.md`, `intel-sources.md`, `keyword-opportunity.md` and write one honest line each describing that specific stage's role (`.claude/skills/_shared/libraries/r0-intel-method/`).
- **Apply the bounded Related Docs rule from the synthesized brief.** Every new row's Related Docs cell links the parent `.claude/skills/_shared/libraries/r0-intel-method/INDEX.md`. Add an OCEAN (`ocean/ocean.md`) or persuasion-doctrine (`persuasion-doctrine/`) cross-reference only on a row whose own doc names or applies that relationship; otherwise the parent index is the sole value. Never blanket-copy the `INDEX.md` row's full enumeration onto every row (`issues/open/r0-intel-registration/planning/plan.md`).
- **Match the live three-column shape exactly.** Each row is `` | `<path>` | <Purpose> | <Related Docs> | `` with the path as a backtick-wrapped cell 0. A two-column or four-column row, or an un-backticked path, is a defect (`.claude/docs/reference-index.md`; `issues/.scripts/audit-reference-index-drift.ts`).
- **Insert as one contiguous block immediately after line 180**, in the `INDEX.md` row's stated order (brief-intake → harvest-to-saturation → voc-mining → input-distillation → recon → intel-sources → keyword-opportunity) so the family reads top-down and the diff is a clean seven-line addition.
- **Verify with the correct refs.** Determine base = this issue branch's divergence point from `main` (the pre-edit state) and head = the working tree carrying the seven rows, then run `bun issues/.scripts/audit-reference-index-drift.ts <base> <head>` over `indexed_scopes` and confirm zero rows whose path starts with `.claude/skills/_shared/libraries/r0-intel-method/`. Follow with `bun run framework:verify`.

# Risks

- **Wrong base/head → false green (high).** The audit only reports drift for paths that changed between the two refs. Run it against a base that already contains the rows, or a head that does not, and it reports zero for the wrong reason. Mitigation: pin base to the pre-edit ref and head to the working state, and sanity-check that the diff actually contains the seven additions.
- **Parser-invisible row (high if it slips).** An un-backticked path cell, or a malformed/mis-columned pipe row, is silently dropped by `parseReferenceIndexRows`, so the drift persists even though seven rows are visibly present (`issues/.scripts/audit-reference-index-drift.ts`). Mitigation: copy a neighboring row's exact shape (line 170 or 192) and only swap path/Purpose/Related contents.
- **Purpose-cell drift (medium).** Copying the `INDEX.md` summary instead of reading each doc yields generic cells that pass the parser but weaken the index as a lookup surface and misrepresent the doc. Mitigation: author each cell from the doc body.
- **Neighbor-row collateral edit (medium).** An accidental change to the `INDEX.md` row or any adjacent row violates the "only seven additive rows" acceptance criterion. Mitigation: diff-review `reference-index.md` and confirm the `INDEX.md` row is byte-unchanged.
- **Scope creep into INDEX-only siblings (low).** The neighboring `image-slot-coverage/INDEX.md` group (line 179) also lacks per-file rows; it is out of scope and must not be "fixed" here.

# Simpler Alternative

There is no safe simpler execution. The single covering directory row is the obvious simplification and the live audit rejects it: `findCoveringDirectoryRow` returns `null` when a same-parent file row exists, and the `INDEX.md` row is that row (`issues/.scripts/audit-reference-index-drift.ts`). Seven additive rows is already the minimal change that clears the gate. The only genuine economy is keeping every new row's Related Docs at the parent index alone unless the doc itself asserts more — which the bounded rule already permits.

# Checklist

### Workstream A — Author the seven rows

- [ ] Read each of the seven component docs and draft a content-accurate one-line Purpose cell (`.claude/skills/_shared/libraries/r0-intel-method/`).
- [ ] For each row, set Related Docs to the parent `r0-intel-method/INDEX.md`, plus only the OCEAN/persuasion-doctrine cross-reference the doc itself applies.
- [ ] Format each row as the live three-column shape `` | `<path>` | <Purpose> | <Related Docs> | `` with backtick-wrapped path cell 0.
- [ ] Insert the seven rows as a contiguous block immediately after line 180, in `INDEX.md` order.

### Workstream B — Verify

- [ ] Confirm base = pre-edit divergence ref and head = working state; confirm the diff contains exactly the seven additions before trusting the audit.
- [ ] Run `bun issues/.scripts/audit-reference-index-drift.ts <base> <head>` over `indexed_scopes`; confirm zero `r0-intel-method/` rows.
- [ ] Run `bun run framework:verify`; confirm no gate regressed.
- [ ] `git --no-pager diff -- .claude/docs/reference-index.md`; confirm only seven additive rows landed and the `INDEX.md` row is unchanged.

### Preservation constraints

- [ ] No file outside `.claude/docs/reference-index.md` modified.
- [ ] The `INDEX.md` row and every unrelated row are byte-unchanged.
- [ ] No directory row added; no audit-script or `issues/config.yaml` edit.

## Rebuttal Addendum

Responding to Codex's independent implementation position.

**Core agreement — no execution fork.** Codex lands on the same mechanical execution I did: seven additive, parser-visible per-file rows immediately after the `r0-intel-method/INDEX.md` row, directory-row substitution rejected, Related Docs bounded, and verification pinned to the actual corrective base/head pair. Both positions are grounded in the same audit contract — `parseReferenceIndexRows` reads only pipe lines whose trimmed text starts with a backtick-wrapped path cell, and `findCoveringDirectoryRow` returns `null` because the parent `INDEX.md` row is a same-parent file row (`issues/.scripts/audit-reference-index-drift.ts`). There is no implementation decision for synthesis to resolve.

**Where Codex sharpened my position — a concrete per-doc Related Docs map.** My independent position stated the bounded Related Docs rule abstractly ("only the cross-reference the doc itself applies") but left the per-row mapping to the implementer. Codex goes one step further and pre-maps it: `input-distillation.md` directly applies OCEAN and the persuasion brain-layer / relatability models; `harvest-to-saturation.md`, `recon.md`, and `keyword-opportunity.md` directly name the brain-layer model; the remaining rows carry the parent index only. That is a strictly more actionable authoring guide and I adopt it. One honesty caveat: I confirmed the live three-column table shape this session but did not re-read each component doc body, so I treat Codex's per-doc assertions as the implementer's starting hypothesis to confirm against each doc at authoring time (Workstream A already requires reading each doc), not as a pre-verified fact. The bounded rule is safe either way because the audit gates on path coverage, not Related Docs content.

**Where we fully align and nothing needs correcting.** Codex's Purpose-cell sourcing ("from that component's own frontmatter and first section") matches my "author each cell from the doc body" item; its risk list (invisible rows, wrong verification refs, over-broad Related Docs, neighbor-row churn) is the same set I raised. Measured against the live audit contract, none of Codex's recommendations clash with the host codebase — there is nothing to rebut on grounding.

**Net.** Both independent implementation positions agree on the execution. The only delta is that Codex supplied a concrete per-doc Related Docs map that refines my abstract rule; I adopt it as authoring guidance, pending per-doc confirmation during Workstream A. No execution fork remains for synthesis to resolve.

## Addendum Log

- 2026-06-21 — Initial independent implementation position written from the implementation brief, the inherited planning synthesis, and a live read of the `reference-index.md` table format around line 180.
- 2026-06-21 — Wrote implementation rebuttal addendum against Codex's independent position; concurred on the seven-row execution, adopted Codex's concrete per-doc Related Docs map as authoring guidance pending per-doc confirmation, and found no execution fork to escalate.
