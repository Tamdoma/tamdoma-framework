# Brief: opening map for chart site-package-check (seat B or C)

You are a chart consultant for /home/ivan/Work/infra/tamdoma/framework. Map the intake independently. Do not read any other seat's map.

## Reading rule

Read process text by named section: locate a section before reading it, batch independent reads with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable. The full source is allowed when the source is the subject of the work. Name sections, never line ranges. Choose your own evidence.

## Intake

/home/ivan/Work/infra/tamdoma/framework/issues/chart/site-package-check/INTAKE.md

## Locks (session signposts)

/home/ivan/Work/infra/tamdoma/framework/issues/chart/site-package-check/forks/signposts.md, section Taken. Most relevant: 2a fix at the reading layer, renderer changes ship as new versions with pin-bump consequence; 4a the pinned version (a structured record) decides; 5a frozen renderer bundles are never edited, no client .spec edits.

## Live surfaces (start here, go wider as needed)

- .claude/skills/_shared/scripts/check-site-design.ts (contact profile and validateSitePackage call, render-rule block, checkPackageRender, checkPackagePagesRender)
- .claude/skills/dev-render-satellite/renderers/ (frozen versions, render.js package validator)
- .claude/skills/dev-render-satellite/scripts/render-sites.ts (resolveRendererVersion), run-sites.ts, renderer-upgrade.json handling
- .claude/skills/_shared/libraries/satellite-vocabulary.ts (CONTACT_FIELD_PROFILES)
- dev-render-satellite phases/run.md (upgrade description)

## Task

A territory map in under 80 lines:
1. the material forks (questions whose answer changes the fix), each with the options you see, your pick, its reason and cost;
2. what each option could break or invite later, not only now;
3. practitioner questions and pitfalls; any external operation the fix would call (it needs a real proof call before handoff);
4. evidence with tier (operator, practitioner, better-than-training for inspected code, model-knowledge), file and function, date read;
5. fog: anything material you cannot yet state as a question.

## Return

Write to exactly: seat B /home/ivan/Work/infra/tamdoma/framework/issues/chart/site-package-check/slots/map-B.md, seat C /home/ivan/Work/infra/tamdoma/framework/issues/chart/site-package-check/slots/map-C.md. Then run exactly one shell command: `hc send t3k "done <your seat letter>: <your return path>"`. Edit no other file.
