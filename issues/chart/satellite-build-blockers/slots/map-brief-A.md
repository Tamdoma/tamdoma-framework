# Map brief: satellite-build-blockers, slot A

You are slot A, mapping independently. Do not read any other slot's map file (`map-*.md` in this folder) until told.

## Task

Write the opening territory map for this chart. Outcome sought: a satellite network build or update cycle does not halt on a wrong verdict. Three reports:

- #686: an update cycle on a snapshot-covered site halts PLAN_DRIFT because update mode excludes every peer's page records (not only earlier sites') before the redraw, so seeded comparison picks shift off the deployed sitemap.
- #689: the arch-discover-providers Maps read halts PROVIDER_MAPS_READ_FAILED browser_already_running because a pre-launch `blepsis list_tabs` check starts a headless browser itself.
- #695: the dilutor liveness probe reports a working site dead (HTTP 500) because the request carries only Bun's default `Accept: */*`.

Intake (read in full, it holds each report verbatim): /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-build-blockers/INTAKE.md

Live surface (repo /home/ivan/Work/infra/tamdoma/framework at HEAD fbc38bcc00, read-only). Starting points named by the reports; verify each at HEAD, the reports were read on older installed copies:
- #686: `.claude/skills/_shared/scripts/site-draws.ts` (previewSiteDraws, update-mode excludedRecordIds, the generateSitemap call, snapshot title carry), `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts` (record pool filter, jointSelection, slug draw-then-replace), `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` (checkDrift), their tests. The report also asks whether QA question, topic and geo-scope exclusions have the same all-peers-versus-earlier-peers mismatch.
- #689: `.claude/skills/arch-discover-providers/subroutines/discovery/search-providers.md`, `.claude/skills/arch-discover-providers/kit/quickref.md`, `.claude/docs/browser-default.md`, the browser-automation connector under `.claude/` (find it). Blepsis source is a registered repo at /home/ivan/Work/infra/blepsis (read-only): confirm or disprove that `list_tabs` or any status op auto-launches a headless browser, and say which repo owns the fix.
- #695: `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` (fetchDilutorOnce, dilutorRetryable, dilutorOutcome, checkDilutorLiveness), `.claude/skills/arch-discover-providers/scripts/probe-source.ts`, `.claude/skills/test-audit-satellite-network/test/dilutor-probe-identity.test.ts`, `.claude/skills/test-audit-satellite-network/subroutines/validation/check-dilutor-liveness.md`, `.claude/skills/dev-render-satellite/scripts/render-sites.ts` (pre-pass).
- Prior charts (read only what you need, each folder's CHART.md first): /home/ivan/Work/infra/tamdoma/framework/issues/chart/{dilutor-liveness,live-dilutor-repair,satellite-update-loop,link-plan-drift,satellite-plan-fit,recorded-plan-fit,blepsis-repo,browser-core-path,blepsis-legacy-guard}/, plus `learnings/LESSONS.md` and `issues/closed/` leaves found by grep (for example #313, #362, #462, #624, #631).
- Client checkouts live under /home/ivan/Work/personal/MDConsultingNY/ (read-only; New Beauty Company Aesthetics Academy for #686). Seed #706 (`issues/seeds/706-*.md`) shares the liveness check but is recorded only, not charted; note any overlap with #695's fix.

Locks (session signposts): /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-build-blockers/forks/signposts.md, sections `## Taken` and `## Needs`. In short: delete a check that cannot prove its claim and name what still catches the failure (2a); add a check only with owner, evidence, failure and recovery (3a); self-tests are one passing and one failing case on the property (4a); a missing artifact gets a named recovery, never a silent pass or dead end (5a); reproduce each seed at head, close a seed already fixed (6a); one leaf per root mechanism (7a). Hard limits: charting proofs and leaves read client repos read-only; no live client writes, deploys, network-plan reruns or paid calls without an operator grant row; committed fixtures use scrubbed synthetic domains.

Operator instruction for every map of this session (verbatim): "Make the consultants and yourself check if there are systemic issues and if something needs to be simplified Or cut down so that the system could work better. Think about it as a system stinker. Look at all the reinforcing and balancing loops and all of the stock and flow analysis to find the actual problems so the essence gets fixed and these don't pose future problems."

You may run read-only commands and existing tests (for example `bun test --isolate <file>`) and write scratch fixtures under /tmp/satellite-build-blockers-a/ only; write nothing in either repo. A real HTTP GET to a public URL named in #695 is allowed for reproduction (read-only, a few requests). Do not start a blepsis browser that you do not quit in the same command sequence, and never quit a browser you did not start. Run no CPU load generators and no `framework:verify`; other landings share this host.

## Map parts

1. Reproduction at head: for each report, does the defect exist at HEAD, and how did you show it (command or inspected path:line, result, date)? Say if a report is already fixed and by what.
2. Mechanism: the cause of each, with path:line, and which reports share a root mechanism.
3. Systems: the loops and stocks that keep producing wrong halts in satellite build and update (for example draws that depend on context they should not, verdicts from one probe shape, instructions that rely on op order), and what removing one part would fix the class.
4. Forks: each material decision with options, what each could break or invite later, and your pick. Include the leaf split and the destination repo per leaf.
5. Pitfalls and what removes each.
6. Outside the intake: related findings recorded, not leaves.

Every claim carries path:line or a command result. Mark low confidence. Keep the map under 120 lines.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable; the full source stays allowed when the source is the subject of the work. Reads name sections, never line ranges.

## Return

Write your map to /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-build-blockers/slots/map-A.md, then run:

hc send t1xr "done A: /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-build-blockers/slots/map-A.md"
