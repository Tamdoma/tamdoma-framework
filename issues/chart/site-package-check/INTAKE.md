# Intake: site-package-check

## Scope

Destination: framework. check-site-design.ts validates a satellite site package against the current renderer rules, not the site's pinned renderer, so a package that passes the save check halts network-build on its pinned renderer (#546).

## Provenance

- GitHub: Tamdoma/tamdoma-framework#546
- Operator: door pane t3k (herdr-app session infra), 2026-11-04T11:59Z

## Source: Tamdoma/tamdoma-framework#546

# check-site-design.ts validates a satellite site package against the current renderer rules, not the site's pinned renderer: per-profile contact forms pass the check, then network-build on the 1.12.0 pin halts SITE_PACKAGE_CONTACT_FORM missing field email

Source: Tamdoma/tamdoma-framework#546
URL: https://github.com/Tamdoma/tamdoma-framework/issues/546

Origin repo: MDConsultingNY/albert-yang-facial-plastic-surgery

Unverified intake.

## Observation

Network ayang-pbn-2026-q4 is pinned to renderer 1.12.0 via `00-network/renderer-upgrade.json` (`to_version: "1.12.0"`, all ten sites). After #469, each site's `templates/contact.html` was changed to match the `field_profile` its sitemap contact page drew (site-1: `service` profile, name/phone/subject/message). `bun .claude/skills/_shared/scripts/check-site-design.ts seo/satellite-network/ayang-pbn-2026-q4/site-N` exited 0 for all ten sites.

network-build (`run-sites.ts --upgrade .../renderer-upgrade.json`) then halted on the first site:

```
HALT NETWORK_BUILD_FAILED site=site-1: site site-1 render: site site-1 package: SITE_PACKAGE_CONTACT_FORM: templates/contact.html: missing field email
```

The frozen `renderers/1.12.0/render.js` requires the fixed name/email/message field set. Per-profile fields exist only from 1.13.0. Sites 1, 2, 3, 5, 8 and 9 hold profiles without email and would all halt the same way. The save check gave no hint of this.

## Location

`.claude/skills/_shared/scripts/check-site-design.ts` (around lines 186-193: `CONTACT_FIELD_PROFILES` from the live `satellite-vocabulary.ts`, then the live `validateSitePackage(packageDir, kinds, contactProfile)`). Compare `.claude/skills/dev-render-satellite/renderers/1.12.0/render.js` (frozen package validator) and `run-sites.ts` / `renderer-upgrade.json` pin resolution. Workflow: satellite-network-v2 network-build after any design-package edit on a pinned network.

## Reproduction

1. A satellite network whose sites are pinned to a renderer below 1.13.0 (`renderer-upgrade.json` `to_version: "1.12.0"`).
2. Edit a site's `templates/contact.html` to its sitemap `field_profile` without an email field.
3. `check-site-design.ts <site dir>` exits 0.
4. network-build halts `SITE_PACKAGE_CONTACT_FORM ... missing field email`.

Frequency: every pinned site whose profile differs from name/email/message.

## Expected behavior

The save check and the build agree on the same package: either the check validates against the rules of the renderer the site will build on, or it names the version mismatch. Not provided: which of the two.

## Urgency

Blocks network-build after design-package edits pass the check. Workaround used: raised `renderer-upgrade.json` `to_version` from 1.12.0 to 1.14.0 and rebuilt all ten sites (also needed for #469's per-site forms to render at all). The alternative, reverting the forms to name/email/message, makes check-site-design fail against the profile, so on a pre-1.13.0 pin no form passes both the check and the build.

## Suspected cause

Supported hypothesis (agent): check-site-design.ts imports the live validator and the live `CONTACT_FIELD_PROFILES` and never reads the site's resolved renderer version (`renderer-upgrade.json` pin or recorded build version). The build runs the frozen pinned renderer's own validator. The main condition is a version-blind save check. The contributing condition is a rule change between renderer versions (#469 per-profile contact fields in 1.13.0) on a network pinned below it. Other package rules that changed between versions likely diverge the same way. This is unverified.

Files read: check-site-design.ts (imports, contact profile and validator call, render-rule block), the halt line and 1.12.0 render.js (one `missing field` rule), the renderer-upgrade.json pin, the dev-render-satellite phases/run.md upgrade description. These are installed consumer copies of release 9acb2a19904f5550a8ed85705dbccb38757db0a6.

Not inspected: whether `checkPackageRender` / `checkPackagePagesRender` resolve the pinned renderer, and how run-sites resolves the version per site.

Related reports: Tamdoma/tamdoma-framework#469 (introduced per-profile contact forms, closed). #360 (rendered-review repairs proposed modules for a newer renderer than the pin, the same version-blind pattern in a different tool, closed). #489 (1.12.x legacy design folder build halt, a different rule). Searched Tamdoma/tamdoma-framework, all states: "check-site-design renderer version" (limit 10), "SITE_PACKAGE_CONTACT_FORM" (limit 10), author @me since 2026-11-02 (limit 20).

## Source: operator door pane t3k 2026-11-04T11:59Z

I just pulled the latest issues. We're gonna do autopilot mode with auto signposts. Use slot b (codex) and slot c (claude code fable 5.1 high reasoning) consultants. This is the new herdr-app that I'm going to be updating. Please look at the herdr-app issue, and also Read ~/.config/herdr-app/AGENTS.md. We'll be moving to this architecture soon, but not right now.

Operator answers in the same pane, 2026-11-04: pane mode "Chart door (Recommended)"; handed work "All 19 seeds" (framework issues/seeds #506-#550).

## Agent findings

none yet
