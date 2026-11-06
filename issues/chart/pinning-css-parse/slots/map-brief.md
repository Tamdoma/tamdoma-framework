# Brief: opening map for chart pinning-css-parse (seat B, C or D)

You are a chart consultant for /home/ivan/Work/infra/tamdoma/framework. Map the intake independently. Do not read any other seat's map.

## Reading rule

Read process text by named section: locate a section before reading it, batch independent reads with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable. The full source is allowed when the source is the subject of the work. Name sections, never line ranges. Choose your own evidence.

## Intake

/home/ivan/Work/infra/tamdoma/framework/issues/chart/pinning-css-parse/INTAKE.md

## Locks (session signposts)

/home/ivan/Work/infra/tamdoma/framework/issues/chart/pinning-css-parse/forks/signposts.md, section Taken. 1a systems lens: name the stock (the package stylesheet's rules), the flows (every static reader that parses package CSS: checkPackagePinning and any sibling regex CSS readers in site-design.ts and the package checks), and the loop; prefer one shared CSS rule reader (or an existing parser dependency) over another regex patch, and check whether a duplicate reader exists to delete. Signposts finding carried: #552 stays a static parse fix and adds no browser; browser truth for pinning already exists downstream in page-measure.mjs JS_PINNED_COVER (C). 3a records decide, never widen what passes (a header that is not sticky must still fail). 4a no client .spec; renderer bundles frozen. 7a an existing package passes on rerun.

## Live surfaces (start here, go wider as needed)

- `.claude/skills/_shared/libraries/site-design.ts` (`checkPackagePinning`, any other CSS parsing in the package validators)
- `.claude/skills/_shared/scripts/check-site-design.ts` (the pinning call), the frozen-bundle prepare path
- installed CSS parsing dependencies in package.json (inspect, do not guess)
- `.claude/skills/_shared/libraries/page-measure.mjs` `JS_PINNED_COVER` (downstream truth, for reference)

## Task

A territory map in under 80 lines:
1. the material forks (questions whose answer changes the fix), each with the options you see, your pick, its reason and cost;
2. what each option could break or invite later, not only now;
3. practitioner questions and pitfalls; any external operation the fix would call (it needs a real proof call before handoff);
4. evidence with tier (operator, practitioner, better-than-training for inspected code, model-knowledge), file and function, date read;
5. fog: anything material you cannot yet state as a question.

## Return

Write to exactly: seat B /home/ivan/Work/infra/tamdoma/framework/issues/chart/pinning-css-parse/slots/map-B.md, seat C /home/ivan/Work/infra/tamdoma/framework/issues/chart/pinning-css-parse/slots/map-C.md, seat D /home/ivan/Work/infra/tamdoma/framework/issues/chart/pinning-css-parse/slots/map-D.md. Then run exactly one shell command: `hc send t3k "done <your seat letter>: <your return path>"`. Edit no other file.
