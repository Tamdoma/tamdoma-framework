# Chart: domain-ready-resolver

## Destination

domain-ready and existing-zone adoption check delegation through public DNS over HTTPS (Cloudflare and Google) instead of the local OS resolver, so a local negative cache cannot halt a correctly delegated domain; "no resolver answered" halts under its own code `CF_ZONE_DELEGATION_UNVERIFIED`, and `CF_ZONE_DELEGATION_MISMATCH` means only an answered, different nameserver set (#871).

Route: lifecycle

## Forks taken

- [delegation-check](forks/delegation-check.md): public DoH per resolver, any exact match passes, two halt codes, `resolveNs` removed (A's pick)

## Open forks

- none

## Fog


## Off route

- `dev-cf-workers-deploy` `domain-readiness.ts` local resolver diagnostic: kept by the 2026-09-18 operator decision (closed #19); not touched.
- Cutting the halt-code list repeats across three docs (map-B R7): outside #871.

## Pending steps

None.

## Mode record
- mode 2026-11-24T13:14:00Z t1xr /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/fd0c9209-730c-4fe5-b4ed-95dd3d6fa531.jsonl: on full autopilot (signposts: operator, reply 1a); handed lost-stop-hook, satellite-batch-state, satellite-fit-checks, domain-ready-resolver, factory-update-fixture; consultants B t3dh claude claude-fable-5-2 high, C t3dj agy gemini-4-neon-high high; switch-on INTAKE.md "## Source: operator door message 2026-11-24 (signposts reply, switch-on)"
- mode 2026-11-24T14:57:31Z t1xr /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/20592320-c472-4266-8cf5-cea8d24cb027.jsonl: handover 2026-11-24T14:57:31Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-fit-checks/door-reset.log: handed satellite-fit-checks, domain-ready-resolver, factory-update-fixture; satellite-batch-state Handed off 2026-11-24 (issues/open/satellite-batch-state, leaves satellite-pages-derive-currency, assembly-brief-recorded, copy-review-record, verify-reviews-repairs); consultants B t3dq (fw-slot-b, claude/claude-fable-5-2/high), C t3dr (fw-slot-c, agy/gemini-4-neon-high/high), restart them on chart entry; signposts /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-batch-state/forks/signposts.md; instructions: "Ok, I'm back, do it." (operator, 2026-11-24, scope: chart seeds #864-#871 and #872 this session), "and restart the two consultants in this tab. The panes are still there." (operator, 2026-11-24, scope: consultant restarts this session), signposts reply "1a | 2a | 3a | 4a | 5a | 6a | 6a | 8a | N1 no | n2 skip" (operator, 2026-11-24, scope: every chart of this session, recorded in forks/signposts.md); carried: paid launches through akrogon run-check under standing 3b; leave the halt-record state.yaml error alone (operator, 2026-11-24)
- mode 2026-11-24T15:47:02Z t1xr /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/f908bfb7-4476-4473-948d-0c224c33bf51.jsonl: handover 2026-11-24T15:47:02Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/domain-ready-resolver/door-reset.log: handed domain-ready-resolver, factory-update-fixture; satellite-fit-checks Handed off 2026-11-24 (issues/open/contact-forms-take-a-message, link-states-stay-readable, photo-rule-judges-anatomy, homepage-art-fits-subject, one leaf each); consultants B t3dv (fw-slot-b, claude/claude-fable-5-2/high), C t3dw (fw-slot-c, agy/gemini-4-neon-high/high), restart them on chart entry; signposts /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-batch-state/forks/signposts.md; instructions: "Ok, I'm back, do it." (operator, 2026-11-24, scope: chart seeds #864-#871 and #872 this session), "and restart the two consultants in this tab. The panes are still there." (operator, 2026-11-24, scope: consultant restarts this session), signposts reply "1a | 2a | 3a | 4a | 5a | 6a | 6a | 8a | N1 no | n2 skip" (operator, 2026-11-24, scope: every chart of this session, recorded in forks/signposts.md); carried: paid launches through akrogon run-check under standing 3b; leave the halt-record state.yaml error alone (operator, 2026-11-24)
- mode 2026-11-24T15:48:02Z t1xr /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/bf259659-cdeb-4e09-a6f7-8cba08e5d27d.jsonl: continue autopilot (handover 2026-11-24T15:47:02Z)

## Autopilot

- breach: none observed
- switch-on: INTAKE.md "## Source: operator door message 2026-11-24 (signposts reply, switch-on)"
- consultant: B t3dh claude claude-fable-5-2 high, C t3dj agy gemini-4-neon-high high (door-created, restarted 2026-11-24T13:03Z in the door's tab at the operator's request)
- signposts: operator (seventh answer read as 7a, A's) — original in issues/chart/satellite-batch-state/forks/signposts.md
- route: lifecycle
- consultant: restarted for this chart 2026-11-24T15:49Z as B t3dy, C t3dz (map brief as first task)
- recorded only: forks/delegation-check.md standing dissent from C (shared resolver list export, static guard extension, empty `name_servers` guard); kept in the leaf's Held disagreements
- handoff: issues/open/domain-ready-resolver/delegation-reads-public-dns (one leaf, no blocked-by, no grants); A's go-ahead under autopilot after leaf reviews slots/leaf-review-{B,C}.md
- recorded only: seed #795 scanned at the destination check, no match
- usage: chart domain-ready-resolver - operator wait 18.2 min, operator turns 1; A=49434, B=59315, C=unmeasured output (outcome partial, USAGE.md)

Handed off 2026-11-24
