# Live proofs

Scripts here run real deploys against granted accounts; they are not part of
verify. `cache-proof-live.test.ts` is pure logic over measured rows only — it
performs no deploy.

- `fresh-bringup-live.ts` — first-launch proof: throwaway EmDash project through `cliMain --launch`, gate close, then cleanup with absence reads.
- `launch-recovery-live.ts` — forced bring-up failure, `--recover-gate-close`, rerun to gate close, cleanup.
- `cache-proof-live.ts` — cache-proof leaf (#263): one throwaway site, P1 purge matrix per edit type, P2 SWR/refill, P4 cf-cache-status mix, per-route lifetime verdicts, cleanup.

Run only inside the leaf's grant window, from the framework checkout root:

```bash
bun --env-file=<framework main checkout>/.env .claude/skills/dev-build-emdash/test/live/<script>.ts
```

Scratch and evidence land under `<repo>/.temp` (gitignored). Each script
writes `report.json` (and `report.md` for cache-proof) into its evidence dir;
the leaf's durable copies live in the leaf's `implementation/` folder.
