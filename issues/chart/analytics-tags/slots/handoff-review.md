# Handoff review: analytics-tags (A, full autopilot), 2026-11-21

Registered repo: framework (/home/ivan/Work/infra/tamdoma/framework), main 05b4d7a1b2. Route: lifecycle (direct not offered under autopilot). Destination check: `akrogon pull` 2026-11-21T03:06:35Z, 45 open issues; seeds 745 and 786 present; the only other seed naming them is #795 (new, uncharted, filed after this chart opened), which names #745 as a different defect and overlaps the #786 leaf by file only (recorded in its design). No decision section in either seed. `akrogon preflight` exit 0.

## Tree

- issues/open/analytics-open-events/open-event-items (#745)
- issues/open/gtm-late-start/deferred-gtm-start (#786)
- No blocked-by between them. The held extraction-lane draft `internal-gate-function-rerecord` gains blocked-by `deferred-gtm-start` (needs row N1 correction 2026-11-21).

## Choices

Signposts 4a, 5a, 6a, 7a (A's). Forks taken by A: event-contract 1a 2a (config is the only event list; script-written per-container open items in the tracking guide, `notes.md` and the log; storefront item on a supplied `ecommerce_platform`; dead `container.load`, guide snippet, free slots and platform examples removed), loader-policy 1a 2a (GTM starts at load + 1.5 s, first input, or DOMContentLoaded on a `?form=` page; ga4-direct unchanged). Standing dissents: B on 1b election and on requirement-derived items. No seed-decision fork.

## Grants

None. No live change, no paid launch, no outside call.

## Seats

No seat question: neither leaf names model-sensitive work.

## Live-run line

No leaf has a live run.

## Key parts

- open-event-items: `gtm-desired-state.json` customEvent triggers and `goals[]` shape (read 2026-11-21, ACC suites pass on main); `load-handoff.md` default of `ecommerce_platform` (read); blueprint phase inputs reaching the handoff (handoff-resolver 138 pass); `assertImplementationGuideOfferGate` and csp-spine stage 1 (pass on main); `SKILL.md` "Final: Write Log and Return" (read).
- deferred-gtm-start: lead-trigger harness, its `gtm.js` stub and `defer_gtm` case (pass on main); `extractHandlerSource` precedent (ga4-click-binding pass); generator emits the seed `is:inline` in head and preserves existing pages (read `generate-status-pages.mjs`); the three gates take `--dist-root` and `--analytics-config-path` (argument parsing read 2026-11-21) and their self-tests pass on main; `consent-lifecycle.md` "### 2. Map Consent Defaults" (read).

## Usage

chart analytics-tags - operator wait 32.9 min, operator turns 1; A=93308, B=25078, D=109509 output (outcome done)

## A's answer

Approve the tree and contracts as written.
