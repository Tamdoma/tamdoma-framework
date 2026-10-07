# Round 24 merged (legacy-relay, offer-route, targeted-route, hook-test-budget)

HEAD 09f8b8047, 2026-10-06. Sources: slots/round24-A.md, slots/round24-B.md.

## Agreed facts (A,B)
- #132: the repo-tree selftest walks the consumer's live tree and every RELAY_PATH_PATTERN hit blocks (default-browser-policy.ts:382-408, browser-policy.ts:665-669, default-browser-policy.test.ts:23-27). The updater leaves markerless retired paths by lock (file-ownership/design.md:11,90-100, run-factory-update.ts:266-283,306-321). A fully updated consumer stays red.
- The relay files are in no release snapshot: no commit touches them and history was compacted (A). The provenance walker only covers incoming paths present in HEAD (run-factory-update.ts:683-695) (B). So no proven retired set can cover them today (A,B).
- #143: data-extraction-prep always lists prep/offer-reservation (dev-build-astro SKILL.md:255-265), whose frontmatter requires workspace (offer-reservation.md:10-14) while its body says optional (:55) and checks `slug` not `offer_slug` (:49,56,63) (B). The validator correctly unions every selected entry (validate-handoff-schema.ts:1197-1215).
- #155 side: compositions targeted = apply-change + missing-slots (SKILL.md:88-90). dev-build-astro targeted (SKILL.md:293-296) and write-content targeted (SKILL.md:203) bundle repair subroutines the same way (A). Seven other skills' targeted is apply-change only (A). Missing-slot repairs already have typed batch repair kinds (design-compose-batch SKILL.md:19-24) (A,B). delegation.md:31,40 sends every focused Astro edit to targeted, so each owes path and spec_path (A).
- #133 is moot: the slow test (write-lane-reachability.test.ts:866-911) spawns the Bash adapter that bash-capabilities Taken deletes with its cases (operation-capability.md:27,30). Not yet removed at HEAD. Retire it with that leaf. Do not raise the timeout (A,B).

## Q1 · Old relay files on consumers (#132)
- 1a (recommended, A,B): the selftest's blocking verdict covers only files the installed release owns, read through the updater's own owned-set reader (one function, reused). Relay references in other consumer files become migration findings with path and connector replacement, not a failure (B). The framework source repo (no marker) and fixtures keep scanning with explicit identities. A missing release identity is a named error, never an empty pass. Other scanner rules and MCP checks stay. Nothing is deleted. Fixes the class: any future retirement rule inherits it (A).
- 1b: keep the whole-tree rule and add an operator migration step to delete or update the old files. Cost: a human step per consumer before it goes green, against the update-ownership 37a "has to be automated" direction (A). A release note alone does not repair already-updated consumers (B).
- 1c: proven retired-file set (path+mode+content against release history). Cost: cannot cover these files (no history), and extends provenance beyond the current incoming subset (A,B).

## Q2 · Offer reservation (#143)
- 2a (recommended, A,B): new route offer-data-extraction-prep = data-extraction-prep plus offer-reservation in its current order. data-extraction-prep drops it. advertising-landing-page.md:99-103 and every direct offer caller switch. A bound offer_slug dispatch must select the offer route, and validation rejects a bound offer on the plain route (B). Designed from HEAD, not ported from Stopsol's shorter route (A,B). Cost: two route lists share a prefix.
- 2b: one route, reservation inputs and outputs conditional on a bound offer. Cost: input validation, output resolution, contracts and logs all need the same applicability decision. A forgotten offer_slug silently skips reservation (A,B).
- Plain repairs either way: frontmatter and body agree on workspace. offer_slug and slug reconcile (B). Bound reservation gets resolved workspace/project/form/variant facts (reserve-offer.ts:104-109) (B).

## Q3 · Targeted route inputs (#155 side)
- 3a (recommended, A): targeted means apply-change only in every skill, matching the seven that already do. Compositions drops missing-slots, dev-build-astro drops missing-fields/failing-checks, write-content drops missing-sections/violations. Those repairs run only through their typed batch repair lanes, with full context injected by the parent (B caveat). Union validator unchanged. Cost: route tables, docs and any direct repair dispatch migrate. Done-criterion: each repair.kind still resolves and runs through its batch worker.
- 3b (B recommended): split compositions into explicit apply-change and missing-slots routes, keeping a direct missing-slot entry. Cost: fixes one skill only; dev-build-astro focused edits keep owing path and spec_path (A).
- 3c: keep bundles and require only the subroutine that will run. Cost: the validator cannot know that before the run, reopening the route-required lock (A).
- Missing-slots canonical ordering stays a form judgment, not a new gate (B).

## Pitfalls (A,B)
- Q1 tests: unchanged legacy doc, changed consumer doc, a current release file with a relay reference, missing release metadata, ordinary marker-bearing retirement.
- Q2 tests: non-offer build with no offer facts, offer build with valid facts, bound offer missing a fact, real route collision.
- Q3 tests: one-file prop edit with only its own inputs, a valid typed missing-slot repair, a repair with a required read absent.

## Aside (A, out of scope)
- admin-design-mini-blueprint SKILL.md:101 example names route apply-change for dev-build-astro, which has no such route.

## Rebuttal applied
- F1: dev-build-astro already has an apply-change route (SKILL.md:291-292). The aside is withdrawn. The stale caller is delegation.md:31,40. Q3 reshaped (A,B): 3a (recommended) every focused edit uses an explicit apply-change route (exists in dev-build-astro, added to compositions and write-content), each repair has its own explicit route or typed batch repair kind, the mixed targeted bundles in the three skills retire, and callers migrate (delegation.md:31,40). Union validator unchanged. 3b: only switch callers to apply-change and keep the targeted bundles. Cost: the bundle stays callable with the same excess inputs.
- F2: 1b does not violate Q37 (that lock covers marker adoption). Its cost is a human migration prerequisite per affected consumer before the whole-tree rule goes green.
