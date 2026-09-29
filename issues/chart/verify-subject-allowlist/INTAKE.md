# Intake: verify-subject-allowlist

## Scope
One leaf under satellite-network-simplify/satellite-content: `verify-network.ts` uses the per-page subject-aware allowlist that prep builds. Unblocks live-replay.

## Provenance
- Legacy path: issues/open/satellite-network-simplify/satellite-route/live-replay/implementation/report.md, blocker #11
- Operator: 2026-09-28 watch session messages

## Source: operator 2026-09-28
Restart them, don't ask me. If something's not working, you should be doing those things. Seed the issue to akrogon if the skill doesn't tell you to do that. The intent is for me not to be here at all. You are my complete replacement.
it's fine, whatever needs to be done

## Agent findings
live-replay labelled run 18, content-verify gate-1 named 25 repairs: the planted fault plus 24 `unknown_proper_noun: paragraph-1: <Title Case Heading>` findings, for example `Custom Shower Systems And Body Sprays`.

Confirmed on origin/main: subject-allowlist wired `extractPageSubjectEntities` only into `prepare-briefs.ts:715`. `verify-network.ts:326` still calls bare `buildReviewProperNounAllowlist(geography, persona, suppliedFacts)` with no page subjects. Assembly passes and verify fails the same pages.
