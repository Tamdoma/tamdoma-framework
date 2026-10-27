# Intake: lens-gallery-restyle

## Scope

A Lens client review gallery carries the client's brand: round 1 publishes with a fully resolved presentation taken from the project's design system, and a published current round can be restyled in place without a new round or link. Framework code only (`dev-lens-connector`, `integrations/lens`); the operator asked to move Lens-app work to the lens repo, and none was found.

Split of the six handed seeds (A's pick under autopilot): recorded in `issues/chart/satellite-slugs/CHART.md` `## Autopilot`.

## Provenance

- Operator: door pane wA:pMT, 2026-10-26, three messages after the satellite-copy-variety handoff
- GitHub: Tamdoma/tamdoma-framework#401

## Source: operator 2026-10-26

what are the next charts that need to be mapped out?

ok, do it. If the Lens issues are related to the lens workspace (repo), seed those over there.

You do this in autopilot, come on. Make your best decisions. Everything that doesn't belong, move to the Lens app if it belongs there.

## Source: Tamdoma/tamdoma-framework#401

# Lens review gallery of a published round 1 cannot be restyled: a publish rerun with gallery_presentation becomes refine round 2 and halts REVIEW_EVIDENCE_STALE without final.html

Source: Tamdoma/tamdoma-framework#401
URL: https://github.com/Tamdoma/tamdoma-framework/issues/401

Origin repo: Tamdoma/korvat

Unverified intake.

## Observation

Round 1 of the Lens client review was published without the optional `gallery_presentation` input. The gallery (`index.html`, the review link's start page) therefore shipped with the generator's default tokens: accent `#2563eb`, background `#f8fafc`, surface `#ffffff`, text `#172033`, font Inter. Before sending the link, the operator wanted the client's brand colors on the gallery. No supported path exists to apply them to the already published round 1:

- Rerunning publish with `gallery_presentation.brand_tokens` resolves round = highest scanned round + 1, so it becomes round 2. Round 2 is a refine (loop) round: `stage-publish-set.ts` stages only `final.html`, and `check-review-evidence.ts` halts `REVIEW_EVIDENCE_STALE` ("refine round 2 staged set has no final.html") because no `final.html` exists yet at the client-review stage. Even if it passed, the gallery would read "Round 2" and a new review link would be issued.
- `publish.md` says "Never hand-edit the generated index."
- Regenerating `index.html` with `--presentation` and re-uploading only that file goes around the skill and leaves the hashes in `_lens-review/round-001/publish.json` stale.

Nothing prompted for `gallery_presentation` before round 1 published, so the default palette shipped silently.

## Location

Tamdoma/korvat, blueprint ecommerce-website, phase `lens-client-review`, skill `dev-lens-connector`, subroutine `connectors/publish`, 2026-10-26.

## Reproduction

1. Publish round 1 via `dev-lens-connector` with a handoff that has no `gallery_presentation`.
2. Try to apply brand colors by rerunning publish with `gallery_presentation.brand_tokens` set.
3. Round resolves to 2; staging selects `final.html`; `check-review-evidence.ts` halts `REVIEW_EVIDENCE_STALE`.

Frequency: every project whose round 1 handoff omits `gallery_presentation`.

## Expected behavior

Not provided.

## Urgency

The client receives a generic blue/white gallery that does not match the brand. The operator sent the link as is. Workaround: none supported (out-of-skill regenerate and re-upload of `index.html` only, with stale `publish.json` hashes).

## Suspected cause

Agent view, from reading code. Round numbering has one meaning per round (round 1 = variant set, round > 1 = refine canon), and publish has no mode to re-publish the gallery of an existing round. `gallery_presentation` is optional with silent defaults, and no step asks for it before round 1 goes live, so the gap shows up only after the link exists.

Files read (consumer repo's installed framework copy, not the destination source):
- `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md` lines 21, 43 (round = highest scanned + 1), 48-53 (`--presentation`, "Never hand-edit the generated index"), 61, 69
- `.claude/skills/dev-lens-connector/scripts/stage-publish-set.ts` lines 22-24 (loop rounds stage `final.html`)
- `.claude/skills/dev-lens-connector/scripts/check-review-evidence.ts` lines 92-94
- `.claude/skills/dev-lens-connector/scripts/generate-gallery.ts` lines 183 (default accent), 292 (round label)

Not inspected: the handoff writer that builds the lens-client-review handoff (whether it could source brand tokens from the design system), and whether Lens itself supports replacing one file in an existing round.

Related reports: none found. Searched Tamdoma/tamdoma-framework, states all: `--author @me created:>=2026-10-24` (limit 20), `gallery_presentation` (limit 10), `lens gallery round` (limit 10; #128 and #129 are about variant selection and .mp4 upload, different).

## Agent findings

- Opening map for all six seeds: `issues/chart/satellite-slugs/slots/map-A.md`, `map-B.md`, `map-merged.md` (K5), rebuttal `map-rebuttal-B.md` R2, R3.
- Publish always increments the round (`dev-lens-connector/subroutines/connectors/publish.md` Step 1). Rounds above 1 stage `final.html` (`dev-lens-connector/scripts/stage-publish-set.ts`), and `check-review-evidence.ts` requires it.
- `generate-gallery.ts` accepts partial tokens and fills each missing one with a default (accent `#2563eb`, background `#f8fafc`, surface `#ffffff`, text `#172033`, font Inter). `dev-lens-connector/data/lens-connector-handoff.schema.json` requires no token field.
- The report's "new review link" is wrong: `integrations/lens/commands/ensure-review-link.ts` reuses an active link with a matching start URL.
- The project's design system already exists before Lens review: `.claude/workspaces/website/blueprints/ecommerce-website.md` names `tokens.yaml` in the design phase, while the Lens phase inputs omit presentation.
- Lens app (lens repo, main a61f6bb): the API stores uploaded bytes and overwrites object keys (`lens/workers/api/src/handlers/mockups.ts`), and the mockups worker serves HTML with revalidation (`lens/workers/mockups/src/index.ts`). A restyle re-upload needs no Lens change, so nothing is seeded to the lens repo.
