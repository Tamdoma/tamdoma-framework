# Position

The plan is directionally right: issue [12] should create two report renderers, one for the internal analyst report and one for the client-facing report, and both must be citation-bound, diff-aware, and validator-ready. I agree with the central split into two subroutines. The two audiences have different jobs, different tone, and different detail density, so a single renderer with a mode flag would hide too many branchy decisions in one file.

The planning brief needs tightening before implementation, though. The current repository shape does not match the brief's root-relative paths. The backlink audit skill lives at `.claude/skills/test-audit-backlink-portfolio/`, existing subroutines are markdown files such as `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/diff-vs-prior-run.md`, and the existing patent/data-study kits live under `.claude/skills/test-audit-backlink-portfolio/kit/`. The implementation contract should target:

- `.claude/skills/test-audit-backlink-portfolio/subroutines/report/render-team-report.md`
- `.claude/skills/test-audit-backlink-portfolio/subroutines/report/render-client-report.md`
- `.claude/skills/test-audit-backlink-portfolio/SKILL.md` registration through `meta-update-skill-subroutines`

The renderer should be a pure composition layer over prior analysis outputs. It should consume already-produced structured data, format markdown, resolve citations, and write `report-team.md` plus `report-client.md`. It should not classify anchors, compute toxicity, choose disavow candidates, discover competitors, or invent recommendations locally. That boundary matters because [13] validates the report output, [14] promotes the report output, and [15]/[16] add methodology signals that need to be surfaced without moving analysis logic into prose generation.

The one part I would change most strongly is citation-miss behavior. The brief currently says the renderer emits a placeholder and lets [13] hard-fail later. That creates a known-invalid deliverable and treats the validator as a delayed error surface. The renderer should instead hard-fail on unresolved citation keys with the key, searched kit indexes, source row/finding id, and output report name. [13] can still keep placeholder detection for tampered fixtures or legacy report text, but production rendering should not knowingly write a citation-broken report.

The client report also needs a stable section contract. The brief says the client shape mirrors Buffalo and has Findings 1-5, then later says fewer than five findings means fewer sections. I recommend always rendering the five Finding headings. Populate the highest-severity citation-bound findings first; any empty slot should say that no additional citation-bound pattern surfaced for that slot. That preserves the Buffalo-style shape for validators and promotion without inventing findings.

Finally, the back-edits from [15] and [16] should be integrated into the report contract, not treated as addendum trivia. The team report should explicitly include both vendor-signal grading and 4-tier toxicity classification because they answer different questions. The client report should briefly surface link quality and disavow posture without drifting into percentage targets, rank promises, traffic promises, or prescriptive anchor-share ranges.

# Recommended Direction

Approve the issue for implementation planning after the phase brief is revised around these contracts:

1. Create two renderer subroutines in the existing skill folder:
   - `report/render-team-report`
   - `report/render-client-report`

2. Use the existing subroutine file convention:
   - file path: `.claude/skills/test-audit-backlink-portfolio/subroutines/report/<name>.md`
   - frontmatter shape consistent with existing subroutines
   - SKILL.md table registration through `meta-update-skill-subroutines`

3. Add a shared citation resolution contract for renderer use. This can be a small library document if implementation needs a single source of truth, but it should not become a third report renderer. It must resolve keys across every kit that report prose can cite:
   - `kit/patent-reference/INDEX.md`
   - `kit/data-studies/INDEX.md`
   - `kit/ahrefs-signal-reference/INDEX.md`
   - `kit/toxicity-rules/INDEX.md`
   - `kit/spam-signals/INDEX.md`
   - `kit/disavow-rules/INDEX.md`

4. Make citation resolution a render-time hard fail:
   - missing key
   - duplicate key across kit indexes
   - index row points to a missing file
   - entry citation string differs from the index citation string
   - entry lacks the caveat/provenance field required by that kit

5. Make both reports consume the same structured inputs, then diverge only in presentation:
   - run metadata from manifest and handoff outputs
   - classified anchor summaries from [06]
   - clustered anchors from [07]
   - patent findings from [08]
   - service-page coverage from [09]
   - competitor benchmark from [07]/benchmark
   - `RunDiff` from [10]
   - disavow summary/files from [11]
   - link-grade summary/findings from [15]
   - toxic-link summary/tiers from [16]

6. Team report contract:
   - keep the analyst-facing full tables
   - include bucket evidence and confidence fields
   - include surge, context-fingerprint, topicality, branded-share, service coverage, competitor benchmark, diff, disavow, Ahrefs vendor-signal grading, and 4-tier toxicity sections
   - show enough row-level evidence for an analyst to audit detector behavior
   - include companion artifact paths

7. Client report contract:
   - preserve the Buffalo-style section order
   - always render the five Finding headings
   - choose findings by severity, then deterministic tie-breakers
   - keep actions qualitative and source-bound
   - include "What we are not promising"
   - include link quality and disavow posture only as bounded, caveated explanations
   - do not include unsupported percentage-target prescriptions

8. Diff rendering contract:
   - consume `.claude/skills/test-audit-backlink-portfolio/libraries/run-diff-contract.md`
   - check `baseline` before rendering per-dimension detail
   - render the exact baseline notice in both reports
   - render the same diff dimensions in both reports, with the team report using full tables and the client report using compact narrative/table summaries

9. Verification should be fixture-based:
   - render baseline report pair from synthetic current-run fixture
   - render second-run report pair from [10]'s populated diff fixture
   - force a missing citation key and confirm the renderer hard-fails before writing the final report
   - confirm client headings match the Buffalo-style section sequence
   - confirm both reports include deduplicated Sources entries for every cited key
   - run [13] validators once those exist

# Risks

1. **Path mismatch risk.** The plan names root-relative `subroutines/report/.../SUBROUTINE.md`, but the live skill uses `.claude/skills/test-audit-backlink-portfolio/subroutines/<partition>/<name>.md`. If implementation follows the brief literally, it will create disconnected files that the dispatcher never sees.

2. **Delayed citation failure risk.** Placeholder-on-miss allows an invalid report to be written. That weakens the renderer and makes the validator responsible for catching an error the renderer already knows about.

3. **Finding-count shape drift.** Rendering fewer than five Finding sections conflicts with the stated Buffalo-style client shape. It also makes downstream validation harder because the client report structure changes based on data volume.

4. **Back-edit loss risk.** The main deliverables list still reads like the original [12] brief, while later addenda from [15] and [16] add vendor grading, toxicity tiering, caveat banners, and expanded kits. If those are left only in the addendum log, implementation can easily miss them.

5. **Percentage-rule overcorrection.** The goal is no unsupported percentage prescriptions, not necessarily no percent signs anywhere. Current-run observed percentages and diff percentages can be legitimate when sourced from run data. A raw grep for `%` is too blunt unless the plan intentionally bans all percentages from the client report.

6. **Recommendation invention risk.** The client report's Recommended Actions section is dangerous if the renderer authors advice from loose prose. It should only compose from structured recommendation seeds, coverage findings, disavow summary, and citation-bound rule provenance.

7. **Fixture dependency risk.** The Buffalo reference file named in the plan is not present at `.spec/workspaces/seo/deliverables/...` in this worktree. Implementation needs either the real reference restored at the expected path or the canonical section sequence encoded directly in the implementation contract.

# Simpler Alternative

A simpler acceptable alternative is to keep citation resolution documented inline in both renderer subroutine files instead of adding a shared renderer library. I do not prefer that because the two reports must resolve the same kit set and build deduplicated Sources sections the same way, but it is acceptable if the implementation plan keeps the duplicated text byte-for-byte aligned and [13] verifies both report outputs independently.

The simpler alternative I reject is a single `report/render-report` subroutine with an audience flag. The audience split is not cosmetic. The team report is an audit artifact; the client report is a bounded executive deliverable. Combining them would make the renderer multi-mode in exactly the place where the seed asks for two durable outputs.

# Checklist

Planning synthesis should preserve or add these implementation-grade requirements:

- [ ] Rewrite target paths to `.claude/skills/test-audit-backlink-portfolio/subroutines/report/render-team-report.md` and `.claude/skills/test-audit-backlink-portfolio/subroutines/report/render-client-report.md`.
- [ ] Register both subroutines in `.claude/skills/test-audit-backlink-portfolio/SKILL.md` through `meta-update-skill-subroutines`.
- [ ] Resolve citations at render time against all report-facing kit indexes, including disavow-rule provenance.
- [ ] Hard-fail on unresolved or inconsistent citation keys before final report write.
- [ ] Deduplicate Sources by citation key and preserve citation strings exactly as stored in the kit indexes.
- [ ] Keep renderer logic pure: consume structured analysis outputs; do not recompute analysis.
- [ ] Team report includes full analyst tables for anchor buckets, clusters, patent findings, service coverage, competitor benchmark, diff, disavow, Ahrefs vendor grading, and toxicity tiers.
- [ ] Client report keeps Buffalo-style section sequence and always renders Finding 1 through Finding 5 headings.
- [ ] Empty client finding slots are explicit non-findings, not invented evidence.
- [ ] Recommended Actions are composed only from upstream recommendation seeds, coverage/disavow summaries, and citation-bound rule provenance.
- [ ] Both reports render the [10] baseline notice when `RunDiff.baseline == true`.
- [ ] Both reports render populated diff dimensions on a second-run fixture.
- [ ] Client report excludes unsupported percentage targets and rank/traffic guarantees.
- [ ] Verification includes a missing-citation fixture that proves the renderer fails before writing the final report.
- [ ] Verification records the current absence or restored presence of the Buffalo reference artifact before claiming shape parity.

## Rebuttal Addendum

Claude and Codex agree on the core decision: two top-level renderers, deterministic report generation, citation keys resolved at render time, shared diff behavior, no percentage prescriptions, and explicit coexistence of [15]'s Ahrefs vendor-signal section with [16]'s patent-grounded toxicity tiering. That convergence is strong enough that synthesis should not spend much time relitigating one renderer versus two. The real remaining decisions are narrower.

My strongest disagreement is still citation-miss behavior. Claude proposes emitting `{{UNRESOLVED CITATION: key}}` and relying on [13] to hard-fail later. That is loud, but it is still a knowingly broken deliverable written to disk. The renderer already has the citation key, the kit index list, and the output report name at the moment of failure. It should halt there with a specific render error. [13] should keep placeholder detection as a validator fixture and tamper/legacy guard, not as the normal production failure path. This is the smallest root-cause fix: fail where the contract is violated instead of manufacturing a bad report for the next phase to catch.

I also disagree with Claude's proposed on-disk shape for the new subroutines. Claude's architecture sketch uses `subroutines/report/render-team-report/SUBROUTINE.md`, `subroutines/report/render-client-report/SUBROUTINE.md`, and `subroutines/report/_shared/`. The live skill does not follow that shape. Existing subroutines are single markdown files under `.claude/skills/test-audit-backlink-portfolio/subroutines/<partition>/<name>.md`, and the dispatcher table names targets like `analysis/diff-vs-prior-run`. Implementation should therefore create:

- `.claude/skills/test-audit-backlink-portfolio/subroutines/report/render-team-report.md`
- `.claude/skills/test-audit-backlink-portfolio/subroutines/report/render-client-report.md`

If shared contracts are needed, they should live with the existing skill-level library pattern, for example under `.claude/skills/test-audit-backlink-portfolio/libraries/`, not as a pseudo-subroutine `_shared` folder unless the framework already supports that pattern. This avoids adding a parallel layout while trying to solve a report-rendering issue.

On citation kit scope, Claude correctly expands beyond the original patent/data-study pair to include Ahrefs, toxicity rules, and spam signals. I would add `kit/disavow-rules/INDEX.md` to the explicit resolver set or define a separate but equally strict disavow-rule provenance resolver. Claude's own client Recommended Actions section cites disavow rule provenance. If that source is not in the citation contract, the client report can satisfy the link-quality and toxicity citations while still leaving disavow advice less auditable than the rest of the report.

On client Finding sections, Claude proposes "take top 5" but then stops if fewer than five medium-or-higher findings exist. That is defensible analytically, but it conflicts with the brief's Buffalo-shape requirement more than Claude acknowledges. I still recommend always rendering `Finding 1` through `Finding 5` headings, with empty slots explicitly saying no additional citation-bound pattern surfaced. That keeps the client report structurally predictable without padding evidence. If synthesis chooses Claude's stop-early rule, the plan must explicitly say the Buffalo shape means "ordered section family" rather than "five physical finding sections."

On percentage handling, Claude's zero-percent grep is simple and may be acceptable for the client report if the intended client artifact uses counts only. But the underlying invariant should be "no unsupported percentage targets or prescriptions," not "no percent character can ever appear." Diff deltas and observed run metrics can be legitimate if the renderer cites run data or kit data. The implementation plan can choose a stricter no-percent client renderer for simplicity, but [13]'s validator should still encode the real forbidden behavior: unsupported target/benchmark prescriptions such as folklore anchor distribution ranges.

I agree with Claude's caveat-banner point and would keep it. If `manifest.disavow_justification.status != "justified"`, both reports need the caveat because each report is a standalone artifact. I would only make the banner wording less tied to a specific named statement unless the disavow-rules kit provides that exact citation. The banner should be citation-bound through `kit/disavow-rules/`, not a hard-coded free-text claim.

I also agree with Claude that markdown escaping belongs in the renderer contract. Pipe characters in anchor text, table-breaking line breaks, and backtick-heavy source strings are renderer concerns because the output is markdown. That is not analysis logic; it is part of safely rendering structured values into tables.

For synthesis, I recommend a merged path: keep Claude's strong template-driven section detail, [15]/[16] coexistence, caveat-banner coverage, and markdown escaping checks; keep Codex's live repo path correction, render-time hard fail on citation misses, disavow-rules citation coverage, stable five-heading client shape, and narrower definition of the percentage ban.

## Addendum Log

- 2026-04-29: Placeholder file created during issue scaffolding. Awaiting Codex's initial independent pass.
- 2026-05-03: Initial independent planning position written from `planning/plan.md` and live repo context. Did not read `planning/claude.md`.
- 2026-05-03: Planning rebuttal addendum written against Claude's independent position only.
