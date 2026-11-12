# Review A: page-brief-construction

- Base: `ffa7d3117b` (post-refresh); reviewed head: `5b9b40871e`
- Commits reviewed: `c4911de825` (planned tests), `05379d6185` (fixture
  correction), `5b9b40871e` (product).
- Evidence: `implementation/report.md` lists all proof runs with logs;
  suite `pb-suite-head` 797/797 and `akrogon verify` green on
  `5b9b40871e` confirmed by the recorded receipt.

## Judged against plan and brief

- D1/D2 hold: `pageBrief` is a pure builder; `briefJson` is a thin wrapper
  keeping the schema halt; T5 green proves prep bytes identical.
- D3 holds: `repairBrief`'s copy branch, both synthesized bases, every
  shared-field override and `voiceFields` are deleted; only display/chrome
  early returns, `topic_bindings` and `update` survive. The saved brief is
  read only via `briefWindow(prep)` (D5).
- D4 holds: `main` now validates `dilutor_choice` buckets through the same
  guard; T4 green on a 1.1.0 persona's `about_title`.
- D5 holds: `ranked_window` resolves `briefWindow(prep) ??
  windows.get(unit_id)` for `topn_list` only; the dual enforcement found at
  planning is intentionally preserved (assignment registers fixed).
- D6/D7 hold: sitemap-first fields with frontmatter fallback, synthetic
  choice fields unchanged; choice dilutors come from `dilutorsBySlug`
  (`[]` for the synthetic slug, matching the old hand-built `[]`).
- The deleted per-branch overrides are each absorbed by the shared fields
  the plan's D6 table names; the one behavioral widening (`client_url`,
  `client_name`, `planned_topn_slug` on every kind) matches prep and is
  asserted in T2.
- Repair-side only fields verified: `topic_bindings` attach and the whole
  `update` block are byte-identical to base.
- Fixture correction (`05379d6185`): legitimate — the placed dilutor now
  lives in `dilutors.json`, which production's allocator always writes;
  the old expectation (placed URL only in a saved brief) contradicts the
  record the new code reads, cited correctly in the commit trailer.
- Report checks: every done-criterion C1–C6 names its green run; the T6
  deliberate break produced the two expected reds (T1 and T5) and was
  reverted; no planned test skipped or filtered; serial-solo declared and
  no worker or grant lines exist to audit.
- Doc sweep: repair subroutine docs describe writer-facing brief fields
  (`dilutors`, `client_link`, `topic_facts`, `ranked_window`, direction,
  voice) — each still true, now unconditionally; no documented behavior
  changed, no `AREA.md` in the diff.

## Findings

### Nits

- N1. Dead import: `projectWriterClientLink` remains in the
  `verify-network.ts` import block (line ~105) after its last call site
  was removed. No consequence today — `tsconfig.hooks.json` does not flag
  unused imports and `bun run hooks:typecheck` is green; deferred because
  it is an unreferenced name, not wrong behavior. Promotes to a Fix only
  if a lint rule or bundler starts rejecting unused imports.

## Verdict

nits
