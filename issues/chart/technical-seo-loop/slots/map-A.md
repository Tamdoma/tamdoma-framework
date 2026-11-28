# Map A: technical-seo-loop

All tier better-than-training (inspected code on main, 2026-11-28) unless marked.

## Per report

- #926 not fixed. `.claude/workspaces/website/blueprints/technical-seo-fix.md:121` asks the manual finalize phase to record "in the workspace run state and logs". Guard `validate-orchestrator-work.ts` logs branch admits only a registered skill name; `manual` is none. The main session can write `.spec/workspaces/website/user/technical-seo-fix/<slug>/` (`hooks/tests/validate-orchestrator-work.test.ts:232` proves it for execution-plan.md). Smallest: rewrite line 121 to name one record file in that user lane (e.g. `consumption.md`), drop "run state and logs". No guard change. `manual-phase-close.test.ts:444` covers the phase's completion only.
- #930 not fixed. `technical-seo-audit.md` crawl and analysis intents name the paths in prose but never bind `outputs.deliverable_dir`; `live-site-audit.md:87` shows the house pattern ("Bind `outputs.deliverable_dir` to ..."). Resolver (`handoff-resolver.ts` output-key loop after `skillLogPath`) only reports MISSING with `provide_output`; invoke-contract Step 5 makes the orchestrator supply it. Smallest: two bind sentences in the blueprint. Resolver change rejected: a second home for a path the blueprint owns.
- #928 not fixed. `remediation-coverage.md` INTEGRITY CHECK verifies plan-derived strings only. `schema-value-rules.yaml` `incomplete_entity.LocalBusiness.required: [address, name]` (Google source cited) and `business_types.local_business` lists Physician; but `extract-schema-values.ts` reads SF CSV triples and checks only the site `main` entity, so it cannot judge a built page's new Physician node. Options: (a) review-and-plan intent: a planned JSON-LD node of a type in `business_types` carries every `incomplete_entity` `required` property and its proof names each, so verify's existing string check covers them; the schema guide points to the yaml instead of its own list (one home). (b) a new built-HTML JSON-LD checker reading the yaml (new code). (c) widen the extractor to every entity (post-deploy only, SF already flags it). Pick (a): text only, reuses the yaml.
- #929 not fixed. `pagespeed.json` slots carry `lcp_diagnosis.element.snippet` (site-output-signal leaf); `pagespeed-samples.json` keeps every attempt with `opportunities` as `{id, savings_ms}` only, no URLs (`integrations/pagespeed/commands/collect.ts` opportunities map). Triage has `project_path` for file hints (`spider-findings-triage.md` Input, Process step 7). Smallest: one triage rule for poor LCP: name the component that renders the failing pages' `lcp_diagnosis` element (via `project_path`), and read the per-attempt spread and opportunities in `pagespeed-samples.json` before naming a cause, naming each opportunity found only on slow samples (unused-javascript there points at a head-loaded third-party script). Opportunity URLs: adding them is a collect change; rejected unless the rule cannot name GTM without it (open).
- #931 not fixed. `prior_audit_path` is declared in `test-audit-technical-seo/SKILL.md:61` and 9 subroutine frontmatters (planning/*, validation/security-audit, ecommerce-seo-validation, content-cluster-validation) and read by no body. Analysis (ingest + triage) declares none, yet the handoff carried it because the skill manifest accepts it. seo-audit-lane chose no comparing consumer (`CHART.md:28`). Smallest: delete `prior_audit_path` from all 10 declarations so no handoff carries a prior pack; open whether one triage rule ("lab metrics describe this run only, never a regression against another run or a commit") is also needed.
- #938 not fixed. Routes map (`SKILL.md` routes) has no targeted route. `_shared/subroutines/targeted/apply-change.md` is the shared focused-change skeleton used by 10 skills (write-content wrapper is 46 lines). Smallest: route `apply-change: [targeted/apply-change]` on test-audit-technical-seo with a thin wrapper requiring only `meta_mapping_path` (scope `targeted`, no variant requires page_plan_path/wireframes_path), domain note: edit only rows the objective names, by `Edit`, every other row byte-identical. Build reads meta-mapping directly since e5229aeda3, so a rebuild carries the edit (no second file to sync on main).

## Open forks

1. #938 route contract: inputs only `meta_mapping_path` + objective naming rows (pick) vs a structured rows file (old/new text per row). Structured file adds a schema; objective + Edit matches every other apply-change wrapper. Break later: an objective naming rows ambiguously → skeleton's `HALT: AMBIGUOUS_OBJECTIVE` already covers it.
2. #938 proof: what proves "only named rows change"? A model choice (which rows) is read; byte-identity of untouched rows has one right answer. Option: done-criterion over the route's dispatch (handoff validates with no plan inputs, guard admits the meta-mapping write in the lane) plus the reviewing seat reading one run. Paid run? Not needed by itself.
3. #928: plan-text rule (a) vs checker (b).
4. #929: triage rule only vs plus opportunity URLs in collect.
5. #931: delete `prior_audit_path` only vs plus a one-line triage rule.
6. Split: one owner or several (reports under one issue owner close together).

## Proof

- #926, #930: text edits; proof is the existing guard test for the user lane and the resolver's output-key behavior; no new test (no vanity tests). Maybe one blueprint-text assertion if a repo test already pins blueprint intents (check `blueprint-*.test.ts`).
- #928, #929: model-facing text; choices are read, never bought with a paid call. Recordings in `test-audit-technical-seo/test/ingest-recording.test.ts` replay earlier instructions and pin no prose hash, so no recorded test goes red; 7a re-record only if a proof needs a model run on the new text.
- #931: deletion; proof: a handoff carrying `prior_audit_path` to this skill is refused by manifest-enforcement (existing hook path; observe at charting).
- #938: route resolves via handoff-resolver draft with route apply-change and only meta_mapping_path; guard admits the write (observe at charting with the existing resolver CLI).
- External operations: none new (no PSI/SF/Google call in any fix).

## Split (A)

One issue `technical-seo-loop`, leaves: `seo-blueprint-paths` (#926 #930), `schema-required-properties` (#928), `pagespeed-cause-reading` (#929 #931) or separate, `meta-row-change` (#938). No dependencies.

## Pitfalls

- Recorded triage text drifts from recordings: removed by 7a (re-record only when a proof needs it) and by recordings not pinning prose.
- Deleting `prior_audit_path` breaks a consumer that passes it: grep shows none in blueprints; the planning routes declare it unread.
- #938 route reachable on pre-IA projects: removed by no plan inputs on scope `targeted`.
- Text rules that a model ignores: removed by the reviewing seat reading one real run, recorded as unproven otherwise.
