# Brief: opening map for chart anchor-scroll-settle (seat B, C or D)

You are a chart consultant for /home/ivan/Work/infra/tamdoma/framework. Map the intake independently. Do not read any other seat's map.

## Reading rule

Read process text by named section: locate a section before reading it, batch independent reads with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable. The full source is allowed when the source is the subject of the work. Name sections, never line ranges. Choose your own evidence.

## Intake

/home/ivan/Work/infra/tamdoma/framework/issues/chart/anchor-scroll-settle/INTAKE.md

## Locks (session signposts)

/home/ivan/Work/infra/tamdoma/framework/issues/chart/anchor-scroll-settle/forks/signposts.md, section Taken. 1a systems lens: name the stock (the page's scroll position and the anchor-state reading), the flows (fragment navigation, the browser's scroll, the screenshot and EXPR_ANCHOR_STATE read), and the loop (a measurement taken before the state settles fails a correct design, so designers remove smooth scroll to suit the check); prefer making the measurement read settled state with the existing navigation and wait helpers over adding a timer or a new check. Signposts finding carried: captureScrolled in the same file shares captureAnchor's read-immediately-after-scroll shape and belongs in this check (C). 3a the rendered page decides; never widen what passes (a target that is truly hidden must still fail). 4a no client .spec; renderer bundles frozen. 7a existing sites pass on rerun. Any live browser proof must be local.

## Live surfaces (start here, go wider as needed)

- `.claude/skills/_shared/libraries/page-measure.mjs` (`captureAnchor`, `captureScrolled`, `EXPR_ANCHOR_STATE`, `navigateTab` and its same-document wait logic)
- callers: test-rendered-satellite-batch, network-review-verify, the browser-core adapter
- the review contract's stance on smooth scroll (rendered-review units)
- existing page-measure tests and local Chromium availability

## Task

A territory map in under 80 lines:
1. the material forks (questions whose answer changes the fix), each with the options you see, your pick, its reason and cost;
2. what each option could break or invite later, not only now;
3. practitioner questions and pitfalls; any external operation the fix would call (it needs a real proof call before handoff);
4. evidence with tier (operator, practitioner, better-than-training for inspected code, model-knowledge), file and function, date read;
5. fog: anything material you cannot yet state as a question.

## Return

Write to exactly: seat B /home/ivan/Work/infra/tamdoma/framework/issues/chart/anchor-scroll-settle/slots/map-B.md, seat C /home/ivan/Work/infra/tamdoma/framework/issues/chart/anchor-scroll-settle/slots/map-C.md, seat D /home/ivan/Work/infra/tamdoma/framework/issues/chart/anchor-scroll-settle/slots/map-D.md. Then run exactly one shell command: `hc send t3k "done <your seat letter>: <your return path>"`. Edit no other file.
