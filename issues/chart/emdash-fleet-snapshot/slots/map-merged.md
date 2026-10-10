# Opening map, merged (A, B, C)

Sources: map-A.md, map-B.md, map-C.md in this folder. Tags name the slots whose map holds the line.

## Status corrections
- #191 fixed: 79465165d removed the Bash classifier, on origin/release (B,C). Close candidate.
- #195 all three items superseded on main: placeholders retired (B,C), image-slot binds inputs.dist_root (B,C), repo-paths/index.ts:141 resolveRepoPathField resolves `/website/` when the top-level dir exists (B; A checked; C said item 3 still real). Remaining work is consumer adoption (`--overwrite` after confirming release ancestry), no framework leaf (B). Close candidate.
- #208 reported race fixed in 5b7da1ff5; scanner tolerates ENOENT (B) / walks only .claude/skills and satellite roots, .temp outside (C). Residual class only (B,C).
- #210 already decided: verify-shape.md:106 round 4 fork 3 names the operator config step `merge_covers: [parity, contracts, test, test_changed, selftest]`; never applied (A,B,C). issues/config.yaml is an operator edit on main, not a leaf (A,C).
- #188 point 1: engine reads network-root `network-config.json`; `satellite-network-config.json` is the control-root operator file (network-paths.ts:17). Not a filename typo: nothing in v2 writes the network-root file (C). B and A read it as a wrong name.
- #192 contradicts lock inline-effort-block fix-mechanism ("non-fork skills drop effort and run at orchestrator effort"): the dispatch guard still blocks null pins (A,C). Fix direction set by that lock.
- #201 partly covered: verify-nav-closure checks nav spec targets only, not emitted anchors (B,C).
- All others still real at abf845de2 (A,B,C).

## Destinations (one chart each)
1. workers-deploy-run: #176 #177 #178 #183 (A,B,C). Forks: output_dir base (A,B,C); prep registry validation timing (C); remote source proof vs bring-up push (A,B,C, operator consent); review-deploy route form (C). Overlap closed workers-subfolder-deploy, cf-deploy-fixes (B).
2. analytics-apply-declined: #179 #180 #181 (A,C; B splits #181). Forks: where the election lives (handoff input / declared output / widen write gate) (A,B,C); execute inputs read from deliverable dir vs split route (B,C); #181 resolve at binding (B,C rec). Overlap analytics-setup, business-write-grant (B,C).
3. satellite-deploy-truth: #184 #185 #193 (C; A groups #185 #193 with deploy; B splits). Forks: dilutor probe and 403 bot-wall verdict (A,B,C); whoami replacement: API read vs pin bump (A,B,C), needs pinned-version probe (A,B,C); trailing slash: drop-trailing-slash scoped to satellite caller vs slash URLs (A,B,C).
4. satellite-maintenance: #188 #194 (A,C). Forks: drip inputs producer (C); real ideation vs labelled stub (B,C); frozen network status via read-only legacy loader vs upgrade vs unsupported (A,B,C); blueprint rename alias (C). Overlap satellite-network-simplify, satellite-network-operations, satellite-update-loop (B,C).
5. emdash-convert-fit: #186 (A,B,C). Forks: fit-check + minimum contract vs migration vs preserve integrations (A,B,C); configurable route families, never overwrite prerender=false (C).
6. emdash-fleet-real-hosts: #196 #197 #198 #200 (A,C; B splits backup vs services). Forks: FTS5 export strategy, non-mutating per-table vs drop/recreate (A,B,C); child bun via process.execPath vs Environment=PATH (B,C). Probe: D1 export with FTS5 on throwaway D1 (A,B).
7. test-paths-with-spaces: #190 (B,C). No product fork.
8. script-lane-effort: #192 (B,C). Settled by lock above.
9. storefront-build-quality: #201 #202 #203 #204 (C; A adds #205; B splits). Forks: dist-wide href gate scope (A,B,C); remote image pattern vs size gate (B,C); card single-link rule (A,B,C); first-screen hard-fail vs report, viewport (B,C).
10. product-facts-intake: #205 (B,C). Fork: required fields vs guided intake.
11. merge-gate: #207 #208 #209 #211 #212, #210 operator step (A,B,C). Forks: cheap checks pre-merge, one `framework:verify:fast` entry vs per suite (A,B,C); test_changed selector wiring vs round-3 "no selector" lock (A,B,C, operator); fail-fast merge script vs all failures lock (A,B,C, operator); timing record, no ceiling lock (A,B,C); test scratch rule vs no leaf (B no leaf, C rule). Dependency: #210 config before widened checks (C). Orchestration half of #207 is akrogon (B,C).

## Off route
- #206 to blepsis repo (A,B,C).
- #191, #195 close candidates (B,C).
- #207 queue admission, drift, base-red: akrogon seeds 62-68, 71, 72 (C).

## Ordering
Only dependency: merge-gate #210 config step before widened checks (C). Everything else side by side (A,B,C).

## Points where slots differ
- #188 filename (C vs A,B).
- #195 item 3 (B vs C).
- #208 rule leaf (C) vs none (B).
- Granularity: B 21 charts, C 12, A 9. Merged keeps 11.
