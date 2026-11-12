# Intake: client-offboarding

## Scope

A cancelled client's website handover (source package, media off agency storage, deploy guide, list of agency services to disconnect) runs as a framework flow instead of by hand.

Grouped by A on 2026-11-12 from the 30 reports pulled that day, after the consultants' signposts notes (issues/chart/form-delivery/slots/signposts-{B,C,D}.md); one of eleven charts of the 2026-11-12 full autopilot door session.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#604
- Operator: 2026-11-12, door pane t3k, `/chart-issues` arguments and one mid-turn message

## Source: operator 2026-11-12

Operator, 2026-11-12, door pane t3k, `/chart-issues` arguments, verbatim:

I just pulled a new set of issues. Use slot b (codex sol 6.1 high), slot c (pi, meta muse wonder full 1.0) and slot d (claude code fable 5.2 medium effort) as consultants. Your and their job is to think like systems thinkers and fix the underlying issues. Consolidate all issues, group them, and then do a full autopilot charting process (even the signposts). When you're done with each individual issue/epic, chart it and nudge the w-framework tab agent pane to start the process.

Operator, 2026-11-12, door pane t3k, mid-turn message, verbatim:

The goal is to always do more with less, even if it means removing redundant and overcomplicated part of the system that creates issues. But the functionality shouldn't be sacrificed, only if it's redundant.

## Source: Tamdoma/tamdoma-framework#604

# Feature request: no blueprint exists for client offboarding, so a cancelled client's website handover export is improvised by hand (seen on Skinsation Aesthetics)

Source: Tamdoma/tamdoma-framework#604
URL: https://github.com/Tamdoma/tamdoma-framework/issues/604

Origin repo: MDConsultingNY/skinsation-aesthetics-website

Unverified intake.

## Observation

A client (Skinsation Aesthetics) cancelled and the PM asked for the whole website exported with deploy instructions. No framework blueprint covers this, so the export was done by hand in one session:

1. Copied only the git-tracked `website/` files to a scratch folder (`.temp/skinsation-website-export/`).
2. Stripped framework traces from the copy:
   - code comments citing `.spec/` paths, `dev-build-astro`, Lens rounds and annotations, blueprint, operator, `_component-library.html` line refs, `kit/` and `libraries/` contracts, composition paths
   - JSON `_comment` / `_source` / `$source` keys
   - framework report files `.render-coverage-report.json`, `.indexability-intent.json`, `.schema-recommendations.json` (none are read by site code)
   - `"source": "lens-annotation"` data values
3. Removed `lens.tamdoma.ai` and agency `*.workers.dev` / `*.pages.dev` from the CSP in `website/public/_headers`, and removed Lens round references from `website/public/_redirects` comments.
4. Moved the 79 gallery videos (460 MB) off the agency R2 public bucket into `public/videos/` and repointed `src/data/pages/gallery-videos.json` `baseUrl` to `/videos`. Also removed the R2 origin from CSP `media-src`.
5. Disconnected agency-owned services: emptied the Formspark form IDs in `src/data/forms.public.json`, deleted `src/scripts/botpoison.ts` and the `@botpoison/browser` dependency, and removed `api.botpoison.com` from the CSP.
6. Excluded `.env*` files.
7. Checked the cleaned build against a baseline build (hash- and comment-normalized diff). The only change was the video URL. Smoke-tested with `wrangler dev`.
8. Zipped the source and wrote a client-facing `DEPLOY.md` covering Cloudflare Workers and generic static hosts, where to edit content, forms to reconnect, and the third-party services that remain (GTM, LeadConnector, Elfsight).

Landing page mockups that were never built were excluded. The EmDash CMS variant was excluded because it never launched.

## Location

Client offboarding / handover. No workspace or blueprint exists for it. Workspaces checked: `.claude/workspaces/{global,website,landing-pages,pitch,seo,strategy,apps}/blueprints/`.

## Reproduction

Any client cancellation where the agency must hand over what was built. Frequency: every lost client.

## Expected behavior

A blueprint (for example an admin/handover workspace) runs the handover end to end. It produces every deliverable the client is owed:

- website source package
- built landing pages, optional
- media moved off agency storage
- deploy guide
- a list of agency-owned accounts and services to hand over or disconnect (forms, anti-spam, analytics, widgets, hosting, storage)

An operator gate chooses what is included. It never ships framework files or agency secrets, and it checks the cleaned build against the original.

## Urgency

Medium. Each offboarding costs a session of manual work, with risk of leaking framework internals or leaving the client dependent on agency accounts and storage. Workaround: the manual steps above.

## Suspected cause

No supported hypothesis of a defect. This is a missing capability: no blueprint or skill covers offboarding exports.
View: reporter and agent.
Files read: blueprint folders listed under Location, and `website/public/_headers`, `website/public/_redirects`, `website/src/data/forms.public.json`, `website/src/data/pages/gallery-videos.json` in the consumer repo.
Not inspected: other client repos, or whether a handover step exists inside a non-website blueprint.
Related reports: Tamdoma/tamdoma-framework#532 (store handover gap in shopify-headless-commerce, a narrower handover case). Searched Tamdoma/tamdoma-framework, all states, queries "client handover export", "offboarding", "export client", "handover blueprint", limit 10, plus own reports since 2026-11-09.

## Agent findings

Pending the opening map.
