# Territory map, slot B: small-contract-fixes

HEAD 01b06a57e2. Evidence is code reads and git history. I ran neither failing flow: #949 needs active workspace state, and #952 needs the VPS (N1 pending).

## 1. Current state on main

- #949 still reproduces, by read. `.claude/hooks/infrastructure/handoff-resolver.ts` `createDraftHandoff` sets `mergedInputs.workspace = input.workspace` whenever `--workspace` is given, for every skill and mode. `.claude/skills/dev-cf-workers-deploy/data/deploy-handoff.schema.json` closes `inputs` per `deploy_action` branch with `unevaluatedProperties: false`, and only the `prep` branch lists `workspace`.
- #952 still reproduces, by read. `integrations/seo-spider/shared.ts` `writeManifest` writes the literal `status: 'complete'`, and the type `CrawlManifest.status` is the literal `'complete'`. `commands/pull.ts` and `commands/resolve.ts` both return `ok: true` after `executeCrawlAndFetch` with no condition. The ten doctor steps (`env` through `disk-space`) hold no name-resolution or outbound step.

## 2. #949: the owner of accepted inputs

- The framework-wide owner already exists: the receiving manifest. `resolveReceivingManifest(skill, route)` in `.claude/hooks/infrastructure/subroutine-registry.ts` reads the skill's declared inputs, and the resolver already holds them as `context.manifestEntriesByKey`. It even asks `manifestEntriesByKey.has('workspace')` a few lines after the injection, to choose how to report provenance.
- The deploy skill declares the same rule twice. `dev-cf-workers-deploy/SKILL.md` `inputs.variants` lists `key: workspace` under `when: deploy_action: prep` only. The JSON schema repeats that per branch. The two copies agree. The resolver is the one that ignores both.
- Schemas that reject `workspace`: three branches of one file (`review_deploy`, `bring_up`, `go_live`). I checked every `*.schema.json` under `.claude/skills/*/data` that mentions `inputs` and a closed-properties keyword: `cast-draft-changelog` and `dev-lens-connector` do not close `inputs` at the top level, so only the deploy schema is affected today.
- Readers of `inputs.workspace` in code: none found (`grep -rnE "inputs\??\.workspace"` over skills, hooks, workflow and integrations, tests excluded). The resolver uses `input.workspace` itself for `[workspace]` interpolation, so interpolation does not depend on the key being in `inputs`.
- History: `1b14df98e0` (2026-10-28, #451) added the write. Its message and `.claude/workflow/orchestrator/handoff-drafting.md` state the rule "A supplied `--workspace` writes `inputs.workspace`".

Options:

- W1 (pick). The resolver writes `inputs.workspace` only when the receiving manifest declares a `workspace` key for that skill and route. Interpolation and the `WORKSPACE_BINDING_CONFLICT` check stay. This removes the class: the producer adds only what the consumer declares. Breaks: any skill that reads `workspace` from the handoff without declaring it loses the value, so the leaf must search SKILL.md and subroutine prose for such readers first. Changes one doc sentence and the resolver tests that assert the unconditional write.
- W2. Add `workspace` to the three closed deploy branches. Smallest diff, but it keeps the class: the next closed schema fails the same way, and the schema then accepts a key the skill does not use.
- W3. Carry workspace outside `inputs` (a top-level handoff field). Cleanest shape, but it changes the handoff contract for every consumer and every recorded handoff fixture. Too large for this defect.

## 3. #952: where success is derived

- One place: `executeCrawlAndFetch` in `shared.ts`. Both `pull` and `resolve` call it, and it calls `writeManifest`. Deriving there fixes both commands, including `resolve`, which the report did not inspect.
- What proves a crawl reached URLs: `url_count` does not. It is the row count of `internal_all.csv` (`summarizeCrawl`), so one status-0 row counts as one URL. The proof is the number of `internal_all.csv` rows whose `Status Code` is greater than 0. `countCsvRows` only counts lines, so the code must read that column. `.claude/skills/_shared/libraries/parse-csv.ts` exists. Whether an integration may import from the skills tree is a boundary question for the leaf.
- Shape: the manifest records the derived count and a status that can be something other than `complete`. The command result's `ok` follows the status. One rule, two readers.
- Existing dead checks that become live: five scripts already test `manifest.status !== "complete"` (`ingest-spider-findings.ts`, `build-redirect-inventory.ts`, `generate-internal-all-robert-fixture.ts`, and two that record it). Today that test can never fire. With a derived status they need no change.
- Second copy of the rule: none is mechanical. The string `CRAWL_FAILED` does not exist in the framework (`grep -rln CRAWL_FAILED .claude integrations`, fixtures excluded, returns nothing). `test-audit-technical-seo/subroutines/phases/whole-skill-crawl.md` section C2 checks only that `latest.json`, `manifest.json` and raw files exist, then says "If the crawl fails, stop". The halt in the report was the model's own reading. After the fix, C2 should read the manifest status and not restate the rule.
- Doctor DNS/HTTP step: not needed for correctness once the outcome is derived. What it would add is an earlier failure, before a crawl dispatch. Signpost 5a puts the outcome first, and N1 is pending, so I would cut it.

## 4. Material forks

- K1. #949 fix side: W1 (pick), W2, W3 as above.
- K2. What a no-reach crawl does to the artifacts.
  - K2a write the manifest with a non-complete status, do not move `latest.json`, and return `ok: false` (pick). The evidence stays on disk and the last good crawl stays current.
  - K2b throw before writing anything. Simpler, but the operator loses the export that shows `0 Name Not Resolved`.
  - K2c write everything and only flip `ok`. `latest.json` then points at a failed crawl, and every later consumer must check status.
- K3. The threshold for "reached nothing".
  - K3a zero rows with an HTTP status (pick). It has one right answer.
  - K3b a share of failed rows. That is a judgment with no named source, so it cannot be a script check.
- K4. Doctor step.
  - K4a none (pick).
  - K4b add a remote resolve-and-fetch step. It needs N1 for its proof and adds an eleventh preflight step for a failure the outcome check now reports.
- K5. Status vocabulary: one new value such as `no_response` (pick) versus several (dns, timeout, blocked). The export's status text already carries the detail, so one value is enough.

## 5. Pitfalls and what removes each

- P1. W1 silently removes `workspace` from a skill that reads it from prose. Removed by the leaf's first step: list every skill whose SKILL.md or subroutines read `workspace` from the handoff, and check each declares it.
- P2. Consumers hold synced copies of both files and recorded handoffs with `inputs.workspace`. Removed by W1 changing only what new drafts write. Old handoffs with the key still fail on closed branches, as today.
- P3. `--list` and `--skip-crawl` runs. A list crawl of a few dead URLs is a legitimate result with zero responses. Removed by deciding in the leaf whether the rule applies to list mode, with one case each way.
- P4. Widening `status` beyond `'complete'` breaks type users. Removed by the five readers already comparing against `"complete"`, plus the typecheck in `framework:verify:cheap`.
- P5. A hand-copied expected value in tests (`seo-spider.test.ts` asserts `status: 'complete'`, `url_count: 3`). Removed by the test building its fixture export and asserting the derived status from it.
- P6. C2 prose drifts from the manifest rule again. Removed by C2 naming the manifest field and no rule of its own.

## 6. Proposed leaves

- L1. `resolver-declared-workspace` (#949): a draft for a skill and route that does not declare `workspace` holds no `inputs.workspace`, and one that declares it still does. Done when a blueprint-mode `go_live` draft with `--workspace` validates against the deploy schema with no hand edit, shown by the resolver's own tests plus one schema validation of the drafted handoff.
- L2. `spider-derived-crawl-status` (#952): a crawl whose export holds no row with an HTTP status ends with a non-complete manifest status, an unmoved `latest.json` and `ok: false` from `pull` and `resolve`. A normal crawl is unchanged. C2 reads the status. Proof uses a recorded export fixture, so no VPS access and no N1.

The two leaves share no file and need no order. N1 stays unused under K4a.
