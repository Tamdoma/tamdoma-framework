# Chart: seo-audit-lane

## Destination

The technical SEO audit stops writing false findings and stops stalling: a child sitemap file is never a sitemap page (#784), `js_error_present` appears only for a JS error count above 0 (#785), preflight fails on a missing PageSpeed key before any crawl (#788), healthy inventory rows get triage rules instead of error markers (#790), the missing-CSP guidance stops promising that a re-crawl confirms a Report-Only stage (#791, partial), and a page's lab result is the representative of 5 samples (#789). One re-record of the triage recording family proves the model applies the new rows (held on needs row N1).

Route: lifecycle

Merged map with slot attribution: [slots/map-merged.md](slots/map-merged.md); rebuttals slots/map-rebuttal-B.md, slots/map-rebuttal-D.md; final-shape checks slots/final-shape-{B,D}.md and slots/final-shape-2-{B,D}.md.

## Forks taken

- [signposts](forks/signposts.md): A's picks (verbatim copy; original in issues/chart/verify-red-tests/forks/signposts.md)
- [sitemap-child](forks/sitemap-child.md): A's pick
- [healthy-inventory](forks/healthy-inventory.md): A's pick
- [csp-report-only](forks/csp-report-only.md): A's pick
- [pagespeed-samples](forks/pagespeed-samples.md): A's pick

## Open forks

none

## Fog

## Off route

- Crawl capture of `Content-Security-Policy-Report-Only` (#791's uncovered part): needs a person to change the approved Screaming Frog profile in the GUI on the crawl host and a new digest; a new capability (forks/csp-report-only.md, A's pick).
- A before/after page speed comparison that ignores run-to-run spread (#789's uncovered part; #789 stays open, partial match): no comparing consumer exists on main and none is built (forks/pagespeed-samples.md).
- Dropping per-link rows from findings.json: reverses merged plan D6 (`issues/closed/ingest-runner/`), not needed for #790 (recorded only).
- The mirrored test oracle in `test/ingest-spider-findings.test.ts` beyond the one `JS Error` line: outside the seeds (recorded only).
- The three existing `review-needed` inventory rows (`h2`, `hreflang`, `external-link`): outside #790 (recorded only).
- Re-recording the modernmedicalfl and technical-page-inventory recordings: their replays assert ingest output, not the triage plan.

## Pending steps

none

## Mode record

- mode 2026-11-21T01:40:13Z t1xr /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/88324d46-01e5-4ccc-a439-bf2a5e260964.jsonl: handover 2026-11-21T01:40:13Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/seo-audit-lane/door-reset.log: handed seo-audit-lane, analytics-tags, live-site-audit (framework-update-legacy: 1 leaf handed off 2026-11-21, #780 and #781 left to the operator with a finding in its forks/crossover-route.md; workers-deploy: bring-up-build-env/trigger-build-variables held on needs row N3); consultants B fw-slot-b codex gpt-6.2-astra high (t2v4), D fw-slot-d claude claude-fable-5-2 high (t2v5), C dropped; signposts issues/chart/verify-red-tests/forks/signposts.md; instructions operator door message 2026-11-20, verbatim in issues/chart/workers-deploy/INTAKE.md `## Source: operator door message 2026-11-20 (A's terminal t1xr, /chart-issues args)`, scope the whole session: full autopilot including signposts; consultants codex astra 6.2 high, agy neon high, claude code fable 5.2 high; seed decisions ("solutions that I marked as complete in the consumer repos") land as decided unless A finds a mistake, then A fixes it in the chart; after each chart is handed off, nudge w-framework (hc t1xw) to start `akrogon next`
- mode 2026-11-21T01:41:02Z t1xr /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/e1e1ba8d-ec59-4101-b35c-5f667204e34e.jsonl: continue autopilot (handover 2026-11-21T01:40:13Z)

## Autopilot

- switch-on: issues/chart/workers-deploy/INTAKE.md `## Source: operator door message 2026-11-20 (A's terminal t1xr, /chart-issues args)`, copied verbatim into this chart's INTAKE.md
- consultant: B fw-slot-b codex gpt-6.2-astra high (t2v4, restarted at chart entry 2026-11-21 as t2v9); D fw-slot-d claude claude-fable-5-2 high (t2v5, restarted at chart entry 2026-11-21 as t2vb); C fw-slot-c agy gemini-4-neon-high high dropped 2026-11-20 for the rest of the session.
- signposts: A — original in issues/chart/verify-red-tests/forks/signposts.md
- route: lifecycle
- consultant: leaf-review exchange B and D collected 2026-11-21 (slots/leaf-review-{B,D}.md); every finding folded into the drafts and the fork corrections
- recorded only: destination seed check 2026-11-21T02:28:13Z: #682, #760, #782, #786, #794 match other charts
- recorded only: N4 and N9 not consumed (correction appended to the signposts original and re-copied)
- pick against recommendation: none
- friction: the rebuttal send to D said "You are slot t2vb" (text substitution in A's send); the brief named slot D and D returned correctly
- friction: framework main moved 93b2970cbb to a1021dd60b during charting; no owned path differs
- usage: chart seo-audit-lane - operator wait 47.5 min, operator turns 1; A=111256, B=25919, D=179658 output (outcome done, at review)
- handed off: sitemap-child-files/sitemap-child-member (#784), js-error-count/js-error-count (#785), pagespeed-preflight/pagespeed-doctor-setup (#788), healthy-inventory-rules/healthy-inventory-rules (#790), csp-report-only-wording/csp-report-only-wording (unsourced; #791 partial, left open), pagespeed-lab-samples/pagespeed-lab-samples (unsourced; #789 partial, left open) on 2026-11-21; `akrogon status` shows all six at plan.synthesis; presence [] for all seven drafts, preflight exit 0; review in slots/handoff-review.md; they wait for the operator's watcher, which the door cannot check
- wait: needs row N1 (paid re-record of the triage-rule-edges family: 2 cases, at most 2 capture invocations each, 4 in all), status pending — next: on approval, record the grant in slots/leaf-drafts/triage-rules-rerecord/triage-rule-edges-rerecord/readiness.yaml and write it to issues/open/triage-rules-rerecord/

Handed off 2026-11-21
- usage: chart seo-audit-lane - operator wait 48.4 min, operator turns 1; A=115814, B=25919, D=179658 output (outcome done, at Handed off)
- handed off: watcher w-framework t1xw notified 2026-11-21 to start `akrogon next` (hc send started: true)
