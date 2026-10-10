# Merged notes · verify-speed · round 4 (A, B, C)

Sources: round4-A.md, round4-B.md, round4-C.md. Tags name the slots whose notes hold the line.

## Facts agreed
- Two complete 2026-10-07 merge logs (point-fixes, family-membership-resolver) agree within 2%: fast 109 s (selftest 101 s), core about 1770 s, total about 31 min serial (A,B,C).
- Heavy four: variant-review 469 s (13 case processes, one Chrome each, sequential `spawnSync`, `review-variants.mjs:18,384`), render-satellite 409 s of which site-nav is one test at 368-371 s with 10 Chromes already concurrent (`site-nav-e2e-run.ts:553-563`), cf-workers-deploy 336 s, audit-satellite-network 126 s (A,B,C). The other 125 scripts ("rest") sum to 431 s (C).
- With round 3's five lanes, projected done time = fast 109 s + variant-review 469 s ≈ 9.6 min before contention. This is a projection, not a measurement (A,B,C).

## Q1 · Hot suites inside themselves
- Later, after the lanes leaf's recorded run, not this handoff (A,B,C). Reason: concurrent variant cases move the critical path to rest 431 s, a 38 s gain (C; A's 60 s was wrong, rest > render). render-satellite `--parallel` cannot go below site-nav and saves at most 38 s (B,C). Both add browser load beside site-nav's 10 Chromes, unmeasured (B,C).
- Shape of the later leaf: B starts with variant cases only if that lane is still last, using bounded async children (a Promise around `spawnSync` is not concurrency), renderer as a separate decision. C does it as one leaf with rest split in two lanes, because below about 8 min needs all three together.

## Q2 · Done time
- A recorded number only, no pass/fail ceiling, as the lanes leaf's done criterion already set in 3a (A,B,C). Record wall time, each lane's time, per-script times, host load, revision, Bun version and exit status, beside the about 31 min serial baseline (B,C). A run near the old time is reported as speed not met, not as failure (B).

## Q3 · Repeated checks at merge
- Merge runs every `checks` then `merge_checks` (`merge-issue/SKILL.md:41,51`); parity and contracts run three times in `checks`, selftest once, then fast runs all three again. The repeat is about 106 s per merge run, mostly selftest (A,B,C).
- Config cannot remove it (gate-composition 1a keeps selftest in `checks`), and the framework cannot drop it from fast (reporting-main-run 1a) (A,B,C).
- An akrogon issue after this handoff, not in this chart (B,C; A moves from "seed only" to this). B: the repo declares explicitly which `checks` its `merge_checks` covers, never inferred from command strings. C: when `merge_checks` is defined, merge runs only those, with a per-repo check that they cover `checks`.

## Q4 · Timing ranking
- Nothing new printed (A,B,C). Each merge keeps `merge-verify.log` with a labelled `Done in` per script; a ranking is a sort over it. The lanes leaf stores its sorted ranking and lane finish times with the raw log (B). `bun test --timings` is native for per-file numbers (C).

## Pitfalls and what removes each
- Hot-suite leaf compares against a different baseline → the lanes leaf writes its run in the same log format; the later leaf compares lane by lane (C).
- The 9.6 min read as a promise or budget → done is "recorded"; the fork stores the number as evidence (A,B,C).
- akrogon skips `checks` for a repo with thinner `merge_checks` → coverage stated explicitly per repo (B) or checked at config load (C).
- Wall time confused with summed script time under parallel runs → both recorded (B).

## Where slots differ
- Q1 later leaf: B variant-first, renderer separate; C one leaf with rest split.
- Q3 representation: B explicit coverage declaration; C "merge_checks only when defined" plus a coverage check.

## Open questions
- Run fast beside core as a sixth lane, saving 109 s but putting selftest under browser load (A, C Q-C2)?
- A hard acceptance ceiling, if the operator wants one: what minutes and host conditions (B)?
- Which lane finishes last, and is it working or waiting on contention (B)? Answered by the recorded run.
