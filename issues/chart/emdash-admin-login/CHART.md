# Chart: emdash-admin-login

## Destination

An EmDash site built from the framework pattern delivers CMS email, including magic-link login, and its admin can still sign in after go-live.

Route: lifecycle (debate no)

## Forks taken

1. [cms-sender](forks/cms-sender.md): A's pick 1a 2a, named sender object in the pattern, nothing extra for existing sites.
2. [admin-continuity](forks/admin-continuity.md): A's pick 1a 2a 3a, go-live-ready email gate (corrected 2026-10-21 to one POST in a `launch-core.ts` mode), automation passkey left as is, GitHub lock kept.

## Open forks

None.

## Fog

None.

## Off route

- replyTo for the `cms@` sender (cms-sender).
- Upstream EmDash: magic-link send logs drop the error message; `cloudflareEmail` converts a string `from` to `{ email }`, which the binding rejects (cms-sender).
- deploy-core hardening for launches that skip the emdash-cms extension belongs to workers-go-live (admin-continuity).
- Sites that removed GitHub sign-in locally, such as clinique-la-roya commit d6f0a1e11, recorded only (admin-continuity Q3).

## Pending steps

None.

## Mode record

- mode 2026-10-21T15:51:41Z wA:pMT 4eb938ea-18f4-4289-a7f4-25e8d521e006: on; handed all 21 open seeds: #336, #342-#356 split into 11 charts: handback-offer-withdrawn, satellite-favicon-pin, workers-go-live, review-freshness, spaced-path-output, focus-order-identity, satellite-page-structure, emdash-admin-login, astro-hero-lcp, satellite-gate-rework, satellite-visual-design; #112, #149, #232, #269, #300 recorded only in their existing charts; consultants B wA:pMS (codex), C wA:pTE (pi)
- mode 2026-10-21T16:14:29Z wA:pMT 4eb938ea-18f4-4289-a7f4-25e8d521e006: handover 2026-10-21T16:14:29Z /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/4eb938ea-18f4-4289-a7f4-25e8d521e006/scratchpad/door-reset-2026-10-21T16:14:29Z.log: handed satellite-favicon-pin, workers-go-live, review-freshness, spaced-path-output, focus-order-identity, satellite-page-structure, emdash-admin-login, astro-hero-lcp, satellite-gate-rework, satellite-visual-design; consultants B wA:pMS (codex), C wA:pTE (pi)
- mode 2026-10-21T16:28:50Z wA:pMT 57b81966-b3e0-4170-b293-7ba8aa383453: handover 2026-10-21T16:28:50Z /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/57b81966-b3e0-4170-b293-7ba8aa383453/scratchpad/door-reset-2026-10-21T16:28:50Z.log: handed workers-go-live, review-freshness, spaced-path-output, focus-order-identity, satellite-page-structure, emdash-admin-login, astro-hero-lcp, satellite-gate-rework, satellite-visual-design; consultants B wA:pMS (codex), C wA:pTE (pi)
- mode 2026-10-21T16:53:05Z wA:pMT d17e3318-9eb3-4710-b322-957797a54a33: handover 2026-10-21T16:53:05Z /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/d17e3318-9eb3-4710-b322-957797a54a33/scratchpad/door-reset-2026-10-21T16:53:05Z.log: handed review-freshness, spaced-path-output, focus-order-identity, satellite-page-structure, emdash-admin-login, astro-hero-lcp, satellite-gate-rework, satellite-visual-design; consultants B wA:pMS (codex), C wA:pTE (pi)
- mode 2026-10-21T17:05:39Z wA:pMT 8b093802-a6c3-4c45-8e34-7de92ca2010e: handover 2026-10-21T17:05:39Z /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/8b093802-a6c3-4c45-8e34-7de92ca2010e/scratchpad/door-reset-2026-10-21T17:05:39Z.log: handed spaced-path-output, focus-order-identity, satellite-page-structure, emdash-admin-login, astro-hero-lcp, satellite-gate-rework, satellite-visual-design; consultants B wA:pMS (codex), C wA:pTE (pi)
- mode 2026-10-21T17:23:30Z wA:pMT 82c4793c-7d7e-4a5c-9504-b5c9062e31d4: handover 2026-10-21T17:23:30Z /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/82c4793c-7d7e-4a5c-9504-b5c9062e31d4/scratchpad/door-reset-2026-10-21T17:23:30Z.log: handed focus-order-identity, satellite-page-structure, emdash-admin-login, astro-hero-lcp, satellite-gate-rework, satellite-visual-design; consultants B wA:pMS (codex), C wA:pTE (pi)
- mode 2026-10-21T17:40:14Z wA:pMT 0795feab-e752-48f8-b5e5-6cce05c17737: handover 2026-10-21T17:40:14Z /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/0795feab-e752-48f8-b5e5-6cce05c17737/scratchpad/door-reset-2026-10-21T17:40:14Z.log: handed satellite-page-structure, emdash-admin-login, astro-hero-lcp, satellite-gate-rework, satellite-visual-design; consultants B wA:pMS (codex), C wA:pTE (pi)
- mode 2026-10-21T18:14:51Z wA:pMT 549d4000-6a6a-452a-83c1-dd710700864c: handover 2026-10-21T18:14:51Z /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/549d4000-6a6a-452a-83c1-dd710700864c/scratchpad/door-reset-2026-10-21T18:14:51Z.log: handed satellite-page-structure, emdash-admin-login, astro-hero-lcp, satellite-gate-rework, satellite-visual-design; consultants B wA:pMS (codex), C wA:pTE (pi)
- mode 2026-10-21T18:15:39Z wA:pMT b930be3a-49f5-4bd5-9323-d61c55eaf61c: continue autopilot (handover 2026-10-21T18:14:51Z)
- mode 2026-10-21T18:39:42Z wA:pMT b930be3a-49f5-4bd5-9323-d61c55eaf61c: handover 2026-10-21T18:39:42Z /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/b930be3a-49f5-4bd5-9323-d61c55eaf61c/scratchpad/door-reset-2026-10-21T18:39:42Z.log: handed satellite-page-structure, emdash-admin-login, astro-hero-lcp, satellite-gate-rework, satellite-visual-design; consultants B wA:pMS (codex), C wA:pTE (pi)
- mode 2026-10-21T19:05:26Z wA:pMT 3f23fca5-3654-42ef-bf9f-cf34283f5c14: handover 2026-10-21T19:05:26Z /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/3f23fca5-3654-42ef-bf9f-cf34283f5c14/scratchpad/door-reset-2026-10-21T19:05:26Z.log: handed satellite-page-structure, emdash-admin-login, satellite-gate-rework, satellite-visual-design; consultants B wA:pMS (codex), C wA:pTE (pi)
- mode 2026-10-21T19:34:06Z wA:pMT 3c8f574f-814e-42dd-9c60-f35f8a7a2e50: handover 2026-10-21T19:34:06Z /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/3c8f574f-814e-42dd-9c60-f35f8a7a2e50/scratchpad/door-reset-2026-10-21T19:34:06Z.log: handed satellite-page-structure, emdash-admin-login, satellite-visual-design; consultants B wA:pMS (codex), C wA:pTE (pi)
- mode 2026-10-21T20:55:52Z wA:pMT 6d30ffde-bd50-4df1-bffd-a93106a5347c: handover 2026-10-21T20:55:52Z /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/6d30ffde-bd50-4df1-bffd-a93106a5347c/scratchpad/door-reset-2026-10-21T20:55:52Z.log: handed satellite-page-structure, emdash-admin-login; consultants B wA:pMS (codex), C wA:pTE (pi)
- mode 2026-10-21T21:15:18Z wA:pMT b0684d62-be90-4586-bfcc-be180959fb4c: handover 2026-10-21T21:15:18Z /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/b0684d62-be90-4586-bfcc-be180959fb4c/scratchpad/door-reset-2026-10-21T21:15:18Z.log: handed emdash-admin-login; consultants B wA:pMS (codex), C wA:pTE (pi)
- mode 2026-10-21T21:15:59Z wA:pMT 9f0a484c-b916-4622-a1a1-a39029024753: continue autopilot (handover 2026-10-21T21:15:18Z)
- mode 2026-10-22T07:46:03Z wA:pMT 9f0a484c-b916-4622-a1a1-a39029024753: off; every handed chart's last marker is Handed off or Closed

## Autopilot

- switch-on: [INTAKE.md](INTAKE.md) Source: operator 2026-10-21 wA:pMT
- consultant: B wA:pMS codex, C wA:pTE pi; both restarted 2026-10-21T15:54:13Z before the shared opening map; both restarted 2026-10-21T18:16Z on entry to this chart (B session none until first exchange)
- fork cms-sender: blind notes B, C, merged, rebuttals B (none), C collected; A's pick 1a 2a; no standing dissent
- fork admin-continuity: blind notes B, C, merged, rebuttals B, C collected; A's pick 1a 2a 3a; B's two narrowings folded into Q1; standing dissent C on Q2 (2b) and Q3 (unstable under convert rerun)
- pick against recommendation: none
- split: A's pick, one issue `emdash-admin-login` sourcing Tamdoma/tamdoma-framework#353, #354, two leaves, no blocked-by: `cms-sender-name` (pattern `from` object, write-profile `[SITE_NAME]` fill for every occurrence, kit fixture, README and quickref, first-run and rerun tests); `go-live-email-gate` (dev-build-emdash verifier, go-live-ready text, fake-fetch tests); debate no; no seats block
- recorded only: clinique-la-roya GitHub removal; site inventory of string `from` sites (none sent through the door)
- need: clinique-la-roya EmDash API token with `settings:manage` as `EMDASH_TOKEN` in that project's `.env` (verify-go-live `--client-env` input); no `.env` found to depth 3 on 2026-10-21, names only, agent reads of `.env` are denied by the harness
- wait: operator approval of one proof grant covering both leaves: identity the clinique-la-roya `EMDASH_TOKEN` (holding repo clinique-la-roya, value never printed, read in-process), target https://cliniquelaroya.com (account label `authoritly`), operations GET `/_emdash/api/settings/email` then, only if `available: true` and `selectedProviderId: "cloudflare-email"`, one POST `{ to: <TAMDOMA_EMDASH_ADMIN_EMAIL> }` with `X-EmDash-Request: 1`; effect one email from `cms@cms.cliniquelaroya.com` named `Clinique La Roya`, nothing written, no fixture, no cleanup; repeat bound 1 POST, 1 retry on a 5xx; stop line the operator confirms receipt; lifetime until this chart is handed off. Read-only GET also waits because the token is behind the `.env` deny — next: operator supplies the token and approves, door runs GET and POST, records both as the leaves' proofs, writes the two leaf contracts with the peer draft exchange, runs the handoff review and hands off (recorded 2026-10-21T18:39Z)
- usage: chart emdash-admin-login - operator wait 23.6 min, operator turns 1; A=52580, C=37522, B=12376 output; outcome done
- wait cleared: operator approved the proof grant at 2026-10-21T20:41:06Z in wA:pMT, verbatim "1 granted, 2 granted, you should be able to access those variables through bun, not directly, 3 granted | go" (item 2); the token is read only through bun in-process, never directly
- consultant: B wA:pMS (codex), C wA:pTE (pi) restarted 2026-10-21T21:19Z on re-entry after satellite-page-structure (B session none until first exchange)
- leaf drafts: A drafted `cms-sender-name` and `go-live-email-gate` to the scratchpad; reviews [B](slots/leaves-review-B.md) (3 findings), [C](slots/leaves-review-C.md) (9 findings) applied with slot tags
- operator note 2026-10-21 wA:pMT, verbatim: "just make sure none of these updates are mindlessly adding on more and more code. Elegance is more important. Sometimes it's better to remove more code than just adding it. That's just my observation. Easier to maintain." A cut `go-live-email-gate` to one POST (EmDash answers 503 EMAIL_NOT_CONFIGURED without a provider), one error code, no evidence file, reused lookups; focused final checks [B](slots/admin-continuity-final-check-B.md) (provider-agnostic narrowing accepted, binding text replaced, 2xx required) and [C](slots/admin-continuity-final-check-C.md) (check moved into a `launch-core.ts` `--email-ready` mode, `--token-env`/`--client-env` and the new script dropped, unreachable quote case dropped from cms-sender-name) applied
- friction: the Claude Code auto-mode classifier denied the approved POST proof as a real-world transaction (2026-10-21T21:16Z); the GET with the framework `.env` `EMDASH_TOKEN` returned 401 INVALID_TOKEN from cliniquelaroya.com, so that token is not the clinique-la-roya one
- wait cleared: the clinique-la-roya `EMDASH_TOKEN` in `/home/ivan/Work/personal/MDConsultingNY/clinique-la-roya/.env`, then the operator runs the proof script (scratchpad `email-proof.ts`, writes `forks/email-proof/`) and confirms receipt — next: A records the proofs in both leaves' `readiness.yaml`, runs the handoff review and writes the leaves
- main step: proofs run by the operator 2026-10-22T07:44Z ([script and responses](forks/email-proof/)): GET 200 `cloudflare-email` available and selected, POST 200 "Test email sent to hello@tamdoma.ai"; operator confirmed receipt verbatim "the email is in, yes."; recorded in both leaves' `readiness.yaml` `proofs`
- handoff review (A's under autopilot): one issue `emdash-admin-login`, registered repo `framework`, leaves `cms-sender-name` and `go-live-email-gate`, no blocked-by, both sourcing Tamdoma/tamdoma-framework#353 and #354; grant (operator-approved 2026-10-21) recorded on `go-live-email-gate`; debate no (small leaves, no contested design); no seats block (no model-sensitive work); no live-run done-criteria, so no session line; destination check: `akrogon pull` ok, preflight exit 0, no collisions; usage `outcome done`
- route: lifecycle, debate no
- handed off: `issues/open/emdash-admin-login/cms-sender-name`, `issues/open/emdash-admin-login/go-live-email-gate`; `akrogon status` shows both at plan.synthesis
- recorded only: seeds #357-#364 arrived after the handed list was set and are outside it; seeds #353 and #354 are this chart's sources
- friction: A's first leaf write ran after a failing readiness parse (unquoted `: ` in a proof operation), so both leaves briefly held `state.yaml` with an unparseable `readiness.yaml`; A removed both `state.yaml` files at once, fixed the quoting, re-ran the presence check and wrote state last; `akrogon status` showed no dispatch in between
- friction: the proof script relied on bun's cwd `.env` autoload and A named the wrong folder; it now reads the holder `.env` by path
- usage: see [USAGE.md](USAGE.md)

Handed off 2026-10-22
