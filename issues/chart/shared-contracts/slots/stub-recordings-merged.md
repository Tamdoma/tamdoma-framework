# Stub recordings: merged view, 2026-10-10

Sources: stub-recordings-B.md, stub-recordings-C.md, A's own inspection. HEAD b7ff45e46.

## Agreed

- M1 (A,B,C). Wrangler is the only pinned outside tool: Pages 4.54.0, Workers and Workers EmDash 4.143.1. systemd, git, bun and node carry no pin, so they get no recordings. systemd parsing and service start stay real tests at emdash-fleet-unattended.
- M2 (A,B,C). First cases: `--version` and `whoami --json` on 4.54.0 (the stub's answer contradicts the 2026-10-06 report), then `d1 export --remote --output` on 4.143.1 with both success and the FTS5 refusal, then `deploy`/`versions`/`deployments` output the callers parse. Record the real answer even when it is a refusal. The owning charts choose their repairs.
- M3 (A,B,C). Each case stores argv, exit code, stdout and stderr separately, files written, capture date, capture command, identity label without secrets, and the normalization applied. IDs and timestamps are substituted only in declared fields.
- M4 (A,B,C). The fake answers only from recordings. Unmatched argv or flags fail the test. No hand-written fallback success.
- M5 (A,B,C). A pin bump that is not re-recorded cannot merge: a check reads each pin file and fails on a recording for a different pin or a fake branch with no recording for the current pin. The capture is an operator-run step on a throwaway account with checked cleanup. It never runs automatically.
- M6 (A,B,C). Recordings prove text, not effects. Restore round trips, real deploys and unit starts keep real tests at their owning charts.
- M7 (B,C). Recordings are never imported by production code and never edited by hand.

## Disagreements

- X1. Where recordings live.
  - (B) One shared Wrangler corpus with the existing seam: `dev-cf-pages-deploy/test/offline-cloudflare/recordings/wrangler/<version>/<case>/`. Other Wrangler fakes use it and the same replay helper.
  - (C) Next to each pin: `<skill>/data/recordings/wrangler-<pin>/<argv-slug>/`. Pages and Workers each own one directory. admin-emdash-fleet's export-raw.sql moves into the Workers directory. Fleet reads it through the Workers runner it already imports.
  - (A) Leans C: the pin file triggers the re-record, so the recording should sit where a bump changes one skill. B's single replay helper still applies.
- X2. One fake for both pinned skills (C Q4). Workers deploy-core.test.ts:485-505 replaces Bun.spawn and returns `{}`. (B) all Wrangler fakes use one replay helper. (C) asks. (A) one replay helper reading the corpus for the skill's pin.
- X3. Converge the two pins first (C Q1). Pages is the only 4.54.0 user. Converging means one corpus and removes the split. (B) do not decide a pin bump here. (A) material and the operator's call. A bump is a real version change with its own risk.
- X4. Fleet's version context. (B) fleet runs the consumer repo's project-local binary, so the capture names the effective version and lock context. (C) fleet has no pin and reads the Workers corpus.
- X5. Freshness under an unchanged pin. (B) a failed owning live test triggers refresh of the affected case. (C) a recording is true for its pin forever.
- X6. REST answers in the offline preload (C Q2). (C) asks whether they stay hand-written or get a pin. (A) 3a limits recordings to pinned tools, so REST stays scenario-level.
