# Brief 1: Step 4b rewrite + extraction contract note

## 1. Goal

Implement plan D1–D4 doc changes: `whole-skill-default.md` Step 4b becomes stem-sampled inline extraction; `content-shape-extraction.md` documents that its input is the sampled set.

## 2. Acceptance criteria

1. Step 4b of `whole-skill-default.md` reads: compute the sample set from `content_path/manifest.yaml` completed units using the pinned rule; write `[output_path]/_sample-list.yaml`; execute `prep/content-shape-extraction` logic inline over the sampled pages only, writing per-page manifests to `[output_path]/shape-manifests/[unit_id].yaml`. The "spawn `design-shape-extraction-batch` workers" instruction is gone from this subroutine.
2. The pinned `<!-- verifier-contract: stem-sampling -->` marker + yaml block (below, verbatim) appears in Step 4b.
3. `_sample-list.yaml` schema is documented in Step 4b: `samples: [{unit_id, stem, path, reason}]` where reason is `custom` or `stem-representative`, plus `stem_totals: {stem: count}` over all completed units.
4. `content-shape-extraction.md`: `page_paths` input description and Step 1 say the batch is the stem-sampled set from `_sample-list.yaml`; a validation bullet asserts `page_paths` derives from the sample list. The sampling algorithm itself is NOT duplicated here — reference `phases/whole-skill-default` Step 4b.
5. Existing bullets in Step 4b about shape naming (semantic names, e-commerce shape names) are preserved.

## 3. Read-first

- `.claude/skills/design-create-components/subroutines/phases/whole-skill-default.md` — edit target, Step 4b at ~line 140
- `.claude/skills/design-create-components/subroutines/prep/content-shape-extraction.md` — edit target
- `.claude/skills/design-create-components/subroutines/prep/compute-batch-assignments.md` — manifest schema reference (read-only, do NOT edit)
- `.claude/skills/design-create-components/kit/contracts.md` lines 88,120 — `verifier-contract` marker convention
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Two files edited, nothing else:

- `subroutines/phases/whole-skill-default.md`: replace the Step 4b block (currently "Execute `prep/compute-batch-assignments` to partition pages into batches, then spawn `design-shape-extraction-batch` workers…" through the internal-logic note) with the sampled-inline version. Keep the `> **Note:**` that `prep/content-shape-extraction` is internal logic executed inline — reword it to say the skill agent executes it inline over the sampled set (drop the batch-worker framing).
- `subroutines/prep/content-shape-extraction.md`: frontmatter `page_paths` description, the Input table row, Step 1 intro line, and Validation list each get the sample-set wording.

Sampling rule prose for Step 4b (write it clearly, the marker block carries the machine-checkable parameters):

- Stem of a page = first resolvable of: `handoff.inputs.pages[i].pageType` (join `contentPath` to manifest unit `path`, normalized, basename fallback), the page file's frontmatter `pageType`, the manifest `unit_type`.
- Sample = every `CUSTOM`-stemmed page + the first completed page per other stem in manifest order + any page whose stem resolves to nothing (treated as its own stem).

Pinned marker block, verbatim:

```markdown
<!-- verifier-contract: stem-sampling -->
```yaml
custom_token: CUSTOM
stem_order:
  - handoff_pageType      # inputs.pages[i].pageType joined on contentPath == manifest unit path
  - frontmatter_pageType  # page file YAML frontmatter pageType
  - manifest_unit_type    # content manifest unit_type
representative: first-in-manifest-order
unstemmed: own-stem
```
```

## 5. Do-not

- Do NOT edit `compute-batch-assignments.md`, `design-shape-extraction-batch/SKILL.md`, any blueprint, or `SKILL.md` frontmatter — outside leaf ownership; a mismatch here returns to B with evidence.
- Do NOT remove the e-commerce page-types note or the shape-naming guidance in Step 4b.
- Do NOT duplicate the sampling algorithm into `content-shape-extraction.md` — one definition in `whole-skill-default` (DRY).
- Do NOT add sampling to `shape-merge.md` — it consumes per-page manifests unchanged.
- Return a mismatch with evidence instead of changing scope; exception is a revised brief from B.

Restated: edits are confined to the two named subroutine files; the batch-lane files and blueprints stay untouched; the rule lives once in Step 4b.

## 6. Ordered steps

1. Read both target files fully. (criteria 1–5)
2. Edit `whole-skill-default.md` Step 4b per section 4. (criteria 1, 2, 3, 5)
3. Edit `content-shape-extraction.md` per section 4. (criterion 4)
4. Run the section-7 command. (criterion: checks green)

Advisory size: 2 files, under 12 turns.

## 7. Commands

```bash
: "7e0db16e3d501d2f493365f4a9cc1902b9c21cc5" && bun run hooks:parity && bun run contracts:verify
```

(AKROGON_BASE is `7e0db16e3d501d2f493365f4a9cc1902b9c21cc5`; export it if the form above is awkward.)

## 8. Done-when, evidence and report

Both files edited, marker block verbatim in Step 4b, command output pasted green.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
