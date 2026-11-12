# Brief: page-brief-construction

## What

The fields of a page brief that come from the plan are computed in one place. Prep (`prepare-briefs.ts` `briefJson`) and verify's repair step (`verify-network.ts` `repairBrief`) both use it. A repair brief then differs from a prep brief in three named ways only (A,B): it keeps the ranked window the saved brief fixed, it reads the records as they are now, and it carries the repair-only fields `topic_bindings` and `update`.

Today verify builds a repair brief in three ways: it copies the saved prep brief, or it builds a page brief by hand when no prep brief is saved, or it builds a dilutor-choice brief by hand. The hand-built ones carry `dilutors: []` and their own version of the identity and voice fields, and a block of overrides after the three branches refreshes some fields and not others.

This leaf changes what the repair writer reads in a brief. It claims the brief's content, not what a model does with it, and runs no model session.

## Why

Two scripts building one brief differently is a failure class this chart's map found twice in delivered fixes (#572, brief-plan-projection). The open case: prep gives the writer the page's assigned dilutors, and a repair brief built without a saved prep brief gives an empty list. The repair writer is then told nothing about a link the checker requires (`DILUTOR_LINK_MISSING`), so the repair cannot converge. One construction removes the class: a field added to the brief reaches create and repair together.

## Done-criteria

1. For a page with assigned dilutors and no saved prep brief, the repair brief verify writes carries those dilutors. Before this leaf it carries an empty list.
2. For every page kind the fixture network holds, each shared field of the repair brief has the value the one construction gives from the current records (plan, sitemap, persona, direction file, provider dossier) and the page's fixed window. This holds when a prep brief is saved and when none is. The repair-only fields `topic_bindings` and `update` are outside this claim. (A,B)
3. A repair keeps the ranked window that the saved briefs fixed and never draws a new one. When another record changed after prep ran, the repair brief carries the current value. A site with no direction file still gets its repair brief, without a direction, as today. The leaf does not claim that saved prep briefs are rewritten. (A,B)
4. A repair brief for a page unit built from a saved prep brief, one built without it, and a dilutor-choice repair brief all pass the existing page brief schema (`page-brief.schema.json`, which permits the kind `dilutor_choice`). No second schema is added. (A,B)
5. Prep writes the same briefs as the leaf's base writes for the same inputs, byte for byte. (A,B)
6. A field changed in the one construction changes the prep brief and the repair brief together.
