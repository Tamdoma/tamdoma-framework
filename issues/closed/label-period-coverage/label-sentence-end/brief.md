# Brief: label-sentence-end

## What

In the shared coverage matcher (`.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/matcher.ts`), a "label: body" line is refused as a split pair only when its label holds a real sentence end. A period right before the colon ("Marine G.:") and the period of Dr, Mr, Mrs, Ms and Prof are not sentence ends. A label that is the last text on the page still counts as rendered. Both coverage checks that use this matcher, mockup and rendered page, get the result. `INDEX.md` step 10 states the new rule.

## Why

Tamdoma/tamdoma-framework#1066. A team member written `**Marine G.:** Registered Nurse…` was reported MISSING in four mockups that showed the name as a heading and the text below it. The matcher refuses any label holding a period. The operator's run needed four repair dispatches and hidden markup to pass.

## Done-criteria

1. The mockup coverage command reports a writer list item `**Marine G.:** <text of 12 characters or more>` as MATCHED when the mockup renders the name and the text as separate elements with no colon and other words between them, and as MISSING when the mockup renders the name without the text. On the base revision the first case is MISSING.
2. The same item is MATCHED when the name is the last text on the page, after the text. A mockup whose last text is `Marine Grant` instead of `Marine G.` leaves it MISSING.
3. The rendered-page coverage check reports a value `Dr. Smith: <text>` as MATCHED when the page renders both parts as separate elements with other words between them, and as MISSING when the page shows only `Smith` with the text. On the base revision the first case is MISSING.
4. A value holding a real sentence end before the colon stays MISSING when its parts appear only in different statements: `Adults only. Price: $49`, `“Adults only.” Price: $49` and `Valid for plan A. Price: $49`, each against a page showing the same opening words, then `Price $79`, then `Child price $49`, in the rendered-page check.
5. `INDEX.md` step 10 describes the rule the matcher applies.
