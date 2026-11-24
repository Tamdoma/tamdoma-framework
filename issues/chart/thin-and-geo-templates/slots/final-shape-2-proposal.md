# Proposed final shape 2: geo-pages-own-stem grant (A's pick, 2026-11-22, under full autopilot)

Round: geo-stem correction 3, made when N2 was supplied (operator words in /home/ivan/Work/infra/tamdoma/framework/issues/chart/page-data-by-script/forks/signposts.md `## Needs`, correction to N2 2026-11-22T12:38:11Z).

Current leaf drafts: /home/ivan/Work/infra/tamdoma/framework/issues/chart/thin-and-geo-templates/slots/leaves/geo-pages-own-stem/geo-pages-own-stem/{brief,design,readiness}.md|yaml. Fork: /home/ivan/Work/infra/tamdoma/framework/issues/chart/thin-and-geo-templates/forks/geo-stem.md.

## Corrections, marked

1. [new] Stage 7 Buffalo joins the re-record. `.claude/hooks/tests/fixtures/ia-spine/README.md` "Stage 7: SEO planning" says re-record a case when "the case recorded wireframes" change, and this leaf re-records `wireframes/buffalo/`. The brief's What adds: "then re-record `seo-planning/buffalo/` from the re-recorded wireframes under the same grant." Criterion 4 becomes: "The ia-spine stage 6 Buffalo case replays the re-recorded finalize sessions through assembly and the section traceability gate, every geo page sitting in a sidecar whose `base_stem` is `service-area`, and the stage 7 Buffalo case replays the re-recorded SEO plan through `check-seo-plan.ts` on the replayed wireframes." National and e-commerce hold no geo page, so their stage 6 and 7 recordings stay.
2. [changed] "re-record the stage 6 sessions ... the change invalidates" becomes "re-record the stage 6 Buffalo case": `capture-wireframes.ts` records a whole case (README restart boundary "a case"; the recorded case is six sessions: prep, cards-1, cards-2, finalize, cards-added-1, finalize-rerun).
3. [new] The grant in readiness.yaml:
   - approved: operator, door t1xr, need N2 (words above); bounds are A's, cheapest sufficient.
   - principal: the leaf's implementing seat on this host running the two recorders, which launch `claude -p` sessions; account: the operator's Claude subscription login; credential: claude CLI login held in /home/ivan, never copied.
   - targets: Claude model sessions launched by `capture-wireframes.ts --case buffalo` (parent claude-opus-5-5 medium, children at their skills' pins) and `capture-seo-planning.ts --case buffalo`.
   - operations: those two recorder runs, each through `akrogon run-check` as the README states; the drivers' own consumer seeding and failed-workspace keeping under a scratch `--evidence-root`; the free ia-spine replay refresh after.
   - effects: billing only; writes only under `fixtures/ia-spine/wireframes/buffalo/` and `seo-planning/buffalo/` in the leaf branch; DataForSEO runs with the driver's dummy credentials, so a page with no saved response fails instead of spending.
   - bounds: at most 2 `capture-wireframes.ts --case buffalo` invocations, counting every invocation that reaches a paid session, whatever its outcome; inside each, at most 8 `claude -p` sessions. At most 2 `capture-seo-planning.ts --case buffalo` invocations, counted the same way; inside each, at most 1 session. Recorded basis: 6.51 USD and 17.5 min for stage 6 Buffalo, 3.03 USD and 8 min for stage 7 Buffalo (their meta.json files, 2026-11-17); one pass about 9.5 USD, worst case about 25 USD.
   - stop_line: never hand-patch a recorded file; national or e-commerce cases, stage 4 or 5, another model pin, or any paid DataForSEO call return to the operator.
   - expires: when the leaf merges or is abandoned, at most 2026-12-06.
4. [unchanged, recorded] geo-reads-leave-ia-plan stays waiting: N2 no longer holds it, but its stage 4 chain re-record is to ride with local-page-plan's `market-region-pick` and wireframe-brief-control's `claims-need-a-record`, which wait in charts outside this session. Handing it alone would re-record Buffalo stages 4 to 7 a second time (about 13 USD) for a plan key no stage reads.

## Charting proofs (framework 79ddb36cf2, 2026-11-22)

- `capture-wireframes.ts --case bogus` and `capture-seo-planning.ts --case bogus`: each exits 1 with "--case must be one of buffalo|national|ecommerce" before any launch.
- `bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts`: 178 pass, 0 fail (the current recordings replay on main).
- `claude -p --output-format json --model claude-opus-5-5 --effort medium "Reply with the single word ok." --max-budget-usd 0.25 --allowedTools Skill` (the parent pin's form, Claude Code 2.1.330): success, result "ok", modelUsage claude-opus-5-5 only, 0.15 USD.
