# brief-2: homepage-chain seed tree

Worktree: /home/ivan/.akrogon/worktrees/framework/homepage-chain-recording-u2
Leaf branch base: homepage-chain-recording @ 77c567b4f

## 1. Goal

Plan D2/U2: commit the 2-site seed tree the paid run copies into its consumer — the pre-`network-homepage-design` state of a throwaway copy of fixture-network site-1/site-2.

## 2. Numbered acceptance criteria

1. `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/seed/` exists with:
   - `control/satellite-network-config.json` — the fixture control config trimmed to `[site-2, site-1]` **in that order** (this order is load-bearing: verify picks the first findings.sites member holding the repair allowance), `network_id` `homepage-chain-2026-q4`, `site_type_distribution` trimmed to `{partner_business:1, review_or_comparison:1}`, `network_dilutor_ledger_path` rewritten to the new network id.
   - `control/ledger.json` — a real generated ledger trimmed to the two sites, `network_id` and `config_hash` updated (`config_hash = sha256(stableJsonForHash(config))`, the init.ts:128 formula; import `stableJsonForHash` from `.claude/hooks/infrastructure/hash-canonical.ts`).
   - `00-network/` — the runtime-generated network artifacts from one fixture-runner child run for the same two sites: `providers.json`, `citations.json`, `pools/`, `dilutor-eligibility.json`, `topic-facts.json`, `persona-seeds.json` (plus anything else generated there at runtime; exclude `provider-observations.json`, `pool-observations.json`, `captures/`, `operator-ranking.json`, `topic-facts-judgments.json` — input artifacts the run does not read). Check `run-sites.ts`/`prepare-rendered-review.ts`/`display-copy` inputs: `providers.json` is required by display-copy; `citations.json` by dilutor provenance in the audit.
   - `sites/site-1/`, `sites/site-2/` — per site: `01-persona/`, `02-schema/`, `03-ia/`, `05-design-system/` (tokens only; no `homepage-design/`), `06-images/` plus `06-images/photos.json` written as `{"_schema_version":"1.0.0","entries":[],"_content_hashes":{}}`, and the committed recorded `04-content/` tree copied verbatim minus `home-display.json` (it does not exist there today — assert that). Exclude `07-build/`, `07-project/`, `08-domain/`, `08-audit/`, `08-review/`.
2. `seed/PROVENANCE.md` states the derivation: `bun .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` child run (one pass) → copy generated dirs → trim config+ledger → add `photos.json` stubs; names source revision and generation date.
3. `seed/` contains no absolute paths that would break when copied under a consumer (generated artifacts use relative paths where the fixture uses them); verify by grep for the run tmpdir or worktree absolute path in committed seed files and fix by writing the artifact from a normalized form, or document that the file is rewritten on seed copy in PROVENANCE.md.

## 3. Read-first list

- `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` — `seedRun`, `execNetworkInit`...`execImageBootstrap` (the real producers), `RUNS_DIR`, `NETWORK_ID`.
- `.claude/workspaces/seo/satellite-network/test/fixture-network/` — control config, `00-network/` inputs, `sites/site-*/04-content`.
- `.claude/skills/design-satellite-homepage/scripts/design-prep.ts` — which artifacts the design lane reads (`providers.json`, sitemaps, `04-content`, `photos.json`).
- `.claude/skills/dev-render-satellite/scripts/site-dist.ts` — `loadPhotosFile` (empty entries shape).
- This skill folder's `ponytail.md`.

## 4. Change list and needed interfaces

Owns: `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/seed/**`.

Consumed later by brief-3 (command seeds the consumer from it) and brief-5 (spine seeds the same tree under `ctx.runRoot`). The generated dirs come from one fixture-runner run at your worktree HEAD; you may run `run-fixture-network.ts --child <tmp>` style or a small throwaway script under `$TMPDIR` that calls the same exported exec* functions — do NOT commit the generator. If a needed generated dir is absent because a step's executor only writes under specific conditions, name it in your report instead of inventing bytes.

## 5. Do-not, reasons and exceptions

- Do not edit existing fixture-network files — this leaf adds under `homepage-chain/` only.
- Do not commit `.temp`, run roots, or the generator script.
- Do not write a `homepage-design/` dir or `home-display.json` into the seed — they are run outputs.
- Do not reorder `sites[]` — the site-2-first order is the verify pick rule (D3).
- If trimming `site_type_distribution` or `sites[]` makes `satellite-network-config` schema validation fail, keep the minimal valid form and report the constraint; the schema lives at `.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json` — validate the final config against it.

## 6. Ordered steps

1. Produce one fixture-runner child run under `$TMPDIR` (its exported exec functions cover init → image-bootstrap; you need the state after `per-site-image-bootstrap`, before any review/write steps that need `07-build` recorded bytes — the recorded build copies bytes you will not need; stop before or tolerate its copy).
2. Assemble `seed/` per criterion 1; validate the config against its schema (the repo's ajv is installed; `satellite-ledger.ts` `assertValidSatelliteConfig` or the schema file directly).
3. Grep the seed for absolute paths; write `PROVENANCE.md`; commit.

Advisory: ~10-40 committed files, under 30 turns.

## 7. Commands

- `bun -e 'import {readFileSync} from "node:fs"; import Ajv2020 from "ajv/dist/2020"; const a=new Ajv2020({allErrors:true,strict:false}); const v=a.compile(JSON.parse(readFileSync(".claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json","utf8"))); const ok=v(JSON.parse(readFileSync(".claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/seed/control/satellite-network-config.json","utf8"))); if(!ok) throw new Error(a.errorsText(v.errors)); console.log("config ok")'`
- `grep -rn "$(pwd)\|/tmp/\|/var/tmp/" .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/seed/ || echo "no absolute paths"`

Keep output via `akrogon run-check --name seed -- <cmd>` and cite the printed `check seed: <exit> <path>` line.

## 8. Done-when, evidence and report

Seed tree committed on this worktree's detached HEAD, config schema-valid, provenance recorded. Commit message `feat(homepage-chain-recording): two-site homepage-chain seed tree`.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
