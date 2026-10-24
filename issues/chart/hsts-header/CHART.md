# Chart: hsts-header

## Destination

A framework-built static site serves `Strict-Transport-Security` from its generated `_headers`, so the framework's own technical SEO audit no longer rates every URL as an HSTS error.

Route: lifecycle (debate no)

## Forks taken

- [HSTS baseline value](forks/hsts-value.md): `max-age=31536000`, no includeSubDomains, no preload, as the fourth `BASELINE_HEADERS` pair (A's pick under autopilot)

## Open forks

None.

## Fog

None.

## Off route

- Media (audio/video) worker-first responses: no change. Cloudflare's asset worker applies `_headers` on the `env.ASSETS.fetch` path and `media-range.mjs` copies those headers (forks/hsts-value.md Findings), so the leaf changes no media behavior and a media test would prove no criterion.
- `/_emdash` admin/API responses, upload and Lens review workers: not crawlable public content; HSTS is host-wide once any public page sends it.
- `preload`, preload-list submission, zone-level HSTS, audit severity or export changes, other headers from the guide's Recommended snippet: not needed for the destination; preload is near-permanent and owner-only.
- Rebuilding and redeploying already-built consumer sites (including the reporter's): consumer work after a framework update; `verify-csp-freshness.ts` returns each to its build owner with `HEADERS_STALE`. Framework completion does not claim those sites repaired.

## Pending steps

None.

## Mode record

- mode 2026-10-21T12:14:15Z wA:pMT 0daf9dfb-cbe5-4f53-8cae-19ca54b6fc65: handover 2026-10-21T12:14:15Z /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/0daf9dfb-cbe5-4f53-8cae-19ca54b6fc65/scratchpad/door-reset-2026-10-21T12:14:15Z.log: handed denied-dispatch-scan, spider-triage-rows, hsts-header, seo-fix-call; consultants B wA:pMS (codex), C wA:pTE (pi)
- mode 2026-10-21T12:14:50Z wA:pMT 7558c1d7-ccf5-4890-8142-caad6f16ad82: continue autopilot (handover 2026-10-21T12:14:15Z)

## Autopilot

- switch-on: [INTAKE.md](INTAKE.md) Source: operator 2026-10-21 wA:pMT
- consultant: B wA:pMS (codex) and C wA:pTE (pi), restored by the operator; restart both on entry with peer-restart.ts
- consultant: fresh A (session 7558c1d7) restarted B and C at entry 2026-10-21T12:15Z, both `restarted`
- consultant: B and C returned the opening map and rebuttal (`done`, signal proven); B session 01a15e63-291f appended at its first exchange
- route: lifecycle (debate no); very small issue, no debate question
- consultant: B and C reviewed the leaf drafts (`done`, signal proven); B no disagreement, C's criterion-4 proof-home correction applied (A,C)
- handed off: issues/open/hsts-header/hsts-baseline (plan.synthesis, sources #329), `akrogon status` valid
- usage: [USAGE.md](USAGE.md)

Handed off 2026-10-21
