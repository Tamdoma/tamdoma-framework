---
slug: multi-office-home
phase: check.review
slot: A
base: a8cf0aa879f53ae39a8791b62cfa6dd5e9843953
head: fc2a096cde726c5ceca733175c2392df9169f47d
date: 2026-11-19
verdict: fix
---

# Review A: multi-office-home

## Scope read

- Diff `a8cf0aa87..fc2a096cd`: `ia-plan.ts` (`pageProblems`), `contracts.md` (two places), `ia-spine.test.ts` (`[mo-c1]`).
- `plan.md` D1 to D8, `implementation/report.md`, brief, design.
- Docs describing the changed behavior: `kit/contracts.md` URL Rule (Kept URLs, Patterns per Scope), `subroutines/mapping/local-pages.md` Office Landing Pages, `kit/process-local.md`, `subroutines/structure/url-design.md`. No `AREA.md` in the diff.
- Downstream readers: no TS file outside `arch-create-ia/scripts` and tests reads `gbp_landing_page`.

## Verification evidence

The code is unchanged since implement's runs on this head, so I reran nothing. Evidence comes from `implementation/report.md`, all on `fc2a096cd`:

- `check mo-c1: 0` (criterion 1). Deliberate break: `check break-route-real: 1`, red at `ia-spine.test.ts:2699`.
- `check ia-spine: 0`, 132 pass (criterion 2). `check ia-recordings-unchanged: 0`.
- `verify leaf fc2a096cd...: green`.

The planning reds for each D1 condition (count, route, role, home) are recorded in `plan.md` with logs.

## Criteria

1. Met. D1 matches the brief: route `/`, role `gbp_landing_page`, exactly `home` + one `city/*`, no office count. The three named cases and a deliberate break are covered. The extra `homeRole`/`noHome` cases trace to the brief's "with role `gbp_landing_page`" and "`home` plus exactly one".
2. Met. The recorded runs pass and the fixtures are unchanged.
3. The text is present: `contracts.md:87` (live URL `/` or operator record, office and source under Decisions) and `:231` (landing cell). See F1 for the conflict with the kept-URL rule.

## Fixes

### F1. The new `/` rule contradicts the kept live URL rule for the case #704 decided

- Realistic source: the Buffalo IA rerun the design names as the operator's next step. Buffalo's records list a live landing at `/locations/buffalo-ny` (`fixtures/ia-spine/buffalo/business/locations/buffalo-ny/info.md:7`). Seed decision #704 says `/` is the Buffalo landing with no separate `/locations/buffalo-ny`. That decision is reachable only through the "operator record" branch of the new rule.
- Defect: three live instructions still say that office's landing keeps its listed live URL, with no exception:
  - `contracts.md:79` (Kept URLs): "A page that replaces a live page keeps its URL".
  - `contracts.md:86`: "An office landing page keeps the live URL the business records list".
  - `local-pages.md:30`: "A landing route keeps the live URL the business records list for that office."

  The new `contracts.md:87` allows `/` by operator record but never says it wins over that office's kept live URL. `local-pages.md`, the mapping step the model runs, does not point to the exception.
- Consequence today: on the Buffalo rerun the model gets two opposite rules for the same office and no tie-break. Following the subroutine and `:86` keeps `/locations/buffalo-ny` and drops the operator's #704 decision.
- Hits: criterion 3. The `/` rule is stated, but its operator-record branch is not usable against the rules it overrides. Plan D5's claim that `local-pages.md:30` "stays true" is wrong for this case.
- Repair (doc only): in `contracts.md:87`, state that the operator record wins over that office's kept live landing URL, which then gets no page of its own. In `local-pages.md:30`, add a pointer to the `/` exception in `kit/contracts.md`. Plan D5 needs a matching correction.

## Nits

- N1. The `MERGE_REFUSED` detail still reads "only a merged pair at one level shares one". It omits both `home` + landing cases (the old single-city one and the new one). Deferred: the wording runs no logic and no reader parses it. Promote with evidence that a model or operator misread a refusal because of it.
- N2. The rule does not say what happens to the old live landing URL (`/locations/buffalo-ny`) when `/` takes it over, for example a redirect. Deferred: redirects belong to `dev-build-redirects` and are outside this leaf. Promote if the Buffalo build loses that URL with no redirect.

## Documented behavior

`contracts.md` changed in this diff. `local-pages.md` is unchanged and is stale for the operator-record case (F1). `process-local.md:32` and `url-design.md:42` stay true: one landing entry per office, and `/locations` lists the office landings.

## Verdict

`fix` (F1).
