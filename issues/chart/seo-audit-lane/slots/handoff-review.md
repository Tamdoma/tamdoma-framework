# Handoff review: seo-audit-lane (A, full autopilot), 2026-11-21

Registered repo: framework (/home/ivan/Work/infra/tamdoma/framework), main a1021dd60b. Route: lifecycle (direct not offered under autopilot). Destination check: `akrogon pull` 2026-11-21T02:28:13Z, 51 open issues; seed matches beyond the six seeds (#682, #760, #782, #786, #794) belong to other charts, recorded only; no decision section in any of the six seeds.

## Tree

- issues/open/sitemap-child-files/sitemap-child-member (#784)
- issues/open/js-error-count/js-error-count (#785)
- issues/open/pagespeed-preflight/pagespeed-doctor-setup (#788)
- issues/open/healthy-inventory-rules/healthy-inventory-rules (#790)
- issues/open/csp-report-only-wording/csp-report-only-wording (unsourced, #791 partial and left open)
- issues/open/pagespeed-lab-samples/pagespeed-lab-samples (unsourced, #789 partial and left open)
- held in slots/leaf-drafts: triage-rules-rerecord/triage-rule-edges-rerecord, blocked by js-error-count, healthy-inventory-rules, csp-report-only-wording, sitemap-child-member; waits on needs row N1

## Choices

Signposts 4a, 5a, 6a, 7a (A's). Forks taken by A: sitemap-child (source rule plus 200 XML media type), healthy-inventory (named inventory rows), csp-report-only (wording), pagespeed-samples (5 samples, median-LCP run, sidecar). No seed-decision fork.

## Grants

Six handed leaves: none (no live change, no paid launch). Held re-record: one grant, approval pending on N1, bound at most 2 capture invocations per case, 4 in all.

## Seats

No seat question: no handed leaf names model-sensitive work; the held re-record's model pins come from its capture driver.

## Live-run line

- triage-rule-edges-rerecord (held): 2 cases, up to 4 sessions, one at a time (the driver requires a clean worktree and stages under `.temp`); estimate about 9 minutes from the measured 254 s session (triage-rule-edges meta.json 2026-11-05); worst case unknown: the capture driver and `satellite-replay-consumer.ts` set no session timeout. Information only.
- No handed leaf has a live run.

## Key parts

- sitemap-child-member: g2b flat bundle and its 57 members (baseline suite 108 pass); index shape hand-written, stated.
- js-error-count: g2b javascript rows (baseline suite).
- pagespeed-doctor-setup: doctor CLI exit on unset and set key (scratch observation 2026-11-21); existing setup-scope case (54 pass).
- healthy-inventory-rules: guide Character Limits 30/60 and the existing meta-description bound case (54 pass).
- csp-report-only-wording: none beyond the owned row.
- pagespeed-lab-samples: recorded PSI responses and the committed recorded run (read); live caching and spread cut, stated unproven.

## Usage

chart seo-audit-lane - operator wait 47.5 min, operator turns 1; A=111256, B=25919, D=179658 output (outcome done)

## A's answer

Approve the tree and contracts as written; hold the re-record on N1.
