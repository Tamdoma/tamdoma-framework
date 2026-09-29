# Review B: plan-script

Base: `409eb0264`. Reviewed head: `6842cb004`. No AREA.md in the diff. No peer contact (blind review).

## Method

Read plan.md with implementation notes, design.md, and implementation/report.md, then inspected the
full behavior diff: ledger core, CLI, schema, all four writer migrations, domain merge, sitemap #46,
all five new skill scripts, update-cycle/snapshot, slot split, SKILL.md, all plan-named docs, runner
swap, enum/pins wiring, and the new tests against criteria A1-A16. No full-suite rerun: implement
evidence stands (fixture PASS, typecheck clean, verify chain exit 0 minus the proven pre-existing
lint leg) and no check gap required one.

## Fixes

- F1 link-plan.json and dilutors.json carry the derived sitemap id instead of the config site_id.
  Reproducible defect: `allocateSiteLinks` writes `site_id: sitemap.site_id` (link-allocator.ts),
  so a planned `site-1` emits `"site_id": "plumbing-tucson-az-…"`. The checked-in bytes this leaf
  deleted used `"site_id": "site-1"`, the design Exclusions state "The config's `site_id` is used",
  and fixture-network D8 makes the config id the identity the weave manifest and audit use. The next
  leaf (content-batch) consumes these files. Repair bound: thread the config `siteId` into
  `allocateSiteLinks` for the two `site_id` fields only; keep `<site_id>:<slug>` link-id derivation
  and all allocation math unchanged. (schema.json keeps the derived id, matching its old bytes.)
- F2 A multi-site PLAN_DRIFT halt writes earlier sites' files before halting. Brief criterion 16
  requires the drift halt "with no write"; the design requires it "before any file is renamed into
  place". `planSites` pass 2 renames each site's staged files inside the per-site loop, so a drift
  halt on site-2 leaves site-1's new content on disk. Repair: stage and drift-check all affected
  sites first, then rename all. (Pass-1 `*.plan-tmp` files and ledger slug recordings are inherent
  to the design's temp+resume flow and out of scope.)
- F3 `arch-discover-page-schema/entity-intake.md:38` names `persona.id` in the binding formula. The
  persona schema field is `persona_id`, the mapper hashes `persona.persona_id`, and this leaf's own
  quickref edit says `persona_id`. Wrong claim on a leaf-edited line that misdirects satellite-build's
  re-derivation. One-word fix.

## Nits

- N1 init creates the ledger before writing seeds; a crash between the two leaves seeds missing with
  rerun a no-op. No new-route reader breaks, but seeds-first order would self-heal. Suggest the swap.
- N2 `enforcePurity` collapses the `outside_qapage`/`outside_question` forbidden scopes to any-depth
  (fail-closed, tested). Suggest narrowing the `ForbiddenRule` type or implementing the scopes so the
  interface does not promise what the code ignores.
- N3 CLI `--entry`/`--fields` `JSON.parse` throws an untyped SyntaxError; the design promises exit 1
  with a typed error. Suggest wrapping the parse in a typed halt.
- N4 update-ledger.md:14 passes the instruction grep only because `satellite-ledger-cli` shares the
  line with "Never Write or Edit `ledger.json`". Suggest rewording so a future line-wrap cannot trip
  the test.

## Checked and accepted

- Ledger primitive, lock move, version preservation, six CLI commands, all writer migrations
  (teardown callers ignore the dropped return; context.ledger reads are pre-update guards), both
  grep tests, 50x real-process interleaves, deploy behavior inversion with both-version coverage.
- #46 record draw with unchanged PRNG stream and byte-freeze; #50.3 payload[0] reorder with audit
  reading rendered nodes[0]; #50.1 null preimage with fixed vectors; `hashIndex` single definition.
- Slot split moves (not copies) derivation; parity test; load-model requires the slot plan.
- Cycle/snapshot modules match the design blocks; publication order, pending exclusion, crash and
  corrupt cases tested. Teardown schema additions are optional (legacy ledgers unaffected).
- `applyDilutorSwaps` touches only dilutors, so the drift check's straight link-plan compare is safe.
- Runner swap: real init/plan steps, deleted recorded outputs, planned-name site_url, 350-file
  determinism with 0 mismatches. `albuquerque-az` follows from network-level region (no per-site
  region exists in the schema); keys stay distinct.
- SKILL.md medium pin matches the approved effort table; docs, README line, reference count, pins
  test, and enum mappings verified. Report R1-R7 items reviewed; R2/R3/R5 stand as documented
  judgment calls for merge-time awareness, not defects.

## Verdict

`fix` — F1, F2, F3.
