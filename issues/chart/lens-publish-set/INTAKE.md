# Intake: lens-publish-set

## Scope

#560 (Lens loop rounds publish only final.html, so extra page-type mockups cannot join the client gallery without hand staging)

## Provenance

- GitHub: Tamdoma/tamdoma-framework#560
- Operator: door pane t3k (herdr-app session infra), 2026-11-05

## Source: Tamdoma/tamdoma-framework#560

# Lens loop rounds publish only final.html, so extra page-type mockups (product, category) cannot go into the client gallery without hand staging

Source: Tamdoma/tamdoma-framework#560
URL: https://github.com/Tamdoma/tamdoma-framework/issues/560

Origin repo: Tamdoma/korvat

Unverified intake.

## Observation

After the homepage was chosen, the operator needed to publish two new page-type mockups (a product page and a category page) next to the refined homepage `final.html` in the same Lens gallery and review link. In a loop round (round > 1), dev-lens-connector stages and publishes only `final.html`. The upload mirrors the folder and prunes remote files, so any page not staged would not be served. There is no handoff input to add extra pages.

## Location

dev-lens-connector, `connectors/publish` Steps 2 and 2.5:
- `.claude/skills/dev-lens-connector/scripts/stage-publish-set.ts` (`intendedHtmlFiles`)
- `.claude/skills/dev-lens-connector/scripts/generate-gallery.ts`
- `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md`

## Reproduction

1. Finish round 1 and a refine round, so `final.html` exists in `variants_dir`.
2. Produce extra page mockups in another folder (Korvat: `design/page-mockups/korvat-pdp-plp/santoku-noz-18-cm-xinzuo-b37s.html` and `santoku-nozevi.html`).
3. Run the connector publish for round 3. Only `index.html`, `final.html` and their assets are staged and uploaded.

Korvat workaround used on 2026-11-04 (round 3):
- `generate-gallery.ts --round 3 --files <json>` listing `final.html` plus the two page paths
- `stage-publish-set.ts --round 3` (stages `final.html` and its assets)
- hand-copied both pages plus the assets found by `localAssetRefs` into `_lens-publish/round-003/korvat-pdp-plp/`
- `check-review-evidence.ts`, `check-font-delivery.ts`, `bun run integration lens upload`, `ensure-review-link`
- hand-wrote `_lens-review/round-003/publish.json` and the `session.json` round row

Log: `.spec/workspaces/website/logs/development/dev-lens-connector/2026-11-04-korvat-lens-client-review-round-3.md`.

## Expected behavior

The connector can publish the refined canon plus additional page-type mockups into the same gallery in a loop round, without hand staging, and records them in `publish.json`.

## Urgency

Medium. It blocks showing product and category page mockups to the client through the normal skill. The manual workaround above works, but it bypasses the skill's own flow and the run's state writes are done by hand.

## Suspected cause

`stage-publish-set.ts` `intendedHtmlFiles()` returns `['final.html']` for every round > 1, and `generate-gallery.ts` uses the same function unless `--files` is passed. The stager has no `--files` equivalent, and the publish subroutine and handoff schema expose no input for extra pages. The publish contract is defined as "loop rounds publish the refined canon (`final.html`)", so other page types have no path.
Whose view: both (reporter and agent).
Files read: `stage-publish-set.ts` (header, `intendedHtmlFiles`, `localAssetRefs`, args), `generate-gallery.ts` (main, `--files` handling), `subroutines/connectors/publish.md` Steps 1-6. These are the installed framework copies in the consumer repo.
Not inspected: `data/lens-connector-handoff.schema.json`, `_shared/scripts/active-set.ts`.
Related reports: Tamdoma/tamdoma-framework#401 (closed, a different loop-round limit in restyle/publish). Searched Tamdoma/tamdoma-framework, all states, author @me since 2026-11-02 (limit 20) and "lens publish final.html" (limit 8).

## Source: operator door pane t3k 2026-11-05

Ok, there's a new set of issues that was just pulled in. Take them, consolidate them. Use slot b (codex), slot c (pi) and slot d (agy) as consultants. Full autopilot mode (autopilot signposts). Make sure to think about these issues from a systems thinking perspective. See if the stock and flow and reinforcing and balancing loops are wrong in their core somewhere, and fix them on a systemic issue without messing up with functionality. See if something's redundant, rather than just stacking more and more code.

## Agent findings

none yet
