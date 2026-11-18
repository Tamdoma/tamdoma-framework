# Chart: site-output-signal

## Destination

framework (registered repo). Four standalone issues, no dependency between them, and one parked leaf:

1. `hero-photo-width` (Tamdoma/tamdoma-framework#632): a new frozen satellite renderer never scales an `<img>` photo past its intrinsic size at 1x, keeps the narrow-screen clamp, and `sizes` states that bound.
2. `consent-ad-signals` (#648): a privacy-record `advertising` fact, derived into analytics-config `privacy.consent.ad_signals`, lets the simple banner's accept grant all four signals with a scoped stored choice; one owner for the consent block.
3. `headers-cache-region` (#681): the `_headers` writer owns a marked region holding `/_assets/*` one-year immutable caching and keeps foreign lines; freshness compares the region.
4. `pagespeed-lcp-diagnosis` (#679): `pagespeed collect` keeps the LCP element and subparts per measured slot, or `null` beside the Lighthouse version.
5. `schema-host-placeholder` (#682): parked 2026-11-18 on late need N8. New schema flags need a matching triage row, and that row needs a paid recorded triage run. Record and resume: [schema-host-placeholder](forks/schema-host-placeholder.md). Tamdoma/tamdoma-framework#682 stays open.

Route: lifecycle

## Forks taken

- [signposts](forks/signposts.md): session signposts, answered by A under full autopilot
- [hero-photo-width](forks/hero-photo-width.md): Q1, A's pick 1a, renderer bound, no larger source
- [consent-ad-signals](forks/consent-ad-signals.md): Q2, A's pick 2a, record-owned boolean, scoped stored choice
- [headers-cache-region](forks/headers-cache-region.md): Q3, A's pick 3a, marked region plus `/_assets/*` rule
- [pagespeed-lcp-diagnosis](forks/pagespeed-lcp-diagnosis.md): Q4, A's pick 4a, collector only
- [schema-host-placeholder](forks/schema-host-placeholder.md): Q5, A's pick 5a, parked on N8 (late)

## Open forks

## Fog

## Off route

- Carrying the LCP element and largest subpart onto the ingest LCP finding and the remediation plan (#679): edits `spider-findings-ingest.md`/triage, which needs a paid `claude -p` capture (`test/ingest-recording.test.ts:5-10`); no grant (N2). Lands as a later leaf once a grant exists.
- Legal page text does not read the record's `advertising` fact, so policy text can still disagree with the banner (D).
- Section-background photos still scale with `background-size: cover` (D,E).
- Satellite `dist` ships no `_headers`, so satellites get no cache or security headers (C,D,E): separate seed.
- Site-wide PSI opportunity severity above `info` (D, X1); `collect.ts` opportunity guard when LCP savings are 0 (C).
- `dev-build-astro/subroutines/phases/setup.md:86` says Pages while deploys use Workers static assets (D; path D leaf review).
- Build-side `verify-schema-conformance.js:363-367` passes undeclared `[Token]` values (C).
- Ad-tag hosts in `csp_contributions` when ad signals are on (C,D,E); CLS culprit retention (C,E).

## Pending steps

none

## Mode record

- mode 2026-11-17T22:17:16Z t1xr /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/76fb24f0-60a7-4d6b-aa53-3b3e4f3ab81d.jsonl: on full autopilot (signposts answered by A); handed state-field-bugs built-output-gates installed-site-recovery test-proof-integrity single-source-contracts site-output-signal; consultants B pi openai/gpt-6.2-astra high, C agy gemini-4-carbon-high high, D claude claude-fable-5-2 medium, E pi meta/muse-wonder-full-1.0-contributor high
- mode 2026-11-18T07:46:25Z t1xr /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/90a34b50-e34e-481a-9c16-c97ed8b6709e.jsonl: handover 2026-11-18T07:46:25Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/installed-site-recovery/door-reset.log: handed installed-site-recovery test-proof-integrity single-source-contracts site-output-signal; consultants B t24p fw-slot-b pi openai/gpt-6.2-astra high, C t24q fw-slot-c agy gemini-4-carbon-high high, D t24r fw-slot-d claude claude-fable-5-2 medium, E t24s fw-slot-e pi meta/muse-wonder-full-1.0-contributor high; signposts issues/chart/state-field-bugs/forks/signposts.md; instructions message 2, operator door session 2026-11-17 t1xr, scope every chart of this session: "When you're done with each chart, nudge the w-framework tab agent so it can start akrogon next."; message 3, same session, scope until morning (read as 2026-11-18 09:00 CET), signposts N1: "Standing grant until morning: when a leaf's review asks for more paid recordings, raise its bound up to double the current one, once per leaf."; message 4, same session, scope every map of this session: "Make the consultants and yourself check if there are systemic issues and if something needs to be simplified Or cut down so that the system could work better. Think about it as a system stinker. Look at all the reinforcing and balancing loops and all of the stock and flow analysis to find the actual problems so the essence gets fixed and these don't pose future problems."
- mode 2026-11-18T09:09:57Z t1xr /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/e73e959e-6c07-43fc-acbe-a67d0e40a416.jsonl: handover 2026-11-18T09:09:57Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/test-proof-integrity/door-reset.log: handed test-proof-integrity single-source-contracts site-output-signal; consultants B t252 fw-slot-b pi openai/gpt-6.2-astra high, C t253 fw-slot-c agy gemini-4-carbon-high high, D t254 fw-slot-d claude claude-fable-5-2 medium, E t255 fw-slot-e pi meta/muse-wonder-full-1.0-contributor high; signposts issues/chart/state-field-bugs/forks/signposts.md; instructions message 2, operator door session 2026-11-17 t1xr, scope every chart of this session: "When you're done with each chart, nudge the w-framework tab agent so it can start akrogon next."; message 3, same session, scope until morning (read as 2026-11-18 09:00 CET, expired at 2026-11-18T08:00:00Z), signposts N1: "Standing grant until morning: when a leaf's review asks for more paid recordings, raise its bound up to double the current one, once per leaf."; message 4, same session, scope every map of this session: "Make the consultants and yourself check if there are systemic issues and if something needs to be simplified Or cut down so that the system could work better. Think about it as a system stinker. Look at all the reinforcing and balancing loops and all of the stock and flow analysis to find the actual problems so the essence gets fixed and these don't pose future problems."
- mode 2026-11-18T10:23:18Z t1xr /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/03adfb44-7c32-4633-b066-f11506920e3b.jsonl: handover 2026-11-18T10:23:18Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/single-source-contracts/door-reset.log: handed single-source-contracts site-output-signal; consultants B t25y fw-slot-b pi openai/gpt-6.2-astra high, C t25z fw-slot-c agy gemini-4-carbon-high high, D t260 fw-slot-d claude claude-fable-5-2 medium, E t261 fw-slot-e pi meta/muse-wonder-full-1.0-contributor high; signposts issues/chart/state-field-bugs/forks/signposts.md; instructions message 2, operator door session 2026-11-17 t1xr, scope every chart of this session: "When you're done with each chart, nudge the w-framework tab agent so it can start akrogon next."; message 3, same session, scope until morning (read as 2026-11-18 09:00 CET, expired at 2026-11-18T08:00:00Z), signposts N1: "Standing grant until morning: when a leaf's review asks for more paid recordings, raise its bound up to double the current one, once per leaf."; message 4, same session, scope every map of this session: "Make the consultants and yourself check if there are systemic issues and if something needs to be simplified Or cut down so that the system could work better. Think about it as a system stinker. Look at all the reinforcing and balancing loops and all of the stock and flow analysis to find the actual problems so the essence gets fixed and these don't pose future problems."
- mode 2026-11-18T11:30:39Z t1xr /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/a54ac907-659b-4f74-84bc-d354fca059ab.jsonl: handover 2026-11-18T11:30:39Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/site-output-signal/door-reset.log: handed site-output-signal; consultants B t26z fw-slot-b pi openai/gpt-6.2-astra high, C t270 fw-slot-c agy gemini-4-carbon-high high, D t271 fw-slot-d claude claude-fable-5-2 medium, E t272 fw-slot-e pi meta/muse-wonder-full-1.0-contributor high; signposts issues/chart/state-field-bugs/forks/signposts.md; instructions message 2, operator door session 2026-11-17 t1xr, scope every chart of this session: "When you're done with each chart, nudge the w-framework tab agent so it can start akrogon next."; message 3, same session, scope until morning (read as 2026-11-18 09:00 CET, expired at 2026-11-18T08:00:00Z), signposts N1: "Standing grant until morning: when a leaf's review asks for more paid recordings, raise its bound up to double the current one, once per leaf."; message 4, same session, scope every map of this session: "Make the consultants and yourself check if there are systemic issues and if something needs to be simplified Or cut down so that the system could work better. Think about it as a system stinker. Look at all the reinforcing and balancing loops and all of the stock and flow analysis to find the actual problems so the essence gets fixed and these don't pose future problems."
- mode 2026-11-18T11:31:44Z t1xr /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/0acc0699-0d3c-4d10-8ed9-ad6b833576fc.jsonl: continue autopilot (handover 2026-11-18T11:30:39Z)
- mode 2026-11-18T12:44:00Z t1xr /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/0acc0699-0d3c-4d10-8ed9-ad6b833576fc.jsonl: autopilot ended, every handed chart's last marker is Handed off

## Autopilot

- switch-on: INTAKE.md, Source: operator door session 2026-11-17, message 1 (full autopilot including signposts), messages 2 to 4 carried as session instructions
- consultant: B t23k fw-slot-b pi openai/gpt-6.2-astra high; C t23m fw-slot-c agy gemini-4-carbon-high high; D t23n fw-slot-d claude claude-fable-5-2 medium; E t23p fw-slot-e pi meta/muse-wonder-full-1.0-contributor high
- signposts: A — original in issues/chart/state-field-bugs/forks/signposts.md
- recorded only: Tamdoma/tamdoma-framework#650 skipped, already in issues/chart/framework-model-judgment intake (handed off 2026-11-17), still open on GitHub; close offer recorded only
- consultant: restarted 2026-11-18 on chart entry with the same recipes as B t27r fw-slot-b, C t27s fw-slot-c, D t27t fw-slot-d, E t27v fw-slot-e
- destination check 2026-11-18: `akrogon pull` gave framework 34 open issues; new seeds #684-#691 match no scope of this chart and were not imported
- handoff review (A): tree issues/open/{hero-photo-width/hero-photo-width, consent-ad-signals/consent-ad-signals, headers-cache-region/headers-cache-region, pagespeed-lcp-diagnosis/pagespeed-lcp-diagnosis}; repo framework; grants none (no live or paid operations); seats default, no slots block; no live-run criteria; key parts are the baselines and observations in each readiness `proofs`; #682 schema-host-placeholder parked on N8, not handed
- friction: three final-shape rounds before the leaf review; round 1 found that #682's flags hit triage's `unclassified-finding` rule, so the leaf needs a paid triage capture (late N8); round 3's last Q2/Q3 check rode with the leaf review
- route: lifecycle
- handed off: hero-photo-width, consent-ad-signals, headers-cache-region, pagespeed-lcp-diagnosis (2026-11-18)
- wait: none for the handed leaves; #682 schema-host-placeholder on N8 (late, notice /home/ivan/.config/herdr-app-sessions/infra/akrogon-notices/framework.notice.c74a4aa0-21e3-419c-8350-b087ea053190.json) — next: operator grant, then a fresh map on that leaf

Handed off 2026-11-18
