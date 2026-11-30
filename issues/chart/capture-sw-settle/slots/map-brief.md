# Brief: opening map, shared by capture-sw-settle and emdash-start-flakes (slots B and C)

You are a consultant to door A (hc address t1xr) in `/home/ivan/Work/infra/tamdoma/framework`. Mode: full autopilot. Write only your return file. You may run tests read-only (no file edits, no commits); keep any load run short and say what you ran. The door runs the formal load probes, so do not run `systemd-run` CPU-quota probes yourself.

Inputs:
- Intakes: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/capture-sw-settle/INTAKE.md`, `/home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-start-flakes/INTAKE.md`
- Session signposts and hard limits (locks): `/home/ivan/Work/infra/tamdoma/framework/issues/chart/capture-sw-settle/forks/signposts.md` `## Taken`
- Live surfaces: `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` (capture tests, `sharedCaptureBrowser`, `expectNoUnhandledRejection`), the `captureSite` implementation it imports, `.claude/skills/dev-build-astro/kit/emdash/local-dev.ts`, `.claude/skills/dev-build-astro/test/emdash-kit/` (local-dev tests, `e2e.spec.ts`), `_shared/libraries/fixture-install/`, root `package.json` verify lanes.
- History: `issues/chart/full-suite-load-flakes/` (forks `astro-readiness.md`, `suite-floors.md`), `issues/closed/full-suite-load-flakes/emdash-start-deadline/`, and older charts `issues/chart/capture-hang/`, `issues/chart/capture-settle-order/`, `issues/chart/server-wait/` if relevant.
- Flip data: `akrogon flaky` from the repo root.

Task: map both charts independently. Do not read any other seat's map. For each chart give:
1. The most likely cause or causes of the flip, from code reading (and a short repro if you ran one), with file and function names and the evidence tier. Say for each cause whether it is a race inside the test, a race in product code, a leaked handle, or starvation by neighbouring lanes.
2. The forks: material choices a leaf would otherwise guess, each with options, your pick, its reason and cost, and what each option could break or invite later.
3. Pitfalls over the work's lifetime and what removes each.
4. The family members (other tests sharing the same cause) that the same fix removes.
5. The proof each fix needs (a deterministic red-first test aimed at the cause), and which charting probe the door should run to capture the real failure text.
6. The split into leaves, with any real dependency, and overlap with open leaves (`akrogon status`).

Reading rule: read process text by named section only, locate a section before reading it, batch independent reads with bounded output, read content you already hold at most once; a section you have not read, content that changed, or content lost to compaction stays readable, and the full source is allowed when it is the subject of the work. Name sections, never line ranges.

Return file: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/capture-sw-settle/slots/map-<b or c>.md`.

Report step: after writing the return file run `hc send t1xr "done <X>: <return path>"`.
