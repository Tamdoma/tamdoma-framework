# Design: trigger-build-variables

## Binding decisions, verbatim

### Signposts (forks/signposts.md; A's picks under full autopilot, not operator words)

Questions:
2. Operator decisions (12 locks proven on Buffalo Exterminators). 2a land as decided; the consumer diff is evidence ported per mechanism after inspection on main, adapting mechanics to main's newer contracts; stale hunks dropped; a mistake found is fixed by A as a dated correction under the operator's 2026-11-20 words. 2b port consumer diffs whole. Steers every lock leaf.
4. Where fixes sit. 4a fix the producer of the wrong state or the false check itself; no new acceptance path, gate or fallback unless a lock names it or nothing else catches the failure. 4b add an acceptance path per false positive. Steers #772, #762 and every checker leaf.
5. Proof and split. 5a recordings and synthetic fixtures; recorded evidence stays tied to the inputs it captured and changed behavior is proven separately; a paid re-record only when a leaf changes a model-facing input, under an operator-approved grant, one re-record leaf per recording family when several leaves change its inputs; deterministic work split from re-record work; one leaf per independently checkable outcome; blocked-by only on consumed output. 5b fresh live runs, one leaf per seed. Steers grants, the needs sheet and leaf split.
6. Consumers. 6a consumer repos are evidence, never edited; no migration of deployed sites; a producer that changes a field makes its consumer fail loud with no old-shape fallback, and a kit-file change's finding line names the re-copy. 6b leaves carry migrations. Steers every producer and kit leaf.

A's picks under full autopilot (signposts: A), 2026-11-20, not operator words:
- 2a, adapting mechanics to main's contracts (C Q9 9a), and where the map finds a site shape a lock's proof did not cover that breaks on main or the consumer copy, the leaf carries that case as a done-criterion with one right answer and A records the fix as a dated correction (D Q1 O2, narrowed to found breaks). Reason: the consumer diff is two "add issues" commits over 208 files and carries hunks already on main (D P2); the operator asked for anticipated breakages. Rejected 2b, a live Korvat run (D O3).
- 4a. Reason: removing over adding; #772 and #762 both have a producer-side fix (D P4, C P4). Rejected 4b.
- 5a, with re-records batched per recording family behind the leaves that change its inputs (D Q2 O2, C Q8 8a), and recorded evidence tied to its captured inputs (B Q1 O1). Reason: price and speed; six earlier charts already wait on paid grants. Rejected 5b.
- 6a. Reason: consumer repos are outside the destination; migrations are unasked scope. Rejected 6b.
Hard limits: no edit in any consumer repo; no live mutating outside call (Cloudflare, registrars, Lens, hosting ledger) without a grant on a throwaway target; no paid DataForSEO call; paid model runs only inside an operator-approved leaf grant; recordings are re-recorded, never hand-patched; no real client review text or reviewer names in fixtures.

### Chart fork: forks/build-variables.md (A's picks under full autopilot, not operator words)

Question:

1. Where do the build-variable names come from, and what happens on a repeat prep that omits them? 1a optional prep input `build_env` written to `worker.build_env`, omitted means none (recommended); 1b prep keeps the prior list on omission.
2. How are values sent and checked? 2a `readSecret` per name, `MISSING_ENV` before any Cloudflare call, every declared name `is_secret: true`, no read-back check (recommended); 2b also read back `is_secret: true` and `value: null`.
3. Which triggers get them? 3a production SITE plus declared names, preview declared names only, EmDash production through the same PATCH (recommended); 3b per-name preview opt-in.

### Carries

- No decision section in #787; the "Suggested fix" is the reporter's idea (ordinary fork).
- Signposts 4a (fix the producer; no new check where something already catches the failure), 6a (no consumer edit, no migration).
- Map: slots/map-merged.md M12-M23, map-rebuttal-B.md, map-rebuttal-D.md.

Taken:

A's picks under full autopilot, 2026-11-21, not operator words:

- 1a. Optional prep handoff input `build_env` (list of names), written by `projectConfigFromPrep` to `deploy.yaml` `worker.build_env`; absent means none; both schemas, `PrepHandoff` and `ProjectDeployConfig` carry it; schemas refuse `SITE` and names off `^[A-Za-z_][A-Za-z0-9_]*$`; `_schema_version` stays 4.0.0 (optional field, signpost 6a). The prep dispatcher learns the input from the deploy skill's prep inputs (SKILL.md and `emit-deploy-config.md`): the names the site's build reads besides SITE. Reason: one producer per field, same pattern as `liveness_routes` (A,D). Rejected 1b: makes deploy.yaml an input to its own producer and needs a separate clear value (D). Standing dissent: B (keep the prior list on omission). Setup's `writePrepHandoff` is not threaded (D); recorded only.
- 2a. `runBringUp` reads each declared value with `readSecret` right after the account resolves, halting `MISSING_ENV` with the name before any Cloudflare mutation or wrangler call; values never reach handoffs, evidence, error files, logs, deploy.yaml or wrangler.jsonc. Each declared name goes `is_secret: true`; SITE stays `is_secret: false`. No read-back check on declared names; the GET result type admits `value: null`. Reason: the first build already fails loudly on a missing variable (`BUILD_POLL_FAILED`), so a read-back adds a check something else catches (signpost 4a), and it removes the leaf's dependence on how GET shows a secret (D). Rejected 2b. Standing dissent: B (read back `is_secret: true` and `value: null`).
- 3a. Every bring-up sends the full declared set: production trigger SITE plus declared names in one PATCH; preview trigger the declared names in one PATCH, no SITE as today; EmDash sends the declared names on its production trigger in the same PATCH as SITE and BUN_VERSION (`assertEmdashTriggerVars`, both call sites), its read-back still checking SITE and BUN_VERSION only. Reason: re-sending the declared set keeps trigger state rebuildable under merge or replace (B,D), and `worker.build_env` means the same thing on both profiles, so an EmDash declaration is never silently ignored (B's concern) without adding a refusal. Rejected 3b: a second list for a case no seed reports (D). Standing dissent: B (per-name preview opt-in), D (static only).
- Limits recorded: the leaf promises readiness before its own first build, not for a push between trigger creation and the PATCH (B); removing a name from the list does not delete it from the trigger under the documented upsert (B); any branch build can read the declared values (D).

Correction 2026-11-21, A (slots/final-check-B.md, slots/final-check-D.md; mechanisms made exact, no pick changed):

- Pick 1a: the schemas refuse `SITE` and `BUN_VERSION` (both framework-owned; `assertEmdashTriggerVars` checks BUN_VERSION's visible value) (B, D C4). Join mode does not use `build_env`: `runJoinPrep` never calls `projectConfigFromPrep` and `runJoinBringUp` returns before the read point; its local `buildAtCommit` reads the process environment (D C6).
- Pick 2a: the read form is `readSecret(name)` then `halt("MISSING_ENV", name, "validation/preflight", { env_var: name })`, as `env-resolver.ts` `resolveAccount` does; `resolveSecret` is not used because its `SecretHalt` is not a `DeployHalt` (D C2). `runGoLive` on the EmDash profile reads the declared values right after its `resolveAccount`, with the same halt, before `deleteDnsRecord` and the `attachEmdashGoLiveConfig` writes, and passes them to the shared setter (B, D C3).
- Pick 3a: with no declared names there is no preview call and the production PATCH stays `{SITE}`, so a site without `build_env` makes the same calls as today (B, D C5).
- Limit recorded: `redact` has no minimum length, so a short declared value (`1`, `true`) is replaced everywhere in recorded wrangler output and halt text; parsing is safe because callers read `rawStdout` (D).

### Chart fork: forks/n3-proof.md (A's picks under full autopilot, not operator words)

Question:

1. Can the #787 leaf hand off before a real observation of a build-variable PATCH with `is_secret: true`? 1a no: hold it on needs row N3 for one probe-secret PATCH, its per-key DELETE and an absence GET (recommended); 1b hand off on documentation.

### Carries

- Take operation-proof rule (chart-issues SKILL.md `## Take`); signposts hard limit (no live mutating call without a grant on a throwaway target); needs row N3 pending.
- forks/build-variables.md Taken 2a (no read-back on declared names).

Taken:

A's pick under full autopilot, 2026-11-21, not operator words: 1a. The #787 leaf is drafted and held; the #794 leaf hands off without it. Reason: the Take rule admits no waiver and a write needs the operator's grant (A,B). Rejected 1b. Standing dissent: D (documentation plus a loud failure suffice).

Exclusions: forks/decision-794.md and forks/lock-corrections.md belong to `workers-dispatch-log/dispatch-log-facts`; this leaf's new `MISSING_ENV` halt reaches the existing action catch and whatever log that leaf's `writeFailure` writes.

Standing design: /home/ivan/.akrogon/releases/04ea7eda86151339397addffab536d10aa89e63f/skills/chart-issues/assets/standing-design.md

Interpretation: the product makes an outside call, so the operation with `is_secret: true` was observed before handoff under needs row N3 (forks/n3-proof.md `## Charting proofs`, 2026-11-25): one probe-secret PATCH, its per-key DELETE and an absence GET on the offer-test-hub preview trigger; PATCH merges per key and `is_secret: true` is accepted. Not observed: a multi-key body and a production-trigger write mixing SITE (`is_secret: false`) with secret keys; criteria 2 and 4 prove that body at the fake transport and the report never calls it observed (C). The leaf's own criteria are proven at the exported actions with the real `createCfRestClient` against a fake transport, as `deploy-core.test.ts` and `emdash-profile.test.ts` already do; that is the repo's existing test helper, not machinery. No paid or live call during implementation. Criteria 1 to 4 are new behavior: one deliberate break each (drop the preview call, send `is_secret: false`, read values after the first mutation) turns its test red. Existing assertions that pin the exact SITE-only setter call or rerun PATCH bodies are replaced where they become false.

## Leaf architecture

- Owned: `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (`projectConfigFromPrep`, `runBringUp`, `assertEmdashTriggerVars`, `runEmdashBringUp`, `runGoLive`'s EmDash path, `attachEmdashGoLiveConfig`), `scripts/libraries/cf-rest.ts` (`setTriggerBuildVariables` keeps its two-argument meaning, every key non-secret, so `dev-build-emdash/scripts/run-upgrade.ts` `bumpWork` (`{ BUN_VERSION }`) is unchanged, and a secret form is added beside it; GET result typed `value: string | null`; `setTriggerBuildEnvironment` takes the declared values), `scripts/libraries/contracts.ts` (`PrepHandoff`, `ProjectDeployConfig`), `.claude/skills/_shared/libraries/secret-env/index.ts` (`registerSecret` registers the JSON-escaped form for `redact`, so `readSecret`, `readEnvFileValue` and every direct caller get it (B,C)) and its verifier `scripts/verify-secret-env.ts` (B,C), `data/deploy-handoff.schema.json` and `data/project-deploy.schema.json` (`build_env` explicit in both with the name pattern, `SITE` and `BUN_VERSION` refused and `uniqueItems: true`; `_schema_version` 4.0.0 kept), `SKILL.md` prep inputs and `subroutines/prep/emit-deploy-config.md` (one input line: the names the site's build reads besides SITE, values in the consumer repo's gitignored .env), tests in `dev-cf-workers-deploy/test/`, the prep-input case in `.claude/hooks/tests/validate-handoff-schema.test.ts`, and any `CfRestClient` fake whose type no longer compiles. If the plan changes the setter's existing shape instead, it owns `run-upgrade.ts` and runs `bun run test:emdash-upgrade` and `bun run test:emdash-launch` too (`skills:typecheck`, `tsc --noEmit -p tsconfig.skills.json` in `framework:verify:cheap`, checks every non-test skill caller (C)).
- Correction 2026-11-25, A (slots/trigger-vars-review-C.md, no pick changed): the read point is on the mutating paths only: non-dry-run static and EmDash bring-up after account resolution, confirmed live EmDash go-live right after its `resolveAccount` and before `turnReviewModeOff` and any DNS change; dry-run bring-up and unconfirmed go-live read nothing (C F2). The secret setter maps a PATCH failure to `BUILDS_TRIGGER_FAILED` like `setTriggerBuildVariables`, so `shouldRestoreAfter` restores deleted DNS records (C F3). The boundary is the first explicitly triggered Workers Build: `runEmdashBringUp` builds and deploys locally before the trigger PATCH, and that local build already inherits the process environment (C F4). `requestCf` redaction (`_shared/libraries/cf-transport/index.ts`) replaces only literal registered strings, so a declared value echoed JSON-escaped survives; `readSecret` registration (`_shared/libraries/secret-env/index.ts`) also covers the JSON-escaped form (C F1).
- Read form: `readSecret(name)` then `halt("MISSING_ENV", name, "validation/preflight", { env_var: name })`, as `env-resolver.ts` `resolveAccount` does; never `resolveSecret` (its `SecretHalt` is not a `DeployHalt`).
- State changed: `deploy.yaml` `worker.build_env`. Consumers: every reader of `data/project-deploy.schema.json` (`run-access-gate.ts`, `dev-build-emdash/scripts/launch-core.ts`, `admin-emdash-fleet/scripts/libraries/fleet.ts`) see an optional key; `readProjectDeployOwnedProjection` does not preserve it (prep rewrites `worker`). Trigger variables on Cloudflare: upsert per key (documented), so undeclared keys stay; a re-created trigger gets the declared set back on the next bring-up.
- Exclusions: join mode (`runJoinPrep`, `runJoinBringUp`) does not use `build_env`; setup's `writePrepHandoff` and the EmDash lane's prep builders (`dev-build-emdash/scripts/launch-core.ts`, `end-offer.ts`) are not threaded, so on that lane criterion 4's path is reachable only by a direct deploy-skill prep with `runtime: emdash`; `site-url-check.js` unchanged; no consumer repo edit and no migration (signpost 6a).
- Limits stated in the finding line: readiness before the leaf's own first build only, not a push between trigger creation and the PATCH; removing a name does not delete it from the trigger; any branch build can read the declared values; short values are redacted everywhere in recorded output; a static site cannot set `BUN_VERSION` on its trigger through `build_env`.
- Open for the plan: whether the static production and preview writes share one helper with the EmDash write.
