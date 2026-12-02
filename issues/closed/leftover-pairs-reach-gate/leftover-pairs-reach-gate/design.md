# Design: leftover-pairs-reach-gate

## Binding decisions, verbatim

From issues/chart/satellite-walk-gates/forks/walk-gates.md `## Taken`, A's pick under Full autopilot, 2026-12-02 (not operator words):

1a. Delete the `design-blocked` path: no envelope entry and no `00-network/homepage-design-blocked.json` for a pair with no holding member or a pair outside scope; delete its writers, schema, merge helper, halt line, design-prep blocked-row reads and writes (including `gate_reasons` from blocked rows), the doc lines (rendered-review-verify.md steps 5-6, runbook.md:75) and the tests pinning them. Leftover pairs stay in `08-review/variety-findings.json`, the one source; the pre-gate STATUS reads that file and lists every `same_design: true` pair with sites, kind or state and the four reasons, through existing `risks[]` and `sites[].warnings[]` (an absent or unparsable file goes to partials like `gatherSiteReview`). A holder pair still gets its one `design-repair` request. A spent site whose own failed review carries a `design` finding collects `DESIGN_REPAIR_REQUIRED` beside the other collected classes, naming the site and the `operator_named_sites` route (B). The per-site allowance stays the only automatic bound.
Reason: signpost 2a ("a loop judged by a model ends at the existing human gate after a bounded number of rounds") and the operator's "reduce the code ... first". The blocked hold is the loop's engine; the human gate is the balancing loop that already exists.
Rejected: 1b per-pair accept record (second approval, keeps the hold); 1c one variety round per walk (B's trap, design-prep.ts:767, 775); an envelope copy of the pairs (A's first note; duplicates the findings file); raising the allowance; per-site distinct chrome planning (additive, separate chart if gates keep rejecting).
Standing dissent: C holds that the `DESIGN_REPAIR_REQUIRED` halt hides the pair list for that round, and prefers letting approval refuse with the STATUS naming the route.

Correction 2026-12-02 (A, from final-shape checks), the part binding here:
- 1a STATUS: an absent `variety-findings.json` (one-site, pre-review and older networks) shows no variety section and is not a partial; a present but unparsable file is one `attention` entry in `risks[]`, never `partials`, whose site ids must match `^site-[1-9][0-9]*$` (gather-network-state.ts:243-270, network-state.schema.json:162) (B).

Signposts (A's picks, issues/chart/issue-loops/forks/signposts.md): 1a, 2a and 4a apply. Operator instruction for this session: reduce code first; add code only where complexity is not the cause.

Excluded here: decision 2b (photo gate) belongs to photo-gate-holds-reply. Manifest `acceptance` (verify-rendered-review.ts write block after the envelope) is untouched; it has no gate reader and is recorded for satellite-truth.

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation: the `same_design` verdict is the variety reviewer's model choice and takes no test of its own; tests use recorded or hand-written `variety-findings.json` inputs and check mechanical behavior only (envelope contents, file absence, halt code, STATUS entries present for the recorded pairs). Criterion 1 is a bug fix shown red first. Tests that pinned blocked rows are deleted as outdated expectations with their reason, keeping one case per done-criterion. No count or similarity score decides anything. No live or paid run.

## Leaf architecture

Owned surfaces:
- `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts`: `mergeVarietyFindings` returns requests only; delete `BlockedVarietyRow`, `BLOCKED_VARIETY_ROWS_SCHEMA`, the `blocked` map and `blockSite` branches (out-of-scope pair, spent non-holder pair, no-holder pair), `mergeBlockedVarietyRows`, the `design-blocked` envelope loop, the blocked file read/merge/write and the `blocked rows for <sites>` halt line. A spent site's own `design` finding (from a failed review) pushes a `DESIGN_REPAIR_REQUIRED` entry into the collected halts.
- `.claude/skills/design-satellite-homepage/scripts/design-prep.ts`: delete the blocked-row imports, `blockedVarietyPath`, `writeBlockedRows`, `blockedRows`, `savedBlockedRows` and its use in redesign `gate_reasons`, and the blocked half of the allowance re-check. Open for the plan: what prep does when a request names a site that no longer holds the allowance (print one line and emit no unit, with no state file).
- `.claude/skills/cast-satellite-status-report/scripts/gather-network-state.ts` plus its renderers: read `08-review/variety-findings.json` beside the envelope; absent means no entry; each `same_design: true` pair becomes entries through existing `risks[]` and `sites[].warnings[]`; no state-model version bump.
- `.claude/workflow/scripts/record-homepage-chain.ts` and `.claude/workflow/scripts/run-satellite-live-replay.ts`: they read `homepage-design-prep.json` `blocked` as a required array; the field is removed there too (C).
- Docs: `rendered-review-verify.md` step 4 (the `blocked rows for <sites>` halt line) (C), steps 5 and 6 and `## Network variety` checks 5 and 6; `.claude/workspaces/seo/satellite-network/runbook.md` homepage-design row.
- Tests and fixtures naming `homepage-design-blocked` or `design-blocked` (verify run-fixtures, rendered-pairs-test, design-prep tests, review spine tests, `.claude/skills/dev-render-satellite/test/text-gate.test.ts` and `run-render-sites.test.ts`) (B,C). Recorded dispatch transcripts under `fixture-network/homepage-chain/recordings/` are not edited (C).

Consumers that rely on the changed state:
- `advance-phase.ts` gate close and `admin-satellite-approve/scripts/resolve-gate.ts` `assertReviewedBuilds` read `repairs.length` and `p2_coverage`; `p2_coverage` is synthesized from every judged pair, so leftover pairs keep it complete. Observed 2026-12-02: `bun test --isolate ./.claude/hooks/tests/resolve-gate.test.ts` 40 pass on main 538f99ce31.
- The batch lane prints `OPERATOR_DISPOSITION` for operator entries; fewer entries change nothing there.
- `resolve-gate.ts` refuses a failing site review (`SATELLITE_APPROVAL_REVIEW_FAILING`); criterion 4 keeps such a site from reaching the gate.

Exclusions: no operator waive record, no round counter, no change to `DESIGN_REPAIR_ALLOWANCE`, no network-plan chrome planning, no change to the variety reviewer.
