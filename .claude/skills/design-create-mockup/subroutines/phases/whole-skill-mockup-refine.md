---
name: phases/whole-skill-mockup-refine
parent_skill: design-create-mockup
version: "1.0.0"
description: |
  Execute the full mockup refine path when Direct Mode selects
  the annotation-driven refine flow for a chosen variant.
inputs:
  required:
    - key: chosen_variant_path
      type: path
      description: "Path to the client-chosen variant HTML, or the prior final.html only when the active round published it; the round number does not decide it. The caller resolves this from the selection record (selected_artifact_path in workspace state) when a pick is recorded; the subroutine receives the resolved path either way"
    - key: annotations_path
      type: path
      description: "Path to the pulled Lens annotation snapshot JSON (annotations.latest.json shape)"
    - key: content_path
      type: path
      description: "Path to content deliverable directory (manifest.yaml + page files)"
    - key: output_path
      type: path
      description: "Where refined deliverables live (directory containing the chosen variant)"
    - key: design_system_path
      type: path
      description: "Path to design system with tokens.yaml"
  optional:
    - key: pages
      type: array
      description: "Advisory page list only; page identity is fixed by chosen_variant_path and the writer manifest"
    - key: media_path
      type: path
      description: "Path to user-provided photos directory"
    - key: reference_site_path
      type: path
      description: "Path to the built reference site (src/components plus dist or rendered output); never a static mockup when a built site exists"
    - key: reference_url
      type: string
      description: "Live URL of the reference site; alternative to reference_site_path"
  one_of:
    - mode: at_most_one
      keys: [reference_site_path, reference_url]
      description: "Provide exactly one reference site source: reference_site_path OR reference_url"
outputs:
  - key: final_html
    type: path
    description: "final.html written beside the chosen variant"
  - key: applied_annotations
    type: path
    description: "_applied-annotations.json manifest with one appended round block per refine round"
  - key: execution_log
    type: path
    description: "Execution log written to handoff output path"
---

# Subroutine: phases/whole-skill-mockup-refine

## Purpose

Run the full mockup refine path when `chosen_variant_path` and `annotations_path` are both present and `composition_maps_path` is absent. Turn the chosen variant plus the pulled Lens annotation snapshot into the canonical `final.html`, the content edits the writer applies, and an appended `_applied-annotations.json` round block. This is a leaf-static executable subroutine. It does not declare a selected-target array and does not invoke sibling subroutines through the Skill lane.

Prohibition-level rules for this contract:

- **Layout identity**: the refined page keeps the same section inventory in the same order as its base. Refine never redesigns layout.
- **One-shared-string parity**: every string an applied content edit changes is one replacement pair. Refine writes each pair's accepted string into the HTML and records the pair in the round block. The paired writer's `apply-change` route writes that same string into the paired writer deliverable. Refine never writes the writer deliverable.
- **Never re-apply on changed fingerprint**: a known annotation id whose fingerprint changed routes to `needs_operator`; it is never re-applied.
- **Never silently drop an annotation**: every open annotation in the snapshot receives a recorded disposition.

## Bundled Phase Order

Documentation only; execute the process below inline.

1. Load handoff and validate refine inputs.
2. Normalize annotations, load prior manifest rounds, compute fingerprints.
3. Filter to page scope and diff against prior rounds.
4. Classify each remaining annotation.
5. Apply design edits, then content edits to the HTML.
6. Write `final.html`, append the manifest round block.
7. Render the operator checkpoint list.
8. Write execution log.

## Process

### Step 0: Load Handoff (BLOCKING)

1. Read handoff JSON from `$ARGUMENTS`
2. If `$ARGUMENTS` is empty: `HALT: MISSING_INPUT: [handoff_path]`
3. Validate `$schema` is `handoff-v1`
4. Extract `handoff.inputs.*` for all input paths
5. Extract output paths:
   - `handoff.outputs.log_path` (required)
   - `handoff.outputs.deliverable_dir` (refined mockup output directory)
6. If handoff is invalid or missing required fields: `HALT: INVALID_HANDOFF`

### Step 1: Validate Refine Inputs (BLOCKING)

Before proceeding, verify ALL required inputs:

- [ ] Chosen variant HTML: [path or MISSING]
- [ ] Annotations snapshot: [path or MISSING]
- [ ] Content path: [path or MISSING]
- [ ] Design system path: [path or MISSING]
- [ ] Output path: [path or MISSING]

If ANY required input is MISSING:
1. Do not proceed with invented data
2. Return immediately: "HALT: MISSING_INPUT: [list of missing]"

Then validate input content:

- `chosen_variant_path` must be either one of the produced variant HTML files (round 1) or a prior `final.html` (round N re-entry). Re-entry against `final.html` is valid **only when a prior `_applied-annotations.json` exists beside it**. If `chosen_variant_path` names a `final.html` with no `_applied-annotations.json` beside it: `HALT: CORRUPTED_REFINE_FOLDER -- final.html exists without _applied-annotations.json; the folder was manually produced or half-written. Restore the manifest or restart from the original chosen variant.`
- Review-evidence freshness (round 1 only): the chosen artifact must still match its accepted variant review. Run:

  ```bash
  bun .claude/skills/design-create-mockup/scripts/check-refine-freshness.ts --variant "<chosen_variant_path>" --variants-dir "<variants_dir>"
  ```

  A non-zero exit means the artifact or one of its local assets changed after review, or the accepted summary is missing: `HALT: REVIEW_EVIDENCE_STALE` (or `REVIEW_EVIDENCE_MISSING`) — re-run the rendered-variant review before refining; do not refine changed bytes on stale evidence. `final.html` is exempt (refine-round review exemption): the checker reports `review: 'none (refine round)'`. This gate applies whether `chosen_variant_path` came from the recorded selection or was passed explicitly.
- `annotations_path` must parse as a Lens pull snapshot (JSON object with an `annotations` array). If it does not parse or lacks the array: `HALT: INVALID_ANNOTATIONS_ARTIFACT`
- `content_path/manifest.yaml` must parse and resolve the writer deliverable for the refined page. If it does not: `HALT: MISSING_INPUT: [content manifest]`
- `tokens.yaml` must resolve under `design_system_path`.

`pages` is NOT a required input. Page identity is fixed by `chosen_variant_path` and the writer manifest; treat `pages` as optional advisory only and never halt on its absence.

### Step 2: Normalize Annotations And Load Prior Rounds

Load the snapshot from `annotations_path`. Select the annotations with `status: open` before any disposition; resolved annotations stay in the snapshot record and receive no disposition in this round. Annotations arrive in one of two target shapes: the framework snapshot union (`targetType` of `element` / `text` / `page` with a free-form `target` object) or the live `kind`-discriminated product shape (text targets with `exact` / `prefix` / `suffix`, element targets with `css_selector` / `xpath` / `attrs` / `old_content`). Normalize both shapes ONCE into one internal record per annotation:

- `id`
- `pageUrl`
- requested-edit kind (from `targetType` / `target.kind`)
- resolved locator (text quote or exact/prefix/suffix; element selector, xpath, attrs, or old content)
- replacement images (`target.replacement_image` / `target.replacement_images`, hosted URLs)
- `comment`
- fingerprint (recipe below)

Every later step consumes only this internal record. No later step re-reads raw target shapes.

Load ALL prior round blocks from `_applied-annotations.json` beside the chosen variant when the file exists (round N re-entry). Round 1 has no prior manifest.

**Fingerprint recipe (pinned).** The fingerprint is the SHA-256 hex digest of the canonical JSON serialization — object keys sorted recursively, no insignificant whitespace — of the object `{comment, targetType, target}` taken from the snapshot annotation. Volatile fields (`status`, `updatedAt`, `resolvedAt`, `pageTitle`) are excluded. `replacement_image(s)` live inside `target`, so image swaps are covered without a special case. The executable owner of this recipe is `shared/annotation-fingerprint/index.ts`; the prose here and that library must never diverge.

### Step 3: Page-Scope Filter

Map each annotation's `pageUrl` to the page identity of the chosen base (from `chosen_variant_path` and the writer manifest). Annotations whose `pageUrl` does not map to the refined page are recorded with disposition `out_of_scope` — never applied, never silently dropped.

### Step 4: Re-Entry Diff

For each in-scope annotation, diff against the ids recorded in prior manifest rounds:

- Known id with any earlier `applied_design` or `applied_content` entry matching the current fingerprint, even if the client changed it and then restored it → disposition `already_applied`. Do not touch the HTML or content again.
- Every other known id → disposition `needs_operator`, recording both the prior fingerprint (`previous_fingerprint`) and the new one when the fingerprint changed. This covers a comment an earlier round sent to the operator and pulled again unchanged, and one applied, then changed by the client, then pulled again with the changed text. Do not re-apply it, and never record it `already_applied`.
- An id found in an earlier round's snapshot (`round-NNN/annotations.json` beside `annotations_path`) with no earlier applied entry for the same fingerprint → disposition `needs_operator`. Send it to the operator; do not apply it again by itself.
- Unknown id → continue to classification.

### Step 5: Classification

Classify each remaining annotation from its internal record:

- `design` — visual-only change: spacing, color, typography treatment, media swap via `replacement_image(s)` hosted URL. Applied in Step 6.
- `content` — wording change to prose the writer deliverable owns. Applied in Step 7.
- `ambiguous` — the comment does not clearly resolve to a design or content edit → disposition `needs_operator`.
- No derivable literal anchor — the edit has no literal the round can assert as introduced and none it can assert as replaced → disposition `needs_operator`. Such an edit stops auto-resolving; that is intended, not a regression.
- Out-of-contract requests (new sections, section reordering, layout redesign) → disposition `needs_operator`.
- Non-resolving locators — the resolved locator matches nothing in the base HTML → disposition `needs_operator`, quoting the locator verbatim in the manifest entry reason.

### Step 6: Apply Design Edits

Apply each `design` annotation to a working copy of the base HTML. Never edit the base variant file itself.

Keep every base variant `<style>` and `<script>` block and the local files they reference (e.g., `assets/*.css`, `assets/*.js`, `assets/*.mjs`) in the working copy unless a `design` annotation targets them.

**PROHIBITED: layout redesign.** The refined page must keep the same section inventory in the same order as its base. Design edits adjust presentation within that fixed structure; media swaps replace the asset in place.

### Step 6.1: Sync The Font-Delivery Note

When a design edit changes a font family, face, source, or loading tag, update the working copy's `<script id="font-delivery">` note (families, faces, sources, files, embed URLs) to match before writing `final.html`. Downstream gates run `bun .claude/skills/_shared/scripts/check-font-delivery.ts --dir "<dir>"`; a stale note halts publish with `HALT: FONT_NOTE_STALE`.

### Step 7: Apply Content Edits To The HTML

For each `content` annotation:

1. Resolve the paired writer deliverable from the writer manifest per-unit `path` under `content_path`. Never hardcode the content file path.
2. Derive one replacement pair for each string the edit changes. Several changed strings make several pairs in one entry. Each pair's accepted string is an approved literal or a derived edit, decided per string:
   - **Approved literal.** When the comment gives the exact new wording, that wording is a client-approved replacement. Lens snapshots carry no author identity, so every annotation in the round counts as the client's. The accepted string is that literal, byte for byte. Never paraphrase it.
   - **Derived edit.** When the comment asks for a change without giving the exact wording, derive the string under the writer brief (`.claude/skills/write-content/libraries/writer-brief.md`). A derived edit gets no approved marker.
3. Write each pair's accepted string into the HTML working copy and record it as the pair's `applied_text` in Step 8. The pair's `replaced_text` is the exact writer-page text it replaces, read from the writer page and never written. Record a literal containing each `replaced_text` as `absent` evidence (widened only under the Step 8 rule).
4. Each literal (`applied_text`, `replaced_text`, `present`, `absent`) is text only, with no HTML tags and no markdown syntax, so one literal matches the decoded `final.html` and the markdown writer page.

**PROHIBITED**: writing the writer deliverable. The paired writer's `apply-change` route writes every replacement of every `applied_content` entry of the round into it after this subroutine returns, wrapping approved literals in the approved marker.

### Step 8: Write final.html And Append The Manifest Round Block

Write the refined HTML to `final.html` in the directory of `chosen_variant_path` — the exact path blueprints consume. Never write a parallel output path.

Append one round block to `_applied-annotations.json` beside `final.html`, creating the file on round 1. Prior round blocks are never rewritten or removed. The file's top level is `"$schema": "applied-annotations-v1"` plus the `rounds` array. Round block shape:

```json
{
  "round": 1,
  "base_file": "variant-02-luxury.html",
  "snapshot_pulled_at": "[snapshot pulledAtIso]",
  "page_scope": "[refined page identity]",
  "entries": [
    {
      "id": "[annotation id]",
      "fingerprint": "[sha256 hex per the pinned recipe]",
      "disposition": "applied_design",
      "reason": "[required for needs_operator; quotes non-resolving locators verbatim]",
      "previous_fingerprint": "[required when needs_operator is due to a changed fingerprint]",
      "replacements": [
        {
          "replaced_text": "[required for applied_content: the exact writer-page text this pair's applied_text replaces, never widened]",
          "applied_text": "[required for applied_content: this pair's shared replacement string]"
        }
      ],
      "section_ids": ["[touched section ids when known]"],
      "edit_evidence": {
        "paths": ["final.html", "[writer page path relative to content_path, for applied_content]"],
        "present": ["[the literal the edit introduced, in raw source form; for applied_content, every applied_text]"],
        "absent": ["[the literal the edit replaced, in raw source form; for applied_content, a literal containing each replaced_text]"]
      }
    }
  ],
  "touched_files": ["final.html", "[writer page path relative to content_path, when content was applied]"]
}
```

An `applied_content` entry whose strings are approved literals (Step 7) also records `"approved": true`. Derived content edits and the other dispositions omit the key. The writer deliverable path in `edit_evidence.paths` and `touched_files` is the file the writer sync changes. Lens resolve checks the evidence after that sync.

Dispositions are exactly this snake_case enum: `applied_design`, `applied_content`, `needs_operator`, `out_of_scope`, `already_applied`. Every open annotation in the snapshot appears in the round block with exactly one disposition. `touched_files` never includes a base variant source file.

**`edit_evidence` is required for both applied dispositions and is machine-checked, not trusted.** Write the literals in the raw form they take in the source you edited; never escape them per surface. The checker matches every literal against both the raw and the entity-decoded view of every listed file, so one raw literal covers `&` in the writer deliverable and `&amp;` in `final.html`.

The runner refuses the round at parse — not at resolve — when any of these does not hold, so an unsatisfiable round is caught before it reaches Lens:

- `paths` are relative, `final.html` to its own directory and the writer page to `content_path`, contain no `..` segment or backslash, and are members of this round's `touched_files`.
- For `applied_content`, `paths` contain every `.html`/`.htm` member of `touched_files` plus at least one non-`.html` member — the `["final.html", "<writer deliverable>"]` pair above.
- For `applied_content`, the entry carries a non-empty `replacements` list. The old single `applied_text`/`replaced_text` shape is refused at parse, and refine reruns.
- For `applied_content`, each `applied_text` equals a member of `present` verbatim and each `replaced_text` lies inside a member of `absent`, so the round cannot describe one edit and anchor another.
- For both applied dispositions, `absent` is present and non-empty. Capture the pre-edit literal in Step 6 or Step 7 before the edit lands; it cannot be reconstructed afterward.
- No `absent` literal is a substring of any `present` literal of the same entry. When the replacement extends the replaced text — `Ship faster` becoming `Ship faster and further` — the bare replaced text survives inside the correct edit and would refuse it forever. Widen the `absent` literal with enough surrounding source that it cannot survive, or route the entry to `needs_operator` under the rule below. Widening applies per pair and changes `absent` only. Each `replaced_text` stays the exact replaced text, so the writer sync replaces only that span inside the widened literal.
- Members of `paths`, `present`, and `absent` are non-empty and not whitespace-only. An empty literal occurs in every file, so it proves nothing.

An applied annotation for which no literal anchor is derivable is not resolvable and its disposition is `needs_operator`, not `applied_design` or `applied_content`.

### Step 9: Operator Checkpoint List

Render the operator checkpoint list from the just-written manifest round block's `needs_operator` entries — id, reason, and comment for each. One source of truth (the manifest), two surfaces (the manifest entry and this rendered list). Do not compile the list from working memory.

### Final Step: Write Execution Log

Write log exactly to: `handoff.outputs.log_path`

Log must include:
- **Summary**: Round number, base file, annotation counts per disposition
- **Deliverables Created**: Paths to `final.html` and `_applied-annotations.json`, plus each writer deliverable waiting on the writer sync
- **Decisions**: Classification calls, ambiguity routing, locator failures
- **Handoff Notes**: Open `needs_operator` items for the next round

## Return

```
DONE
Log: [handoff.outputs.log_path]
```
