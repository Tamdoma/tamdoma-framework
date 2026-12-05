# Rescue evidence pack (extracted at implement start, 2026-12-05)

Source: `issues/verify-runs.jsonl` merge-scope rows since 2026-11-12 where the verify command exited 0 after a rerun with first-run failures. `log` is the FIRST-RUN log path recorded in the row; logs of leaves already migrated out of `issues/open` may be gone — where the file no longer exists that is marked. `timeout=yes` means akrogon's scan attached `this test timed out` to the failure name on the first-run leg. Counts here differ from the design's R flags (R11/R6/R2/R1 computed at charting) — the design flags are authoritative for which files are rescued; this pack is the per-case evidence.

## workers-deploy-core :: capture refuses a module worker that registers only with its options
rescued 1x
- 2026-12-01 leaf=pagespeed-lab-pool timeout=yes log=gone    /home/ivan/Work/infra/tamdoma/framework/issues/open/pagespeed-concurrency/pagespeed-lab-pool/implementation/check-verify-1796143691741-4085653.log

## workers-deploy-core :: capture rejects naming a registered service worker and settles every handler
rescued 3x
- 2026-11-24 leaf=page-data-derivation timeout=no log=gone    /home/ivan/Work/infra/tamdoma/framework/issues/open/page-data-by-script/page-data-derivation/implementation/check-verify-1795549654908-735600.log
- 2026-11-28 leaf=variety-pair-carry timeout=yes log=gone    /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-repair-loop/variety-pair-carry/variety-pair-carry/implementation/check-verify-1795908695056-762650.log
- 2026-11-29 leaf=motion-frontmatter-out timeout=yes log=gone    /home/ivan/Work/infra/tamdoma/framework/issues/open/motion-frontmatter/motion-frontmatter-out/implementation/check-verify-1795945295129-593938.log

## pages-redeploy :: cleanup after a changed dist validates the missing snapshot on the next run
rescued 1x
- 2026-11-24 leaf=header-fit-at-save timeout=no log=gone    /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-design-fit/header-fit/header-fit-at-save/implementation/check-verify-1795514254537-814754.log

## pages-redeploy :: first-publication holder cleanup with no cycle history does not enter deploy preflight
rescued 1x
- 2026-11-25 leaf=satellite-pages-derive-currency timeout=no log=gone    /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-batch-state/page-currency/satellite-pages-derive-currency/implementation/check-verify-1795566622096-2368929.log

## pages-redeploy :: kill after versions deploy reconciles the receipt with no second upload or deploy
rescued 1x
- 2026-12-02 leaf=trap-armed-evidence timeout=yes log=gone    /home/ivan/Work/infra/tamdoma/framework/issues/open/armed-fetch-trap/trap-armed-evidence/implementation/check-verify-1796224735368-2785427.log

## pages-redeploy :: kill between upload and deploy returns to prior state and deploys once
rescued 1x
- 2026-12-02 leaf=trap-armed-evidence timeout=yes log=gone    /home/ivan/Work/infra/tamdoma/framework/issues/open/armed-fetch-trap/trap-armed-evidence/implementation/check-verify-1796224735368-2785427.log

## pages-redeploy :: post-step crashes rerun the remaining finishing steps with no second deploy
rescued 2x
- 2026-11-23 leaf=finalize-no-clock timeout=no log=gone    /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-state-truth/clock-free-builds/finalize-no-clock/implementation/check-verify-1795477272309-4080975.log
- 2026-11-25 leaf=checkout timeout=yes log=gone    /home/ivan/.akrogon/watch/framework/consults/read-pages-from-plan-1/check-verify-1795626790811-1737958.log

## pages-network :: a site owing a deploy that is not in a deployable state is reported, not deployed
rescued 1x
- 2026-11-28 leaf=republish-refresh-ideas timeout=yes log=gone    /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-repair-loop/republish-refresh-ideas/republish-refresh-ideas/implementation/check-verify-1795907281294-3587684.log

## pages-network :: run-network failed log resolves FAILED through the dispatch-context reader
rescued 1x
- 2026-11-28 leaf=seed-fits-emdash timeout=yes log=gone    /home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-static-parity/seed-fits-emdash/seed-fits-emdash/implementation/check-verify-1795899925636-3139974.log

## media-range :: serveMediaRange streams a late window and cancels the source before it ends
rescued 1x
- 2026-11-26 leaf=consumer-path-take timeout=no log=gone    /home/ivan/Work/infra/tamdoma/framework/issues/open/update-consumer-path/consumer-path-take/implementation/check-verify-1795694947060-870488.log
