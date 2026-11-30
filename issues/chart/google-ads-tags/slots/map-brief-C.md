# Opening map brief, slot C

You are slot C, a consultant to a chart door (A) in /home/ivan/Work/infra/tamdoma/framework. Work read-only except your return file. Map independently; you will not see A's or the other slot's map.

## Task

Write a territory map for chart google-ads-tags (Tamdoma/tamdoma-framework#948): native Google Ads conversion tags (awct with AW conversion ID and labels, Conversion Linker) in arch-create-analytics-config.

Inputs:
- Intake: /home/ivan/Work/infra/tamdoma/framework/issues/chart/google-ads-tags/INTAKE.md
- Lock, taken, never re-asked: /home/ivan/Work/infra/tamdoma/framework/issues/chart/google-ads-tags/forks/seed-decision-948.md `## Taken`
- Session signposts, taken: /home/ivan/Work/infra/tamdoma/framework/issues/chart/google-ads-tags/forks/signposts.md `## Taken` and `## Needs`
- Live surfaces: .claude/skills/arch-create-analytics-config/ (SKILL.md, kit/contracts.md, kit/config-schema.yaml, scripts/apply-gtm-api.ts, scripts/serialize-gtm-import.js, scripts/verify-gtm-import.js, scripts/verify-analytics-apply.js, subroutines/planning/generate-desired-state.md, subroutines/prep/analyze-requirements.md, subroutines/output/security-hints.md, verification-gates.json, test/), .claude/skills/_shared/subroutines/mapping/goal-to-gtm.md, .claude/workspaces/landing-pages/blueprints/advertising-landing-page.md. Note: the working tree holds uncommitted changes (ga4_import, googleAdsLinks); compare with main via `git show HEAD:<path>` where it matters and say which you read.

Cover, proportional to the work:
1. The material forks still open after the lock and signposts (record shape for the native method, desired-state tag shapes for awct and gclidw incl. consent settings and firing triggers, CSP origins, readback checks and halt codes, where the client values enter, blueprint text), each with options, what each could break or invite later, and your pick.
2. External operations a leaf would call (GTM API methods and paths, tag type keys and parameter keys for awct and gclidw) and what must be observed live before handoff, by the smallest call.
3. Pitfalls over the work's lifetime and what removes each.
4. The leaf split you would propose and any dependency.
5. Questions a practitioner would ask that the lock and signposts do not answer.
Cite path and section or function for each claim; name outside sources (Google Tag Manager API docs, Google Ads help) with URL where you used them. Under 120 lines.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Reads name sections, never line ranges. You choose your own evidence and may locate other needed sections under this rule.

## Report

Write your return to /home/ivan/Work/infra/tamdoma/framework/issues/chart/google-ads-tags/slots/map-C.md, then run:
hc send t1xr "done C: /home/ivan/Work/infra/tamdoma/framework/issues/chart/google-ads-tags/slots/map-C.md"
