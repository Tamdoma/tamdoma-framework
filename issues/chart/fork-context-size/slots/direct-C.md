# Direct-mode route: slot C

2026-10-04, HEAD 89714d0ae. Independent view. I did not read direct-A.md or the other peer's answer.

## Evidence

Scan: every JSON handoff under `.spec/**/orchestrator/handoffs/` in `~/Work`, worktrees excluded. 932 handoffs name a skill. 276 have no `blueprint`.

- F1 Routes exist since 2026-09-12 (`e4c2ee9ef`). Of the 276 Direct handoffs, 265 are older. They used `handoff.subroutines` or nothing, so they say nothing about route. The json-ld-schema and meta-title-cap repairs (D&R, 2026-09-10) are in this older group. Their handoff files are gone. Their logs show `handoff.subroutines` picked `targeted/apply-change` and `planning/meta-tag-generation`.
- F2 11 Direct handoffs are dated after routes landed. 4 name a route. 7 do not.

| Handoff | Skill | `route` | What the fork got | What it did |
|---|---|---|---|---|
| D&R 09-18 go-live | dev-cf-workers-deploy | go-live | named route | no worker transcript found |
| D&R 09-18 analytics-apply | arch-create-analytics-config | none | `default` | no worker transcript found |
| D&R 09-18 analytics-consent-none | arch-create-analytics-config | none | `default`, 79.7KB, saved to a file, 2,000-char preview | never read the saved file. Read `targeted/apply-change.md` from disk on its own. Logged `local-plan: targeted/apply-change` |
| D&R 09-18 analytics-lead-thank-you-pageview | arch-create-analytics-config | none | `default`, 80.2KB, saved to a file | read the saved file, then read `targeted/apply-change.md` from disk. Logged `Route: targeted` |
| D&R 09-18 framework-reconciliation | admin-apply-framework-update | none | 15,620 inline | ran |
| AACC 09-22 cta-popup-components | design-create-components | targeted | named route, inline | logged `targeted` |
| AACC 09-22 cta-popup-audit | test-audit-design-impeccable | none | `default` | logged `Route: whole-skill` |
| AACC 09-22 cta-popup-build | dev-build-astro | apply-change | named route, 67.7KB saved to a file | logged `apply-change` |
| AACC 09-22 cta-popup-final-audit | test-audit-deliverable | default (explicit) | 47.5KB saved to a file | logged `default` |
| website 09-22 mini-blueprint-one-pager | admin-design-mini-blueprint | none | 5,429 inline | logged `whole-skill` |
| north-fork 09-14 fetchmerge | admin-fetchmerge | none | not found | not found |

Worker transcripts: D&R session `ad2df127-0a2f-4b44-80e7-6e50b4e963a2` (agents `a57f083880b9fe82c`, `ade3f3dd1f2107be8`, `a7f5dcf0779ac33b3`), AACC session `501623a3-3389-440d-b5ca-ffe3651f76b2`.

- F3 Yes, a routeless Direct handoff got the wrong default. Twice. Both D&R analytics repairs were one-field changes. The second objective opens with "Targeted change to the dr-maintenance analytics deliverable". The skill has a `targeted` route (`arch-create-analytics-config/SKILL.md`, `routes.targeted: [targeted/apply-change]`). With no `route`, the injector sent `default`, which is the five-step planning path and identical to `plan`. Measured on the consumer copy with the real handoff: no route 81,573 chars, `targeted` 50,369.
- F4 Both workers fixed the mistake themselves. They ignored the planning steps and loaded the targeted subroutine from disk. One of them never saw the route text at all, because it was over the ceiling (#122). So the outcome was right by luck of the worker's judgement, and the delivered text was wrong both times.
- F5 The same would happen with dev-build-astro. 36 older Direct handoffs go to dev-build-astro with no route. Their objectives are narrow: "Fix 3 rendering bugs", "Fix squished mega menus", "Add an attorney-testimonials system", "Run `bun run build`". Under today's rule each gets `default`, 207K.
- F6 Sent routes are honored. All three named routes were logged as run.

Who writes Direct handoffs:

- F7 The orchestrator model writes them by hand. No script writes a Direct handoff for consumers. Mini-blueprint phases become Direct handoffs: the plan's `route` field is optional (`mini-blueprint-plan.md:21`), and "Phases without `route` resolve the target skill's `default` route" (`:100`). The AACC popup run shows this: three phases named a route, one did not.
- F8 The docs disagree with each other.
  - `invoke-contract.md:50`: "Route selection is not a handoff field".
  - `handoff-schema.md:72`: `route` is an optional handoff field, "Use for targeted follow-up dispatches".
  - `delegation.md:31`: for focused Astro changes "describe the change in the top-level `objective` field; the `targeted` route covers focused existing-project edits". It does not say to set `route`. An orchestrator that follows this line gets `default` (207K), not `targeted`.
  - `skill-shape-contract.md:101,111`: Direct mode is "`handoff.route` when present, else `default`", and "Direct Mode remains usable without the user knowing subroutine IDs".
- F9 Code: `inject-context.ts:107` returns `default` when there is no `blueprint`. `subroutine-registry.ts:160` and `validate-log-route.ts:176` have the same fallback. `handoff-route.ts:46-51` treats any mode other than `blueprint` as having no phase.

Callers that rely on the fallback today:

- F10 `hooks/tests/inject-context.test.ts:87-108`: three tests send a Direct handoff with no route and assert the `default` sections.
- F11 `workflow/scripts/run-effort-guard-live.ts` and `run-batch-lane-trace.ts` mention `default` and build handoffs. `run-satellite-live-replay.ts` builds blueprint handoffs (`:817-818`), so it is covered by the taken 5a, not by this fork.
- F12 Old Direct handoffs on disk have no `route`. Any re-dispatch of one would be refused under a strict rule.

## Options

- O1 Always name a route. A handoff to a skill that has a `routes:` map must carry `route`, in Direct mode too. `route: default` is allowed. Handoff validation refuses a missing route before launch, and the message lists the skill's route names. Skills with no `routes:` map are not affected. Batch stays exempt as taken.
- O2 Keep the fallback. No code change. F3 and F5 stay possible.
- O3 Middle: require a route only when the skill's `default` is whole-skill or over a size. Needs a second rule and a marker or threshold per skill.
- O4 Middle: keep the fallback but warn. A warning nobody reads did not stop F3.

Recommend O1.

- It is the rule blueprints already got in 5a. One rule for every handoff, and the fallback code goes away in all three files (F9) instead of staying for one mode.
- It removes the failure in F3 and F5 instead of relying on the worker to notice.
- The cost to the orchestrator is one field. It already sets it in 4 of 11 recent handoffs. The refusal message supplies the names, so no lookup is needed.
- "Usable without knowing subroutine IDs" still holds. A route name is not a subroutine ID, and `default` can still be chosen. It only has to be chosen on purpose.

Cost of O1:

- C1 Validation: one check in handoff validation, sharing the route lookup 5a adds.
- C2 Tests: F10 fixtures gain `route: default`. One new test for the refusal. F11 scripts get the same one-line change where they build Direct handoffs.
- C3 Docs: `skill-shape-contract.md:101,111`, `invoke-contract.md:50,148`, `handoff-schema.md:72,100,162`, `mini-blueprint-plan.md:21,100`, `delegation.md:31,40`. The fix for F8 is the same edit.
- C4 Mini-blueprint plans: `route` becomes required for phases whose skill has routes. The plan validator needs the same check, or the refusal arrives one step late at dispatch.

What breaks under O1:

- B1 The three tests in F10 until their fixtures name a route.
- B2 Re-dispatch of an old routeless Direct handoff (F12). The orchestrator adds the field and retries. No old handoff needs migration, because handoffs are written per dispatch.
- B3 A mini-blueprint plan approved before the change and run after it.

## Pitfalls

- R1 "Direct" must be detected by "no `blueprint`", not by `mode`. Real handoffs carry `mode: task`, `direct`, `full`, `prep`, `unit-execution`, or no mode.
- R2 `route: default` can become the habit that replaces the silent fallback. The refusal message should list every route name, so the narrow ones are visible at the moment of choice.
- R3 Route names carry no description. `routes:` maps a name to a list. For arch-create-analytics-config, `default` and `plan` are the same list, and nothing tells the orchestrator that `targeted` is the repair route. The names must be clear enough to choose from.
- R4 A named route does not fix size. `apply-change` was 67.7KB and `targeted` for analytics is 50,369. Both are over the 30,000 ceiling. Paging fixes that, not this fork.
- R5 `validate-log-route.ts:176` accepts `whole-skill` or `default` when checking the log's `Route:` line. Two recent logs say `whole-skill` for a `default` dispatch. Removing the fallback there needs care, or valid logs fail.

## Missing forks

- M1 Should `routes:` entries carry a one-line purpose, so the refusal message and the orchestrator can choose? Without it R3 stays.
- M2 Duplicate routes: analytics `default` equals `plan`. Is `default` allowed to be an alias, or should such skills drop one?
- M3 `delegation.md:31` tells the orchestrator to describe a focused change in `objective` and trust the `targeted` route to apply. Under any option that sentence is wrong today. It needs an owner.

## Locks

None new.
