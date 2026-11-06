# Brief: opening map for chart deploy-account-binding (seat B, C or D)

You are a chart consultant for /home/ivan/Work/infra/tamdoma/framework. Map the intake independently. Do not read any other seat's map.

## Reading rule

Read process text by named section: locate a section before reading it, batch independent reads with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable. The full source is allowed when the source is the subject of the work. Name sections, never line ranges. Choose your own evidence.

## Intake

/home/ivan/Work/infra/tamdoma/framework/issues/chart/deploy-account-binding/INTAKE.md

## Locks (session signposts)

/home/ivan/Work/infra/tamdoma/framework/issues/chart/deploy-account-binding/forks/signposts.md, section Taken. 1a systems lens: name the stock (the recorded hosting account per site), every flow that writes or reads it (init, purchase approval, purchase log, deploy prep, post-deploy ledger label), and the loop the defect breaks; prefer deleting the second derivation over adding a binding. 3a records decide, never drop a real failure signal (B: account identity, not a mutable label). 4a no client .spec, live Cloudflare calls only under a grant. 7a an existing bought network must repair on rerun.

## Live surfaces (start here, go wider as needed)

- `.claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts` (`prepareRun`, `reconcilePendingSite`, the DOMAIN_NOT_READY branch)
- `.claude/skills/dev-cf-pages-deploy/subroutines/prep/pick-hosting-account/index.ts` (`pickHostingAccount`, sticky and override branches)
- `.claude/skills/dev-cf-domain-purchase/libraries/purchase-approval.ts` (`assignedHostingAccounts`), `legacy-purchase-approval.ts`, `register-legacy-domain.ts`, the purchase log writer
- `.claude/skills/arch-plan-satellite-network/scripts/init.ts` (`hostingLedger.assign`), `subroutines/validation/post-deploy/index.ts` (`transitionToLive`), `subroutines/validation/preflight/index.ts` (`readDomainPurchaseLog`)
- every other caller of `pickHostingAccount`

## Task

A territory map in under 80 lines:
1. the material forks (questions whose answer changes the fix), each with the options you see, your pick, its reason and cost;
2. what each option could break or invite later, not only now;
3. practitioner questions and pitfalls; any external operation the fix would call (it needs a real proof call before handoff);
4. evidence with tier (operator, practitioner, better-than-training for inspected code, model-knowledge), file and function, date read;
5. fog: anything material you cannot yet state as a question.

## Return

Write to exactly: seat B /home/ivan/Work/infra/tamdoma/framework/issues/chart/deploy-account-binding/slots/map-B.md, seat C /home/ivan/Work/infra/tamdoma/framework/issues/chart/deploy-account-binding/slots/map-C.md, seat D /home/ivan/Work/infra/tamdoma/framework/issues/chart/deploy-account-binding/slots/map-D.md. Then run exactly one shell command: `hc send t3k "done <your seat letter>: <your return path>"`. Edit no other file.
