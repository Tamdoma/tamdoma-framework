# Lighthouse's slow-host signal does not detect machine load

## Case

#482: the `lighthouse-floor` gate scored one build 52, 71 and 81 on a loaded host against 85 on a quiet compressing server. Two consultants proposed Lighthouse's own slow-host warning as the environment guard.

## Evidence

2026-10-29, this 32-core host at 1-minute load average 25.3: Lighthouse 12.8.2 reported `environment.benchmarkIndex` 4913.5 and no `warningSlowHostCpu` (it fires at or below `SLOW_CPU_BENCHMARK_INDEX_THRESHOLD = 1000`, `core/gather/driver/environment.js`). Committed gate fixtures on the same host class show 3983.5 and 4077. At load 11 to 18, `/proc/pressure/cpu` some avg10 was 0.33 %. Chart: issues/chart/website-page-weight/forks/page-weight.md.

## Learning

The benchmark index is a short single-thread device-class probe. It stays high while other processes distort TBT and LCP on a many-core host, so it cannot be the only guard against load-distorted scores. Repeat a failing page and judge its best run, because contention only adds time.

Applied 2026-11-17 by 3cfd19d93b (verify-lighthouse-floor.js) and audit-core.ts satellite Lighthouse repeat: a failing page is rerun and passes on any run meeting the floors, so a load-distorted single run no longer fails either gate
