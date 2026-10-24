# Design: cms-sender-name

## Binding decisions, verbatim

### cms-sender Q1 (issues/chart/emdash-admin-login/forks/cms-sender.md), A's pick under autopilot, 2026-10-21: 1a

Q1 1a: the pattern line becomes `cloudflareEmail({ from: { email: '[EMAIL_FROM]', name: '[SITE_NAME]' } })`; `write-profile.ts` fills `[SITE_NAME]` in every occurrence with a function replacer returning `escapeJsString(siteTitle)`; the kit fixture `test/emdash-kit/site/astro.config.mjs`, `kit/README.md` and `kit/quickref.md` follow and say `[SITE_NAME]` fills both the sender name and the admin site name; the first-run and rerun write-profile tests assert the generated `from` object. Reason: the exact shape proven live, from values the run already holds, no new state. Rejected: 1b plugin patch (lost on install, string-at-binding unprobed), 1c upgrade (1.3.1 identical, breaks the equal pin), 1d separate name value (new env for an existing value). No standing dissent.

### cms-sender Q2, A's pick under autopilot, 2026-10-21: 2a

Q2 2a: nothing extra for existing sites; a convert rerun after this lands writes the named sender. Reason: no known broken site; both known live sites carry the hand fix. Rejected: 2b fleet rewrite (no target), 2c nameless-from refusal (new parsing surface against a docs-valid input). No standing dissent.

### Carried locks

- emdash-kit and emdash-launch designs (issues/closed/emdash-cms/emdash-build/*/design.md): `cloudflareEmail()` with a per-agency sender domain from `<LABEL>_EMAIL_SENDER_DOMAIN`; `write-profile.ts` sets `from` as `cms@<sender domain>`. Kept: the email part is unchanged.
- `EMDASH_BASELINE` pins `@emdash-cms/cloudflare` 1.0.1 equal to `emdash` (kit/astro-baseline.mjs). Kept: no upgrade.

### Exclusions

- admin-continuity Q1-Q3 (go-live-ready email verifier, `EMDASH_ADMIN_PASSKEY`, GitHub lock) belong to sibling leaf `go-live-email-gate`.
- replyTo, upstream EmDash log and string-`from` fixes, and existing-site rewrites are Off route in the chart.

## Standing design

`/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`. Interpretation for this leaf: the product is generated text, so criteria 1 and 2 are proven at the real boundary by running `write-profile.ts` (first run and rerun) over the existing fixture project and reading the written `astro.config.mjs`, and criterion 3 by reading the three kit files; no outside call, no live run, no machinery, no repo-wide check. (B,C) The `$&` case in criterion 1 is the consequential edge case for a string replacement, written now at charting. No quote case: the first-run title comes from `convert-shared.ts` `extractSiteTitle`, which captures `[^'"]+`, so no generated project holds a quoted title. (C) The live send that proves the binding accepts the named object is the charting proof recorded in this leaf's `readiness.yaml` `proofs` (shared with go-live-email-gate), plus issue #353's probe; this leaf makes no outside call. (B,C)

## Leaf architecture

Owned surfaces:

- `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-astro-config.mjs`: the `plugins` line becomes `plugins: [cloudflareEmail({ from: { email: '[EMAIL_FROM]', name: '[SITE_NAME]' } })],`.
- `.claude/skills/dev-build-emdash/scripts/write-profile.ts`, the `astroConfig` `.replace` chain: `[SITE_NAME]` is filled in every occurrence with a function replacer, e.g. `.replaceAll("[SITE_NAME]", () => escapeJsString(siteTitle))`, so `$` sequences in the title are never read as replacement patterns. Open for the plan: whether the other placeholders in the same chain get the function form too; the decision only binds `[SITE_NAME]`.
- `.claude/skills/dev-build-astro/test/emdash-kit/site/astro.config.mjs`: a filled config with no placeholders; `from: 'fixture@example.com'` becomes `from: { email: 'fixture@example.com', name: 'Fixture Site' }`, matching its `siteName`. (C)
- `.claude/skills/dev-build-astro/kit/README.md` (pattern usage line) and `.claude/skills/dev-build-astro/kit/quickref.md` (pattern line): state that `[SITE_NAME]` fills both the sender name and the admin site name. (C)
- `.claude/skills/dev-build-emdash/test/write-profile.test.ts`: first-run and rerun assertions on the generated `from` object.

State consumers the change touches:

- Rerun title source: `write-profile.ts` reruns read `siteTitle` from `/siteName\s*:\s*'((?:[^'\\]|\\.)*)'/` over the written `astro.config.mjs`. The new `name:` key inside `from` does not match `siteName`, so the rerun still reads the admin site name. Reusable as is, checked against the new config shape.
- `convert-fit.ts` `generatedFileFindings` compares `astro.config.mjs` against `.emdash/written-hashes.json`; the new content is what write-profile writes and hashes, so no change. Open for the plan: confirm no other test snapshot of the generated config needs updating.
- Upgrade route (`run-upgrade.ts`) and `spine.ts` read the generated config. Open for the plan: grep each for a `from:` or `cloudflareEmail` literal match and update any that parse the string form.

Excluded: `convert-shared.ts` `extractSiteTitle` (C), `deploy-core.ts`, go-live checkpoints, `@emdash-cms/cloudflare` sources, existing site repos.
