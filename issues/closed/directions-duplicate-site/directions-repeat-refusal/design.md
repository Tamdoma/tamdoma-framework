# Design: directions-repeat-refusal

## Binding decisions, verbatim

From issues/chart/directions-duplicate-site/forks/duplicate-row.md.

Taken: Operator's answer, 2026-11-13T12:14:55Z, in door t3k, verbatim: `c2 - all recommended | c3 1a | c4 1a 2a 3a - loosen the themes, don't make it too strict | I created the API key`. "c3 1a" = `directions 1a` (re-presented that day in plain words; consultants B, C, D blind-picked 1a). Refuse a repeated `site_id` in the existing coverage block of `validateHomepageDirections`, naming the site. Added from C's blind check: the message says to delete one row, not only which site.

Option chosen, as drafted for the slots: 1a Refuse it. In the existing coverage block of `validateHomepageDirections`, a repeated `site_id` becomes a violation that names the site and asks for one complete row. The array shape, the CLI, the gate and rule 1 of `network-plan.md` stay as they are.

Option chosen, as presented to the operator: **1a (recommended)** Refuse the file, name the site and ask for one row. Reason: the file then means one thing, and every check and the next step read the same row. About three lines in the existing check. No new check, no new instruction text, free to prove. Cost: a file whose later row would have worked is sent back once for a fix.

Foreclosed: 1b (make "the later row wins" the rule; a row added by mistake replaces a good one without a word, and the writer's rule text changes) and 1c (change nothing and close #596; an ignored row can still get a good plan refused). An object keyed by `site_id` in place of the array is off route: `JSON.parse` keeps the last of two equal keys without a word, so the repeat is hidden, not refused.

Pitfalls avoided, as presented: A fix that only compares row counts would miss a repeat next to a missing site, so the work order states the result per site. The message tells the fixer which site and that one row must remain, and the fixer picks the row by judgment. Other problems in the same file are still listed in the same refusal. A network still being built that holds a repeat goes back to the plan step once. Live networks are not touched.

Leaf shape, from the fork's Findings (A,B unless tagged):

- L1 In the coverage block of `validateHomepageDirections`, a repeated `site_id` adds a violation that names the site and asks for exactly one complete row. Collected with the other violations, no early return. (B, rebuttal R2) one line for each occurrence after the first, by filling the existing `directionIds` Set while walking the entries. No second Set, no count table, no row positions, and the leaf does not fix a number of lines.
- L2 Results the leaf shows: two otherwise valid rows for one site are refused by the CLI (exit 1) and by prep (plan-only handoff with the same line in `directions_violations` and in the spec's `violations`). No successful return holds two rows for one site. Any row order with one row per site passes, the committed chain plan included. Other violations in the same file are still listed. (B) a repeat together with a missing site reports both. (B) once the repeat is replaced by one row, the next prep run goes on to the site work.
- L3 (B) No test pins the whole English sentence. It shows the line names the site and the one-row remedy, and that the CLI line and the handoff line match.
- L4 (B, A agrees) Repair: the worker picks one complete intended plan for the named site by judgment and leaves other sites alone. It is not told to keep the last row. No new instruction text, rule 1 and Repair mode in `network-plan.md` already cover it.
- L5 The keep statement (outcome prevented: a site's plan picked by row order, a mixed returned row, an unused row bending the spread counts; accepted variation: any row order with one complete row per site). One place only, no registry, no comment format, no presence check.
- L6 (B) The leaf reports dispatch inputs only. It does not claim a model repairs in one attempt and does not claim no client run was ever affected.

A's picks at leaf drafting, under full autopilot, 2026-11-13, not operator words:

- L5 place (A,D agree): the `description` of the gate `homepage-directions-valid` in `verification-gates.json` (A's map position over B's code comment). Reason: the description already states what the gate refuses ("fails set-exact site coverage"), so the statement sits where a reader of the gate looks, and no comment is added (signposts 3a, fewer parts). B's rebuttal did not hold the comment.
- Line count (A,C): one line per row after the first for the same site, as brief What says, which is L1's mechanism (B, rebuttal R2). L1's closing clause "the leaf does not fix a number of lines" is read as: no test is required for three or more rows. It does not allow one line per site.
- Scope of the repeat line: configured sites only. A `site_id` the config does not list keeps its single existing "direction for unknown site" line, because "keep one row" is wrong advice for a site that should have no row. Reason: the message must not tell the fixer to keep a row it must delete.

Session signposts carried (issues/chart/form-delivery/forks/signposts.md, Taken, 2026-11-12): 1a remove a whole class of failures first, and of two fixes the one that leaves fewer parts wins; 3a the same job with fewer parts, guards go with the part they guarded; 4a every change to what blocks is the operator's decision (given here by `directions 1a`); 5a proofs are free and local here; 6a fix forward, a network still being built receives the fix, live networks are not migrated.

Locks kept: satellite-homepage-design variety-gate (a network direction plan before the site workers), directions-variety-axes (lockup and pinning spread), kind-arrangement-spread (arrangements per page kind). The refusal sits in the coverage block and leaves all three as they are.

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation here: this is a bug fix. The repeat tests for criterion 1, criterion 2's first sentence and criterion 4's repeat line fail on the base and pass after. Criterion 3, criterion 2's second sentence and criterion 4's other-problems half already hold on the base and must still hold after: they guard the accepted variation and are not red-first (A,B,C,D). Criterion 3's chain-plan clause is proven by the existing spine case "the widened directions fixture is committed, labelled hand-written, and passes the real check" in `.claude/workspaces/seo/satellite-network/test/homepage-chain-spine.test.ts`, which runs the real check over the committed plan with its seed config and sites. The leaf adds no second chain-plan case; its own case covers a reordered file (A,D). Tests run the real `check-homepage-directions.ts` command and the real `design-prep.ts` over temporary network directories, as the existing tests in `.claude/skills/design-satellite-homepage/test/` already do; no external operation, no model call, no recording, no new machinery. No test pins the whole sentence (L3). The CLI prints `<directions path>: <violation>` and prep stores the bare violation, so a test comparing them strips the path prefix, as the existing prep cases do (A,D). The gate description statement (L5) is required work under What, not a done-criterion, because a test asserting description words would be a vanity test and no code reads the description; review reads it in the diff (A,C,D).

## Leaf architecture

Owned surfaces:
- `.claude/skills/design-satellite-homepage/scripts/check-homepage-directions.ts`, `validateHomepageDirections` coverage block only.
- `.claude/skills/design-satellite-homepage/verification-gates.json`, the `homepage-directions-valid` gate `description` only, keeping its client/brand/domain and duplicate-direction clauses (A,C).
- The existing tests under `.claude/skills/design-satellite-homepage/test/` where the proof cases land.

State this changes: a successful `validateHomepageDirections` return now holds at most one row per configured site, and a repeat becomes one more entry in `violations`.

Consumers that rely on it:
- `design-prep.ts` top level: on `valid: false` it calls `emitPlanOnly(validation.violations)`, which writes `directions_violations` through `planHandoff` and the plan spec's `violations`. Reused as is; observed at `7f6b9be9a4` by the existing prep test that carries a violation into both fields.
- `design-prep.ts` `directionBySiteId` Map: built from the validated list; with one row per site its last-row-wins behavior no longer matters. Unchanged.
- The network-plan worker in Repair mode (`subroutines/units/network-plan.md`): it rewrites only the entries a violation names. A repeat line names one site, so the worker cuts that site's rows to one by judgment (L4). No text change.
- `check-design-instructions.ts` and `design-instructions.test.ts` read `network-plan.md` rules and the Repair mode paragraph; both unchanged because the text is unchanged.

Read-only inputs outside the owned surfaces (A,C,D): the chain fixture plan `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/design-plan/homepage-directions.json`, its config `.../homepage-chain/seed/control/satellite-network-config.json` and network root `.../homepage-chain/seed/sites`, and the spine test that reads them. The leaf changes none of them.

Path to built networks (signposts 6a): a consumer receives the changed script through framework update, and `design-prep.ts` validates the stored `00-network/homepage-directions.json` on every run before any site handoff. A network still being built whose stored file repeats a site goes back to the plan step once at its next prep run (criterion 2 proves this on a network with a stored file). A live network runs no prep and is not touched.

Exclusions with their owners: rule 1 and Repair mode text in `network-plan.md` (unchanged, L4); the config-side repeat of `sites` in the network config (off route, config owner, candidate for framework-check-review); the three shared-script repeat gaps in `_shared/scripts/` (off route, framework-check-review); an object keyed by `site_id` (off route); spread, kind and token checks in the same function (unchanged).

Report (L6): the implementation report states what dispatch and prep now receive. It does not claim a model repairs a repeat in one attempt, and it does not claim no client run was ever affected.
