# Merge run shape

## Question

1. Two operator answers on 2026-12-05 point different ways. In the akrogon door: "V3 yes" (skip a verify lane whose declared inputs are unchanged since a green run, full suite kept at merge), after "testing only part of the code before merging" was printed as ruled out. In the framework door (lean-tests merge-gate): "go" to 1d. After that door's final check (lean-tests slots/merge-gate-final-shape.md `## After the final check`), 1d is: a fixed merge command (cheap, named hooks lanes, fast headless journeys); tests selected by the diff and a full run on root-wiring changes (`package.json`, `bun.lock`, `bunfig.toml`, `tsconfig*`, `run-verify-stages.ts`) move to leaf-scope checks; full suite nightly on main; release from the verified ref. That door may still change it. Which holds?
   - (a) 1d only: drop V3; the nightly and shared-wiring full runs carry the guarantee.
   - (b) V3 only: the full suite stays at merge, made cheap by the cache; lean-tests merge-gate L2–L4 are not built.
   - (c) Both: 1d at merge, V3's cache only inside the full runs that remain (nightly, root-wiring leaf checks).

### Carries

- INTAKE.md both sources; issues/chart/lean-tests/forks/merge-gate.md and slots/merge-gate-final-shape.md.

## Findings

- A's reading: (a) has the fewest moving parts if the operator accepts main being red between nightly runs (1d Known costs); (b) keeps every landed leaf passing the full suite at merge; (c) caches where full runs are fewest.
- (c): a root-wiring change invalidates every lane's cache, so under 1d the cache would hit almost only on the nightly run (C), and a cached nightly loses its independent check of skipped tests (D).
- Root-wiring share since 2026-11-14 (B, `git diff --name-only built_on tested_top` per merged attempt): 57 of 398 merged lands (14%) touch 1d's list without `_shared`; 150 of 398 (38%) with `_shared`.
- "Testing only part of the code before merging" as ruled out was the akrogon door's summary, not operator words (D).
- V2 keeps its value under every option (B, C).

## Taken

- Operator 2026-12-05, in the framework door t4vv, relayed by t4vv to this door, verbatim: "q1 o2 | q2 - drop the plan, go with the plan that's coming from the akrogon charting agent." Recorded there in issues/chart/lean-tests/forks/merge-gate.md Taken (commit 01ab5d3a17). Reading: (b) V3 only. The full `framework:verify` stays at every merge; lean-tests merge-gate 1d and its L1-L4 are dropped; releases keep publishing on every push to main. Foreclosed: (a) selected set at merge plus nightly; (c) both.
- Operator 2026-12-05, framework door, relayed by t4vv, verbatim: "ok, yeah, let's go with v3" and "scrap your plan and clean it up". Confirms (b).
