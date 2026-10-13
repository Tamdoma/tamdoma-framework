# Test-cost scope, merged (scope-{A,B,C}.md)

## Agreed
- Script count is not the cost. Top 10 always-lanes = 77% (A,B one run) to 90% of 16 lanes (C, solo run). 80 lanes under 2-5 s each, under a minute total (A,C).
- test:cf-workers-deploy ~218-227 s, ~30% of every check, nearly constant across 10 runs; dozens of cases at 5-15 s, the shape of repeated per-test capture/build setup; runs bun test without --parallel (A,B,C).
- 97 always = 27 manual (validators, scanners, system suites) + 70 added because the read resolver gives up on reads passed through helpers/args and falls back to repo-wide (C; B: 90 repoAll, 6 bounded, 1 crash, cause not recoverable from the bit).
- Fewer per leaf, inside the breadth lock: make expensive lanes' reads resolvable so they become path-owned; reference check keeps it honest (A b, B O1, C F1). Never by guess or by "rarely fails" (B O4, C F4).
- Shorter: rework cf-workers-deploy setup and parallelize inside the lane where isolation holds, keep real integration cases (A c, B O5, C S2).
- Two-tier (slow lanes only at merge) is the biggest cut but reopens the breadth lock; breaks surface after review as merge ejections (A d, B O3, C F3). All hold it closed for now.
- Fold framework-test-scope leaf-gate and test-selection here; keep its release-gate out (B,C; A fold all).

## Found
- Resolver crash: test:emdash-kit TypeError `seg.rel.startsWith is not a function` at test-changed-reads.ts:860, via scanConsts:556; full computeReadSets also crashes (B). Blocks trusting the reference check.
- 6 always lanes already resolve bounded: hooks:verify-mojibake, validators:verify-motion-vocabulary-fixtures, test:motion-probe, test:e2e:emdash-kit, test:e2e:hero-small-h1, test:version-migration (B).
- No per-lane timing record; only log text (C).

## Differ
- Order: A pool first (no coverage question). B resolver crash and cf-workers-deploy first, pool only after measured isolation. C per-lane timing record first, then cf-workers-deploy and de-always in parallel, pool last with width shared with akrogon load-guard.
