# Admission notes: lean-check-classes (slot C)

Notes on `issues/chart/lean-check-classes/forks/admission.md` (four questions). Counts grounded in `.claude/scoreboard/census.md`, `.claude/scoreboard/mixed-read.md`, `.git/tamdoma-blocks.jsonl`, and live code.

---

## Q1 · `validate-handoff-schema.ts` (1,718L, 26 named refusal ids)

- **Decision status:** **Hybrid.** Splitting protection (N3), walk-state (split `2a` boundary), and unnamed form checks (`HANDOFF_ID_MAX_LENGTH`, `validateObjective`, `validateNoFillInputValue`, duplicate runtime `validateManifestStructure`) follows **taken answers** (`classes` `2a` + split `2a`). **Real operator choice by name:** cut the **5 removed-field ids** (ignore extra keys) vs collapse them into one `unknown-field` refusal (plus N3 confirmation on the 4 protection ids and `path-security.ts` `..`).
- **What it protects today + evidence:** Runs at Skill admission (`enforcement/rules/handoff-schema.ts`). Census: **29 `handoff-schema-invalid` stops** (`mixed-read.md`: **21 right, 8 wrong = 27.6% wrong**). Right stops caught missing required inputs (12), wrong skill/mode/phase for blueprint (5), missing route (2), repo-root write window (1), empty batch work (1). Wrong stops: retired bookkeeping fields (3: `2026-11-10` ×2, `2026-11-19`), `verified_inputs` (2: `2026-10-06`, already deleted from source), ownership bookkeeping (1: `2026-11-20`), benign `..` inside repo (1: `2026-11-22`), phase-machinery state (1: `2026-11-30`). Wrapper `handoff-invalid` (missing JSON) was 3/3 right and stays.

### Per-id table (all 26 kebab-case ids in `.claude/hooks/validation/validate-handoff-schema.ts`)

*(Ledger note: `census.md` aggregates schema failures under `handoff-schema-invalid` [29 stops]; per-id counts come from `mixed-read.md` reasons.)*

| Refusal id | Class | Stops / wrong | What still catches it if cut |
|---|---|---|---|
| `handoff-business-path-invalid` | **protection (N3)** | 0 / 0 | Kept (`business-write-gate.ts` also guards writes) |
| `handoff-business-path-undeclared` | **protection (N3)** | 0 / 0 | Kept (N3 client-original declaration) |
| `handoff-amend-decision-invalid` | **protection (N3)** | 0 / 0 | Kept (N3 operator approval evidence) |
| `handoff-edit-evidence-invalid` | **protection (N3)** | 0 / 0 | Kept (N3 traversal + review-deploy target guard) |
| `handoff-route-invalid` | **objective input** | 0 / 0 | Kept (non-empty route string) |
| `direct-route-required` | **objective input** | 2 / 0 | Kept (2/2 right; routed skill needs route) |
| `phase-route-unknown` | **objective input** | 0 / 0 | Kept (route exists in skill `routes`) |
| `offer-route-required` | **objective input** | 0 / 0 | Kept (`offer_slug` route match) |
| `subroutine-outputs-written-unparseable` | **objective input** | 0 / 0 | Kept (corrupt subroutine YAML) |
| `subroutine-output-invalid` | **objective input** | 0 / 0 | Kept (empty declared output path) |
| `handoff-invalid` *(selection)* | **walk** -> chart 5 | 0 / 0 | Deferred to `lean-walk-control` |
| `handoff-blueprint-mismatch` | **walk** -> chart 5 | 0 / 0 | Deferred to `lean-walk-control` |
| `phase-not-in-blueprint` | **walk** -> chart 5 | 1 / 0 | Deferred to `lean-walk-control` |
| `skill-not-allowed-in-phase` | **walk** -> chart 5 | 3 / 0 | Deferred to `lean-walk-control` |
| `phase-scope-mismatch` | **walk** -> chart 5 | 1 / 0 | Deferred to `lean-walk-control` |
| `phase-route-required` | **walk** -> chart 5 | 0 / 0 | Deferred to `lean-walk-control` |
| `skipped-phases-invalid` | **walk** -> chart 5 | 0 / 0 | Deferred to `lean-walk-control` |
| `skipped-phase-unknown` | **walk** -> chart 5 | 0 / 0 | Deferred to `lean-walk-control` |
| `skipped-phase-not-prior` | **walk** -> chart 5 | 0 / 0 | Deferred to `lean-walk-control` |
| `subroutine-output-placeholder-unresolved` | **walk** -> chart 5 | 0 / 0 | Deferred to `lean-walk-control` |
| `output-parity-mismatch` | **walk** -> chart 5 | 0 / 0 | Deferred to `lean-walk-control` |
| `handoff-subroutines-removed` | **form** (removed) | ~3 / 3 *(retired)* | `phase-route-required`/`direct-route-required`; `contracts-verify` checks docs |
| `handoff-libraries-removed` | **form** (removed) | *(in retired)* | Skill frontmatter `libraries:` controls loading; extra key ignored |
| `inputs-subroutines-removed` | **form** (removed) | *(in retired)* | Same as `handoff-subroutines-removed` |
| `handoff-deliverable-path-removed` | **form** (removed) | *(in retired)* | `Missing outputs.deliverable_dir` catches missing output dir |
| `handoff-ownership-removed` | **form** (removed) | 1 / 1 | Route `outputs_written` owns file scopes; extra key ignored |

*Unnamed checks in the same file:*
- **Protection (N3, keep):** `validatePathSecurity` (`path-security.ts` traversal/secrets; keep `..` strict unless realpath-inside-repo is proved — 1 wrong stop does not justify weakening traversal N3), `validateOutputPathPolicy`, `validateWorkspaceArtifactRoot` (1/1 right `2026-12-03`), `validateBusinessDataPath`, `validateUserConfirmation`, `outputs.scratch_dir` prefix.
- **Objective input (keep):** envelope (`$schema`, `skill`, `mode`, `inputs`, `outputs`), skill match, `outputs.log_path`/`deliverable_dir`, required/typed/enum/`one_of` inputs (12/12 right), `validateBusinessBindings` (`[placeholder]`), `buildContext`/`checkFit`.
- **Walk-state (chart 5):** `INV_*` (`validateOperatorInvariantPropagation`), `validateDelta*`, `unknown-batch-worker`/`worker-pin-matches-no-group`/`parallel_max`.
- **Form / repeated type (cut under `classes` `2a`):** `HANDOFF_ID_MAX_LENGTH`, `validateObjective`, `validateNoFillInputValue`, `validateManifestStructure` (confirm `contracts-verify.ts` coverage in handoff member table per `classes` `2a`), `validateDataLedPrResearchBuildHandoff` (if N1 cuts `data-led-pr-campaign`).
- **Parallel-workspace constraint (`wrong-stops` `1a`):** Report the 4 `activeWorkspace()` callers here (`validateWorkspaceArtifactRoot`, `validateOutputPaths`, `validateSubroutineOutputParity`, `validateOperatorInvariantPropagation`); add no new single-workspace reader.

- **Options (5 removed-field ids):**
  - **1a (rec) — Cut all 5 ids (ignore unknown extra keys; keep objective required-field refusals).** *Operator effect:* Runs stop halting on harmless legacy keys while missing real fields still fail. *Reason:* All 4 sampled retired/ownership stops in `mixed-read.md` were **wrong**; `Missing outputs.deliverable_dir` already catches `deliverable_path` typos. *Cost:* Dead keys (e.g. `handoff.libraries`) are ignored silently rather than flagged.
  - **1b — Collapse into one `unknown-field` refusal (reject unlisted top-level/`outputs` keys).** *Operator effect:* Same 4 wrong stops recur under a vaguer error, plus breaks forward-compatible extra keys from future charts (`lean-deliverable-record`).
  - **1c — Keep all 5 ids.** *Operator effect:* Keeps 4+ wrong stops on retired fields.
- **Pitfalls & removals:** *Pitfall:* Cutting `handoff-deliverable-path-removed` leaves missing `deliverable_dir` unblocked -> *Removal:* proof checks `{ outputs: { deliverable_path: "..." } }` still fails `Missing outputs.deliverable_dir`. *Pitfall:* Cutting `validateManifestStructure` before verifying static coverage -> *Removal:* `classes` `2a` handoff member table confirms `contracts-verify.ts` checks every skill's frontmatter.
- **Smallest proof (unit run enough; no E2E):** `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts` at `validateHandoffSchema` / `pretool-skill.ts`: **before** cut, valid handoff with `subroutines: []` + `outputs.ownership: {}` refuses; **after**, it passes (allowed neighbour), while `{ outputs: { deliverable_path: "..." } }` still refuses (`Missing outputs.deliverable_dir`) and bad N3 paths on the 4 protection ids + `validateWorkspaceArtifactRoot` still refuse.

---

## Q2 · `context-embed` (`.claude/hooks/infrastructure/enforcement/rules/context-embed.ts`, 170L)

- **Decision status:** **Already decided by `classes` `1a` ("cannot run" on live routes) — one-line confirmation.**
- **What it protects today + evidence:** Refuses a `units/*` Skill dispatch when an `embed_as` optional input (`brand_voice_path`) is missing from `unit_spec_path`. **Live code (`git grep embed_as .claude/` + `.claude/skills/write-content/SKILL.md`):**
  1. Only **`write-content`** (and its `subroutines/{units,targeted}/*.md`) declares `embed_as: inputs.voice`.
  2. `write-content/SKILL.md` `routes:` lists ONLY `default`, `prep`, `finalize`, `apply-change` — **zero `units/*` routes**. Live page writing runs `write-batch` through `meta-batch-slot-*` (no `embed_as`, unit specs live in `work.items[].spec_path`).
  3. **0 stops across 2,677 dispatches** (`census.md`, `.git/tamdoma-blocks.jsonl`). **Not N3.**
- **Options:**
  - **2a (rec) — Delete `context-embed.ts`, `tests/context-embed.test.ts`, its `RULE_PRIORITIES` slot in `enforcement/engine.ts`, its assertions in `tests/rule-pipeline-order.test.ts`, and its bullet in `workflow/orchestrator/{interaction-checkpoints,invoke-contract}.md`.** *Operator effect:* Zero runtime behavior change; drops 170L + dead rule slot (skip list for `hook-guard-test-audit`). *What still catches missing voice:* `write-content/libraries/writer-brief.md` instructs reading voice directly; `tests/client-voice-spine.test.ts` verifies voice delivery; `write-review-copy` reviews copy voice.
  - **2b — Keep `context-embed.ts` (or rewrite for `meta-batch-slot-*` `work.items[]`).** *Operator effect:* Adds batch plumbing right before `lean-batch-context` (chart 9) redesigns batch context.
- **Pitfalls & removals:** *Pitfall:* Deleting `context-embed.ts` while `enforcement/engine.ts` `RULE_PRIORITIES` still lists `'context-embed': 24` crashes `loadRules()` fail-closed, and `rule-pipeline-order.test.ts` fails. *Removal:* Done-criterion removes `'context-embed'` from `RULE_PRIORITIES`, updates `rule-pipeline-order.test.ts` and orchestrator docs, and cleans `embed_as:` from `write-content`.
- **Smallest proof (unit run enough; no E2E):** `bun test ./.claude/hooks/tests/rule-pipeline-order.test.ts` + `pretool-skill.ts` entry: **before & after**, valid `write-content` handoff passes (allowed neighbour) and `write-content` handoff missing required `ia_path` refuses (refused input) with `loadRules()` succeeding without `context-embed`.

---

## Q3 · `undeclared-agent` (`.claude/hooks/pretool/pretool-agent.ts`, 61L)

- **Decision status:** **Real operator choice (N3 open row):** promote to N3 protection vs keep as ordinary objective check. (Dispatch lookup via `running-dispatches.ts` stays untouched here; implementation changes belong to `lean-walk-control`.)
- **What it protects today + evidence:** Refuses a forked skill (`agent_id` present) calling `Agent` when its `SKILL.md` `tools:` omits `Agent`. Evidence (`mixed-read.md`, `census.md`): **8/8 RIGHT (0% wrong)** across 2 sessions (`2026-11-27` review skill tried 2 nested reviewers; `2026-11-28` build skill tried 6 per-slug editors). `.claude/settings.json` sets `onFailure: "block"` on `Agent`.
- **Options:**
  - **3a (rec) — Keep AND promote into confirmed N3 (paid/cost + scope + authority boundary).** *Operator effect:* Undeclared nested `Agent` spawns stay hard-blocked across all future charts; cannot be silently pruned. *Reason:* Prevents silent token-spend multiplication and unwindowed writes; 100% precision. *Cost:* `lean-walk-control` must preserve this invariant.
  - **3b — Keep as an objective capability check (not N3).** *Operator effect:* Same runtime stop today, but vulnerable to pruning in `lean-walk-control`.
- **Pitfalls & removals:** *Pitfall:* `pretool-agent.ts` refuses `ambiguous-running-skill` when >1 unclaimed fork dispatch is open in one session — collision risk for future parallel workspaces (`wrong-stops` `1a` note). *Removal:* Record in CHART.md Fog / `lean-walk-control` carries so chart 5 keys dispatches by `agent_id`.
- **Smallest proof (unit run enough; no E2E; no code change here):** Spawn `pretool-agent.ts` **before & after**: forked skill omitting `Agent` refuses `undeclared-agent` (refused input); forked skill declaring `Agent` (or main session without `agent_id`) passes (allowed neighbour).

---

## Q4 · Three static conformance scans with no runtime importer

- **Decision status:** **Split.** `validate-handoff-fixtures.ts` is **already decided by `classes` `1a`/`2a` (duplicate/warn-only)**; keeping the other two is a **brief operator confirmation / leaf wiring choice** (neither is owned by `lean-tests`).
- **Live inspection (all 3 run in `hooks:selftest` per `.claude/hooks/selftest-timings.json`; 0 runtime stops in `census.md`/`.git/tamdoma-blocks.jsonl`; none N3):**
  1. **`validate-handoff-fixtures.ts` (110L) + `tests/validate-handoff-fixtures.test.ts` (48L):** Owned by `issues/open/lean-tests/test-cuts/hook-guard-test-audit/design.md`. Scans `.claude/skills/*/fixtures/handoffs/*.json` — **only 5 files exist**: 4 in `dev-lens-connector` (ALREADY validated by `.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts` via `package.json` `test:lens-connector`), 1 in `design-create-mockup` (hardcoded warn-only, never fails), 0 in `admin-activate-partner`.
  2. **`validate-producer-consumer-bindings.ts` (622L) + `tests/producer-consumer-bindings.test.ts`:** **Not** in any `lean-tests` cut leaf. Checks blueprint phase order and producer->consumer bindings across live blueprints; **not duplicated by `contracts-verify.ts`**.
  3. **`validate-write-lane-reachability.ts` (404L) + `tests/write-lane-reachability.test.ts`:** **Not** in any `lean-tests` cut leaf. Probes every skill's `outputs_written` and blueprint `.spec/` paths against `decideSpecPath` and `preWriteValidation` — catches unreachable write lanes before release and verifies `wrong-stops` Q3.
- **Options:**
  - **4a (rec) — Delete `validate-handoff-fixtures.*` here (add to `hook-guard-test-audit` skip list); KEEP `validate-producer-consumer-bindings.ts` and `validate-write-lane-reachability.ts` as static verify scans.** *Operator effect:* Drops dead duplicate fixture check while keeping static blueprint-binding and write-lane verification in `hooks:selftest`. *What still catches fixture bugs:* `verify-connector-fixtures.ts` checks all 4 blocking Lens fixtures; `design-create-mockup` was warn-only. *Cost:* Update `write-lane-reachability.test.ts` when `validate-yaml-frontmatter`/`validate-spec-path` change.
  - **4b — Delete all three.** *Operator effect:* Faster selftest, but loses pre-merge blueprint-binding and write-lane reachability checks during `lean-walk-control` and `lean-website-blueprint`.
  - **4c — Hand all three to `lean-tests`.** *Operator effect:* Leaves the two kept catchers ownerless and wastes an audit turn on `validate-handoff-fixtures`.
- **Pitfalls & removals:** *Pitfall:* `write-lane-reachability.test.ts` imports `validateYamlFrontmatter` and pins `validate-spec-path` rules that `classes` `1a` and `wrong-stops` alter. *Removal:* Update `write-lane-reachability.test.ts` in the same leaf that touches those files.
- **Smallest proof (unit runs enough; no E2E):** **Before & after** deleting `validate-handoff-fixtures.*`: `bun .claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts` passes real Lens fixtures (allowed) and refuses a mutated invalid fixture (refused); `bun test ./.claude/hooks/tests/producer-consumer-bindings.test.ts ./.claude/hooks/tests/write-lane-reachability.test.ts` passes repo skills (allowed) and refuses a planted unreachable `.spec/orchestrator/bad/x.md` output (refused).

---

## Practitioner research (Aug–Dec 2026, additions to `map-merged.md`)

`map-merged.md` already cites **Eugene Yan** (2026-11-22: 8/12 eval graders wrongly rejected valid output on form), **Husain & Shankar** (2026-09-18: code checks only for objective rules; prune always-passing checks except safety barriers), and **Wang & Zhang** (`arXiv:2611.16289`, 2026-11-12: specification satisficing). One late-2026 distinction sharpens Q1:

- **Anthropic & OpenAI strict structured-output/tool docs vs. post-hoc MCP/agent manifest validators (late 2026):** `additionalProperties: false` has **zero false-stop cost** under **grammar-constrained decoding (`strict: true`)** at token sampling (Anthropic `output_config.format`/strict tools; OpenAI Responses API strict mode). Enforcing `additionalProperties: false` in a **post-hoc validator** over LLM-written JSON/manifests causes edit-loop false stops on harmless extra metadata without catching semantic bugs. *Applies to Q1:* keep required/typed checks strict, cut the 5 removed-field refusals (`1a` over `1b`).
- **Searches run (no stronger first-hand Aug–Dec 2026 quantitative post-hoc admission study found):**
  - `"tool" OR "skill" "schema" validation "strict" OR "additionalProperties" OR "unknown fields" "coding agent" OR "MCP" "false" OR "error" 2026 August OR September OR October OR November OR December`
  - `("Anthropic" OR "OpenAI" OR "LangChain" OR "Vercel" OR "Stripe") "tool call" OR "structured output" schema validation "strict" OR "permissive" agent harness 2026`
