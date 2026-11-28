# Brief: consumer-path-take

## What

In `.claude/skills/admin-factory-update/scripts/run-factory-update.ts`, a release that adds a path the consumer already tracks and the installed release did not ship stops being an exit-1 `consumer-path` refusal. When the bytes differ it is a local edit: the exit-2 stop lists it, `--overwrite` takes the release version and the commit body lists it. When the bytes are equal nothing happens. Every non-zero exit writes its text once, to stderr only; exit-0 output stays on stdout. `SKILL.md` describes the new stop.

## Why

Tamdoma/tamdoma-framework#932: a consumer that fixed a framework problem locally in a new file, which a later release also added, hit `refusal: <path> consumer-path` twice with no way out. `--overwrite` could not clear it, so the update stayed blocked until someone found the manual workaround. The seed decision on #932 says the consumer takes the release's `admin-mini-blueprint` and `admin-design-mini-blueprint`. After this leaf, that is one `--overwrite` run.

## Done-criteria

1. With a marker, a release adds a path the consumer tracks with different bytes, and the installed release did not ship it. A plain run exits 2, writes nothing, leaves the marker unchanged and lists the path on stderr with the seed line. `--check` exits 0 and prints `write: <path>` and `local-edit: <path>`. `--overwrite` exits 0, the path holds the release bytes, the commit body lists the path under "Overwrote local edits:", and the marker names the release. Proof: the consumer-path fixtures run by `bun run test:factory-update`.
2. The same row with byte-identical bytes: a plain run exits 0, leaves the path untouched and adds no commit-body entry. A later release that drops the path still retires it. Proof: the consumer-path fixtures run by `bun run test:factory-update`.
3. A's criterion for the seed decision (it states no `Done when:`). The #932 shape is a consumer that renamed shipped skill folder X to Y, tracking Y and deleting X, against an installed release that shipped only X, plus a release that ships X and a new Y. One `--overwrite` run exits 0 and leaves both X and Y with the release bytes. Proof: a fixture run by `bun run test:factory-update`.
4. An uncommitted change at a criterion-1 path (consumer bytes differ from the release) refuses with exit 1 `dirty`, with and without `--overwrite`, and writes nothing (A,B). Proof: a fixture run by `bun run test:factory-update`.
5. An exit-1 refusal and an exit-2 stop each write their lines exactly once on stderr and nothing on stdout. Proof: a fixture run by `bun run test:factory-update`.
6. Markerless `unmatched-overlap` and `file-dir-clash` still refuse with exit 1, with and without `--overwrite`. Proof: the existing fixtures run by `bun run test:factory-update`, with their output reads moved to stderr.
