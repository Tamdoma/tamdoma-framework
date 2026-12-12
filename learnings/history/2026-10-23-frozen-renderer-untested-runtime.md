# Frozen renderer halts RENDERER_RUNTIME_UNTESTED on an upgraded host Bun

## Case

design-render-path froze 1.11.0 and proved every criterion on the seat's Bun 1.4.3. After review-B F2 restored the earlier frozen folders' `runtimes.json` to base bytes (they list only the Bun versions each version was proven on), a host Bun upgrade to 1.4.4 made the criterion-8 e2e red: site-2 pinned to 1.10.3 halted `RENDERER_RUNTIME_UNTESTED` ("tested: 1.4.3") at `resolveRendererVersion`.

## Evidence

The failure was deterministic on the repaired head (`check-fix-e2e`, `check-fix-e2e-debug`, `check-fix-e2e-retry` logs, each printing `code:"RENDERER_RUNTIME_UNTESTED"`), and every case passed unchanged under a downloaded Bun 1.4.3 (`check-fix-e2e-143`, 8/8). The expectation sweep appends the running Bun to `runtimes.json` only after every expectation reproduces, so older folders can list only the runtime they were proven on. Criterion 1's byte-identity rule forbids writing 1.4.4 into the historical manifests. `spawnSync` resolves `bun` through PATH, so `env PATH=<bun-1.4.3>:$PATH bun ...` covers the parent, `spawnSync("bun", [RUNNER])` children and the frozen `render.js` subprocesses alike.

## Learning

Frozen renderers gate production renders on `runtimes.json` naming the *running* `Bun.version`. A host Bun upgrade between the freeze and a later proof run flips every pinned-to-older-renderer production-path test red with no diff cause: check `Bun.version` against the pinned renderer's `runtimes.json` before classifying `RENDERER_RUNTIME_UNTESTED` as a leaf defect or a known-red. Reproduce under a pinned Bun installed to a scratch dir and passed through PATH when the proof requires it.

2026-12-12: rewritten against /home/ivan/.akrogon/releases/7959d93afcc4827774a0f64c76de12c897bef8d0/skills/lifecycle-rules.md § Red check with no cause in the leaf's diff at release 7959d93afcc4827774a0f64c76de12c897bef8d0, approved by Ivan Juras: the installed step covers the lesson only in part (the known-red cover never stands in for a done-criterion proof, so the pinned-Bun rerun stays the lesson)
