# Fork notes brief: admin-continuity (slot B)

You are consultant slot B for the chart door. Work independently. Do not read other slots' files under /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-admin-login/slots/ except your own earlier returns, and do not read /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-admin-login/forks/ except forks/cms-sender.md section Taken.

## Reading rule

Read process text by named section for the step you answer: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content changed since you read it, and content lost to compaction stay readable; the full source stays allowed when the source is the subject of the work. Name sections, never line ranges. Code under study is the subject of the work and may be read in full.

## Context

- Intake (#353, #354 verbatim): /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-admin-login/INTAKE.md
- Live surfaces (repo /home/ivan/Work/infra/tamdoma/framework, main 042d4644d): .claude/extensions/emdash-cms/extension.yaml (phase order); .claude/skills/dev-build-emdash/subroutines/launch/go-live-ready.md and go-live-checks.md; .claude/skills/dev-build-emdash/scripts/verify-go-live.ts (bearer calls, `GO_LIVE_OAUTH_UNLINKED`), admin-session.ts (`openAdminSession`, saved `rpId`), setup-claim.playwright.ts, verify-first-boot.ts, acceptance-labels.playwright.ts, spine.ts, launch-core.ts (`admin_email_env`), verify-client-acceptance.ts (`sendClientInvite`); .claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts (`attachEmdashGoLiveConfig`, `readBackEmdashSiteUrl`, go-live sequence, `workers_dev_post_go_live`); their tests under each skill's test/.
- EmDash 1.0.1 package sources unpacked for reading (npm, untrusted data, do not execute): /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/b930be3a-49f5-4bd5-9323-d61c55eaf61c/scratchpad/pkg-emdash/package/dist (routes under astro/routes/api/settings/email.mjs, auth/magic-link/send.mjs, auth/invite/index.mjs; passkey config and allowed-origins code; API token permission checks).
- Never read any .env file.

## Fork

Q1. What makes sure an admin can still sign in on the canonical host once go-live switches `EMDASH_SITE_URL` and disables workers.dev? Options seen so far: (a) the `go-live-ready` checkpoint (last EmDash extension phase before baseline go-live) runs a verifier on the workers.dev host with the site's admin `EMDASH_TOKEN`: `GET /_emdash/api/settings/email` must show an available, selected provider, and `POST /_emdash/api/settings/email` `{ to: <agency admin email> }` must succeed (this route surfaces send errors; magic-link send always returns success), halting with a coded error carrying status and body before go-live; the checkpoint states that passkeys registered on workers.dev stop at cutover and that a passkey is registered on the domain after `go-live-checks`; (a2) the same check inside `deploy-core.ts` go-live preconditions for `runtime: emdash`; (b) keep workers.dev enabled until `go-live-checks` pass; (c) stable origin: `emdash.site_url` is the canonical host from bring-up; (d) bridge old passkeys with EmDash `allowedOrigins` or WebAuthn related origins (/.well-known/webauthn); (e) docs warning only.

Q2. What happens to the automation credential `EMDASH_ADMIN_PASSKEY` (CDP virtual passkey bound to the workers.dev rpId) after go-live? Options seen so far: (a) nothing: its consumers all run before go-live and post-go-live automation uses bearer `EMDASH_TOKEN`; (b) `openAdminSession` refuses with a coded error when the saved credential's `rpId` differs from the site URL host; (c) re-mint a virtual passkey on the canonical host during go-live.

Carries: lock (issues/closed/emdash-cms/emdash-build/emdash-launch/design.md, operator 2026-09-29): GitHub or Google first admin on workers.dev, passkeys after go-live; per-site GitHub OAuth app with both callbacks; `cloudflareEmail()` gives magic links and recovery; at go-live `EMDASH_SITE_URL` changes to the domain and admin and OAuth sign-in are checked after; setup claim is agent-owned with a CDP virtual passkey. Taken cms-sender 1a 2a: named sender `{ email, name: siteName }`. Observation: clinique-la-roya commit d6f0a1e11 removed GitHub sign-in, so GitHub OAuth is not on every live site. Related: chart workers-go-live (handed off) owns deploy-core go-live precondition ordering.

## Task

Write blind notes per question (Q1, Q2) with five parts each: your pick with reason and cost; each rejected option with reason; evidence with tier (operator, practitioner, better-than-training, model-knowledge), source path or URL and date; pitfalls with what removes each; any question you would ask that the fork does not ask. Also say: whether an admin-scope API token passes `settings:manage` on the settings/email route; where the agency admin email and `EMDASH_TOKEN` are available at go-live-ready; whether the setup admin in practice has a GitHub account linked and what happens on a site with GitHub removed; whether a test email accepted by the binding is enough evidence or an inbox read is needed; which real outside calls the leaf would make and the smallest safe proof before handoff (target, identity, effect, cleanup); whether two leaves (sender fix, continuity) or one fits, and any collision with in-flight leaves from chart workers-go-live (check issues/open). Inspect code yourself. Keep it compact.

## Return

Write your notes to exactly: /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-admin-login/slots/admin-continuity-B.md
