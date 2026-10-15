# Backlink audit run leaf review B

Reviewed all eleven leaves and their indexes against main `92b9f313162b73f26b369313bebe09d8449ab2c9`. No outside calls. Draft paths below are relative to `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/313b9215-70ee-45fb-9367-702819bd66fe/scratchpad/handoff/backlink-audit-run`. Backlink source paths abbreviate `.claude/skills/test-audit-backlink-portfolio/`; bare phase filenames denote `subroutines/phases/`, and bare analysis/validation filenames denote `subroutines/analysis/` or `subroutines/validation/`. Technical ingest references denote `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md`.

## F1. Stage-owning leaves: no accepted executable proof spine

Evidence: `issues/chart/backlink-audit-run/CHART.md:1–34` names no spine command or stage table. `pull-analysis/pull-rebuild-scripts/design.md:23–30`, `run-unblock/promotion-script/design.md:23–29`, and `pull-analysis/prior-pack-diff/design.md:28,33` assume real phase scripts and a two-audit execution. Main's `subroutines/phases/whole-skill-analysis.md:50–70` is an agent dispatch procedure, not an executable analysis pipeline. `scripts/smoke-promotion.ts:228–326` implements separate classification, clustering and fabricated artifacts. The other designs repeat “phase script or subroutine script” without identifying the actual entry point. This affects the changed stages across all eleven leaves.

Fix: name one concrete spine and a stage table with the owners of production code, replayed agent outputs, recordings and checks. Give each stage-owning leaf a criterion integrating its stage and deleting its obsolete stand-in. If executable proof machinery is missing, home it in a prerequisite leaf with its own pass/break criteria and actual blocked-by consumers. Do not make a product leaf quietly build an audit dispatcher to prove itself. This is required by shapes.md:291 and standing-design.md's chain and machinery rules.

## F2. pull-rebuild-scripts: whole-analysis completion exceeds ownership

Evidence: `brief.md:10` requires a separately dispatched analysis to complete, but this leaf has no dependency on pass-two-review-notes and excludes that validator work. Main's `whole-skill-analysis.md:69` still invokes the validator that deliberately HALTs (`subroutines/validation/anti-ai-smell.md:85–93,186`). Fix: bound the criterion to successful rebuilding and dispatch of the analysis inputs, with raw-file refusal and production CSV outputs. Put whole-analysis completion in the integration proof after its genuine prerequisites. Adding a pass-two dependency alone does not supply the executable spine in F1.

## F3. prior-pack-diff: executable comparison is optional despite mandatory script proof

Evidence: `design.md:28` requires the real analysis scripts twice, but :33 owns a diff script only “if the comparison is moved to code.” Main's `subroutines/analysis/diff-vs-prior-run.md:49–59` is prose; `scripts/verify-diff-fixture.py:88–92` reads its own fixture schema. Fix: explicitly decide whether comparison remains agent work or becomes production code. If code, own a named production comparator and its invocation. If agent work, name the recorded real writer output and consumer, without claiming the fixture verifier executes the production comparison. The promoted pack, CSV and flagged-host dependencies are justified, but cannot repair this missing execution boundary.

## F4. prior-disavow-lookup: base refusal claim is false

Evidence: `brief.md:7,12` says the current run-ID format makes the cumulative build refuse. Main's `subroutines/analysis/disavow-tail-build.md:213–218` instead ignores unparseable folder names and emits a baseline cumulative file when no prior source is found. Fix: make the red criterion the loss of prior uploaded entries or incorrect baseline selection, not a refusal absent from the rule. Reproduce that behavior through the actual production boundary once F1 is settled.

## F5. prior-disavow-lookup: new builder does not accept this leaf's manifest output

Evidence: `design.md:24–26` owns prose, a manifest field and fixture cases, but no executable lookup or builder consumer. `disavow/disavow-evidence-scope/design.md:24,28` creates the production cumulative builder while excluding prior-list discovery/ordering and declaring no consumed manifest interface. Both are unblocked. Fix: define the exact prior-list path/status/source interface, name its writer and the production builder's reader, and give each owner that responsibility. Keep independent work independent, but order any leaf whose criterion needs the other leaf's executable product. Editing fixture expectations cannot make the new builder use this answer.

## F6. disavow-evidence-scope: authoritative kits fall outside ownership

Evidence: `design.md:24–26` owns the new builder, subroutines and spam-signals kit, but omits `kit/toxicity-rules/` and `kit/disavow-rules/`. Main's `toxicity-tiering.md:59–67` consumes the former; `disavow-tail-build.md:68–73` calls the adopted YAML the machine contract. `rules-adopted.yaml:29–32` still renders uploadable `domain:{tld_without_dot}`, and :121 requires same-root-domain corroboration. Fix: own and update the authoritative adopted rules and evaluation order with the builder, then check their agreement. Do not implement a conflicting second rule in code while retaining the old machine contract.

## F7. disavow-evidence-scope: deterministic exclusions are unspecified

Evidence: `brief.md:10–11` requires the long-anchor/host-count/vendor combination to render, but syndicated releases, directory descriptions, widgets and vendor-flagged good content not to render. `design.md:6,24` gives the numeric trigger and a deterministic builder, without defining the input facts or predicates that distinguish those negative content classes when they also meet the trigger. Fix: settle the exclusion evidence and precedence as data before implementation, and use consequential negative cases that meet the positive trigger. Otherwise the seat must invent a content judgment or write negatives that never reach the rule.

## F8. disavow-evidence-scope: “every line” includes historical lines without source evidence

Evidence: `brief.md:12` requires every line to name the exact source host; prior-disavow-lookup `brief.md:10–11` requires cumulative output to carry an existing uploaded/reviewed list. An inherited parent-domain entry need not have an attributable current source host. Fix: scope exact-host generation to new candidates and separately state prior-line validation/preservation, with the already locked protected-host refusal. Do not silently rewrite the uploaded list to satisfy a new-candidate criterion.

## F9. technical-pack-selection: host selection lacks the dispatch and replay reader

Evidence: `design.md:19–20` owns the technical writer, backlink setup and coverage input declaration, but not analysis dispatch or an explicit fingerprint verifier. Main's `whole-skill-analysis.md:61` dispatches service-page-coverage without the new selected-pack arguments. `brief.md:12` also requires changed-on-replay refusal, not just manifest storage. Fix: own the forwarding/read boundary and fingerprint comparison, or assign them to a named consumer leaf whose contract accepts both. Define which declared pack bytes are fingerprinted so technical-page-inventory's added inventory is actually covered.

## F10. technical-page-inventory: the referenced ingest script does not exist

Evidence: `design.md:26` says “spider-findings-ingest.md and its script.” Main's technical skill scripts contain prepare-analysis-directory.ts and build-redirect-inventory.ts, neither an ingest/findings writer. `spider-findings-ingest.md:74–84` describes agent-run multi-export ingestion. Fix: explicitly own a new bounded inventory mapper and its invocation from the existing ingest, preserving unrelated handlers. Name the actual findings writer/contract and promotion consumer. Do not leave the seat to port the whole technical analysis pipeline to satisfy `brief.md:10`.

Also, `brief.md:11`'s refusal must be scoped to inventory-required facts. Existing ingest :79–83 emits data_not_available for absent handler columns rather than globally refusing the technical audit. Define the inventory refusal boundary and absent/empty optional fields, including legitimate no-canonical pages, without changing unrelated export handling.

## F11. coverage-unavailable-guard: a produced unavailable state still has an incompatible reader

Evidence: `design.md:31–33` updates coverage, consolidation and reports but explicitly excludes diff states. Main's `whole-skill-analysis.md:61–64` passes coverage through diff before consolidation/report rendering, while `libraries/run-diff-contract.md:46–50` excludes unavailable. The compatibility repair belongs only to later coverage-page-inventory (`brief.md:15`, blocked by four leaves). Fix: home minimal unavailable read-through in the guard or a real prerequisite so this first leaf can complete its report criterion and land independently. Leave inventory matching and migration semantics to the later leaf. This preserves coverage-evidence Taken's unavailable-first ordering instead of landing a writer whose normal consumer cannot accept it.

## F12. coverage-page-inventory: nullable canonical input and missing facts need one agreed interface

Evidence: `design.md:26` requires no-canonical pages to count but conflicts/missing facts to be unresolved; producer `service-coverage/technical-page-inventory/brief.md:10–11` provides facts and refuses unparseable rows without specifying how absent canonical differs from missing canonical evidence. Fix: agree one producer/consumer schema for legitimate absence, missing evidence, conflicting canonical and unresolved pages. Include unresolved matches in the zero-advice veto, not just agent-marked unclear pages. Without that distinction the consumer can turn an incomplete crawl row into a confidently missing service page (`brief.md:12`).

## F13. competitor-brand-names: findings schema-version writer is not named

Evidence: `design.md:23` promises a findings schema_version change but does not own its actual writer. Main's `subroutines/analysis/findings-consolidate.md:84,102` hardcodes schema_version 1. Fix: explicitly include that writer and define the version/basis consumed by prior-pack-diff, including compatibility with coverage-page-inventory's independently introduced coverage baseline. Updating only diff/report wording cannot make a promoted pack disclose its calculation basis.

## F14. pass-two-review-notes and all changed agent stages: capture policy contradicts scope

Evidence: pass-two-review-notes `design.md:15`, competitor-brand-names :17 and the report-changing coverage/disavow designs require recorded real agent outputs but also prohibit all live/model/outside calls. Standing-design.md's chain rule requires one real call and re-recording when a prompt/output shape changes. Fix: name prepared valid recordings with provenance and their producer, or allow the required one-time capture within the leaf's proof scope after its operation proof is prepared. A full paid audit is unnecessary, but old report/note/brand outputs cannot silently prove changed agent instructions. This review made no such calls.

## F15. promotion-script and chain leaves: exact base-red claims need real-boundary evidence

Evidence: promotion `brief.md:10` asserts missing-source-artifact on base, although the base has no production promotion script and its prose first requires run_root (`subroutines/finalize/promote-deliverable.md:41,72`). Main's smoke uses its own transaction (`smoke-promotion.ts:158–184`) and fabricated flat sources (:297–326). Fix: distinguish the proven contract defects from an executed base failure, and record the first actual production refusal rather than prescribing an unobserved error. The missing input, pass-2 block, absent cluster guard and old coverage rules are present in source, but source inspection is not an executed whole-audit red.

Read-only verification: the existing disavow, diff and validation Python fixture verifiers all exit 0 on main. They establish that the current fixtures pass, not that the production audit works. No criterion names a test count or live/paid run in the reviewed briefs, and the eleven proposed blocked-by slugs resolve without a cycle. The execution/interface defects above remain despite that valid graph.
