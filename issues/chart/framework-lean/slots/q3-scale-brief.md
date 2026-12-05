# Q3 scaling: consultant brief, 2026-12-05

You are a consultant for door A (framework repo, chart-issues, semi-autopilot). Read-only, no paid calls. Write `issues/chart/framework-lean/slots/q3-scale-<your slot>.md`, under 70 lines, plain words, each claim with path:line or a command you ran.

Operator, verbatim: "Okay, this is okay, but you need to take into account that we're going to be adding new skills and new subroutines as well. So, is this the most scalable solution? Give me your opinion and also ask the consultants. This is very important."

Context: slots/q3-split-merged.md (the plan shown: F1 fix list 2, F2 shorten subroutines, F3 split libraries by topic, a written author rule in `.claude/workflow/skill-shape-contract.md`, before/after packet sizes in review, no size cap). Loader: `.claude/skills/_shared/scripts/context-build.ts` (route -> `routes.<route>` subroutines = list 1; `context_loading.targets.subroutines.<sub>.libraries` = list 2; `always`, `targets.full`, `libraries.required` fallbacks; kit quickref/contracts fixed). Route comes from the blueprint phase `route:`.

A's opinion: the plan is a one-time cleanup kept by review, which does not scale. List 2 repeats what subroutine text already says ("Read `libraries/x.md`") and drifts (B found 13 of 18 steps listing content-separation-patterns.md never name it; `phases/layouts` names `motion-mount-guide.md` that is not listed). A proposes removing list 2: the loader takes the library paths that each picked subroutine names in its own text (file level, no section picking), so a new subroutine needs no second list and an unnamed library never loads. Possibly the same for kit quickref/contracts and `always` libraries (paste only when named).

Answer:
1. Is A right that hand-kept list 2 is the scaling problem? Measure drift across all skills with `context_loading` (listed-but-not-named, named-but-not-listed counts), not just dev-build-astro.
2. Judge A's proposal: what the loader change is (lines touched, roughly), how a reference is recognized (exact form; what about a passing mention like "do not use X", anchors `#section`, `../_shared/libraries/`, libraries naming other libraries, names in SKILL.md body or in kit files, batch skills using `batch.parent`), what existing checks or validators become deletable (look for code that checks the map), and the one-time migration size.
3. Is there a simpler or more scalable option than A's? Consider at least: keep list 2 plus a verify-time agreement check between list and text; generate list 2 from text with a script; A's derive-at-load; doing nothing beyond the cleanup. Pick one and say why for a framework that keeps adding skills and subroutines.
4. Does it fit the operator's deterministic-code rule (deterministic only for objective yes/no facts that matter, never frustrating work)? Name the failure mode that could block real work and how it is avoided.
5. What else breaks at scale here that A missed (list 1 growth, duplicated libraries across skills, `_shared` libraries, batch writer copies)?

Research: one practitioner source from 2026-08 to 2026-12 on how agent skill frameworks declare or discover the reference files a step loads (manifest list vs links in the text), with date and quote.
