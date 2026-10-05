# Round request: scope (K2) and IA checker shape

You are a peer slot. Read: `INTAKE.md`, `CHART.md`, `forks/conservation-proof.md` (all answers), `forks/scope.md`, `slots/map-merged.md` (K2, K3, K6, section 3). Locks and operator words are in those files. Do not read any other slot's `scope-*.md` or `ia-check-*.md`.

## Task 1: final-shape check (answer round 2, 1a)
Operator chose one new small output checker for arch-create-ia. Proposed shape, disagreements only with file:line:
- A Bun script in `.claude/skills/arch-create-ia/scripts/` run on a fresh deliverable (`handoff.outputs.deliverable_path` and the navigation companion, `SKILL.md:329`). Exit 1 with findings on failure.
- It checks only exact rules from the skill's own contracts: the site tree parses per the Tree Format (`kit/contracts.md`, `subroutines/output/site-tree-diagram.md`), URLs unique, no page is its own child, every TYPE and pageType is in the registry for the detected scope, slug format, URL depth within the scope's limit, no category pages unless the category rule allows them.
- Its rules are read from the skill files at run time where the skill already has a parsed table, so rule text and checker cannot drift. Otherwise the checker cites the line it encodes.
- One fixture before/after pair for its own test. Built in the pilot leaf, before the rewrite, and run on the HEAD skill first (2a).
Also: name the smallest real input for the 3+3 runs (route, business), and any rule above that is not exact enough to script.
Write `slots/ia-check-<SLOT>.md`.

## Task 2: blind round on K2 scope
For each open scope item give options, a recommendation, research (tier, source, date) and pitfalls with what removes them:
1. Blueprints (`.claude/workspaces/*/blueprints/`) and `.claude/workflow/` docs: in or out? Who reads them (main session vs fork), size, test pins, #122 overlap.
2. Authoring surface (`_template`, `meta-create-skill`, `meta-update-skill-subroutines`, `_principles/principles-meta.md`, `skill-shape-contract.md`): in scope? (timing is a later fork)
3. Client-facing text inside skills (AskUserQuestion wording, deliverable templates, report templates): rewrite, or keep byte-stable?
4. Stale domain facts inside skills (example: `rel=next/prev` pagination advice, duplicate-content penalty reasons): does "modernised" include correcting them, or only the model-facing wording?
5. Any scope item the map missed.
Write `slots/scope-<SLOT>.md`.

Write only your two output files. Edit nothing else.
