# Map brief: built-output-gates

You are a consultant on a chart door (chart-issues skill). Your slot letter is in the prompt that sent you here (B, C, D or E). Work alone and read-only: edit no repo file except your own return file.

## Task

Write an independent territory map for the chart `built-output-gates`, then blind notes for each fork you would put to the operator. Your map is your own view, not a review of anyone else's. Do not read any `map-*.md` file in this chart's `slots/` folder other than your own return; another seat's map is excluded until all seats finish.

1. Reproduce each of the nine seeds at framework head (`/home/ivan/Work/infra/tamdoma/framework`, branch main) by inspection or a scratch fixture run in your own temp directory. Say for each seed: still reproduces, partly fixed (what is left), or fixed (by what commit). Known: `aef9445676` (architecture-source-checks) deleted architecture Checks 10, 12, 13 and let Check 8 accept `mdInline`, so #647 is partial at head.
2. Find the root mechanisms behind the nine seeds. Group seeds by mechanism, not by file. A plain point defect stays its own item.
3. Systems pass (operator instruction, verbatim below): name the stocks, flows, reinforcing loops and balancing loops behind these gates, and what to remove or simplify so the class of defect stops, not just these instances.
4. Propose the forks: the questions whose answers change the leaves, in the order you would take them, next first. For each fork give blind notes with these five parts:
   - your pick with its reason and cost;
   - each rejected option with its reason;
   - the evidence with tier (`operator`, `practitioner`, `better-than-training`, `model-knowledge`), source path or URL, and the date read;
   - the pitfalls over the work's lifetime and what removes each (a part of the option, a charting probe, a done-criterion, a model's recorded choice, or a named operator step);
   - any question the fork should ask and does not.
5. Propose the leaf split: one leaf per root mechanism with independently checkable outcomes, seeds as proof cases (signpost 7a). Name each leaf's owned files, what it deletes, and any real `blocked-by` (actual dependency only, never file overlap).
6. Name every outside operation a leaf would call (none is expected) and every pre-existing thing a done-criterion would rest on (an existing fixture, checker or test runner), so the door can probe it.

Keep the return compact: about 1500 to 2500 words, plain sentences, file:line citations at head.

## Inputs

- Intake (all nine seeds verbatim, operator messages): `/home/ivan/Work/infra/tamdoma/framework/issues/chart/built-output-gates/INTAKE.md`
- Session signposts and their answers (locks): `/home/ivan/Work/infra/tamdoma/framework/issues/chart/built-output-gates/forks/signposts.md`, sections `## Taken` and `## Needs`
- Live surfaces at head (start here; follow references as needed):
  - `.claude/skills/dev-build-astro/scripts/verify-nav-closure.js` and its self-test cases (#646, #662)
  - `.claude/skills/dev-build-astro/verification-gates.json` and `.claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md`, `pre-page-gate.md`
  - `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js` Checks 16, 18, 19 and the pre-page probe build (#647)
  - `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/data-extractor.ts`, `route-pairing.ts`, `.claude/skills/dev-build-astro/scripts/approved-page-data.js` (#651)
  - `.claude/skills/dev-build-astro/scripts/verify-href-gate.js` `frontmatterPrerendered` and any other frontmatter fence readers (#654)
  - `.claude/skills/dev-build-astro/scripts/verify-schema-conformance.js`, `.claude/skills/_shared/libraries/file-route/`, `.claude/skills/_shared/libraries/meta-slice/index.js`, `.claude/skills/_shared/libraries/schema-plan/index.js`, `.claude/skills/test-audit-technical-seo/subroutines/planning/ecommerce-schema-recommendation.md` (#655, #660)
  - `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro`, `kit/typed-header-template.astro`, `kit/emdash/pattern-emdash-layout.astro`, `scripts/lib/architecture/motion-check.js`, `scripts/migrate-to-baseline.js`, `scripts/verify-mockup-prefix.js`, `libraries/motion-mount-guide.md`, `libraries/astro-syntax-quickref.md` (#657)
  - `.claude/skills/test-audit-technical-seo/scripts/map-sitemap-membership.ts` (#683)
- Grounding: `/home/ivan/Work/infra/tamdoma/framework/docs/reference-index.md` and `/home/ivan/Work/infra/tamdoma/framework/learnings/LESSONS.md` (search it for the gates above; do not read it whole)
- Standing design rules the leaves must follow: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`

## Locks (session signposts, A's picks under full autopilot)

- 2a: a gate, check, copy or test that cannot prove its claim or restates a contract owned elsewhere is deleted by default, naming what still catches that failure. Repair only when the gate is the only owner of a real property and can read the evidence for it.
- 3a: a new check needs a named owner, the evidence it reads, a failure that matters and the recovery the user runs, and it reads the one source instead of a copy.
- 4a: gate self-tests prove a gate with one correct case passing and one broken case failing, judged on the property; a test pinning the current literal is rewritten or deleted.
- 5a: a check runs only on evidence the site can have; a missing artifact gets a named recovery command or a recorded skip, never a silent pass and never a dead end.
- 6a: each seed is reproduced at head before it becomes a leaf.
- 7a: one leaf per root mechanism; seeds are proof cases.
- Hard limits: client repos are read-only; no live client writes, deploys or paid calls; committed fixtures use scrubbed synthetic domains.

## Operator instruction (message 4, verbatim, scope every map of this session)

"Make the consultants and yourself check if there are systemic issues and if something needs to be simplified Or cut down so that the system could work better. Think about it as a system stinker. Look at all the reinforcing and balancing loops and all of the stock and flow analysis to find the actual problems so the essence gets fixed and these don't pose future problems."

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work (the gate scripts above are the subject; read them as needed). Reads name sections, never line ranges, for process text.

## Return and report

1. Write your return to `/home/ivan/Work/infra/tamdoma/framework/issues/chart/built-output-gates/slots/map-<your slot letter>.md` (for example `map-B.md`).
2. Then run: `hc send t1xr "done <your slot letter>: <your return path>"`
