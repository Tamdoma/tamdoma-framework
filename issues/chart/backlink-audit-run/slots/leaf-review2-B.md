# Backlink audit run re-review B

Disagreements only. Reviewed all twelve regenerated leaves. `D/` below denotes `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/313b9215-70ee-45fb-9367-702819bd66fe/scratchpad/handoff/backlink-audit-run/`. `S/` denotes `.claude/skills/test-audit-backlink-portfolio/` in the framework checkout.

## F1/F14 still partial: capture machinery is needed by its own prerequisites

Leaves: backlink-audit-spine, pass-two-review-notes, pull-rebuild-scripts, coverage-unavailable-guard, technical-pack-selection, technical-page-inventory.

Evidence: `D/run-unblock/backlink-audit-spine/design.md:32,38` creates capture-audit.ts only after pass-two-review-notes and pull-rebuild-scripts. Those prerequisites' `design.md:20` and :24 require re-recording changed agent instructions with the spine capture. The three independent service-coverage leaves repeat the same requirement (`coverage-unavailable-guard/design.md:31`, `technical-pack-selection/design.md:20`, `technical-page-inventory/design.md:27`) without depending on that capture machinery. The declared graph has no cycle, but fulfilling this recording obligation adds a reverse dependency for the two prerequisites.

Fix: separate the reusable capture/replay machinery from successful whole-analysis integration. Deliver capture machinery first, proven by an existing bounded Claude stage and a deliberate break. Let changed upstream products consume it, then let the full-analysis spine consume their outputs. Alternatively, identify a concrete already-existing capture entry that can record these upstream stages without building new proof machinery in those product leaves. Do not make the prerequisite recording rule optional to avoid the cycle.

## F1 still partial: real mechanical validation has no accepted production owner

Leaves: pass-two-review-notes, backlink-audit-spine.

Evidence: `D/run-unblock/pass-two-review-notes/design.md:25` defines check-analysis-completion.ts as checking that pass-1 and citation **results** are present and clean. Its owned surfaces do not name an executable producer of those results. The chart's spine table stage 9 calls validation “script real,” while current `S/subroutines/validation/anti-ai-smell.md:182–189` and source-citation-check.md are agent procedures. `S/scripts/verify-validation-fixtures.py:166` evaluates fixture cases, not a production validator invoked by the route.

Fix: explicitly home production pass-1 and source-citation execution, including their report inputs and result writers, in this leaf or a real prerequisite. Completion must invoke or verify results from those real checks on the current report bytes. Checking a replayed clean flag alone cannot satisfy `pass-two-review-notes/brief.md:11` or make stage 9 real.

## F7 not fixed: negative cases were weakened rather than the ambiguity resolved

Leaf: disavow-evidence-scope.

Evidence: `D/disavow/disavow-evidence-scope/brief.md:11` now makes syndicated releases, directory descriptions and widgets negative only by placing Ahrefs below high. It no longer checks legitimate repeated long text that also meets the positive predicates at :10. `forks/disavow-scope.md:25` retains the binding negative classes, including vendor-flagged good content. `design.md:25` explicitly says code makes no content judgment.

Fix: include consequential legitimate-content cases meeting the length, host-count and vendor predicates, and settle the evidence/precedence that withholds them. If the intended decision is instead to render every such threshold match regardless of content class, obtain that explicit narrowed acceptance decision. Do not present below-threshold examples as proof against the false positive raised in F7.

## F16. New spine criteria name a test file

Leaves and evidence: `D/disavow/disavow-evidence-scope/brief.md:19`, `D/disavow/prior-disavow-lookup/brief.md:12`, `D/pull-analysis/prior-pack-diff/brief.md:14`, `D/pull-analysis/competitor-brand-names/brief.md:14`, `D/run-unblock/promotion-script/brief.md:15`, `D/service-coverage/coverage-page-inventory/brief.md:17` all name `.claude/hooks/tests/backlink-audit-spine.test.ts` as completion criteria. shapes.md:170,289 explicitly refuse that form.

Fix: retain the functional chain criterion: the production stage consumes its upstream output and emits the required downstream artifact in the replayed audit, with obsolete stand-ins removed. Keep the literal test filename and proof command in design. This preserves the mandatory spine integration without making the criterion a test specification.

## F17. Persisted normalized rows reopen a foreclosed option

Leaf: pull-rebuild-scripts.

Evidence: `D/pull-analysis/pull-rebuild-scripts/brief.md:10` says the rebuild “writes the normalized rows” at declared run paths. `forks/pull-handoff.md:24` binds “No persisted normalized copy, no handoff object.” The revised design :35 excludes only a persisted handoff object.

Fix: return normalized rows in memory to the analysis caller and persist only the declared classification.csv and cluster.csv. Restore the explicit exclusion of a persisted normalized copy in design. If “writes” meant an in-memory return, state that directly.

## F18. Reviewed drafts lose their status on automatic reuse

Leaf: prior-disavow-lookup.

Evidence: `D/disavow/prior-disavow-lookup/brief.md:4,11` writes either an uploaded list or a reviewed-but-unsubmitted draft into last-uploaded.txt, while answer/source are stored only in the current run manifest. Criterion :10 automatically uses that file on later runs. No persistent per-site provenance reader is declared, so the later run cannot distinguish those two origins without rediscovering an old run.

Fix: persist list status/source with the fixed-place list and require the builder to carry it into each consuming manifest/cumulative header. Keep draft status explicitly not submitted across successive automatic reads. The fixed location and no-folder-discovery decisions can remain.

## F19. Current diff inputs omit dimensions it must read

Leaf: prior-pack-diff.

Evidence: `D/pull-analysis/prior-pack-diff/brief.md:4` lists current classification.csv, cluster.csv, competitor-benchmark.csv and toxicity summary only, while :13 requires coverage-state validation. Existing `S/libraries/run-diff-contract.md:30–50` also carries surge, brand-share and coverage dimensions; current `S/subroutines/analysis/findings-consolidate.md:101` requires their detector outputs before consolidation. The new deterministic script's current-input contract does not name the coverage findings or patent outputs, and `design.md:39` excludes coverage work.

Fix: declare the pre-consolidation current values required for every retained RunDiff dimension and their producers, including coverage and surge inputs. The coverage extension leaf can change its counting/baseline rules later, but the base comparator must accept those existing current values. Do not reconstruct them from a current findings.json that is written only after the diff, or silently drop existing dimensions.

No outside calls or draft edits. The twelve declared dependency slugs resolve and have no explicit cycle; F1 identifies the additional dependency implied by the recording contract.
