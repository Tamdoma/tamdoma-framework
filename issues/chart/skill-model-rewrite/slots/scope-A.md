# Slot A: K2 scope (blind)

Read 2026-10-05 at HEAD `debdc6494`. Sizes are JavaScript string length, LF. Paths are under `.claude/`.

## 1. Blueprints and workflow docs

- S1 Size: blueprints 12 files, 432,896 characters (the four website and landing blueprints are 82K-97K each). Workflow markdown 35 files, 278,259. Other workspace markdown 51 files, 509,743.
- S2 Who reads them: the main session, not skill workers. `inject-context.ts` resolves the route from the blueprint phase but does not inline blueprint text. `workflow/orchestrator.md` (141 lines) links blueprint-call and mini-blueprint-plan docs for the main session.
- S3 Test pins: 21 files under `hooks/tests/` reference `blueprints/` or `workflow/`. Blueprints hold phase routes, `invokes_blueprint:`, checkpoints and gates (`local-business-website.md:627-631`). These are parsed or asserted, not prose.
- S4 #122 overlap: paged-injection and extension-routes change how context reaches sessions. Rewriting the docs that describe that flow while those leaves are open collides (K9).
- S5 Recommended: out of this chart. A separate later chart, after #122 lands, with its own proof (no model run reaches a blueprint end to end cheaply). Pitfall: if left in, the 4a audit doubles in size for text the user did not name ("skills").

## 2. Authoring surface

- S6 `_template` (25,073), meta-create-skill (84,437), meta-update-skill-subroutines (74,329), `_principles` (16,476).
- S7 Recommended: in scope, rewritten first. They generate future skills. If they keep 4.x-era emphasis (`_template/SKILL.md:221,238,240`), every new skill brings it back and the rewrite decays. They are skills, so 1a-4a apply unchanged.
- S8 Pitfall: `_principles` is read by every skill in its prefix. A wording change there is a change to all of them. Treat it as shared text (K7), rewritten once with its own audit.
- S9 Pitfall: the template and `scan-skill-shape.ts` must agree. A template change that the scanner rejects fails `skills:scan` on every new skill.

## 3. Client-facing text

- S10 Text a client reads verbatim: prompt templates, copy kits, AskUserQuestion wording (15 skill markdown files use AskUserQuestion), report templates.
- S11 Recommended: byte-stable unless a contradiction fix (K4) or a stale-fact fix touches it. Rewriting it changes the product, not the instruction. It also breaks hash pins (write-satellite-publish-cadence prompt templates, C D9 in run-shape-C.md).
- S12 Pitfall: the line between "instruction to the model" and "text the model copies out" is not marked in files. The rewriter needs a list per skill before starting, or the audit finds changed client text after the fact. This is K3.

## 4. Stale domain facts

- S13 Example found: `rel="next"`/`rel="prev"` pagination.
  - `skills/arch-create-ia/libraries/ecommerce-ia-guide.md:227,237-238` says the tags "signal page sequence to search engines".
  - `skills/test-audit-technical-seo/subroutines/validation/ecommerce-seo-validation.md:190` makes it a check: "Both present on intermediate pages".
  - `workspaces/website/blueprints/ecommerce-website.md:691,1033` offers it as a strategy.
  - `skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md:114` maps crawler columns. That is data, not advice, and stays.
  - Source: Google Search Central, "Pagination, incremental page loading" (updated 2025-12-10, read 2026-10-05): "Google no longer uses these tags, although these links may still be used by other search engines."
- S14 Under 1a the rewrite must keep this rule, because it is a proposition. So the rewrite cannot fix stale facts by itself. A stale fact needs its own decision.
- S15 Recommended: not in the rewrite. Stale facts found during the rewrite go to a list with file, line and source. Each is fixed as its own small change, before or after that skill's rewrite, never inside it. Reason: a fact change inside a rewrite diff makes the 4a verdict "meaning changed" on purpose, and the auditor cannot tell an intended change from a loss.
- S16 Pitfall: "stale" needs a dated outside source each time. Without one, a model replaces a correct fact with its own training belief (SkillsBench: self-generated skill text -8.1 pp).

## 5. Missed

- S17 Extensions (5 files, 11,290) and `hooks/` docs: small, out unless a skill injects them.
- S18 Fixtures, generated slots, runtime data, third-party docs: out (already agreed in `forks/scope.md`).
- S19 meta-batch-slot-6 to -10: no text to rewrite (C D1). Out.

## 6. Result

In: 92 skills minus 5 empty slots, plus the authoring surface first. Out: blueprints and workflow docs (later chart), client-facing text (byte-stable), stale facts (own fixes with a dated source).
