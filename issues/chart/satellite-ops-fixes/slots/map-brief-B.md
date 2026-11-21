# Map brief, slot B: satellite-ops-fixes

You are slot B, a consultant to the chart door (slot A) for the framework repo at /home/ivan/Work/infra/tamdoma/framework (registered key `framework`, branch main). Work independently: you do not see A's or any other slot's map. Read only; edit nothing except your return file.

## Task

Write an independent territory map for four GitHub seeds from satellite-network operations: Tamdoma/tamdoma-framework#725 (network-plan halts PROPOSAL_BINDING_MISMATCH after admin-satellite-republish adds sites to an open drip cycle), #726 (operator-named homepage redesign handoff carries only the generic objective, so the designer keeps the saved package), #727 (rendered-review-verify doc says STATUS.html is under 09-network/, the render lands at the network root), #728 (dev-cf-domain-purchase per-network has no script for the post-registration steps). The map is proportional to the work and covers:

1. Each independently checkable outcome you would split these seeds into (one leaf per outcome; a seed bundling several defects splits; blocked-by only where a leaf consumes another's output), with the files on main it would change and whether it changes model-facing input (prompt, skill text, subroutine, handoff objective) or deterministic code (script, schema).
2. The material forks: questions whose answer changes what a leaf builds, each with 2-3 options, your pick, its reason and cost, and what each option could break or invite later. Likely candidates: for #725, where the fix sits (republish writes a value the binding check skips, the check skips entries the proposal did not produce, or one field split into two) and the mirror case the reporter did not inspect (republish opens a cycle first, a drip apply adds later); for #726, where the operator's reason comes from (a new request-file field, the last gate finding, both) and whether a redesign of a site with a saved package must be told to change it; for #727, which side is right (doc or render path) and where `.status-report.json` is written; for #728, what the script runs and which steps stay model-run.
3. Practitioner questions and pitfalls over the work's lifetime, each with what removes it (a part of the option, a charting probe, a done-criterion, the model's recorded choice, or an operator step).
4. For each seed's suspected cause and each "Not inspected" item: whether it holds on main today, with path:line evidence, or is stale, already fixed or owned elsewhere. The reporters read release copies installed in consumers; confirm against main.
5. Proofs the leaves need (recordings vs fresh runs, synthetic fixtures) and every external operation a brief would name (for #728: each Cloudflare API method and path the script would call, and whether existing library code already calls it and has tests or recordings).

Cite inspected path:line for every claim about this repo. Evidence tiers: operator material, practitioner, primary docs or code on main, model knowledge only with the searches that found nothing stronger.

## Inputs

- Intake (the four seeds verbatim): /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-ops-fixes/INTAKE.md. None of the four carries an operator decision section, so nothing is locked by a seed.
- Session signposts and hard limits (A's picks under full autopilot): /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-ops-fixes/forks/signposts.md. Binding here: 3a (fix where the wrong state is created; no new script gate unless a decision names it or it checks text with one right answer), 4a (recordings and synthetic fixtures; re-record a model stage only when a leaf changes its model-facing input, under an operator grant; deterministic work split from re-record work), 5a, 6a (consumer repos read only; a producer adding a field makes its consumer fail loud with no old-shape fallback; satellite fixes apply to future plans and open cycles, live sites are not migrated). Hard limits: no live mutating outside call (Cloudflare, registrars, D1 hosting ledger); paid model runs only inside an operator-approved grant. Needs row N3 (read-only Cloudflare calls at charting for #728) is pending.
- Standing design rules: /home/ivan/.akrogon/releases/5daa962e1c4ef03a80f0209a5c5520145f57ab61/skills/chart-issues/assets/standing-design.md (script-check line: a script decides only what has one right answer; a model's choice is recorded, never a keyword or text match on model output).
- Repo conventions: /home/ivan/Work/infra/tamdoma/framework/CLAUDE.md.

## Live surfaces on main (start here, locate the rest yourself)

- #725: .claude/skills/arch-plan-satellite-network/scripts/link-allocator.ts (`readRecordedDilutorFits`), network-plan.ts and .claude/skills/_shared/scripts/site-draws.ts (callers), .claude/skills/admin-satellite-republish/scripts/republish.ts (`republishSite`), .claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts and cycle-commit.ts (`suggestions_sha256` writes), the ledger schema and its open-cycle helpers (`openCycleSite`), and existing tests or fixtures for these paths.
- #726: .claude/skills/design-satellite-homepage/scripts/design-prep.ts (operator redesign, `repair = null`, objective string, request-file schema), the design-satellite-homepage SKILL.md and worker subroutines for how a fresh unit treats a saved package, and the rendered-review gate's findings file the redesign was prompted by.
- #727: .claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-verify.md, .claude/skills/cast-satellite-status-report/SKILL.md and its scripts, .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts.
- #728: .claude/skills/dev-cf-domain-purchase/ (SKILL.md, subroutines/phases/per-network.md and per-site.md, connectors/cf-zone-resolve.md, validation/verify-activation.md and post-purchase.md, scripts/purchase-domains.ts and check-domains.ts), the libraries/domain-purchase-core.ts it uses (locate it), and #701's fix if one landed (spider-findings-ingest session script; search issues/closed and git log).

## Related work (do not re-chart it)

- Closed reports #686, #624 (drip planner), #429, #427 (operator redesign path), #615, #614 (STATUS.html content), #701, #506. Search issues/closed/ and issues/open/ for leaves touching these files and name any open leaf or open chart (issues/chart/*/CHART.md without a Handed off, Closed or Held marker) that already owns part of this work.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work (the files above are the subject). Name sections, never line ranges, when citing process text; cite code by path:line.

## Return

Write your map to /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-ops-fixes/slots/map-B.md, then run:

hc send t1xr "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-ops-fixes/slots/map-B.md"
