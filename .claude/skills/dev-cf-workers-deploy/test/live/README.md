# Live proofs

`media-range-live.ts` is the media-range leaf's live proof under grant G3b: it deploys one disposable `probe-<YYYYMMDD>-mediarange-<n>` Worker on `tamdoma-primary` through five versions (assets-only baseline, review-on probe, review-off probe, upload probe, planted 200-for-Range), runs the request matrix and `checkMediaRange`, deletes the Worker and requires an authenticated `404` code `10007` absence read. It never changes kit sources: probe entries delegate to byte-identical staged copies.

Run only inside the leaf's grant window, invoking the proof script directly — never as a test (verify-scoped-collapse F6: L1 keeps the run record, not a recurring test file; the test wrapper was deleted):

```bash
bun --env-file=<framework main checkout>/.env ./.claude/skills/dev-cf-workers-deploy/test/live/media-range-live.ts
```

The script needs `TAMDOMA_CF_ACCOUNT_ID` and `TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN` and writes the report to a temp path (`--report <path>` overrides). The default report path is `test/live/out/report.json`, gitignored. The completed G3b run is kept as evidence in the leaf's land log, including the authenticated 404/10007 absence read.

This directory is excluded from `test:cf-workers-deploy` on purpose: files here run real deploys against a granted account and are not part of verify. New live proofs belong here with the same exclusion.
