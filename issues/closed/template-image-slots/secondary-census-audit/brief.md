# Brief: secondary-census-audit

## What

The composition validator always writes the SECONDARY list to `<compositions_dir>/_secondary-units.txt`. The composition slot audit reads it from there with the writer manifest and passes both to `image-slot-assignment.ts assign`. When a template composition exists and membership cannot resolve, `assign` exits 1 with the membership resolver's errors before writing anything, and the audit halts naming them. It no longer reports template image gaps.

## Why

The audit took `secondary_path` only from a handoff key no producer declares. `assign` swallowed the resulting `UNASSIGNED_PAGE` error and left templates unexpanded, so every template image slot showed as a gap that no composition repair could close (#441: 24 fake gaps from one SECONDARY page, `kontakt`).

## Done-criteria

1. With a template composition, a writer manifest that lists a SECONDARY page that has no composition, and that page in `<compositions_dir>/_secondary-units.txt`, `assign` expands the template to its members and assigns their image slots.
2. With a template composition and a writer page that is in no composition and not in `_secondary-units.txt`, `assign` exits 1, prints the resolver's `UNASSIGNED_PAGE` error naming that page, and leaves the composition files and any existing `assignment-manifest.json` byte-identical.
3. With a template composition and the writer manifest or `_secondary-units.txt` absent, `assign` exits 1 naming the missing input and writes nothing.
4. A compositions directory holding only custom compositions still assigns with no writer manifest and no SECONDARY file.
5. The composition validator contract names `<output_path>/_secondary-units.txt` as its Gate 0 SECONDARY file, written even when empty. The composition slot audit contract resolves `secondary_path` from `compositions_dir` and halts `VALIDATION_BLOCKED` with the `assign` error output on a membership failure. No `inputs.secondary_path` resolution remains.
6. The media spine's assignment stage runs real `assign` over a template family with a SECONDARY page listed in `<compositions_dir>/_secondary-units.txt` and expands the template, and refuses with `UNASSIGNED_PAGE` when that page is left out. (A,B)
