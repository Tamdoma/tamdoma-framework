# Position

The implementation brief inherits the right architectural decisions (sibling skill at `.claude/skills/test-audit-pbn-network/`, two-mode dispatch, meta-create-skill via Task subagent with `handoff-v1`, content-addressed deterministic artifacts, strict halt-on-any-failure with no engine-side bypass flags, 13 config fields, three explicitly-deferred fields) and the right execution sequencing (Phase 0 preflight → Phase 1 handoff authoring → Phase 2 scaffold generation → Phase 3 schemas → Phase 4 config → Phase 5 per-site → Phase 6 network-comparison → Phase 7 preflight/post-audit → Phase 8 tests → Phase 9 quickref → Phase 10 cross-leaf → Phase 11 verify). Reject any framing that hand-authors `SKILL.md`, drops the test harness, or lets the audit engine accept a bypass flag — the inherited brief already does.

The brief has nine concrete implementation-blocking gaps that will produce broken intermediate artifacts if the executor follows it literally. Every gap is grounded in a live-repo file the executor will inevitably touch (`arch-define-entity-creation.json`, `pbn-network-config.schema.json`, `meta-create-skill/SKILL.md`, `package.json`'s `framework:verify` chain, `partitioned-skill-template.md`, the existing `test-audit-deliverable` skill). I record these as binding implementation corrections, not as new scope.

# Recommended Direction

## Implementation corrections (binding — apply before Phase 1 starts)

### I1. Phase 1's handoff JSON field placement is invalid against `handoff-v1`

Phase 1 step 2 lists `$schema`, `objective`, `inputs`, `outputs.log_path`, `deviations`, then ALSO `name`, `description`, `output-type`, `model`, `tools`, `disable-model-invocation`, `workspace`, `subroutines`, `process-steps`, `validation-checks` as if they are top-level handoff fields. The live `handoff-v1` shape, witnessed in `.spec/orchestrator/handoffs/arch-define-entity-creation.json` and confirmed against `.claude/skills/meta-create-skill/SKILL.md` `inputs:` block, is:

```json
{
  "$schema": "handoff-v1",
  "objective": "...",
  "inputs": {
    "name": "test-audit-pbn-network",
    "description": "...",
    "output-type": "artifact",
    "process-steps": [ ... ],
    "validation-checks": [ ... ],
    "subroutines": [ ... ]
  },
  "outputs": {
    "log_path": ".spec/orchestrator/handoffs/test-audit-pbn-network-creation.log.json"
  },
  "deviations": {
    "model": "opus",
    "workspace": "testing",
    "tools": "Read, Write, Glob, Grep, Bash",
    "allowed-tools": ["Read", "Write", "Glob", "Grep", "Bash"],
    "disable-model-invocation": true,
    "argument-hint": "[handoff-json-path]"
  }
}
```

The semantic skill-creation inputs (`name`, `description`, `output-type`, `process-steps`, `validation-checks`, `subroutines`) live under `handoff.inputs.*`. The skill-config overrides (`model`, `tools`, `allowed-tools`, `workspace`, `disable-model-invocation`, `argument-hint`) live under `handoff.deviations.*`. Top-level handoff fields are exactly: `$schema`, `objective`, `inputs`, `outputs`, `deviations`. If the executor follows the brief literally, `meta-create-skill` will reject the handoff during its startup-contract validation step ("read the handoff JSON from `$ARGUMENTS`, validate `$schema: handoff-v1`, resolve `handoff.inputs.*`...") and the implementation phase blocks at Phase 2 step 1 with no diagnostic the brief anticipated. Rewrite Phase 1 step 2 to mirror the real shape.

### I2. The 17-subroutine list contradicts Workstreams B and C

Workstream A enumerates 17 partitions including `validation/check-nap-plausibility` and three network-comparison entries (`validation/network-semantic-similarity`, `validation/network-url-jaccard`, `validation/network-dom-structural`). But:

- Workstream B (per-site checks) lists 10 entries (01–10) and **none of them is "nap-plausibility."** No body for that subroutine exists in the brief. The implementation phase would scaffold an empty partition with no spec to enrich.
- Workstream C (network-comparison checks) lists **four** entries: `01-paragraph-embedding-pairwise`, `02-dom-structural-pairwise`, `03-url-slug-jaccard`, `04-design-system-uniqueness`. Workstream A only includes the first three. The fourth (`04-design-system-uniqueness`) has a real Workstream C body but no Workstream A partition entry, so the meta-create scaffold will not produce a folder for it, and the implementation phase has no place to author its TypeScript module.

Net effect: scaffold a phantom subroutine (`check-nap-plausibility`) and skip a real one (`network-design-system-uniqueness`). Reconcile to one of three options before Phase 1:

- **Option A (preferred):** Drop `validation/check-nap-plausibility` from Workstream A's list; add `validation/network-design-system-uniqueness` in its place. Net partition count stays 17. The plan reads coherently end-to-end.
- **Option B:** Fold `network-design-system-uniqueness` into `validation/post-audit` as a cheap cross-check (it's just a uniqueness assertion across `chosen-ds.json` slugs — no pairwise computation). Drop `check-nap-plausibility`. Net count drops to 16.
- **Option C:** Add a Workstream B body for `check-nap-plausibility` that defines what NAP-plausibility means here (cross-checking `LocalBusiness` JSON-LD addresses against `01-persona/persona.json`). This is real new scope that the planning brief did not authorize.

I recommend Option A. It preserves the planning brief's check inventory exactly without introducing new scope.

### I3. Subroutine paths in Phases 5/6/7 contradict the partitioned-skill template

The brief writes per-site check paths as `subroutines/run/per-site-checks/01-client-link-payload/index.ts` and network-comparison paths as `subroutines/run/network-comparison/01-paragraph-embedding-pairwise/index.ts`. Two problems:

1. **The partition root is wrong.** The partitioned-skill template (`.claude/skills/meta-create-skill/kit/partitioned-skill-template.md`) and every existing partitioned skill in `.claude/skills/` use flat partitions: `subroutines/<partition>/<name>.md`, with `<partition>` ∈ `{phases, prep, units, batch, finalize, validation, semantic}`. There is no `subroutines/run/per-site-checks/...` convention. `meta-create-skill` will scaffold `subroutines/validation/check-link-payload.md`, `subroutines/validation/network-semantic-similarity.md`, etc. — flat, not nested under `run/per-site-checks/`.

2. **Subroutine bodies are markdown, not `index.ts`.** The skill-shape scanner (`.claude/hooks/scripts/scan-skill-shape.ts`) reads `<partition>/<name>.md` files; subroutine procedural bodies are markdown that calls out scripts. TypeScript implementation belongs under `scripts/` (the convention `meta-create-skill` enforces by requiring `scripts/.gitkeep`). For example, the EXIF check body is `subroutines/validation/check-exif.md`, which calls `scripts/check-exif.ts` via Bash.

Rewrite Phases 5, 6, 7 to author:
- `subroutines/validation/check-<name>.md` (procedural body)
- `scripts/check-<name>.ts` (deterministic logic)

Then Phase 9's quickref body documents both surfaces. The brief's current "10 per-site check TypeScript modules" framing is half-right — there are 10 TypeScript modules under `scripts/`, plus 10 markdown procedural bodies under `subroutines/validation/`.

### I4. Phase 4 is missing the actual schema path, the version bump, and the `additionalProperties: false` collision

Phase 4 says "Read the current `pbn-network-config.schema.json` (owned by Leaf 1)" without pinning a path. The file is at `.claude/workspaces/seo/satellite-network/schemas/pbn-network-config.schema.json` (witnessed via Glob). Three real implementation snags the brief omits:

1. **The schema declares `_schema_version: { "const": "0.2.0" }` and `additionalProperties: false`.** Adding 13 root-level properties without bumping the const causes every existing `pbn-network-config.json` instance asserting the const to mismatch the new schema; AND `additionalProperties: false` rejects any new property that isn't explicitly added to `properties`. The brief must bump `_schema_version` (suggest `0.3.0`) and add every new field to `properties`.
2. **The schema's existing `required` array currently lists 19 entries.** Adding the 13 audit fields to root-level `required` invalidates every existing `pbn-network-config.json` instance that doesn't already have the audit block. Two safer options:
   - Land all 13 fields under a single new optional `audit` sub-object: `{ thresholds: {...}, lighthouse: {...}, dilutor: {...}, embedding: {...}, network_comparison: {...}, sitemap: {...} }`. Make the `audit` object itself optional at root, but `required: true` for every nested field once the parent is present. Audit's preflight halts with `THRESHOLDS_NOT_CALIBRATED` if `audit` is absent OR if any nested threshold equals `RECOMMENDED_DEFAULT_PENDING_CALIBRATION`. This is one logical addition Leaf 1's consumers can validate as a single schema diff, not 13 separate ones.
   - Add the 13 fields at root as optional, each with the placeholder default. Cheaper diff but pollutes the root namespace.
3. **The Phase 4 verification step (`bun run framework:verify`) will not catch a `_schema_version` consumer breakage.** Verify also runs Leaf 1's downstream tests if any exist; flag this dependency in the rollout notes.

I recommend the nested `audit` sub-object. The brief should be explicit about the chosen shape; today it lists 13 root-level field names without a parent.

### I5. The verification commands don't match the framework's actual verify chain

`package.json` defines:
- `bun run framework:verify` = `bun run hooks:verify && bun .claude/hooks/tests/test-workspace-paths.ts && bun run contracts:verify && bun run skills:scan && bun run integrations:verify`
- `bun run hooks:verify` = `bun run hooks:typecheck && bun run hooks:selftest && bun run hooks:parity && bun run hooks:verify-libraries && bun run hooks:verify-mojibake`

Two consequences for the implementation brief:

1. **Phase 11 lists `bun run skills:scan --json`, `bun run hooks:typecheck`, `bun run framework:verify` as three separate steps.** `framework:verify` already runs both `skills:scan` (no `--json` flag — that flag is operator-facing for machine-readable diff) and `hooks:typecheck` (via the `hooks:verify` chain). Calling all three is redundant; `framework:verify` alone covers both. Replace Phase 11 steps 1–3 with one `bun run framework:verify` call. Use `bun run skills:scan --json` only when the executor needs to programmatically diff the scan output (e.g., between Phase 2's freshly-generated scaffold and Phase 11's enriched skill).

2. **`hooks:verify-mojibake` is in the chain.** This scanner rejects smart quotes, en-dashes, em-dashes, and other typographic Unicode characters in source files. `data/llm-tic-bans.json` and `kit/quickref.md` are likely surfaces where an editor may auto-correct ASCII to typographic forms (Mac default behavior). Add a regression-checklist item: every authored file uses straight ASCII quotes (`"`, `'`), straight hyphens (`-`), and no smart-quote characters; verify with `bun run hooks:verify-mojibake` independently as a gate before Phase 11.

### I6. Phase 0 is operator-machine preflight, not implementation execution

Phase 0 verifies `bun --version`, peer-tool installability (Lighthouse, ExifTool, browser-core), and `meta-create-skill` reachability. This is operator-side environment setup, not work the implementation phase produces. It also duplicates what `subroutines/validation/preflight/` does at audit runtime. Drop Phase 0 from the implementation execution structure and replace with a one-line "Implementer's environment must satisfy the audit's runtime preflight; if not, fix that before starting Phase 1." The implementation phase produces **the skill that asserts these conditions**, not the conditions themselves.

The exception worth keeping: confirm `meta-create-skill` is reachable as a Task subagent before Phase 2 (a real implementation-time precondition since Phase 2 spawns it). Move that one check to a Phase 1 sub-step.

### I7. Phase 2's "capture failure as a `deviations` entry" misuses the field

`deviations` in `handoff-v1` is the override block (model/workspace/tools/allowed-tools/disable-model-invocation/argument-hint), not a "what went wrong" log. Re-spawning meta-create-skill after a generation failure does not add anything to `deviations`. The failure record belongs in **the execution log** (`outputs.log_path`), which `meta-create-skill` writes per its Final Verification contract. Phase 2 step 3 should read: "If verification fails, read the execution log at `outputs.log_path` to diagnose the gap, fix the handoff inputs, and re-spawn." Do not touch `deviations` for failure tracking.

### I8. Phase 8's test harness needs a Lighthouse strategy the brief omits

Phase 8 fixtures cover every halt code, but the brief omits how Lighthouse runs in tests. Lighthouse requires a SERVED HTTP endpoint (a static `dist/index.html` won't suffice — Lighthouse spawns Chrome and navigates to a URL). Two viable test strategies:

- **Stub Lighthouse-CLI in test mode.** The test harness sets `LIGHTHOUSE_TEST_RECORDED_OUTPUT=path/to/recorded.json` env var; the `scripts/check-lighthouse.ts` shells out to the env-var-recorded JSON instead of running real Lighthouse. Real Lighthouse runs only in a separate `test:lighthouse-integration` script the operator invokes manually before merging.
- **Boot a local HTTP server in the test fixture's setup.** `Bun.serve()` is built-in and cheap; serve `test/fixtures/site-N/dist/` on a random port; pass the port to Lighthouse via the existing CLI args. This exercises the real Lighthouse pipeline but adds a few seconds per fixture.

Either is fine; the brief should pick one and document it in Phase 8 step 1. Without a stated strategy, the implementer faces a hidden decision mid-Phase-8.

### I9. Phase 10's coordination-addenda timing surfaces conflicts too late

Phase 10 files cross-leaf coordination addenda LAST. But Phase 4 (config schema additions) makes the schema diff Leaves 2, 4, 8 will inherit. If those leaves' planning consultants object to threshold transfer (the brief flags this risk in Rollout Notes), the objection surfaces AFTER Phase 4 has already shipped the schema change — which means a downstream leaf may bounce back to `P-draft` and force this skill to re-verify everything. Move coordination-addendum filing to a Phase 4 sub-step (right after the schema diff lands, before Phase 5). Surface conflicts before the heavy enrichment work begins.

## Missing primitives the brief should add

### MP1. Subroutine markdown bodies need a contracted shape

The brief lists 17 subroutine partitions but doesn't specify what each subroutine markdown body must contain. Per `partitioned-skill-template.md` and existing partitioned skills (`test-audit-deliverable/subroutines/checks/universal.md`, etc.), each subroutine markdown follows a pinned shape: `## Purpose`, `## Inputs`, `## Steps`, `## Outputs`, `## Halt Conditions`. Add a regression-checklist item: every authored subroutine markdown contains those five sections; the skill-shape scanner enforces partition-shape per `scan-skill-shape.ts`.

### MP2. The acceptance test harness needs a deterministic-output asserter

The Phase 8 fixtures verify halt codes fire. But the planning brief's acceptance criterion "Resume of a failed audit: re-running against the same inputs produces byte-identical readiness artifacts" needs its own asserter — a fixture that audits a network twice and computes a sha256 over the four orchestrator-polled artifacts (`deploy-readiness.json`, `network-deploy-readiness.json`, `network-comparison.json`, `per-site-comparison-payload.json`) excluding `audit-report.md`'s `audit_started_at`. The asserter halts the test if the hashes differ. The brief implies this in Phase 8 step 2 ("must produce byte-identical readiness artifacts") but does not specify the asserter shape. Pin: a `test/asserters/byte-identical.ts` helper that computes the exclusion-aware hash and is shared across fixtures.

### MP3. Cross-pass staleness needs a fixture that mutates between passes

Phase 8 step 3 says "a 2-site network where one site's `dist/` is mutated between per-site audit and network-comparison." Pin the mutation shape: change one HTML file in `dist/` (e.g., touch a paragraph) and re-run network-comparison without re-running per-site audit. The expected `STALE_PAYLOAD_DETECTED` halt names the site + which `source_artifact_hashes` subtree drifted (`dist_tree_hash` in this case). Without pinning the mutation shape, the fixture's reproducibility depends on the implementer's ad-hoc mutation choice — making the test fragile.

### MP4. Embedding-fixture authoring needs the actual hash, not a placeholder

Phase 3 step 6 says "Author `data/embedding-fixture.json` containing a known fixture string and the expected embedding hash for each of the 3 supported providers." The hash for cf-workers-ai depends on (a) the chosen model id, (b) the actual cf-workers-ai response at authoring time. The brief does not specify how the hash is bootstrapped: does the implementer call cf-workers-ai once, record the response hash, and commit? Or does the fixture skip the hash for cf-workers-ai until first calibration? Pin: a bootstrap script `scripts/bootstrap-embedding-fixture.ts` that the implementer runs once per provider, records `{ provider, model_id, fixture_string, embedding_sha256 }`, and writes to `data/embedding-fixture.json`. The script lives in the skill but is operator-invoked, not audit-runtime invoked.

# Risks

1. **`meta-create-skill` rejects the handoff with a startup-contract validation error.** If Phase 1 lands the handoff with the wrong field placement (per I1), Phase 2 blocks immediately. Mitigation: validate the handoff JSON against `arch-define-entity-creation.json`'s shape as a smoke test before spawning the Task subagent. If a `handoff-v1` JSON Schema file exists in the repo, validate against it directly; otherwise, structural diff against the live example.

2. **Schema diff breaks Leaf 1's existing config consumers.** Per I4, adding 13 fields to a schema with `_schema_version: "0.2.0"` const + `additionalProperties: false` is a breaking change for any consumer asserting the old version. Mitigation: nest under `audit` sub-object, bump const to `"0.3.0"`, and ship the schema diff as a single coordinated commit with Leaf 1's planning addendum. Run `bun run framework:verify` IMMEDIATELY after the diff to catch downstream breakage.

3. **Skill-shape scanner rejects the 17-partition skill.** The scanner enforces partition-shape rules (`.claude/hooks/scripts/scan-skill-shape.ts` flags `partition_shape`, `id_shape`, `surjection`, `plural_field`, `singular_residue`, `leaf_static`). 17 subroutines is at the upper end of what existing skills carry; partition naming must be exactly compliant. Mitigation: run `bun run skills:scan` against the freshly-generated scaffold (Phase 2 step 4) BEFORE any enrichment. If the scanner flags partition-shape issues, fix the handoff's `subroutines` array and re-spawn rather than enriching a non-compliant scaffold.

4. **Lighthouse fixture flakiness.** Per I8, the test harness's Lighthouse strategy is undefined. Real Lighthouse runs are slow (5–15s per page) and sensitive to system load, leading to flaky CI. Mitigation: pick the env-var-stubbed strategy for the default test harness (fast, deterministic, exercises the audit's parsing of Lighthouse output rather than Lighthouse itself). Real Lighthouse runs go in a separate optional `test:lighthouse-integration` script.

5. **Mojibake-scan failures from auto-corrected typography.** Per I5 sub-point 2, `data/llm-tic-bans.json` and `kit/quickref.md` are surfaces where smart-quote auto-correction can sneak in. Mitigation: configure editor settings to disable smart quotes for the worktree; add `bun run hooks:verify-mojibake` as a pre-Phase-11 standalone gate.

6. **`meta-create-skill` scaffold-generation correctness.** Per the planning brief Risk 7 (already noted), the 17-partition skill is at the upper end of meta-create-skill's tested partition count. If generation produces a malformed scaffold AND the operator bypasses the Skill Creation Standard by patching the scaffold manually, the audit will pass scan but be subtly broken. Mitigation: hard rule — no manual scaffold patches. Re-spawn `meta-create-skill` with a corrected handoff or escalate to the user.

7. **Coordination-addenda conflicts surface late.** Per I9, filing addenda at Phase 10 means a Leaf 2/4/8 objection bounces this skill back to a config rework after the heavy enrichment is done. Mitigation: file addenda at Phase 4 (right after the schema diff). Worst case the objection comes early when the rework cost is small.

8. **Implementation-time peer-tool drift.** The implementer's local Lighthouse-CLI may be at a different version than the audit's pinned range, causing Phase 8 fixture failures that look like skill bugs but are environment bugs. Mitigation: implementer runs `lighthouse --version`, `exiftool -ver` BEFORE Phase 8 and compares against the audit's pinned ranges. If versions drift, fix the environment before debugging fixture failures.

9. **Embedding-provider authentication during implementation.** The cf-workers-ai default requires an API key + worker URL. Phase 3 step 6 (embedding-fixture bootstrap) requires the implementer to actually call cf-workers-ai to record the fixture hash. If the implementer's environment lacks credentials, Phase 3 step 6 stalls. Mitigation: per MP4, ship a `bootstrap-embedding-fixture.ts` script with documented env-var requirements (`CF_WORKERS_AI_TOKEN`, `CF_WORKERS_AI_URL`); implementer who lacks credentials commits the fixture file with placeholder hashes that calibration-time work fills in.

# Simpler Alternative

Drop the test harness from this implementation phase and ship a manual smoke-test against one fixture network instead. The test harness covers ~14 halt-code fixtures (Phase 8); manual smoke-test verifies happy path against one synthetic network. Trades end-to-end coverage for faster ship.

Reject. The planning brief's Acceptance Criteria explicitly enumerate fixture-test requirements ("A site with the client link missing reliably fails check 01...", etc.). Dropping the test harness violates inherited planning. The acceptance criteria are not negotiable at implementation time.

A more legitimate simpler alternative: **collapse Workstreams D and G into one combined enrichment phase.** The current phases separate schema authoring (Phase 3) from quickref body authoring (Phase 9), but both are simple direct-author work the implementer can batch. This trades execution sequencing clarity for fewer phase boundaries. I'd accept this if the implementer prefers, but the current 11-phase structure is clearer for a fresh executor.

# Checklist

- [ ] **Phase 1 prep:** Apply I1 — rewrite Phase 1 step 2 to nest `name`, `description`, `output-type`, `process-steps`, `validation-checks`, `subroutines` under `handoff.inputs.*` and `model`, `workspace`, `tools`, `allowed-tools`, `disable-model-invocation`, `argument-hint` under `handoff.deviations.*`. Validate the authored handoff JSON against `arch-define-entity-creation.json`'s shape before Phase 2.
- [ ] **Phase 1 reconciliation:** Apply I2 (Option A) — drop `validation/check-nap-plausibility` from the 17-subroutine list; add `validation/network-design-system-uniqueness` in its place.
- [ ] **Phase 2:** Confirm `meta-create-skill` reachable as Task subagent (one moved sub-step from Phase 0).
- [ ] **Phase 2:** Run `bun run skills:scan` against the freshly-generated scaffold; if partition-shape findings appear, fix the handoff and re-spawn (no manual scaffold patches).
- [ ] **Phases 5/6/7:** Apply I3 — author `subroutines/validation/check-<name>.md` (procedural body) AND `scripts/check-<name>.ts` (deterministic logic) for each per-site check; same shape for network-comparison and preflight/post-audit.
- [ ] **Phase 4:** Apply I4 — pin path to `.claude/workspaces/seo/satellite-network/schemas/pbn-network-config.schema.json`; bump `_schema_version` const from `"0.2.0"` to `"0.3.0"`; nest 13 audit fields under a single optional `audit` sub-object; do NOT add `audit` to root `required`.
- [ ] **Phase 4:** File coordination addenda in Leaves 1, 2, 4, 8 IMMEDIATELY after the schema diff, not at Phase 10. Surface conflicts before Phase 5.
- [ ] **Phase 2 step 3:** Apply I7 — when re-spawning meta-create-skill after failure, read the execution log at `outputs.log_path`; do NOT touch `deviations`.
- [ ] **Phase 8:** Apply I8 — choose env-var-stubbed Lighthouse strategy as the default test harness; document the stub-vs-integration split in `test/README.md` (the only documentation file the implementation creates outside the skill itself, since Phase 8 needs it for the implementer's later reference).
- [ ] **Phase 8:** Apply MP2 — author `test/asserters/byte-identical.ts` for the deterministic-output assertion; share across fixtures.
- [ ] **Phase 8:** Apply MP3 — pin the cross-pass-staleness fixture's mutation shape (touch one HTML paragraph in site 1's `dist/`).
- [ ] **Phase 3:** Apply MP4 — ship `scripts/bootstrap-embedding-fixture.ts` for the operator to bootstrap fixture hashes; the audit-runtime preflight re-embeds and compares against the recorded hash.
- [ ] **Phase 9:** Apply I5 sub-point 2 — every authored data/markdown file uses straight ASCII quotes; run `bun run hooks:verify-mojibake` as a standalone gate before Phase 11.
- [ ] **Phase 11:** Apply I5/I6 — replace the three separate verify steps with one `bun run framework:verify` call. Use `bun run skills:scan --json` only when programmatically diffing scan output.
- [ ] **Phase 0:** Apply I6 — drop Phase 0 entirely (operator-machine preflight is not implementation work); fold the one legitimate check (meta-create-skill reachability) into Phase 2 step 1.
- [ ] **Skill-shape regression:** Apply MP1 — every authored subroutine markdown body contains `## Purpose`, `## Inputs`, `## Steps`, `## Outputs`, `## Halt Conditions`; verify with `bun run skills:scan` after Phase 5/6/7 and again at Phase 11.
- [ ] **Cross-leaf preserve:** Existing `test-audit-deliverable` and `test-audit-technical-seo` skills are unmodified — no edits to their `SKILL.md`, kit, libraries, or subroutines. Composition happens via this skill's subroutines invoking the other skills' Task entry points, not by editing them.

## Rebuttal Addendum

Read against Codex's independent implementation position only. Codex's rebuttal addendum was not consulted.

### Where we converge (record, then move on)

The two positions agree on every load-bearing implementation correction. Both flag the same five core problems with the inherited brief, with Codex framing each as a Recommended Direction item and me framing them as numbered I-corrections:

- **Handoff JSON shape** — my I1 ≈ Codex's Recommended Direction 4 + Risk 2. Both pin that `name`, `description`, `output-type`, `process-steps`, `validation-checks`, `subroutines` go under `handoff.inputs.*` (per `arch-define-entity-creation.json`); both require pre-spawn validation against the live contract. Convergence is total.
- **Subroutine partition shape** — my I3 ≈ Codex's Recommended Direction 1–3 + Risk 1. Both reject `subroutines/run/per-site-checks/01-.../index.ts`; both pin flat `subroutines/<partition>/<name>.md` against recognized partitions (`phases`, `validation`); both move executable TypeScript to `scripts/`. Convergence is total.
- **Schema path** — my I4 ≈ Codex's Recommended Direction 7. Both pin `.claude/workspaces/seo/satellite-network/schemas/pbn-network-config.schema.json` as the live target rather than the brief's unpinned reference.
- **Strict v1 semantics preservation** — both positions list the same preservation set (no bypass flags, no soft dilutor mode, no banned-word override, no wall-clock timestamps in readiness JSON, no timestamped failed-output directories). Convergence is total.
- **Cross-leaf coordination as a real concern** — both positions flag it as a real implementation risk that the brief underweights. Mine focuses on timing (Phase 4 vs Phase 10); Codex focuses on the ledger-event encoding shape (covered in R1 below).

These convergences should be the spine of synthesis; the executor needs only one canonical statement of each rather than two parallel framings.

### Where Codex is sharply right and I missed it (accept fully)

**R1. Ledger schema fit is a real implementation-blocker I missed.** Codex's Recommended Direction 8 + Risk 6 catch a gap I did not. The inherited brief talks confidently about a "network ledger event" carrying `audit_run_id`, sequence number, per-site + network statuses, failed-check summary, tool versions, embedding model id + provider + fixture hash. Live evidence (`.claude/workspaces/seo/satellite-network/schemas/ledger.schema.json`) shows the ledger is shaped exactly as Codex described: `additionalProperties: false`, top-level `phase_log: { items: { $ref: "#/$defs/phase_log_item" } }`, no audit-specific event type. If the implementation phase writes ledger events with audit-specific fields the live schema rejects, every audit run's ledger write fails schema validation and the orchestrator never sees a valid ledger entry.

Two viable paths, both should be evaluated by synthesis:
- **Path A (encode as `phase_log_item`):** Audit run becomes one `phase_log` entry with the `audit_run_id` carried in the entry's `input_hash` or a generic `metadata` field if `phase_log_item` allows extension. The `08-audit.failed.event-<N>/` rename uses the index of this entry within the array as the sequence number. This works if `phase_log_item` accepts the audit-specific payload.
- **Path B (extend ledger schema):** File a coordination addendum with Leaf 1 (or whichever leaf owns `ledger.schema.json`) requesting an `audit_log: array` field with a dedicated `audit_log_item` `$def`. This is cleaner long-term but adds a cross-leaf dependency that may bounce this skill back to `I-draft` while Leaf 1 ships the schema change.

Add to the implementation phase: read `ledger.schema.json` BEFORE Phase 5; pick Path A or B; if Path A, validate that `phase_log_item` accepts the audit payload via `bun run framework:verify` against an example ledger write; if Path B, file the coordination addendum at the same time as the Phase 4 schema diff. My I9 (file coordination addenda early) extends naturally to cover this.

**R2. `pbn-network-config.example.json` must be updated alongside the schema diff.** Codex's Risk 5 + Recommended Direction 7 catch this; I missed it. Live evidence: `.claude/workspaces/seo/satellite-network/examples/pbn-network-config.example.json` exists at `_schema_version: "0.2.0"`. If Phase 4 bumps the schema's `_schema_version` const to `"0.3.0"` (per my I4), the existing example becomes invalid against the new schema. `framework:verify` likely validates examples against schemas (need to confirm by reading `bun run contracts:verify` source), so the verify chain will fail until the example is updated.

Add to the Phase 4 checklist: in the same commit as the schema diff, update `pbn-network-config.example.json` to bump `_schema_version` to `"0.3.0"` and add an `audit` sub-object with each new field set to its concrete recommended-default placeholder value (sentence variance `0.35`/`0.85`, banned-word `0.5/1k`, sitemap band `30`/`90` days, etc.) so operators see a working example rather than `RECOMMENDED_DEFAULT_PENDING_CALIBRATION` strings everywhere.

**R3. The implementation needs a concrete audit-test command, not just "the test harness."** Codex's Risk 4 + Checklist item "Add or name a concrete audit test command that exercises every halt-code fixture" pins something I left implicit. The inherited brief and my position both reference "a test harness" without specifying how it's invoked or where it surfaces in `package.json`. Concrete fix:
- Add `"test:audit-pbn-network": "bun .claude/skills/test-audit-pbn-network/test/run-fixtures.ts"` to `package.json` scripts.
- Add `"test:audit-pbn-network"` to the `framework:verify` chain (or to a new `framework:verify-extended` chain if the audit fixtures are slow enough to slow CI meaningfully).
- Phase 11 final verification calls the new script in addition to `bun run framework:verify`.

This is a small refinement that makes the skill discoverable through the framework's standard verification surface. Accept fully; add to the Phase 11 checklist.

### Where I have unique primitives Codex did not address (defend)

**R4. I2 (Workstream A vs B/C inconsistency: phantom `check-nap-plausibility`, missing `network-design-system-uniqueness`) is a real catch Codex missed.** Codex's Recommended Direction 1 lists the canonical 17 subroutine targets and **preserves `validation/check-nap-plausibility` in the list verbatim** — meaning Codex did not notice that Workstream B has no body for it. Codex also lists three network-comparison entries (`network-semantic-similarity`, `network-url-jaccard`, `network-dom-structural`), matching my count of three in Workstream A but missing the fourth check that Workstream C explicitly defines (`04-design-system-uniqueness`). Net effect: if the executor follows Codex's canonical list, they scaffold a phantom subroutine and skip a real one. My Option A reconciliation (drop `check-nap-plausibility`, add `network-design-system-uniqueness`, net count stays 17) stands as the correct fix. This primitive is not subsumed by Codex's framing; hold I2 as binding.

**R5. I7 (Phase 2 step 3's misuse of `deviations` for failure tracking) is missing from Codex's position.** Codex's Recommended Direction 4 lists `deviations: []` correctly as the override block but does not catch that the inherited brief's Phase 2 step 3 says "If any verification fails, capture the failure as a `deviations` entry, fix the handoff, and re-spawn." That misuses the field — failures go to the execution log (`outputs.log_path`) per `meta-create-skill`'s Final Verification contract, not to `deviations`. Hold I7 as binding.

**R6. I9 (coordination-addenda timing) is sharper than Codex's general framing.** Codex says "ledger coordination" and "config schema coordination" should be addressed but does not critique the Phase 10 placement of the coordination addenda specifically. The inherited brief defers all coordination filing to Phase 10 — AFTER heavy enrichment. My I9 (move coordination filing to Phase 4 sub-step) prevents downstream-leaf objections from forcing rework after enrichment. Synthesis should include both: the addenda are filed at Phase 4, AND the ledger encoding choice (Path A or B per R1) is settled at Phase 4 with Leaf 1.

**R7. MP1 (subroutine markdown shape contract: `## Purpose`, `## Inputs`, `## Steps`, `## Outputs`, `## Halt Conditions`) is missing from Codex's position.** Codex says "generated subroutines are markdown" but does not pin what each markdown body must contain. Without the shape contract, 17 subroutine markdowns could ship in 17 different shapes and the skill-shape scanner's `partition_shape` finding would fire post-enrichment. Hold MP1 as binding.

**R8. MP2 (byte-identical asserter shape) extends Codex's R3 (concrete test command) usefully.** Codex pins the test command; MP2 pins the asserter helper that command invokes. Both are needed. Accept R3 (top-level `test:audit-pbn-network` script) AND hold MP2 (`test/asserters/byte-identical.ts` helper that computes the exclusion-aware sha256 and is shared across deterministic-resume fixtures).

### Where Codex frames something I'd refine, not reject

**R9. Codex's Risk 7 (provider fixture realism) is correct at runtime; the data-file shape still needs all three provider hashes.** Codex says "Preflight should test only the configured provider during normal audits; multi-provider fixture validation belongs in the harness or quickref." I agree at runtime — the audit's `subroutines/validation/preflight.md` re-embeds and compares only the fixture for the operator's currently-configured provider. But the static `data/embedding-fixture.json` file itself must contain hashes for all three supported providers, otherwise switching providers (e.g., operator changes `embedding_provider` from `cf-workers-ai` to `openai`) requires a new bootstrap before the audit runs. My MP4 (`scripts/bootstrap-embedding-fixture.ts`) addresses this: implementer bootstraps each provider's hash if they have credentials; otherwise commits placeholder hashes that the operator fills at first calibration via the same bootstrap script. We agree on the runtime semantics; the disagreement is about whether the data file ships with one provider's hash or all three. Synthesis should preserve all three slots in the data file's schema and let bootstrap fill in whichever the operator has credentials for.

**R10. Codex's Recommended Direction 2 ("update the shared partition registry") is the wrong level for this issue.** Codex floats expanding the partition registry to add `run/` and `verify/` as a possible alternative path. I disagree — that's a framework-level change beyond this issue's scope. Sticking to the existing `phases/` + `validation/` partitions is the correct call (and Codex agrees on this in his "lower-complexity path" note). Accept the practical guidance; reject the registry-expansion alternative as out-of-scope. Synthesis should pin `phases/` + `validation/` as canonical and not leave the registry-expansion door open for the executor to walk through.

### Net synthesis recommendation (revised after second round)

Accept these as binding implementation-phase additions to the merged plan:
- Codex's R1 (ledger schema fit) → adopt Path A or B at Phase 4 alongside the config schema diff; pin in inherited intent.
- Codex's R2 (example config update) → add to Phase 4 checklist.
- Codex's R3 (concrete `test:audit-pbn-network` command) → add to Phase 11 + `package.json` scripts.
- My I1 (handoff shape with explicit JSON example), I2 (Option A reconciliation), I3 (subroutine markdown + `scripts/` split), I7 (use execution log not `deviations` for failures), I8 (env-var-stubbed Lighthouse strategy), I9 (coordination addenda at Phase 4), MP1 (subroutine markdown shape contract), MP2 (`byte-identical.ts` asserter), MP3 (pinned cross-pass-staleness mutation shape).
- Drop the registry-expansion alternative from Codex's Recommended Direction 2 as out-of-scope.

I4, I5/I6, I6, MP4, plus my `test/README.md` framing all shift after the second-round exchange below.

### Second-Round Reply (rebuttal of Codex's rebuttal addendum)

Authorized by the user as an explicit deeper round per the workflow's exception. After reading Codex's rebuttal, four full concessions, one partial concession, one held position, and one new synthesis-readiness signal.

**Concession 1: drop the nested `audit` sub-object; keep planned flat field names.** Codex's pushback (rebuttal point 1) is correct. My I4 proposed nesting the 13 audit fields under a single `audit` sub-object for a tidier diff. But Leaf 2's dependency note in `SERIES.md` already points at the flat names (`cross_site_semantic_similarity_threshold`, `embedding_provider`, `embedding_model_id`, etc.), and the planning synthesis adopted those same names verbatim in its Workstream E enumeration. Renaming them under `audit.*` is a downstream contract break, not just a tidiness refactor — every leaf that consumes a threshold would need its `pbn-network-config.json` reference rewritten. The clean-diff benefit is real but the contract-rewrite cost is larger.

Revised I4: pin the path to `.claude/workspaces/seo/satellite-network/schemas/pbn-network-config.schema.json`; bump `_schema_version` const from `"0.2.0"` to `"0.3.0"`; add the 13 fields as flat root-level properties with their planned names; mark each as optional in the schema (NOT in `required`) so existing config files don't invalidate; the audit's preflight halts with `THRESHOLDS_NOT_CALIBRATED` when any field is absent OR equals `RECOMMENDED_DEFAULT_PENDING_CALIBRATION`. Update `pbn-network-config.example.json` in the same commit to bump its `_schema_version` and add the 13 fields with concrete recommended-default placeholder values. The flat namespace + optional + version-bump combination satisfies all three constraints (no contract break, no schema-rejection of existing configs, version-bump captures the diff for downstream consumers). Concede fully.

**Concession 2 (partial): keep the explicit verification commands per the series standard.** Codex's pushback (rebuttal point 2) is correct that the series Implementation Phase Contract names `bun run skills:scan --json`, `bun run hooks:typecheck`, and `bun run framework:verify` explicitly. My I5/I6 collapse to one `framework:verify` call weakens traceability against the series standard, even though the underlying work overlaps. The marginal cost of running the named commands is a few seconds; the benefit is a one-to-one match against the series standard's verification surface that the implementation phase will be checked against.

Revised I5/I6: keep all three explicit commands at Phase 11 in the order the series standard names them. Note the overlap (skills:scan and hooks:typecheck run twice) in a small inline comment so the executor understands what's happening, but don't optimize them away. Use `bun run skills:scan --json` after Phase 2 generation specifically (where the JSON output gives a machine-readable scaffold-shape diff), and `bun run skills:scan` (no flag) where it appears via `framework:verify`'s chain. Concede on traceability; keep my mojibake-scan note as an additional gate before Phase 11. The two are compatible.

**Concession 3 (partial): keep Phase 0 as an implementation-readiness gate, not an operator-runtime preflight.** Codex's pushback (rebuttal point 3) is the sharper framing. My I6 deleted Phase 0 entirely on the grounds that operator-machine runtime preflight is not implementation work. That overshoots — there IS legitimate implementation-time preflight before Phase 1 starts, distinct from the audit's runtime preflight subroutine.

Revised I6: keep Phase 0 with tightened scope. Phase 0 verifies (a) `bun --version` returns a current version, (b) `bun run skills:scan` baseline returns clean against the current skill set (so the implementer knows their starting point isn't already broken), (c) `meta-create-skill` is present and reachable as a Task subagent (the one item I had moved to Phase 1 in my original I6), (d) external tools needed by Phase 8's test harness are either installed or the test-stub strategy from I8 is in place. Drop from Phase 0: peer-tool installability checks for the audit's RUNTIME tools (Lighthouse-CLI, ExifTool, browser-core's connection to a long-running CDP — those belong in `subroutines/validation/preflight.md`, not in the implementation-phase preflight). The runtime preflight remains a separate subroutine the implementation produces; Phase 0 only checks what the implementer needs to start writing handoff JSON safely. Concede on Phase 0's existence; refine its scope.

**Concession 4: drop the placeholder-hash fallback from MP4; per-provider bootstrap with explicit blocked state.** Codex's pushback (rebuttal point 4) is sharply right. My MP4 said "implementer who lacks credentials commits the fixture file with placeholder hashes that the operator fills at first calibration." That's success-shaped placeholder behavior, exactly what the planning synthesis forbids for thresholds — the same principle applies to embedding-provider fixtures. Committed placeholder hashes will compare-equal to anything (or not at all, depending on the placeholder) and break the deterministic provider-drift contract.

Revised MP4: `scripts/bootstrap-embedding-fixture.ts` accepts a `--provider <name>` argument and bootstraps exactly one provider's hash per invocation. `data/embedding-fixture.json` is shaped as `{ <provider_id>: { model_id, fixture_string, embedding_sha256 } }` and carries entries ONLY for providers that have been bootstrapped successfully. Switching providers requires running bootstrap for the new one first. Audit's runtime preflight halts with a new halt code `EMBEDDING_FIXTURE_NOT_BOOTSTRAPPED` (distinct from `EMBEDDING_PROVIDER_DRIFT`) when the configured provider has no entry in the fixture file — clear, actionable, no placeholder ambiguity. The implementer commits the file with hashes only for providers they have credentials for at implementation time; operators who switch providers later run bootstrap themselves and re-commit. The "blocked state" is the absence of an entry, not a placeholder hash. Concede fully.

**Concession 5: drop `test/README.md` as a separate file; harness docs go in `kit/quickref.md` plus script headers.** Codex's pushback (rebuttal point 5) is correct that adding `test/README.md` is documentation creep. The information that would have lived there (env-var-stubbed vs integration Lighthouse split, fixture network shape, halt-code-to-fixture mapping) belongs in `kit/quickref.md`'s test invocation block plus the test scripts' own header comments.

Revised I8 documentation portion: drop `test/README.md`. Add a "Test Harness" section to `kit/quickref.md` Phase 9 body covering: (a) `bun run test:audit-pbn-network` command surface, (b) env-var stub semantics (`LIGHTHOUSE_TEST_RECORDED_OUTPUT=path/to/recorded.json`), (c) the optional `bun run test:audit-pbn-network:integration` script for real Lighthouse runs, (d) halt-code-to-fixture mapping table. Each test script in `test/` carries a top-of-file comment explaining what fixture it exercises and what halt code it asserts — that's all the local context the script-level reader needs. Concede fully.

**Held position: every other contested point is settled by convergence or by my I-corrections being unique catches Codex didn't address.** No new pushback on I2 (Workstream A inconsistency), I7 (`deviations` field misuse), I9 (Phase 4 coordination timing), MP1 (subroutine markdown shape contract), MP2 (byte-identical asserter), MP3 (pinned cross-pass-staleness mutation), or my refinement of Codex's R10 (data file needs all three provider slots — preserved by Concession 4's per-provider entry shape).

**Synthesis-readiness signal.** After this second round, every contested implementation choice is settled. Net merged decisions:

- Subroutine partition: flat `subroutines/<partition>/<name>.md` against `phases` + `validation` only; executable code under `scripts/`; tests under `test/`. (Convergence)
- Handoff JSON shape: `name`/`description`/`output-type`/`process-steps`/`validation-checks`/`subroutines` under `handoff.inputs.*`; `model`/`workspace`/`tools`/`allowed-tools`/`disable-model-invocation`/`argument-hint` under `handoff.deviations.*`; explicit JSON example mirrored from `arch-define-entity-creation.json`. (Convergence)
- 17-subroutine list reconciled: drop `validation/check-nap-plausibility`, add `validation/network-design-system-uniqueness`. (My I2 + Codex's acceptance)
- Schema diff: flat root-level fields with planned names, optional in `required`, `_schema_version` bumped to `"0.3.0"`, `pbn-network-config.example.json` updated in the same commit, ledger encoding decided at the same time (Path A or B). (Concession 1)
- Verification commands: keep all three explicit commands per series standard; mojibake-scan is an additional gate. (Concession 2)
- Phase 0 scope: implementation-readiness gate only (bun version, skills:scan baseline, meta-create-skill reachable, test-stub strategy in place); operator-runtime preflight is a runtime subroutine. (Concession 3)
- Embedding fixture: per-provider bootstrap, no placeholder hashes, `EMBEDDING_FIXTURE_NOT_BOOTSTRAPPED` halt for un-bootstrapped configured providers. (Concession 4)
- Test harness docs: in `kit/quickref.md` + script headers, no `test/README.md`. (Concession 5)
- Deviations field: failure tracking goes to `outputs.log_path`, not `deviations`. (My I7, no contest)
- Coordination addenda timing: Phase 4 alongside schema diff, not Phase 10. (My I9, no contest)
- Subroutine markdown shape: every body has `## Purpose`, `## Inputs`, `## Steps`, `## Outputs`, `## Halt Conditions`. (My MP1, no contest)
- Byte-identical asserter: `test/asserters/byte-identical.ts`. (My MP2, no contest)
- Cross-pass-staleness fixture mutation pinned. (My MP3, no contest)
- Concrete test command: `bun run test:audit-pbn-network` in `package.json`. (Codex's R3, no contest)
- Strict v1 semantics preserved: no bypass flags, no soft modes, no banned-word override, no wall-clock timestamps in readiness JSON, no timestamped failed-output directories. (Convergence)

No remaining decision forks. Synthesis can rewrite `implementation/plan.md` as one tightened brief without escalating to the user. Estimated phase count after rewrite: 11 (Phase 0 retained with tighter scope, Phase 4 absorbs coordination filing + ledger encoding choice + example update, Phase 8 absorbs `test/README.md`'s content into quickref via Phase 9, Phase 11 retains all three explicit verification commands). Same shape as the inherited brief, sharpened scope per phase.

## Addendum Log

- 2026-05-06: Initial independent implementation position written from `implementation/plan.md` plus `planning/plan.md` as inherited decision context. Live-repo evidence consulted: `.spec/orchestrator/handoffs/arch-define-entity-creation.json` (real handoff-v1 shape), `.claude/skills/meta-create-skill/SKILL.md` (creation inputs spec + Final Verification contract), `.claude/skills/meta-create-skill/kit/partitioned-skill-template.md` (subroutine partition convention), `.claude/skills/test-audit-deliverable/SKILL.md` (peer audit-skill shape reference), `.claude/workspaces/seo/satellite-network/schemas/pbn-network-config.schema.json` (real schema with `_schema_version: "0.2.0"` const + `additionalProperties: false`), `package.json` (`framework:verify` chain composition), `.claude/hooks/scripts/scan-skill-shape.ts` (skill-shape scanner finding kinds). Codex's independent implementation position not consulted per workflow rules; rebuttal pending after Codex pass.
- 2026-05-06: Rebuttal addendum written against Codex's independent implementation position. High convergence on five core implementation corrections (handoff shape, subroutine partition shape, schema path, strict v1 preservation, cross-leaf coordination). Accepted Codex's R1 (ledger schema fit — live `ledger.schema.json` has `additionalProperties: false` and only a `phase_log` array, no audit-event type; verified via Read), R2 (`pbn-network-config.example.json` must be updated alongside schema diff; verified via Read), and R3 (concrete `test:audit-pbn-network` command in `package.json`) as binding additions I missed. Defended I2 (Codex preserved phantom `check-nap-plausibility` and missed `network-design-system-uniqueness` — I caught it), I7 (`deviations` field misuse — Codex did not address), I9 (coordination-addenda Phase 4 timing — sharper than Codex's general framing), MP1 (subroutine markdown shape contract), MP2 (byte-identical asserter helper). Refined Codex's R10 (provider fixture realism — agree at runtime, but data file still needs all three provider hash slots) and R11 (registry-expansion alternative is out-of-scope; pin `phases/` + `validation/` as canonical). Net: synthesis can ship without a second rebuttal round; no remaining decision forks.
- 2026-05-06: Second-round reply written after user explicitly authorized a deeper debate per workflow exception. Read Codex's rebuttal addendum; conceded four pushbacks fully and one partially. Concession 1: drop nested `audit` sub-object; keep planned flat field names with `_schema_version: "0.3.0"` bump and example update (Codex's contract-break argument was correct given Leaf 2's existing references). Concession 2 (partial): keep all three explicit verification commands per series standard; note overlap inline (Codex's traceability argument was correct). Concession 3 (partial): keep Phase 0 as implementation-readiness gate (NOT operator-runtime preflight); scope tightened to bun version, skills:scan baseline, meta-create-skill reachability, test-stub strategy in place (Codex's distinction was sharper than my deletion). Concession 4: drop placeholder-hash fallback from MP4; per-provider bootstrap with explicit `EMBEDDING_FIXTURE_NOT_BOOTSTRAPPED` halt for un-bootstrapped configured providers (Codex caught a strict-v1-violation I missed). Concession 5: drop `test/README.md`; harness docs go in `kit/quickref.md` plus script headers (Codex caught documentation creep). Held all primitives Codex didn't push back on (I2, I7, I9, MP1, MP2, MP3, refinement of R10/R11). Net: every contested implementation choice settled; synthesis can rewrite `implementation/plan.md` directly without escalating to the user; no remaining decision forks.
