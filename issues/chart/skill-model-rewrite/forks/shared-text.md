# Fork: shared text and dedupe reach (K7)

## Question
When may a rewrite remove a duplicate whose other copy sits in a different file? When are `_shared` and `_principles` rewritten relative to the skills that read them? May text move into a shared file (carried from forks/protected-text.md 5a)?

## Carries
Locks: every proposition stays, moved text is no saving (forks/conservation-proof.md 1a, 3a). The 4a audit renders each route before and after to confirm moved facts arrive (conservation-proof.md 4a). No protected span leaves its file, no skill file merged, split or renamed, shared-text moves go to K7 (forks/protected-text.md 5a). Route-named subroutine files are frozen (forks/leaf-shape.md 1a). Every `_shared` and `_principles` file has one owner unit (leaf-shape.md 2a restatement). New pointers only to always-injected files (forks/model-style.md rule set, G3). Map: slots/map-merged.md K7, E10. Only an actual dependency orders work (chart-issues Drain).

## Findings
Round 10, single slot (A), main `852bf22ef`, read 2026-10-05.
- better-than-training, `.claude/skills/_shared/scripts/context-build.ts:203-237`: every route render prints `_principles/principles-<prefix>.md`, the kit quickref, the kit contracts and the route's libraries. A batch worker gets its parent's kit and libraries but not the parent SKILL.md body (`context-build.ts:157-164`, leaf-shape.md findings). The SKILL.md body itself arrives through the skill invocation, not the injector.
- better-than-training, repo grep: `_shared/common-boilerplate.md` is reached only by `See: ...#anchor` pointers from 34 files. The injector never prints it. A fact kept only there arrives only if the model chooses to open it.
- better-than-training, prototype report U5 (slots/proto-arch-create-ia/report.md): removing kit tables because SKILL.md holds them saved 1,461 characters per route and is safe only while every reader also gets SKILL.md. slots/map-C.md P2: a batch worker reading the parent kit never gets that SKILL.md.
- better-than-training, slots/map-merged.md E10: exact-line cross-file repeats are about 2% of the surface (floor, B). Most repeated long lines sit in subroutines. 304 of 534 subroutine files are route-named and frozen.
- better-than-training, `_principles/*.md`: 15 to 63 lines each. Small, injected into every skill of the prefix.
- practitioner, Barry Zhang, Keith Lazuka, Mahesh Murag (Anthropic Agent Skills authors), "Equipping agents for the real world with Agent Skills", anthropic.com/engineering, 2025-10-16 (via slots/map-B.md S1): keep mutually exclusive context apart and load it only when needed. Supports keeping a fact where its route loads it rather than in a shared file reached by pointer.
- better-than-training, rewrite-proof-harness brief (`issues/open/skill-rewrite-tooling/rewrite-proof-harness/brief.md:15-20`): register rows are checked by count or hash at base and head. No route render step in the harness. The 4a render is the auditor's step.

## Round 10 (2026-10-05)
Single slot. Questions 1-3 presented, then restated in plain language on operator request ("elid").

## Answer (round 10)
Operator 2026-10-05: "1b | 2a | 3a"
- 1b: duplicates are removed only inside one file. A rule written in two different files keeps both copies. Reason: no fact can leave a route's or batch worker's context, and no reach check is needed. Cost: about 1% of savings (prototype U5, 1,461 characters per route on the pilot). The prototype's U5 kit-table removal is not repeated.
- 2a: `_shared` and `_principles` files are ordinary units, rewritten in any order alongside skills, with no `blocked-by` between a shared file and its readers. Binding: every heading targeted by a `#anchor` link anywhere in scope is a register row (locator, expected count) in the register of the unit that owns the heading's file, found by the K4 scan agent with a corpus-wide link search. A rewrite commit cannot rename it.
- 3a: no text moves between files in this chart, into shared files or anywhere else. Consolidation is a separate future issue if wanted.
