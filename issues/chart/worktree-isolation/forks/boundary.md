# Boundary

## Question
Q1. What isolation guarantee does the system build: root influence removed from dependency lookup, installed deps and implicit inputs, with toolchain, credentials and services declared (F1a); a full filesystem sandbox (F1b); or only C8 (F1c)?
Q2. Where do leaf worktrees live: one akrogon-owned persistent store outside every checkout with creation refusing inside placement (F2a); default changed but any path allowed (F2b); or kept inside with checks in a clean copy or resolution interception (F2c)?
Q3. Until the fix lands, are the failed merge-gate leaves unblocked by removing root node_modules/ffmpeg-static and ffprobe-static (temporary workaround), or held?

### Carries
- Operator 2026-10-10: "let's create a systemic solution and chart it. Consult with slot B as well."
- Operator priorities: systemic fixes even with a bigger rewrite; merge speed and reliability first.
- slots/map-A.md, slots/map-B.md, slots/map-merged.md, slots/map-rebuttal-B.md.

## Findings
See slots/map-merged.md Evidence. B rebuttal R1: interception feasibility is unproven, not proven unsupported; it would have to cover imports, createRequire and child runtimes. B rebuttal R3: the unblock changes the outside input, not isolation; any root run of configured checks reinstalls the packages through setup (issues/config.yaml:4, akrogon config.ts:256-267); its green result does not satisfy this destination.

### Partial answers
2026-10-10, operator: "1a | 2 - Why do we have to move them outside of the repo, can you tell me?  What do we get with that? | 3a |"
- Q1 taken: 1a.
- Q3 taken: 3a. Done 2026-10-10: removed root node_modules/ffmpeg-static and ffprobe-static; resumed cheap-checks and page-measure-full-id at check.review; fail-fast was refused because its Test-Change trailers had a colon after the path; door added empty commit 137e23d60 with the same citations in akrogon format, then resumed it at check.review.
- Q2 open: operator asked why outside the repo and what it gains.

### Q2 placement exchange (2026-10-10)
Operator: "Is there a more elegant solution so we don't have to move it and still resolve the problem? Consult with slot B and C. Look at it from the systems thinking perspective. Is there a way to make improved reinforcing feedback loops and make the target better for the balancing loops? What about the stock and flow? Find all possible angles and find the most elegant solution. If this is the best solution then we will move it anyways."
Blind notes: slots/placement-A.md, placement-B.md, placement-C.md. Merged with corrections: slots/placement-merged.md. Rebuttals: placement-rebuttal-B.md, placement-rebuttal-C.md. All three slots pick the outside store with an ancestor guard; no tested no-move option removes the cause with fewer parts.

## Taken
2026-10-10, operator: "1a | 2 - Why do we have to move them outside of the repo, can you tell me?  What do we get with that? | 3a |" then "2a".

1. 1a: root influence is removed from dependency lookup, installed deps and implicit inputs; toolchain, credentials and live services are declared inputs. Foreclosed: 1b full sandbox, 1c C8 only.
2. 2a: leaf worktrees live in one akrogon-owned persistent store outside every checkout, `~/.akrogon/worktrees/<repo>/<slug>`, canonical path recorded once, for all registered repos (each repo's issues/config.yaml worktree_root changes; the akrogon default changes). The merge stack build (batch.ts:95-96) and base-red reruns use the same store. Ancestor guard: akrogon refuses to create a worktree, and refuses to run any check or merge check, when a canonical ancestor of the worktree holds node_modules or package.json, or when the worktree's own node_modules is missing, naming the path. This also keeps Bun auto-install off (an existing node_modules stops it); independently rooted test fixtures carry their own bunfig `[install] auto = "disable"` or empty node_modules. Proof: a created leaf missing a package fails to resolve it while the registered root holds it; a missing-package child invocation fails without fetching; a local-package invocation succeeds. Scope (B R1): this removes registered-root ancestor lookup and nested scanning; installed byte sharing and the .env link stay with install-sharing and outside-inputs. Foreclosed: 2b whole-seat namespace (mount mapping, coverage, new red sources, Linux-only), 2c compatibility symlink (second name, git reports the physical path), barrier folders, resolver interception, isolated linker, empty-root rule, bare-repo layout, copy per check, tombstones, merge-only outside.
3. 3a: temporary unblock done 2026-10-10 (see Partial answers); not acceptance proof for this destination.
