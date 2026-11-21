# Design: progression-field-write

## Binding decisions, verbatim

### Signposts (forks/signposts.md, Taken; A's picks under full autopilot, not operator words)

Questions:
4. Where fixes sit. 4a fix the producer of the wrong state or the false check itself; no new acceptance path, gate or fallback unless a lock names it or nothing else catches the failure. 4b add an acceptance path per false positive. Steers #772, #762 and every checker leaf.
5. Proof and split. 5a recordings and synthetic fixtures; recorded evidence stays tied to the inputs it captured and changed behavior is proven separately; a paid re-record only when a leaf changes a model-facing input, under an operator-approved grant, one re-record leaf per recording family when several leaves change its inputs; deterministic work split from re-record work; one leaf per independently checkable outcome; blocked-by only on consumed output. 5b fresh live runs, one leaf per seed. Steers grants, the needs sheet and leaf split.
6. Consumers. 6a consumer repos are evidence, never edited; no migration of deployed sites; a producer that changes a field makes its consumer fail loud with no old-shape fallback, and a kit-file change's finding line names the re-copy. 6b leaves carry migrations. Steers every producer and kit leaf.

A's picks under full autopilot (signposts: A), 2026-11-20, not operator words:
- 4a. Reason: removing over adding; #772 and #762 both have a producer-side fix (D P4, C P4). Rejected 4b.
- 5a, with re-records batched per recording family behind the leaves that change its inputs (D Q2 O2, C Q8 8a), and recorded evidence tied to its captured inputs (B Q1 O1). Reason: price and speed; six earlier charts already wait on paid grants. Rejected 5b.
- 6a. Reason: consumer repos are outside the destination; migrations are unasked scope. Rejected 6b.
Hard limits: no edit in any consumer repo; no live mutating outside call (Cloudflare, registrars, Lens, hosting ledger) without a grant on a throwaway target; no paid DataForSEO call; paid model runs only inside an operator-approved leaf grant; recordings are re-recorded, never hand-patched; no real client review text or reviewer names in fixtures.

Excluded here: signposts 1, 2, 3 and 7 (chart order, locks, lead-agent headings, new capabilities); this chart has no seed lock.

### Taken: phase-writer.md

A's picks under full autopilot (signposts: A), 2026-11-20, not operator words:

- 1a. Reason: one top-level writer for every progression field removes the class (signpost 4a). Rejected 1b: a second writer for the same fields. Rejected: rejecting unknown top-level keys (new gate); fixing script-side `startsWith('phase:')` sites (not reachable from a walk).
- 2a. Reason: the loss is live on main for four writers and 1a would add the most-written field; one function fixes every caller (D P7). Rejected 2b. Rejected a separate column-zero scalar replacement (second writer, leaves the loss).
- Binding avoidance mechanisms: after a replaced key only lines of the old value are dropped (indented lines and column-zero `- ` sequence items); every other line survives byte-identical, including a comment, blank line, quoted key and hyphenated key directly after `phase`, `current_phase_index`, `active_skill` and `phase_entered_at`, through advance, rewind, reconcile and entry; block values the framework writes (`renderBlueprintBindings`) still replace cleanly; a corrupted workspace is not migrated (6a).

Correction, A's, 2026-11-20, after the final-shape check (../slots/final-check-B.md [C]3, ../slots/final-check-D.md K5): the fixed line classes are dropped as the contract. The outcome is: a replaced field loses every line of its old value, including a bare `-` item, a multi-line flow value closed by a column-zero `]` (B) and interior blank lines or comments inside a block (D K5), and every line after the old value survives byte-identical; the frontmatter still parses with the same other keys. The mechanism is the plan's.

### Taken: split.md

A's pick under full autopilot (signposts: A), 2026-11-20, not operator words: 1a. Issues `accepted-deliverable-close` (leaf `deliverable-acceptance-close`, #763), `finished-walk-entry` (leaf `finished-walk-orphan-entry`, #765), `top-level-phase-write` (leaf `progression-field-write`, #773). Reason: one completion owner per seed, each closes as soon as its leaf lands (speed, signpost 5a one leaf per outcome). Rejected 1b: all seeds wait for the slowest leaf.

/home/ivan/.akrogon/releases/ceb444fa08d15c8f39ccbbe1bcf5edea0bae2b40/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: bug fixes proven red-before, green-after at the hook boundary (Approve through the userprompt hook, posttool advance, `advance-phase.ts`, rewind, `reconcile-phase.ts`, entry) with synthetic state.md fixtures; every line-kind case is a done-criterion with one right answer written at charting. No model or outside stage, no recording, no machinery: `rewindTo`, `writeWorkspaceState` and RW1 to RW9 (`manual-phase-close.test.ts`), `hook-state.test.ts` approve cases, `manual-gate-entry.test.ts` and `phase-advance-decisions.test.ts` reconcile cases build the states.

## Held disagreements

None.

## Leaf architecture

Owned surfaces: `advanceFromChecked`, `rewindChecked`, `upsertProgressionField` (and `renderProgressionField` if needed) in `.claude/hooks/infrastructure/hook-state-checkpoint.ts`; tests under `.claude/hooks/tests/`.

Interfaces: `upsertProgressionField(frontmatter, key, renderedValue)` keeps its signature and its append-when-absent behavior. Its old-value extent becomes "every line of the old YAML value" (indented lines, column-zero sequence items, flow continuations, and blank or comment lines that sit inside the value, held until the next line shows whether they belong to it). Open for the plan: the exact extent rule, checked against criteria 2 to 4.

State the change alters and its consumers:
- top-level `phase` and `current_phase_index` in workspace state.md: read by `parseWorkspaceStateSnapshot` (`phase-actor.ts`, YAML parse) and the validators that parse YAML (`validate-phase-sequence.ts`, `validate-progression-tuple.ts`); script readers anchor `^phase:`. No reader changes.
- every `upsertProgressionField` caller (`enterBlueprintChecked` for its fields including `selected_extension_ids`, `extension_selection_log`, `blueprint_bindings`; `reconcileChecked`; the `active_skill` and `phase_entered_at` writes) gets the new extent rule. Both phase writers return earlier when the snapshot lacks phase or index, so the append path is unreachable for them (D).

Exclusions: script-side `startsWith('phase:')` writers (`record-mockup-bundle.ts`, `record-mockup-video.ts`, `record-composition-spine.ts`), not reachable from a walk's hooks; `select-mockup.ts`'s own copy of the helper (`upsertField` in `admitSelected`), which is reachable during a walk and keeps the same line loss after this leaf: a known remaining loss, recorded under the chart's Off route, not fixed here (D C1); gate realignment after a corrupted advance (`reconcileChecked` keeps the live gate, B F8); rejecting unknown top-level keys in state.md; restoring corrupted nested values in consumer workspaces (signpost 6a); docs telling agents to hand-edit state.md.

Dependencies: none.
