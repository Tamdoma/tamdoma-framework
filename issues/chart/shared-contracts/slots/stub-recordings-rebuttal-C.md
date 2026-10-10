# Stub recordings rebuttal, slot C, 2026-10-10

Read: stub-recordings-merged.md only. Disagreements only. Repo evidence at HEAD b7ff45e46, inspected 2026-10-10. Tier: repo inspection = practitioner; binding decision or correction = operator; general knowledge = model.

## R1 X1: a corpus under dev-cf-pages-deploy/test cannot be the Workers corpus

Disagree with B's location.

- The 4.143.1 pin lives in dev-cf-workers-deploy/data (wrangler-version.txt, wrangler-emdash-version.txt). Putting its recordings under dev-cf-pages-deploy/test/offline-cloudflare means a Workers pin bump edits another skill's test tree, and the stale-pin check (M5) has to pair a pin file in one skill with recordings in another. Practitioner.
- admin-emdash-fleet imports the runner from dev-cf-workers-deploy (run-register.ts:11, run-setup.ts:9) and never from dev-cf-pages-deploy. Reading recordings from a Pages test directory adds a dependency edge that production code does not have. Practitioner.
- The existing seam is not shareable as it stands. offline-cloudflare installs `bin/wrangler` and relies on bare `wrangler` on PATH (index.ts:14 "wrangler-runner spawns bare wrangler"), which is the Pages runner's behaviour (pages wrangler-runner.ts:24-27). The Workers runner refuses anything but the project-local binary (workers wrangler-runner.ts:19-21, halt WRANGLER_NOT_INSTALLED at :35). So "other Wrangler fakes use the same seam" needs the seam to install a project-local shim too; the shared part is the replay helper, not the seam or its directory. One replay helper in _shared reading `<skill>/data/recordings/wrangler-<pin>/` serves both. Practitioner.

## R2 X4: fleet's wrangler is unpinned today, and the fix is to pin it, not to record the lock context

Disagree with B.

- No script in admin-emdash-fleet calls `assertWranglerVersion`; every runner is `createWranglerRunner(account, false, repoRoot)` (backup-site.ts:249,260; run-restore-drill.ts:338-339; run-register.ts:115; run-setup.ts:159; health-site.ts:136; run-watch-install.ts:185; run-alert-test.ts:88; write-health-heartbeat.ts:29). The Workers runner only asserts the pin when a caller asks (wrangler-runner.ts:148-161). So fleet runs whatever version the consumer repo installed, with no check. Practitioner.
- Under Taken 3a a tool without a pin gets no recordings. Recording "the effective version and lock context" of a consumer makes the key a consumer state that the framework does not control and cannot re-record on. The systemic fix is one line per entry point: fleet asserts the Workers pin before its first wrangler call, then it is a 4.143.1 user and reads the Workers corpus. The FTS5 refusal (#fleet-snapshot, 2026-10-07) was observed on 4.143.1, so pinning changes nothing for the known case. Operator (3a) plus practitioner.

## R3 X5: server-side drift is a new fact at the owning chart, not a freshness rule

Partial. Concede the premise B stands on: remote argv (`d1 export --remote`, `deploy`, `r2 ...`) carry text the server composes, and a pinned CLI does not pin the server. `D1 Export error: cannot export databases with virtual tables (like FTS5)` is an API error relayed by the CLI, not CLI parsing. Model tier for the origin of that string; the pin cannot be the whole key for remote answers, so `meta.json` must carry the capture date (M3 already does).

Disagree with the mechanism. A failed live test does not "trigger refresh of the affected case". It opens a finding at the owning chart, which decides whether the recording was mis-captured, the server changed, or the code is wrong. Re-capture is one possible repair, run by the operator (M5), and it replaces the recording only when the new real answer differs. A standing rule that live failure refreshes recordings lets a recording follow a flaky live run, which is the hand-maintained stub loop in a new form. Operator correction (systemic) plus practitioner.
