# Phase writer (#773)

## Question

1. How do `advanceFromChecked` and `rewindChecked` stop hitting a nested `phase:`? 1a write `phase` and `current_phase_index` through `upsertProgressionField`. 1b anchor the regexes.
2. `upsertProgressionField` drops every line after a replaced field up to the next simple root key. Fix it here? 2a fix the helper to drop only the old value's lines. 2b leave it.

### Carries

Signposts Taken 4a, 6a.

## Findings

- Merged notes ../slots/forks-merged.md; rebuttals ../slots/forks-rebuttal-B.md, forks-rebuttal-D.md.
- better-than-training, main 4e5832fe2c, 2026-11-20: both writers use `.replace(/current_phase_index:\s*\d+/)` and `.replace(/phase:\s*\S+/)` (A,B,D); B reproduced the seed in memory (nested keys above root got the new tuple, root unchanged). `enterBlueprintChecked`, `reconcileChecked` and the `active_skill`/`phase_entered_at` writes already use `upsertProgressionField` (B,D). All tuple readers parse YAML or anchor `^phase:` (A,B,D).
- `upsertProgressionField` skips every line not matching `^[A-Za-z_][A-Za-z0-9_]*:` after a replaced key (A verified); D ran it in memory: comment, blank line, `"quoted-key": 1` and a `hyphen-key:` mapping after `phase` were deleted, and today's `active_skill`/`phase_entered_at` writes already delete a following comment and `notes-2:` key (D P6). No fixture has those line kinds after a written field (D P8, lookup).
- A corrupted nested value cannot be restored by the framework; `reconcile-phase.ts` realigns by name (A,B,D).

## Taken

A's picks under full autopilot (signposts: A), 2026-11-20, not operator words:

- 1a. Reason: one top-level writer for every progression field removes the class (signpost 4a). Rejected 1b: a second writer for the same fields. Rejected: rejecting unknown top-level keys (new gate); fixing script-side `startsWith('phase:')` sites (not reachable from a walk).
- 2a. Reason: the loss is live on main for four writers and 1a would add the most-written field; one function fixes every caller (D P7). Rejected 2b. Rejected a separate column-zero scalar replacement (second writer, leaves the loss).
- Binding avoidance mechanisms: after a replaced key only lines of the old value are dropped (indented lines and column-zero `- ` sequence items); every other line survives byte-identical, including a comment, blank line, quoted key and hyphenated key directly after `phase`, `current_phase_index`, `active_skill` and `phase_entered_at`, through advance, rewind, reconcile and entry; block values the framework writes (`renderBlueprintBindings`) still replace cleanly; a corrupted workspace is not migrated (6a).

Correction, A's, 2026-11-20, after the final-shape check (../slots/final-check-B.md [C]3, ../slots/final-check-D.md K5): the fixed line classes are dropped as the contract. The outcome is: a replaced field loses every line of its old value, including a bare `-` item, a multi-line flow value closed by a column-zero `]` (B) and interior blank lines or comments inside a block (D K5), and every line after the old value survives byte-identical; the frontmatter still parses with the same other keys. The mechanism is the plan's.
