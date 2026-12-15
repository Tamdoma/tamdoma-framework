# Brief: homepage-keyword-route

## What

`arch-research-keywords` gains a homepage-only mode for a homepage-only walk, set by `plan-keywords.ts --homepage-only` on any route (a flag, not a fourth `--route` value, so every local-route rule still applies) and by the keyword phase handoff input `homepage_only: true`, which SKILL.md maps to the flag. It is recorded as `homepage_only: true` in `plan.yaml` and `phrases.yaml`. Under it: no keyword-ideas tasks, no term grouping, no record-phrase or service city-phrase volume task or read; region phrases keep their volume read for the homepage term. Each service keeps its record phrase as head term, in record order, with no volume. A later full run rewrites that `phrases.yaml` rather than merging into it.

Consumes: services-section (see Leaf architecture).

## Why

#936 item 3: "A homepage-only walk needs a scope that does not require volume for every offering." Today `buildPhrases` requires a volume row for every office and offering record phrase and city phrase, and ideas and grouping scale with the offerings.

## Done-criteria

1. A `--homepage-only` local plan writes no keyword-ideas tasks and no record-phrase or city-phrase volume tasks; `build-phrases.ts` completes with only the region volume answers saved and writes every service with its record phrase and category, in record order, with no volume; competition reads then plan the first `read_services_per_office` services in that order. Proof: recorded run on a fixture business with replayed DataForSEO answers through `plan-reads.ts`, red before (today it stops `ANSWER_MISSING`).
2. A full-route run over a business folder whose `phrases.yaml` came from the homepage route writes a full `phrases.yaml`, not a merge. Proof: same recorded run, second step.
3. The full route is unchanged: the same inputs give the same `plan.yaml`, tasks and `phrases.yaml` as before. Proof: the kept keyword tests (`keyword-duplicates.test.ts`, `keyword-intent.test.ts`, `ia-spine.test.ts` keyword stage) stay green.
4. `SKILL.md` names the route, when a walk uses it, and that the reads then take services in record order. Proof: the reviewing seat reads it.
