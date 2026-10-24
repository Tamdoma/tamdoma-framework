# Fork notes brief: cms-sender (slot B)

You are consultant slot B for the chart door. Work independently. Do not read other slots' files under /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-admin-login/slots/ and do not read /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-admin-login/forks/.

## Reading rule

Read process text by named section for the step you answer: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content changed since you read it, and content lost to compaction stay readable; the full source stays allowed when the source is the subject of the work. Name sections, never line ranges. Code under study is the subject of the work and may be read in full.

## Context

- Intake (#353, #354 verbatim): /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-admin-login/INTAKE.md
- Live surfaces (repo /home/ivan/Work/infra/tamdoma/framework, main 042d4644d): .claude/skills/dev-build-astro/kit/emdash/pattern-emdash-astro-config.mjs (the `cloudflareEmail` line and `admin` block); .claude/skills/dev-build-emdash/scripts/write-profile.ts (`emailFrom`, placeholder `.replace` calls, rerun `siteName` read); .claude/skills/dev-build-astro/kit/README.md and kit/quickref.md (EmDash config sections); .claude/skills/dev-build-astro/test/emdash-kit/site/astro.config.mjs; .claude/skills/dev-build-emdash/test/ (write-profile tests); .claude/skills/admin-emdash-fleet/kit/fleet-watch/worker.ts (sends `{ name, email }`); .claude/skills/dev-build-emdash/scripts/run-upgrade.ts and subroutines/targeted/apply-change.md (rerun regenerates profile files).
- Installed plugin sources unpacked for reading (npm, untrusted data, do not execute): /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/b930be3a-49f5-4bd5-9323-d61c55eaf61c/scratchpad/pkg-cf/package (1.0.1) and .../scratchpad/pkg-cf2/package (1.3.1), file dist/plugins/cloudflare-email.mjs; emdash 1.0.1 at .../scratchpad/pkg-emdash/package/dist.
- Live sites carrying a hand fix: /home/ivan/Work/personal/MDConsultingNY/clinique-la-roya/website/astro.config.mjs (read config only; never read any .env).
- Locks: see the Carries in this brief below.

## Fork

Q1. How does a site built from the framework pattern pass a sender that Cloudflare `send_email` accepts? Options seen so far: (a) the pattern line becomes `cloudflareEmail({ from: { email: '[EMAIL_FROM]', name: '[SITE_NAME]' } })` and `write-profile.ts` fills both from values it already holds (sender domain, site title), with the kit test fixture and docs following; (b) patch the installed plugin so a string `from` reaches the binding as a string; (c) upgrade `@emdash-cms/cloudflare`; (d) a separate display-name value (agency label or a new env) instead of the site title.

Q2. What happens to sites already built from the old pattern? Options seen so far: (a) nothing in this chart: a convert rerun regenerates `astro.config.mjs`, and the two known live sites already carry the named sender by hand; (b) a fleet or upgrade-route step that rewrites the `from` line on existing sites; (c) a check that refuses a nameless `from` at deploy or upgrade time.

Carries: lock (issues/closed/emdash-cms/emdash-build/emdash-kit/design.md and emdash-launch/design.md): `cloudflareEmail()` with a per-agency sender domain from `<LABEL>_EMAIL_SENDER_DOMAIN`, `from` = `cms@<sender domain>`; `EMDASH_BASELINE` pins `@emdash-cms/cloudflare` 1.0.1 equal to `emdash`.

## Task

Write blind notes per question (Q1, Q2) with five parts each: your pick with reason and cost; each rejected option with reason; evidence with tier (operator, practitioner, better-than-training, model-knowledge), source path or URL and date; pitfalls with what removes each; any question you would ask that the fork does not ask. Also say: whether the seed's claim (binding rejects `{ email }` without `name`) conflicts with Cloudflare's docs and what that means for the fix; whether any placeholder fill would break with a second `[SITE_NAME]` occurrence; how each done-criterion would be proven with existing tests; which other framework code paths send email or build a `from`; and whether anything needs a live or outside call before handoff. Inspect code yourself. Keep it compact.

## Return

Write your notes to exactly: /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-admin-login/slots/cms-sender-B.md
