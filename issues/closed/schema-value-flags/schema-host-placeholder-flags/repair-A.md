# Repair A: schema-host-placeholder-flags

Review round 1. New head: `23162c44c96739942bba14afff98dd7305821a87`.

## Handled and repaired

**Review A F1 — repeated `item` values unchecked.** Reproduction test `foreign-host checks every repeated item value of a BreadcrumbList ListItem` committed red at `280382ebeb`. Repair in `23162c44c9`: `noteItemEntry` flattens array-valued `item` and checks every entry (strings directly, nested nodes through identifier/url). Green: `check-repair1-schema-values-final-1796139914462-2291094.log` (27/27).

**Review A F2 — typed nested item node double-counted.** Reproduction `foreign-host counts a typed nested item node once` red at `280382ebeb`. Repair in `23162c44c9`: the item-positions rule skips a nested item node carrying a site-owned type; the generic typed walk owns its identifier/url check. Green in the same 27/27 run.

**Review B F1 — case-sensitive scheme gate.** Reproduction `foreign-host compares case-insensitive http(s) schemes` red at `280382ebeb`. Repair in `23162c44c9`: `hostKey` matches `^https?://` case-insensitively per RFC 3986 §3.1, on both the manifest site key and schema values. Green in the same run. Deliberate break on the repaired head — the gate flipped back to case-sensitive — turns the reproduction red again (`check-repair1-flip-scheme-gate-1796139903651-2288293.log`, exit 1); the break was discarded and the final 27/27 run is after the restore.

**Review B F2 — item positions outside BreadcrumbList.** Reproduction `foreign-host checks item positions only inside BreadcrumbList` red at `280382ebeb`. Repair in `23162c44c9`: the containing entity's types thread through the walk and the item-positions rule fires only when the container is a `BreadcrumbList`; the independent site-owned-type checks on item nodes are untouched (typed carousel items still flag by their own type). Green in the same 27/27 run.

## Tests changed, trailers and sources

One test commit `280382ebeb` adds four reproduction tests; no prior assertion was weakened — the trailer cites each defect's realistic source (repeated-predicate arrays in the controlled fixture, schema.org's typed WebPage breadcrumb example, RFC 3986 §3.1, Google's carousel contract). Product repair is a separate commit `23162c44c9` implementing the corrected decisions D1/D3 as recorded under `## Implementation notes` in the leaf plan.

## Verify evidence

- Full schema-values file: 27/27 green on the final head — `check-repair1-schema-values-final-1796139914462-2291094.log`.
- Full ingest file: 13/13 green (includes the chain case) — `check-repair1-ingest-1796139890726-2282375.log`.
- `bun run test:schema-required`: exit 0 — `check-repair1-schema-required-1796139892085-2283692.log`.
- `akrogon verify` green receipt on `23162c44c96739942bba14afff98dd7305821a87` — `check-cheap-1796139947235-2292513.log` (`verify leaf 23162c44c9: green`).

## Skipped or mismatched

None. All four handed Fixes repaired in one commit; no finding was judged a Nit or mismatch.

## Integrity

Every repair-verify command ran through `akrogon run-check` in this checkout; a harness denial would have been a recorded mismatch — none occurred.
