# Chart: analytics-tags

## Destination

The analytics plan stops promising events nobody builds: the config is the only event list, and every event a GTM Custom Event trigger or a dataLayer goal waits for that no framework builder sends, plus one storefront-funnel item on ecommerce builds, is named as an open item by a script in `notes.md`, the tracking guide and the execution log; dead `container.load` and the guide's head snippet copy are removed (#745). The kit's GTM install starts `gtm.js` at window load + 1.5 s or first interaction, at once on a generated thank-you page with a fresh lead, with consent defaults first and proven on the extracted `gtm.md` component (#786). Two standalone leaves, no order between them.

Route: lifecycle

Merged map with slot attribution: [slots/map-merged.md](slots/map-merged.md); rebuttals slots/map-rebuttal-B.md, slots/map-rebuttal-D.md; final-shape checks slots/final-shape-{B,D}.md.

## Forks taken

- [signposts](forks/signposts.md): A's picks (verbatim copy; original in issues/chart/verify-red-tests/forks/signposts.md)
- [event-contract](forks/event-contract.md): A's pick
- [loader-policy](forks/loader-policy.md): A's pick

## Open forks

none

## Fog

## Off route

- Building storefront dataLayer events (view_item, add_to_cart, checkout): held by the operator 2026-10-04 for the future Shopify extension chart (`issues/chart/checkout-event-owner/CHART.md`); #745 gets the named open item only.
- `tracking.custom_events` rows are never bound on GTM sites beyond `[data-track-cta]`: latent, blueprints pass no events overlay so the list is `[]` (B probe 2026-11-21; forks/event-contract.md Findings). Standing dissent: B.
- Ad sites keeping the head install for Conversion Linker, and first-tap `tel:` conversion loss: recorded costs of forks/loader-policy.md 1a, not removed.
- Other blueprints' analytics prose, and whether `dev-build-astro/kit/thank-you.astro` is dead (D Q4, Q5): outside both seeds (recorded only).
- csp-spine stage-5 `runPrep` byte-equal `_headers` tests fail on main 05b4d7a1b2 (2 fail): outside both seeds (recorded only).

## Pending steps

none

## Mode record

- mode 2026-11-21T02:30:20Z t1xr /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/e1e1ba8d-ec59-4101-b35c-5f667204e34e.jsonl: handover 2026-11-21T02:30:20Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/analytics-tags/door-reset.log: handed analytics-tags, live-site-audit (seo-audit-lane: 6 leaves handed off 2026-11-21, triage-rule-edges-rerecord held on needs row N1; workers-deploy: bring-up-build-env/trigger-build-variables held on needs row N3); consultants B fw-slot-b codex gpt-6.2-astra high (t2v9), D fw-slot-d claude claude-fable-5-2 high (t2vb), C dropped; signposts issues/chart/verify-red-tests/forks/signposts.md; instructions operator door message 2026-11-20, verbatim in issues/chart/workers-deploy/INTAKE.md `## Source: operator door message 2026-11-20 (A's terminal t1xr, /chart-issues args)`, scope the whole session: full autopilot including signposts; consultants codex astra 6.2 high, agy neon high, claude code fable 5.2 high; seed decisions ("solutions that I marked as complete in the consumer repos") land as decided unless A finds a mistake, then A fixes it in the chart; after each chart is handed off, nudge w-framework (hc t1xw) to start `akrogon next`
- mode 2026-11-21T02:33:32Z t1xr /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/840a1ce5-b533-42ae-9c4b-dc9006e2706c.jsonl: continue autopilot (handover 2026-11-21T02:30:20Z)

## Autopilot

- switch-on: issues/chart/workers-deploy/INTAKE.md `## Source: operator door message 2026-11-20 (A's terminal t1xr, /chart-issues args)`, copied verbatim into this chart's INTAKE.md
- consultant: B fw-slot-b codex gpt-6.2-astra high (t2v9); D fw-slot-d claude claude-fable-5-2 high (t2vb); C fw-slot-c agy gemini-4-neon-high high dropped 2026-11-20 for the rest of the session.
- signposts: A — original in issues/chart/verify-red-tests/forks/signposts.md
- consultant: restarted on chart entry 2026-11-21: B t2vj (from t2v9), D t2vk (from t2vb).
- route: lifecycle
- consultant: map, rebuttal and final-shape exchanges with B t2vj and D t2vk collected 2026-11-21; corrections folded into forks/*.md Taken as A's picks
- recorded only: needs row N1 correction appended to the signposts original and re-copied: the held extraction-lane draft `internal-gate-function-rerecord` gains blocked-by `deferred-gtm-start`; csp-spine stage-1 owes no re-record
- consultant: leaf-review exchange B and D collected 2026-11-21 (slots/leaf-review-{B,D}.md); every finding folded into the drafts and a second fork correction (per-container open set, script owns the log write, `form` parameter start in place of a seed edit, `defer_gtm` lock kept)
- pick against recommendation: none
- friction: briefs cited framework main a1021dd60b; main moved to 05b4d7a1b2 during charting; B found no owned path differs
- handed off: analytics-open-events/open-event-items (#745), gtm-late-start/deferred-gtm-start (#786) on 2026-11-21; `akrogon status` shows both at plan.synthesis; presence [] for both drafts, preflight exit 0; held extraction-lane draft internal-gate-function-rerecord gained blocked-by deferred-gtm-start; review in slots/handoff-review.md; they wait for the operator's watcher, which the door cannot check

Handed off 2026-11-21
- usage: chart analytics-tags - operator wait 33.7 min, operator turns 1; A=97756, B=25078, D=109509 output (outcome done, at Handed off)
- handed off: watcher w-framework t1xw notified 2026-11-21 to start `akrogon next` (hc send started: true)
