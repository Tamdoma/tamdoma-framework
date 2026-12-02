# Integration deferred to the last leaf surfaces defects one run at a time

Date: 2026-09-29
Leaf: live-replay (satellite-network-simplify/satellite-route), recorded by the watch session

## Case

satellite-network-simplify split into about 10 leaves. Each leaf passed its own
tests on hand-written fixtures. The first run of real producer output through
every stage was live-replay, the last leaf. Each labelled run halts at the first
failure, so live-replay found 17 cross-leaf defects one per run, and each cost a
fix plus a multi-hour rerun over several days.

## Evidence

From `issues/open/satellite-network-simplify/satellite-route/live-replay/implementation/report.md`:

- Shape mismatches between leaves: #1 pool-smell rejects fixture observations,
  #2/#3 plan-script brief fields violate `page-brief.schema.json`, #9 client
  link payload missing at build audit, #10 prep allowlist omits page subjects.
- One rule implemented twice and drifted: #10/#11 prep and verify built
  different subject allowlists, #12 heading match in the auditor missed the
  writer's heading, #14 chrome uniqueness check stricter than worker instructions.
- Renderer defects visible only in a real browser: #4 stale frozen bundle,
  #13 dark-mode button contrast 1.225, #15 `.layout-two-col` never stacks at
  360px, #17 pinned offsets under the sticky header.
- Check demands what the generator cannot produce: #16 P2 required distinct
  pairs across 4 sites with 2 hero modules (pigeonhole), #14 pairwise-unique
  short labels.

## Learning

1. Run a thin real pipeline from the first leaf and extend it as each leaf
   lands, so integration defects appear next to the change that caused them.
2. The writer and the checker of a rule import one shared function.
3. Build test fixtures from real upstream output, not hand-written shapes.
4. The renderer's own tests run the rendered-review checks (contrast, 360px
   overflow, anchor coverage) on rendered pages.
5. Before shipping a check, prove the generator can satisfy it at the target
   scale (module pool size versus site count).

2026-12-01: rewritten against /home/ivan/.akrogon/releases/6305f37da31b9527aed7220ba75420f5d424b98c/skills/chart-issues/assets/standing-design.md § Standing design lines "Writer and checker of a mechanical rule share one rule definition" at release 6305f37da31b9527aed7220ba75420f5d424b98c, approved by Ivan Juras: sharing one rule between writer and checker and testing a check at real target size are standing-design; the first-leaf pipeline, real-output fixtures and renderer checks stay
