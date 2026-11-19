# Design: multi-office-home

## Binding decisions, verbatim

Copied from the chart `issues/chart/local-page-plan/`. Seed-decision Taken sections are copied whole. A's picks and corrections are A's under the operator's full-autopilot grant, never operator words.

### Seed decision #704 (issues/chart/local-page-plan/forks/seed-decision-704.md, Taken)

#### Operator decision (Ivan Juras, 2026-11-19)

On this site `/` is the Buffalo office landing page, and there is no separate `/locations/buffalo-ny`. Navigation lists `/` as the Buffalo location.

On a multi-office site, `/` can be the landing page of one office, when that office's live landing URL is `/` or the operator records the decision (for example in `goals/homepage-*.md`). The other offices keep `/locations/<office>`. The check accepts `home` plus exactly one `city/*` page on `/`.

seed decision from Tamdoma/tamdoma-framework#704, taken at import on 2026-11-19, not asked, decided by ivanjuras

### Multi-office home (issues/chart/local-page-plan/forks/multi-office-home.md, Taken)

A's pick under full autopilot, 2026-11-19 (seed decision #704; signposts 3a; operator values: simplicity). Proposed final shape, pending the peers' check.

1. `sharingAllowed` receives the entry. On route `/` with role `gbp_landing_page`, it accepts `home` + exactly one `city/*` at any office count. Everything else is unchanged: home + two cities, or home + city off `/`, stay MERGE_REFUSED.
2. `contracts.md`: `/` holds one office's landing only when that office's live landing URL is `/` or an operator record says so, and the IA names that office and source under Handoff Notes Decisions. This is the model's planning rule from the lock, with no script gate (signposts 3a). The route's keyword is the landing cell (homepage term + city, main-keyword.md point 4).
3. Buffalo's service-route merges are out of scope. Extending the accept would clash with the #696 lock (two keywords on one URL). This is recorded under seed-decision-704.md Findings for the operator.

Rejected: a check on the GBP website path (C; buildable from `raw.website`, but it is a new gate the lock does not name, and the lock's "or the operator records" branch would still need prose). Standing dissent: C.

/home/ivan/.akrogon/releases/5daa962e1c4ef03a80f0209a5c5520145f57ab61/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: The accept rule is structural with one right answer. It is proven on hand plans with one deliberate break. Whether `/` should hold an office landing is the model's planning choice, recorded under Handoff Notes Decisions and read at the IA checkpoint. It is not script-checked (signposts 3a). No paid call.

## Held disagreements

- not a decision, the decision stands. Against seed decision #704 as built. Buffalo's 12 service routes holding `service/<s>` + `city/buffalo/<s>` stay MERGE_REFUSED (forks/seed-decision-704.md Findings). Accepting them would clash with #696. State: kept as written under autopilot. This is the operator's call at the Buffalo IA rerun.
- not a decision, the decision stands. Against multi-office-home.md point 2 (no script gate). C holds a check on the GBP website path `/` (`raw.website`). Evidence: slots/map-rebuttal-C.md. State: unanswered.

## Leaf architecture

Owned surfaces: `arch-create-ia/scripts/ia-plan.ts` (`pageProblems`/`sharingAllowed` receive the entry, plus the `/` + gbp_landing_page exception) and `arch-create-ia/kit/contracts.md` (the `/` landing rule, the Decisions line, the dual-key cell rule).

Interfaces: on `route: /` with `page_role: gbp_landing_page`, `pages` = `home` + exactly one `city/*`. Accepted at any office count.

State changes and consumers: navigation already lists `/` as that office's location through the model. Open for the plan: whether `navigation.md` checks or `geoProblems` assume `/locations/<office>` exists for every office. If one does, the office on `/` is exempt by the same entry test.

Exclusions: service-route merges (operator's call). Keyword cell printing (one-main-keyword).
