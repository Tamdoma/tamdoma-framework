# schema-spine recordings

Captured by ../scripts/capture.ts (schema-machine-plan brief-6, plan D10). Each
stage directory is the verbatim evidence of one real 'claude -p' session
launched through launchSkillSession
(.claude/workflow/scripts/lib/session-trace.ts) with skipPermissions:false,
parent launch --model sonnet --effort high and --allowedTools Skill.

## Consumer

Sessions ran with cwd /home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer
(the operator-trusted consumer path). The driver rebuilds it from this
worktree's .claude before capture (run-batch-lane-trace buildConsumer shape:
cp -a .claude, rewriteInjectors, integrations, package.json/bun.lock, bun
install), so the recorded run sees this lane's skill docs and hooks.

## Layout

- producer-local/ — one test-audit-technical-seo run, route planning-local over
  ../family/plan/local/ (page-plan.yaml, wireframes/, business/). handoff.json (sent verbatim), session.json (argv,
  session id, dispatch), transcript-child.jsonl, captures/ (PreToolUse/
  PostToolUse/SubagentStop hook captures), output/schema-recommendations.md +
  meta-mapping.md + log.md, meta.json.
- producer-national/, producer-ecommerce/ — same shape over
  ../family/plan/national/ and ../family/plan/ecommerce/; these replay through
  the reader stage only (D10).
- worker/ — one dev-assemble-batch run on the batch-lane create handoff in
  the family shape: custom units home/contact/thank-you plus one
  family:service unit whose path is the root rest route file
  src/pages/[...service].astro covering the planned member drain-cleaning and
  the unplanned member pipe-repair. Facts never ride the handoff: capture
  writes the injector output to the consumer site's
  src/data/shared/schema-facts.json before the session and the recorded pages
  import it at build time.
  handoff.json is the emitted batch handoff verbatim; inputs/ holds the
  manifest, assignments, facts.json, schema-facts.json, plan, specs and
  compositions; output/site is the consumer site after the run, output/log.md
  the worker's batch log (the test replays src/pages/**, the data tree and the
  log bindings).
- meta.json per recording: { source, framework_revision, date, model,
  capture_command, claude_version, session_id, launch }.

Re-record trigger: worker-facing input changes — prep emission shape
(compute-batch-assignments step 2.2/4.4), schema-graph-rendering.md batch-path
text, page-assembly family steps, dev-assemble-batch/SKILL.md Work contract,
or the fixture's composition and member data. Producer-side changes (kit
template, planning subroutines, the family plan inputs) re-record the producer
stages only, per the family-route-unit plan's recorded-output rule.

Stamp the family page plan from its IA tree by running this from the repository
root. Set `scope` to `local`, `national`, or `ecommerce`.

```bash
scope=local
fixture=.claude/hooks/tests/fixtures/schema-spine
bun .claude/skills/arch-create-ia/scripts/stamp-page-plan.ts \
  --ia "$fixture/family/ia/$scope.md" \
  --plan "$fixture/family/plan/$scope/page-plan.yaml" \
  --phrases .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/run/phrases.yaml
```

The planning check reads each route's Target Keyword from the stamped `keyword`.
