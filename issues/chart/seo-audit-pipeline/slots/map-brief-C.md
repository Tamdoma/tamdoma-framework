# Map brief: seo-audit-pipeline, slot C

You are slot C, mapping independently. Do not read any other slot's map file (`map-*.md` in this folder) until told.

## Task

Write the opening territory map for this chart. Outcome sought: the technical SEO audit and fix pipeline records correct results. Four reports:

- #687: `map-sitemap-membership.ts` counts an inlink as real even when the link row has `Follow` false or the source page is `noindex, nofollow` (meta robots or X-Robots-Tag), so sitemap pages reachable only through nofollow links are never reported as `sitemap_only_orphan`.
- #693: `website/technical-seo-fix` phase `consumption-finalize` (`skill: manual`, `actor: system`) completes while the audit pack's `promotion.yaml` still reads `consumers: []`: no code appends a consumer, and the `orchestrator-write` guard blocks the main session from writing `.spec/shared`.
- #700: `verify-redirect-continuity.ts` `validateWrangler` reads `--wrangler-config` only as JSON or JSONC, so a site's valid `wrangler.toml` crashes the verifier with an uncaught `JSON Parse error` and no report.
- #701: `spider-findings-ingest` has no ingest script: every `seo-analysis` run writes and deletes its own session script to turn about 35 export handlers into `findings.json`, so cross-run comparisons rest on a transform rebuilt from prose.

Intake (read in full, it holds each report verbatim): /home/ivan/Work/infra/tamdoma/framework/issues/chart/seo-audit-pipeline/INTAKE.md

Live surface (repo /home/ivan/Work/infra/tamdoma/framework at HEAD e2592cf56, read-only; other landings move HEAD, record the sha you read). The reports were read on older installed copies (releases 04fea969, cdaafb3); verify each at HEAD:
- #687: `.claude/skills/test-audit-technical-seo/scripts/map-sitemap-membership.ts` (the `linkedInternally` rule), its tests and fixtures (`.claude/skills/test-audit-technical-seo/kit/fixtures/`), `subroutines/validation/spider-findings-ingest.md` and `spider-findings-triage.md` sections naming sitemap membership; which Screaming Frog exports carry `Follow` and robots columns (`all_inlinks.csv`, `internal_all.csv`, `directives_all.csv`) in the committed fixtures; closed leaf `issues/closed/built-link-orphans/` (#683).
- #693: `.claude/workspaces/website/blueprints/technical-seo-fix.md` Phase Intent `consumption-finalize` (commit 25ea36ea5 for #661 changed it), `.claude/hooks/infrastructure/shared-promotion.ts` (`writePromotionMetadata`, every reader of `consumers`), the `orchestrator-write` guard, `.claude/workflow/orchestrator/invoke-contract.md`, manual `actor: system` phase close (`.claude/hooks/tests/manual-phase-close.test.ts` and its code), closed leaves `issues/closed/main-session-writes/` and `issues/closed/shared-pack-recovery/`, open seed #684 (same record, different failure). Whether any reader acts on `consumers` at all.
- #700: `.claude/skills/test-verify/scripts/verify-redirect-continuity.ts` (`stripJsonComments`, `validateWrangler`, `--wrangler-config`), `.claude/skills/test-verify/subroutines/verify/redirect-continuity.md`, what `validateWrangler` actually checks and which caller passes the flag, `.claude/skills/dev-cf-workers-deploy/SKILL.md` (writes `wrangler.jsonc`), every other framework reader of a Wrangler config, and whether a TOML parser is already available (Bun ships `Bun.TOML.parse`; check the repo's Bun version and existing uses).
- #701: `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md` (Process, Handler Registry), `scripts/` (`check-ingest-input-completeness.ts`, `build-page-inventory.ts`, `capture-page-inventory-ingest.ts`, `lib/`), the blueprint `.claude/workspaces/seo/blueprints/technical-seo-audit.md` phase `seo-analysis`, who consumes `findings.json` and its schema, and the recorded-output tests (`capture-page-inventory-ingest.ts`) that replay real ingest sessions.
- Consumer checkouts (read-only, may lack `.spec` logs; say what you find): /home/ivan/Work/personal/MDConsultingNY/Doctor Lanna, and any checkout of face-med-store or maintenance-bar under /home/ivan/Work/personal/MDConsultingNY/.
- Also `learnings/LESSONS.md` lines on technical SEO, redirect continuity, promotion and ingest, and `issues/closed/` leaves found by grep.

Locks (session signposts): /home/ivan/Work/infra/tamdoma/framework/issues/chart/seo-audit-pipeline/forks/signposts.md, sections `## Taken` and `## Needs`. In short: delete a check that cannot prove its claim and name what still catches the failure (2a); add a check only with owner, evidence, failure and recovery, reading the one source instead of a copy (3a); self-tests are one passing and one failing case on the property (4a); a check runs only on evidence the site can have, a missing artifact gets a named recovery, never a silent pass or dead end (5a); reproduce each seed at head, close a seed already fixed (6a); one leaf per root mechanism, the seeds are its proof cases (7a). Hard limits: charting proofs and leaves read client repos read-only; no live client writes, deploys, redirect reruns, crawls or paid calls without an operator grant row; committed fixtures use scrubbed synthetic domains. A model's judgment (which findings matter, wording) is never replaced by a count or text match.

Operator instruction for every map of this session (verbatim): "Make the consultants and yourself check if there are systemic issues and if something needs to be simplified Or cut down so that the system could work better. Think about it as a system stinker. Look at all the reinforcing and balancing loops and all of the stock and flow analysis to find the actual problems so the essence gets fixed and these don't pose future problems."

You may run read-only commands and existing tests (for example `bun test --isolate <file>`), and build scratch copies under /tmp/seo-audit-c/ only; write nothing in the framework repo or any consumer checkout. Run no `seo-spider` command, no `claude -p` recorder, no CPU load generators and no `framework:verify`; other landings share this host.

## Map parts

1. Reproduction at head: for each report, does the defect exist at HEAD, and how did you show it (command or inspected path:line, result, date)? Say if a report is already fixed or only partly true, and by what.
2. Mechanism: the cause of each, with path:line, and which share a root mechanism.
3. Systems: the stocks and flows and the reinforcing and balancing loops behind these reports (for example prose specs executed by agents, records with no writer or no reader, inputs assumed to have one format), and what removing one part would fix the class. Name anything to cut rather than add.
4. Forks: each material decision with options, what each could break or invite later, and your pick. Include the leaf split.
5. Pitfalls and what removes each.
6. Outside the intake: related findings recorded, not leaves.

Every claim carries path:line or a command result. Mark low confidence. Keep the map under 120 lines.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable; the full source stays allowed when the source is the subject of the work. Reads name sections, never line ranges.

## Return

Write your map to /home/ivan/Work/infra/tamdoma/framework/issues/chart/seo-audit-pipeline/slots/map-C.md, then run:

hc send t1xr "done C: /home/ivan/Work/infra/tamdoma/framework/issues/chart/seo-audit-pipeline/slots/map-C.md"
