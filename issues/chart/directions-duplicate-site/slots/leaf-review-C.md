# Leaf review: directions-duplicate-site, slot C

Disagreements only. Weakest first, strongest last.

## G1: number of repeat lines for three or more rows

Brief What fixes it: "each row after the first for the same configured site adds one violation" (brief.md, What). Design's copied L1 says the same, then ends "and the leaf does not fix a number of lines" (design.md, Binding decisions, verbatim). For three rows of one site the brief gives two identical lines and L1's last clause allows one line per site. No criterion covers three rows, so a planner-written test can pin either reading.

Exact change: add one sentence under "A's picks at leaf drafting" in design.md: "Line count: brief What fixes one line per row after the first; L1's 'does not fix a number of lines' clause is superseded." Keep the copied fork text unchanged.

## G2: gate description edit can silently drop the other refusal clauses

The current `description` in `.claude/skills/design-satellite-homepage/verification-gates.json` names three refusal classes: naming the client/brand/domain, duplicating a direction, and failing set-exact site coverage. Criterion 5 and brief What only require the repeat outcome and accepted variation, and neither states whether the existing clauses stay. The only gate test, "the gate file binds this check to the network-plan route" in `test/homepage-directions.test.ts`, asserts `routes` and `blocking` only, so replacing the whole description with the repeat statement passes every criterion and test while deleting the other two clauses.

Exact change: in brief What, extend the description sentence to: "The gate's `description` keeps its existing client/brand/domain and duplicate-direction clauses, and its coverage clause states what this refusal prevents and the variation it accepts."

## G3: criterion 3 does not name the inputs that prove the chain plan passes

Criterion 3 names only the plan file. The real command needs three inputs: `main` in `check-homepage-directions.ts` requires a directions path, a config path and a network root, and reads `<network_root>/<site_id>/03-ia/sitemap.json` per config site. The drafts never name the chain fixture's config or network root, and design's standing-design paragraph instead points tests at "temporary network directories". Readiness proof 1 records the limit that the chain plan was proven by a pure call with kinds derived from the plan, not by the CLI against the fixture's sitemaps, so the criterion's pre-existing key part rests on that proof's stated limits. Command I ran at HEAD `7f6b9be9a4`: `bun .claude/skills/design-satellite-homepage/scripts/check-homepage-directions.ts .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/design-plan/homepage-directions.json .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/seed/control/satellite-network-config.json .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/seed/sites` exited 0.

Exact change: in design Leaf architecture, name that config path and `seed/sites` network root as criterion 3's CLI inputs (read-only, outside owned surfaces), and record the exit 0 run above in readiness proof 1 so the proof no longer rests on derived kinds.

## G4: "each criterion's test fails on the base" is false for criteria 3 and 5

Design's standing-design paragraph states: "this is a bug fix, so each criterion's test fails on the base and passes after". Criterion 3 passes on the base today: readiness proof 1 records the chain plan valid in file order and reversed at `7f6b9be9a4`, and the CLI run in G3 exited 0 on the unmodified plan. The same paragraph then states criterion 5 "gets no test", which contradicts "each criterion's test". An implementer applying fail-first to criterion 3 will chase a red that cannot exist. `standing-design.md` only requires the bug-fix test to fail before and pass after, not every criterion.

Exact change: replace that sentence with: "this is a bug fix, so the repeat tests for criteria 1, 2 and 4 fail on the base and pass after; criterion 3 is a regression guard that passes on the base and must stay green; criterion 5 gets no test."
