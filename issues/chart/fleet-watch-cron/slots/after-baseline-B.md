# After baseline: blind notes B

## 1. Pick, reason and cost

Q1: **Wait for the reporter's failing-deploy settings, with no leaf.** Record the incident as not reproduced in the tested environment. Keep the report unresolved until there is evidence to explain the difference or an operator decision to close it.

The 2026-10-20 baseline dispatched the queued alert with the runtime exports the report blames. The recorded 2026-10-02 run also worked with those exports. This defeats the claim that these exports invariably prevent cron execution. It does not explain the reporter's failed deployment or rule out a version-specific failure.

Request the failing deployment's compatibility date and flags, Wrangler version, deployment/version identifier, and cron configuration and event history with UTC timestamps. These distinguish a runtime difference from schedule propagation or a deployment difference. Any outward request remains the operator's action under the current carry.

Cost: the report stays open, the reporter retains its local workaround and update conflict, and diagnosis depends on obtaining the failed deployment's evidence. There is no justified implementation to hand off yet.

## 2. Rejected options

- **O1: Close #300 as not reproduced.** A successful baseline supports a bounded finding, not a conclusion about the failed deployment. Closing now saves tracking effort but risks discarding a real, environment-dependent alert failure. An explicit operator closure decision could settle issue administration without settling the cause.
- **O2: Hand off the default-only entry change anyway.** The baseline already works with the current entry module. Moving helpers adds a file and import changes without a demonstrated causal benefit. A redeploy and elapsed propagation time could explain the reporter's improvement. This would spend implementation and review effort while leaving the original failure unexplained.

## 3. Evidence, tier, source and date

- **E1 — Recorded live measurement, read 2026-10-20.** Source: `issues/chart/fleet-watch-cron/forks/cause-and-proof.md`, “Baseline reproduction run.” Main `7f3874862`, Wrangler 4.143.1 and Bun 1.4.3 deployed the as-shipped entry. The queued alert acquired an `ok:true` sent record with a message id at 06:10:31Z, and its queued key read 404. The record says there was no manual invocation. This is strong evidence that dispatch worked in that fixture. I did not independently run the probe.
- **E2 — Recorded live measurement with a proof gap, read 2026-10-20.** Same source: schedule read-back showed `*/10 * * * *`, but both analytics datasets were empty at 06:12Z and a reread was pending. The run record therefore does not yet contain the scheduled-event record required by Taken Q2. Schedule read-back and a matching send timestamp support scheduled execution but do not replace that provenance record.
- **E3 — Better-than-training, local source inspection, 2026-10-20.** Source: `.claude/skills/admin-emdash-fleet/kit/fleet-watch/worker.ts`. `buildSend` and `runWatch` are runtime exports alongside the default handler. The default `scheduled` handler awaits `runWatch`. `WatchEnv` is a TypeScript type export, so it should not be counted as a runtime entrypoint.
- **E4 — Better-than-training, local source inspection, 2026-10-20.** Source: `.claude/skills/admin-emdash-fleet/scripts/run-watch-install.ts`, `main`, `renderWatchConfig` and `WATCH_INVOCATIONS`. The compatibility date is the deployment day, flags include `nodejs_compat`, and the installer poll counts requests by script and time without identifying scheduled events. A successful installer poll alone cannot prove cron execution or equivalence to the reporter's environment.
- **E5 — Historical measurement reported in the related fork, read 2026-10-20.** Source: `cause-and-proof.md`, Findings. The 2026-10-02 proof reportedly fired cron and dispatched alerts with the same exports. I have not inspected its underlying artifacts in this exchange. It corroborates E1 but does not establish the failed deployment's settings.
- **E6 — Unverified practitioner report, read 2026-10-20.** Source: `issues/chart/fleet-watch-cron/INTAKE.md`, issue #300 observation and workaround. The reporter observed failure before the entry refactor and success afterward. No controlled comparison or failed-deployment settings are provided. The incident merits investigation, while the proposed cause remains unproven.

## 4. Pitfalls and what removes each

- **R1: Treating non-reproduction as disproof.** Remove it by recording the tested revision and environment with the result and keeping the reporter's incident unresolved.
- **R2: Crediting the refactor for a redeploy or propagation effect.** Remove it through a comparison that holds compatibility date, flags, bindings and tooling constant, allows the propagation window, and records scheduled events. Run a candidate only if the baseline fails in the relevant environment and the operator authorizes that probe.
- **R3: Declaring the baseline proof complete from the sent object or installer poll.** Remove it by finishing the already planned scheduled-event read and tying it to the baseline deployment window. If that evidence cannot be obtained, state the limit explicitly.
- **R4: Leaving probe resources running while waiting for the reporter.** Remove it by completing the granted cleanup and recording authenticated Worker and bucket absence reads. The permitted baseline record does not yet show those results. This is completion of the existing probe, not a new implementation leaf.

## 5. Questions missing from the fork

- **Q2:** Has the scheduled-event reread established provenance, and have the granted cleanup absence reads been recorded? These are outstanding probe obligations regardless of the issue's next status.
- **Q3:** Did the reporter compare both entry shapes under identical settings after sufficient schedule propagation time? If not, the next useful evidence is the failed deployment's records, not another refactor.
- **Q4:** Can the reporter supply those records, and if not, does the operator want to retain an unresolved report or close it administratively? Lack of evidence can justify stopping investigation, but it does not establish that the incident was false.
