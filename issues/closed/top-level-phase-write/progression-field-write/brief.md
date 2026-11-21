# Brief: progression-field-write

## What

Change `.claude/hooks/infrastructure/hook-state-checkpoint.ts` so that:

- `advanceFromChecked` and `rewindChecked` write `phase` and `current_phase_index` through `upsertProgressionField` instead of the unanchored `.replace(/phase:\s*\S+/)` and `.replace(/current_phase_index:\s*\d+/)` (A,B,D);
- `upsertProgressionField` removes every line of the replaced field's old value and nothing else: every line after the old value survives byte-identical (A,B,D).

Observable outcome: in a fresh walk, a checkpoint Approve in a workspace whose state.md has a nested `phase:` or `current_phase_index:` above the top-level lines moves the top-level tuple, leaves the nested keys untouched, and the next Approve is accepted.

## Why

On Sun Aesthetic Clinic an Approve at `deliverable-discovery` wrote the next phase into a nested `url_indexing_status.phase:` key, left the top-level `phase:` unchanged, and the next Approve was refused as a gate/phase mismatch; `reconcile-phase.ts` then realigned back to the old phase. The same file's top-level writer, `upsertProgressionField`, already deletes a comment, blank line, quoted key or hyphenated key that follows a field it replaces (D ran it in memory on main), and adopting it for `phase` would spread that loss to the most-written field.

## Done-criteria

1. #773 Expected behavior: with a nested mapping holding `phase:` and `current_phase_index:` above the top-level lines (and an `entry_phase:` key), checkpoint Approve, the posttool advance, `advance-phase.ts` and rewind each change only the root occurrences among the fields named `phase` and `current_phase_index`; the nested lines are byte-identical afterwards, the normal transition effects (`active_skill`, `phase_entered_at`, gate arming) still happen, and two consecutive Approves reach their intended gates (B F9). Proof: own hook test at the `manual-phase-close.test.ts` / `hook-state.test.ts` boundary.
2. A comment, a blank line, a quoted key and a hyphenated key placed directly after each field a writer replaces survive byte-identical, compared on the line-ending-normalized frontmatter `splitFrontmatter` supplies: after `phase`, `current_phase_index`, `active_skill` and `phase_entered_at` through advance and rewind; after `current_phase_index` and `phase_entered_at` through reconcile; after the fields entry writes through entry (door's, D P8, C3). Proof: own hook test.
3. Replacing a field removes every line of its old value: a block sequence with a bare `-` item, a multi-line flow value closed by a column-zero `]`, a multi-line flow value whose items sit at column zero (`ids: [` / `"x",` / `"y"` / `]`), and a block value holding an interior blank line and an interior comment; the result parses with the repo's YAML parser and holds the same other keys (door's, B [C]3, D K5, C2). Proof: own hook test through entry's `selected_extension_ids` reset and the other written fields.
4. Block values the framework itself writes (`renderBlueprintBindings` output for `blueprint_bindings`) still replace cleanly on re-entry (door's). Proof: own hook test or the existing entry tests.
5. On a workspace already holding the corrupted tuple of #773 (old top-level name, advanced index, nested value overwritten), `reconcile-phase.ts` realigns the index by the saved name and leaves the nested value as it is; restoring it is the operator's (door's, signpost 6a, B F8). Proof: own hook test.
