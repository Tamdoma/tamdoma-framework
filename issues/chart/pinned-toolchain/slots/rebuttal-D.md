# Rebuttal, chart pinned-toolchain, slot D

2026-11-12. Disagreements only.

## bun-install

1. Line disputed: Q3 "A: keep the floor; the repro test fails by name inside selftest ... and is the detector for the only thing the pin guarded."
   - I withdraw my own floor raise and my `Bun.version` check. A is right that the repro is the better detector: it tests the function, needs no version rule, and changes nothing about what blocks an update.
   - I dispute only the placement "inside selftest". The defect is that `bun test --isolate` over the whole suite can stall forever (`bun-runtime-pin.test.ts` header, commit 4ecbcc8d93). A stalled run prints no summary, so a failure line from one file is only seen if that file happened to finish first and someone reads the partial output.
   - Proposed instead: the `bun:verify-pin` entry in `framework:verify:cheap` runs that one test file alone. It then reports before the long lane can hang. No new part: the script entry and the test both exist.
   - Evidence, primary, scratch run 2026-11-12: Bun 1.4.2 (`1.4.2+744846f84`, npm package in a scratch dir), `bun test --isolate ./pin.test.ts` on a copy of the test file, three runs. Each finished in 2.02 s with the repro failing by name and `exitedDueToTimeout: true`. So the file is a fast, reliable detector when run alone. I did not run the full selftest on 1.4.2, so "the full run hides it" rests on the commit's account, not on my observation.

## pages-wrangler

2. Line disputed: Q3 "C prefers no new standing check (signposts 4a) and the leaf's own proof."
   - The leaf's proof holds on the day the leaf lands. The failure it leaves open comes later: someone bumps `wrangler` in root `package.json` and not `data/wrangler-version.txt`, or the reverse. `recording-pin-stale` compares the text file with the recordings, not with `package.json`, so nothing in the framework repo fails. The release then reaches every consumer and every pages deploy halts at preflight with `WRANGLER_VERSION_MISMATCH`, which is #590's symptom again.
   - 4a is about checks that block runs. This is a framework test, it blocks no consumer run, and it replaces a block that would otherwise fire in every consumer.
   - It can be one assertion in the existing pages replay test file: run `<repo root>/node_modules/.bin/wrangler --version` and compare with the text file.
   - Evidence, primary, repo read 2026-11-12: `cases.json` `pin_file` and `PAGES_PIN` point at the text file only. Root `package.json` is read by none of the recording tooling. The scenario itself is reasoning, not observed.
