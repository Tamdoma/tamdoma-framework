# Design: keyword-order-and-names

## Binding decisions, verbatim

From issues/chart/one-office-local/forks/one-office-path.md `## Taken`, answers 1a and 3a. Answer 2a belongs to the leaf page-keys-give-office and is excluded here.

A's picks under Full autopilot, 2026-12-10, not operator words.

- 1a: DataForSEO's own order breaks volume ties in the cut. Reason: the measurement. Rejected: 1b state volume (1 of 19, paid), flat concatenation (first batch fills 287 of 300), raising the cap (the grouping model reads every term).
- 3a: allow-list of letters, marks, digits, space and `& ' + - . /`, at most 80 characters and 10 words, over every text the plan will send, all refusals listed at once by file and line. Reason: #936 item 3 and the calls. Rejected: 3b the seen characters only; refusing `/` and `+` (both accepted).

Traps avoided: the first batch filling the list, by counting place against seeds (criterion 1); re-recording Buffalo, which could reach the operator's Chrome, by criterion 2; one rename at a time, by listing every refusal (criterion 3).

Seed decision of Tamdoma/tamdoma-framework#936 (Ivan Juras, 2026-11-27), item 3 as it applies here, operator words:

> plan-keywords refuses bad service names (characters DataForSEO rejects such as `(` and `,`, or bold bullets with inline descriptions read as names) before any paid call, naming the line. It never strips them silently.

The rest of #936 belongs to the chart local-landing-services and is excluded here, its homepage-only scope included.

From issues/chart/one-office-local/forks/signposts.md `## Taken`, session direction:

A's picks under Full autopilot, 2026-12-10, not operator words: 1a 2a 3a 4a.

The session removes causes and closes dead reports first, and keeps settled rules unless their reason no longer applies. It gives up quick guard checks. Traps avoided: 1a growing stop-and-repair rounds; 2a re-sorting old noise; 3a undoing a fix by accident; 4a landing work through a false red.

Standing design: /home/ivan/.akrogon/releases/5d5312427a4438c717aaf3db9a46ff1bc753ec84/skills/chart-issues/assets/standing-design.md. Here: the allow-list is a provider limit with a named source, so a script may decide it. Criteria 1, 3 and 4 are recorded runs on hand-written inputs, red on the base. Criterion 2 uses the kept replay. No model, paid or outside call.

## Leaf architecture

- Owned: `KeywordResearchCode`, `cutIdeas`, `namedOfferings`, `offerings` and `buildPlan` with its helpers in `.claude/skills/arch-research-keywords/scripts/keyword-research.ts`; `plan-keywords.ts` and its header; step text on a refused plan in `subroutines/prep/{local,national,ecommerce}-offerings.md` and `subroutines/targeted/select-office.md`; `replayCase` and the stage 2 comment at the top of `.claude/hooks/tests/ia-spine.test.ts`; the stage 2 paragraph of `.claude/hooks/tests/fixtures/ia-spine/README.md`.
- The cut: take each code's rows with place = row index divided by the answer's seed count, order by place, keep the first of each keyword, then sort by volume with the existing stable `byValueDesc`. The A to Z key leaves the cut. `byVolume` stays for `headTerm` and the display order of terms. `candidates.yaml` stays written A to Z. `ideas_cap_per_area` stays 300. Its `source` text in `settings.yaml` stays true.
- The recordings: measured 2026-12-10, the new cut keeps 432 Buffalo terms, all among the 606 recorded, and changes nothing in the other two cases. So `replayCase` asks that the recorded terms cover today's cut instead of equalling it, and nothing is regenerated. Regenerating phrases would reorder two Niagara Falls services and reach the recorded Google reads.
- The refusal: one new code, `KEYWORD_REFUSED`, thrown from `buildPlan`, the one place that knows every text. Texts: each offering's `seeds`, each office's `city_phrases`, each region `phrase`. A part that fails by itself is listed once, not again in each text built from it: a service name with a city, a region with the main term, a solution with an industry (B). `overrides.yaml` pins and `geo_areas` are never sent, so they are not checked.
- `Named` holds no file or line today. A heading or bullet needs `file:line`; an alias its `facts/services.yaml` key; a category its `gbp-profiles.yaml` office; a region its `market.yaml` entry; the main term its `gbp-profiles.yaml` primary category (B).
- Letters and marks are matched by Unicode class, so "pūriri moth" passes. A bold bullet fails on `*` and a described one on `:`, so neither needs a rule of its own.
- Sources: DataForSEO help center, "Using symbols in keywords when setting a Google Ads task" (a partial list of refused symbols), its search-volume page (80 characters, 10 words), both read 2026-12-10, and the calls in readiness.yaml. The ideas request accepts what the volume request refuses, so a check after the ideas request is too late.
- Consumers of the changed state: `checkGroups` and the grouping model read `candidates.yaml`, which gets shorter on a site with several offices, since tied terms now rank alike at each office (C). `checkGroups` refuses a saved `groups.yaml` holding a term the cut left out, so a rerun on an existing client groups again, which step 2 of `subroutines/mapping/group-terms.md` already does; `buildPhrases` reads groups and volumes; `merge-office.ts` does not read the cut. A halt prints one line, `plan-keywords: <CODE>: <detail>`, so the list of refusals is one detail.
- Open for the plan: the relaxed replay also passes with the old A to Z cut (C). Whether the keep rule gives a reason for one step in a kept case that fails if the cut goes back to A to Z. No saved list of expected terms.
- Open for the plan: which other kept cases expect the A to Z cut or a name the new rule refuses.
- Not here: which services competition research reads, `localHeadTerm`, the integration runner, any change to a client's records.
