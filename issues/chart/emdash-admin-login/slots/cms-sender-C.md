# Fork notes: cms-sender (slot C)

Inspected 2026-10-21, framework main 042d4644d. Code read in full where cited.

## Q1. Sender shape for sites built from the pattern

### Pick

O-a: pattern line becomes `cloudflareEmail({ from: { email: '[EMAIL_FROM]', name: '[SITE_NAME]' } })`, filled by `write-profile.ts` from `emailFrom` and `siteTitle` it already holds. Fixture `test/emdash-kit/site/astro.config.mjs` and the two doc fill-lines follow.

Reason: the plugin passes an object `from` to the binding unchanged, and the seed probe proved `{ name, email }` delivers on this account, sender domain, and compatibility date. The named object also satisfies the lock: address stays `cms@<sender domain>`, only a display name is added. Recipients see the site name, which is what a client admin expects on a login email.

Cost: one pattern line, one `.replace` to `.replaceAll` change in `write-profile.ts` (see P1), fixture config line, two doc lines, one or two test assertions. No version, registry, or env change.

### Rejected

- O-b patch the installed plugin: the plugin is npm output, not framework source. A patch dies on `bun install` unless every site gains a patch mechanism the baseline flow does not carry. It also bets on a raw string `from` at the binding, which the probe never tested. The probe tested `{ email }` (fails) and `{ name, email }` (delivers) only.
- O-c upgrade `@emdash-cms/cloudflare`: verified no fix. `dist/plugins/cloudflare-email.mjs` in 1.0.1 and 1.3.1 differs only in a doc comment. The line `typeof config.from === "string" ? { email: config.from } : config.from` is identical, so a string sender still reaches the binding nameless. The upgrade would also break the `EMDASH_BASELINE` pin that holds `@emdash-cms/cloudflare` equal to `emdash` at 1.0.1 and force a full baseline reproof for zero benefit.
- O-d separate display-name value: adds a registry field or env per agency, new `ENV_MISSING` failures, and a new value to keep right, to produce a name the run already has. The agency `footerLabel` is the wrong brand for a client's login inbox. No current site needs a sender name different from its site name.

### Evidence

- E1 practitioner: INTAKE.md, Tamdoma/tamdoma-framework#353, 2026-10-21. Probe Worker on the same account and sender: `{ email }` throws `TypeError: Incorrect type for the 'name' field on 'EmailAddress'` in html and text modes, `{ name, email }` delivers in both. Fleet-watch on the same sender domain already delivered, which isolates the sender shape.
- E2 better-than-training: `/tmp/.../scratchpad/pkg-cf/package/dist/plugins/cloudflare-email.mjs` (1.0.1) read 2026-10-21. `createCloudflareEmailDeliver` converts a string `from` to `{ email }` and passes an object through untouched. The matching `cloudflare-email.d.mts` types `from` as `string | { email: string, name?: string }`, so the object form is a supported input, not a workaround against the types.
- E3 better-than-training: `diff` of pkg-cf (1.0.1) vs pkg-cf2 (1.3.1) `cloudflare-email.mjs`, run 2026-10-21. Only the `cloudflareEmail()` doc comment changed. This kills O-c on evidence, not preference.
- E4 better-than-training: Cloudflare Workers API docs, https://developers.cloudflare.com/email-service/api/send-emails/workers-api/ read 2026-10-21. The Interface section declares `interface EmailAddress { email: string; name?: string }` and `from: string | EmailAddress`. See "Docs conflict" below.
- E5 practitioner: `/home/ivan/Work/personal/MDConsultingNY/clinique-la-roya/website/astro.config.mjs` read 2026-10-21. Hand fix is `from: { email: 'cms@cms.cliniquelaroya.com', name: 'Clinique La Roya' }`, and the name equals the admin `siteName` in the same file. O-a reproduces this exact proven shape from values `write-profile.ts` already derives.
- E6 better-than-training: `.claude/skills/dev-build-emdash/scripts/write-profile.ts` read in full 2026-10-21. `emailFrom = "cms@" + account.senderDomain`; `siteTitle` comes from `extractSiteTitle` on first run and from the `siteName` literal in the existing config on rerun; both are in scope at the astro config `.replace` chain. `.claude/skills/dev-build-astro/kit/astro-baseline.mjs` pins `emdash` and `emdashCloudflare` both to 1.0.1.

### Pitfalls

- P1 second `[SITE_NAME]` does not fill. The astro config chain uses `.replace("[SITE_NAME]", ...)` with a string pattern, and JavaScript replaces only the first occurrence (model-knowledge). In the pattern, the `cloudflareEmail` line sits above `admin.siteName`, so a pattern-only change fills the email name and leaves `siteName: '[SITE_NAME]'` literal. Removed by: `.replaceAll("[SITE_NAME]", ...)` in `write-profile.ts`. Use a function replacer `() => escapeJsString(siteTitle)` so a `$` sequence in a site title cannot act as a replacement pattern.
- P2 rerun site-name read could grab the wrong line. The rerun branch reads `/siteName\s*:\s*'...'/` from the existing config. The email line uses key `name`, not `siteName`, so the regex still matches only the admin block. Removed by: keep the key as `name` in the pattern, and extend the existing rerun test to assert the written `from` object.
- P3 unescaped or odd site titles. `escapeJsString` (`scripts/lib/offer-routes.ts`) escapes backslash and single quote, which covers the single-quoted literal in both slots. An accented or non-ASCII site name as email display name is unproven live; the proven live name is plain ASCII. Removed by: nothing in code; the first site with a non-ASCII name needs its normal send watched once. Not a blocker for the pattern change.
- P4 hand-copy path. `kit/README.md` section "emdash/pattern-emdash-astro-config.mjs" and `kit/quickref.md` tell a human to copy the pattern and fill slots. A human filling only the admin slot leaves the email name as `[SITE_NAME]` literal, a valid string that sends with a junk display name. Removed by: both doc lines state `[SITE_NAME]` fills the email sender name and the admin site name.

### Question the fork does not ask

Q1-X: should the generated config also set `replyTo`? The plugin supports it and the sender `cms@<sender domain>` looks unmonitored, so an admin replying to a login email goes nowhere. The lock carries no reply inbox value, so this needs an operator decision and a value source. Out of scope for this fix, but worth one explicit no.

## Q2. Sites already built from the old pattern

### Pick

O-a: nothing extra in this chart, with one correction to the option as stated. The route that regenerates `astro.config.mjs` is a convert rerun through `write-profile.ts`, not the upgrade route. `run-upgrade.ts` contains no reference to `astro.config` or `write-profile` (grep, 2026-10-21).

Reason: the known live population is two sites and both already carry the named sender by hand, so there is no known broken site left to rewrite. Once Q1 O-a lands, every future convert rerun writes the named form, and no site can be generated broken again.

Cost: zero new code. Residual risk is P5 below.

### Rejected

- O-b fleet or upgrade step that rewrites existing sites: no framework code path edits a site's `astro.config.mjs` outside `write-profile.ts`. Fleet code works on deployed Workers, backups, and health, not site source repos. Building a cross-repo rewrite plus redeploy for two already-fixed sites buys nothing.
- O-c refuse a nameless `from` at deploy or upgrade: `deploy-core.ts` proves the `send_email` binding `EMAIL` exists in deployed Worker settings and never parses the site astro config. Adding config-shape parsing at deploy is a new surface, and after Q1 O-a every generated config is named, so the check would only catch hand-edited configs. That is a possible later seed if a hand-edited site shows up, not part of this fix.

### Evidence

- E7 better-than-training: `.claude/skills/dev-build-emdash/subroutines/targeted/apply-change.md`, Domain Notes, read 2026-10-21. A convert rerun is supported and "rerun regenerates the EmDash profile files; only `src/data` edits survive." `astro.config.mjs` is a generated profile file, so a hand fix inside it does not survive a rerun.
- E8 practitioner: INTAKE.md #354, 2026-10-21. On see-beyond the operator recovered by fixing #353 locally, so that site carries the named sender. E5 shows the second live site does too.
- E9 better-than-training: `write-profile.ts` rerun branch reads `siteName` from the hand-fixed config and regenerates from the pattern. With Q1 O-a in the pattern, the rerun output reproduces the hand fix shape exactly.

### Pitfalls

- P5 unknown third site. A site built from the old pattern, never hand-fixed, and never rerun through convert stays broken with no signal, because the failure only appears when CMS email sends. Removed by: nothing in this chart. The only full removal is an inventory grep for `cloudflareEmail({ from: '` across site repos, which lives outside the framework repo and needs the operator's site list.
- P6 ordering. Until Q1 O-a lands, the next convert rerun on either hand-fixed live site regenerates the string `from` over the hand fix and re-breaks login email silently (E7 plus E6). Removed by: Q1 O-a lands before any rerun on those sites. This is the strongest reason the pattern fix is not optional even though both live sites work today.
- P7 display-name drift on rerun. If a hand fix used a sender name different from admin `siteName`, a rerun silently replaces it with `siteName`. Sending still works. Removed by: nothing; accept, since O-a defines the site name as the sender name.

### Question the fork does not ask

Q2-X: how many sites have been built from this pattern in total? The fork says two known live sites. If the real count is two, O-a is complete. If a staging or client-preview build exists, P5 is a live defect, not a residual risk. One operator answer settles it.

## Cross-cutting answers

### Docs conflict

Yes, the seed claim conflicts with Cloudflare's docs (E4). The docs declare `name` optional and accept a bare string `from`. The deployed binding at `compatibility_date 2026-05-21` rejects an `EmailAddress` object without `name` (E1). Runtime behavior wins over docs. What this means for the fix: pass `name` explicitly, which is valid under both the docs and the runtime, and do not rely on the documented string form reaching the binding, because the plugin converts strings to the rejected object shape anyway (E2).

### Other framework email senders

One other sender exists and it is already correct. `.claude/skills/admin-emdash-fleet/kit/fleet-watch/worker.ts` `buildSend` sends `from: { name: env.FROM_NAME, email: env.FROM_EMAIL }`, with the vars set by `scripts/run-watch-install.ts` to `<accountLabel> alerts` and `alerts@<senderDomain>`. `run-alert-test.ts` only queues an alert record for that Worker. Deploy and restore-drill code declares or checks `send_email` bindings and sends nothing. Grep over `.claude/skills` for `send_email`, `.send(`, and email `from:` builders, 2026-10-21, found no other send path.

### Done-criteria proof with existing tests

- Generated config shape: `.claude/skills/dev-build-emdash/test/write-profile.test.ts` already asserts `from: 'cms@' + SENDER_VALUE` in the first-run test. Change that one assertion to the object form with name `'Fixture Site'` and the existing test proves the generated sender, including the P1 double fill, since the same test asserts `siteName: 'Fixture Site'`.
- Rerun shape: the existing rerun test in the same file asserts `siteName: 'Fixture Site'` after a second run. Add the `from` object assertion there to prove P2 and E9.
- Fixture and pins: `test/emdash-kit/site/astro.config.mjs` updates to the named form. `fixture.test.ts` proves package and lock pins only, not config content, so no existing test proves the fixture config shape. The emdash-kit suite still passing proves the updated fixture config loads.
- Real delivery: no existing test sends email. Tests prove the generated text, not delivery.

### Live or outside call before handoff

Not needed for the decision. E1 already proved both shapes live, and E5 is a working live site on the target shape. Needed before claiming delivery done on the first site converted or rerun after the fix: one magic-link round trip to an operator inbox. No upstream issue filing is required for the framework fix, though the plugin string conversion against the Cloudflare runtime is an upstream bug worth a separate seed.
