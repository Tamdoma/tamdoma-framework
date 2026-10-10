# Review A: foundation-check-split

Base: 9d839dc0bb0b022437788e26c9576845851eb1f7
Reviewed head: dc43c9a02
Verdict: fix

## Scope checked

Diff (20 files) against plan D1-D12, brief criteria 1-5, design exclusions,
report evidence and live contracts. No AREA.md in the diff. Opened the doc
pages describing the changed behavior: parallel.md repair lane (changed, read
in full), verification.md barrier mechanism (unchanged; generic, no
foundation-specific claim, nothing stale), both subroutine tables, both
blueprint phase tables and PCC rows. Source diffs (gate-repairs.ts,
context-build.ts) match D3/D5/D6 exactly; design exclusions hold
(batch-lane.ts, advance-phase.ts, other ROUTE_KINDS keys, receipt layout,
targeted bundle all untouched). 8 Test-Change trailers present across the
test-changing commits.

## Fixes

### F1: D8 script-producer finding shape breaks batch-lane repair for the whole data run

- Realistic source: a real foundation data-check run on a site with
  script-generated family pages where a non-representative page fails
  extraction coverage. `script_families` is a live mechanism
  (compute-content-batch-assignments.md:115-117,142-159); the agent executing
  content-extraction-coverage emits exactly the shape the new doc row
  prescribes (unit_id, kind, path, spec_path, producer, items; no
  `context_paths`).
- Trace to defect: emit spreads finding keys as-is (`mapFindings` `{...f}`),
  then batch-lane repair runs `validateBatchReads` per batch before writing
  any handoff (batch-lane.ts:158), and dev-extract-batch `reads.repair`
  requires the `context_paths` key (check-batch-reads.ts: fail on missing
  key; the throw aborts the whole repair run).
- Live proof through the real CLIs (repo scratch, since removed):
  doc-shaped D8 findings → emit exit 0 (`WRITTEN ... 1`) → batch-lane repair
  exit 1 with `batch-missing-read: unit script:services/braunfels mode repair
  missing required key context_paths`. Same envelope plus `context_paths: []`
  → repair exit 0 with one handoff written.
- Consequence today: any data run containing one script-producer finding
  refuses its entire repair dispatch, so no data findings get repaired, the
  gate stays red, and a human must intervene.
- Criterion hit: brief criterion 4 (the script finding must be a working
  data-lane finding; the brief assigns the data check to dev-extract-batch)
  and criterion 1 (data dispatch).
- Repair direction: the doc row must emit a lane-valid finding
  (`context_paths: []` proven sufficient; empty arrays skip the existence
  check in check-batch-reads.ts) plus a test driving a D8 envelope through
  real batch-lane repair. Note the existing adapter script-producer test pins
  the emit half only.

### F2: phase-table renumber stopped early in both blueprints

- LBW: `| 43 |` twice (site-client-review, deployment-go-live); rows 43-47
  each one short of the true 0-based indices (url-indexing is index 48, table
  says 47).
- Landing: `| 30 |` twice (pre-deploy-validation, deployment-prep); rows
  30-35 each one short.
- Trace: base tables verified consistent via `git show <base>:...`
  (LBW 43-47 deployment-go-live..url-indexing; landing 30+ deployment-prep..);
  the leaf's renumber edits replaced only through the split rows.
- Realistic source: an operator or agent reading the blueprint phase table to
  resolve the numeric `current_phase_index` from state during advance triage
  (real action; the index is a number in state.md).
- Consequence today: wrong phase lookup for every row after the split in both
  blueprints (e.g., LBW index 46 resolves to seo-audit-call in the table
  instead of the true seo-fix-call).
- Criterion hit: plan criterion 5 blueprint correctness; the table is the
  human/agent index of the phases this leaf renumbered.
- Repair direction: shift LBW rows 43-47 to 44-48 and landing rows 30-35 to
  31-36.

## Nits

### N1: parallel.md cohort example names the retired phase with a never-existing route

- Reproduction: parallel.md:386-389 shows `development-foundation-verify`
  with `route: foundation-verify`.
- Why deferred: illustrative parallel-with example, not the repair lane; the
  route was already wrong at base and no behavior reads the example.
- Promotion evidence: any reader wiring a phase or route from that example,
  or a scan covering orchestrator examples.

## Verification

- No checks rerun in full (report evidence complete, no code changed by this
  seat). Targeted live runs: the two F1 CLI scenarios above (exit 1 then
  exit 0), base-vs-head table listings for F2, grep confirmation that
  remaining `development-foundation-verify` references are exactly the
  intentional ones (old ROUTE_KINDS entry, frozen subroutine rows,
  `foundation` route, unsplit blueprints, the N1 example).
- Untouched blueprint diff confirmed empty for national-brand, ecommerce and
  seo trees.
