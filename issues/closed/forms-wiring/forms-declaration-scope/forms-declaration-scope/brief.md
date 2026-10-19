# Brief: forms-declaration-scope

## What
forms-declaration (`.claude/skills/dev-build-astro/subroutines/finalize/forms-declaration.md`) always writes forms.yaml. A fresh empty run writes `forms: []`. A run on an existing document keeps its declarations. offers.yaml stays an output of the offer route only. A missing `form_entries` block fails, while an explicit empty block passes with zero provider requests (A,B).

## Why
Both output sensors require every declared output (`validate-handoff-schema.ts:286-371`, `deliverable-verification.ts:95-130`), while the subroutine writes nothing when empty (`forms-declaration.md:55`). No-form sites fail today (#245).

## Done-criteria
1. A fresh site with an explicit empty block writes a valid forms.yaml with `forms: []`, passes both output sensors and makes zero provider requests.
2. A site whose forms.yaml already holds declarations, run with an explicit empty block, keeps every earlier declaration.
3. A finalize log with no `form_entries` block fails the declaration by name and writes nothing.
4. A site run without `offer_slug` writes no offers.yaml and still passes the sensors. The offer route still updates offers.yaml as today.
5. A real declaration session at this leaf's head shows criteria 1, 2 and 4, recorded with revision, date and command.
