# Planning Brief — analytics-id-provisioning

## User Intent Snapshot

- **Requested change:** Make the framework own the full lifecycle of public analytics IDs (GTM container ID; GA4 measurement ID in the `ga4-direct` path) — collect/resolve the real value at the analytics phase, tell the operator exactly where it lives, persist it to a committed build-readable home, and fail loudly if it is missing at build.
- **Outcome sought:** A site can never again ship the literal placeholder `GTM-XXXXXXX` inlined into production HTML. The real ID is greppable, diffable, and reviewable in a committed file, with no `.env`, dashboard, or out-of-band CI configuration required.
- **Why this matters now:** A real site completed its analytics phase and shipped to production with a non-functional analytics container; nothing failed loudly. The defect is encoded in shared, blueprint-agnostic surfaces, so every analytics-bearing blueprint carries the same latent failure.
- **Constraints and exclusions:** Public IDs are non-secret and committed — never route them through the secret/env path. `container.type` stays mutually exclusive (`gtm` xor `ga4-direct`). Under `gtm`, the only operator-supplied build-injected value is the GTM container ID. No per-environment override layer (YAGNI). See `## Non-Goals`.
- **Decision trigger:** Forks A–F are RESOLVED (operator-locked, see `## Decision Framing`). The scope was widened by a grounding sweep (see `## Findings`). The brief is sharpened and ready for both consultants' independent positions.

## Scope

Systemic, framework-level. Two skills own the defect; fixing their shared surfaces propagates to all blueprints by construction.

**`dev-build-astro` (implementation phase) — the value lifecycle:**
- `subroutines/analytics/apply-config.md` — entry/dispatch; hosts the new value-resolve/prompt step and the build-time HALT.
- `subroutines/analytics/gtm.md` — generates the component reading `import.meta.env.PUBLIC_GTM_CONTAINER_ID` + the silent guard; appends the placeholder to `.env.example`.
- `subroutines/analytics/ga4-direct.md` — same pattern for `PUBLIC_GA4_MEASUREMENT_ID`.
- `scripts/verify-analytics-id.js` (NEW) + `verification-gates.json` entry + `scripts/fixtures/analytics-id/` self-test fixtures.

**`arch-create-analytics-config` (architecture phase) — the schema/contract that models the IDs as env-var names:**
- `kit/config-schema.yaml` — defines `container.public_env.container_id` / `analytics.ga4.public_env.measurement_id` as env-var NAMES.
- `subroutines/decisions/container-type.md` — **upstream source** of the `ENV_VARS` placeholder block (`GTM-XXXXXXX` / `G-XXXXXXXXXX`) and the `*_env` name assignment. *(Not named in the seed; found by the sweep.)*
- `kit/templates/analytics-config.yaml.j2` — renders the `public_env:` block into generated `analytics-config.yaml`. *(Found by the sweep.)*
- `subroutines/output/write-deliverables.md` — template-var table mapping `{container_id_env_var}` etc.

**Doc/reference surfaces that name the dead env-var contract** (update for accuracy):
- `arch-create-analytics-config/kit/quickref.md`, `kit/contracts.md` (Rules 6 & 7), `SKILL.md`, `subroutines/planning/generate-desired-state.md` (placeholder in example), `.claude/docs/analytics-tracking.md` (ASCII placeholder diagrams), `.claude/docs/reference-index.md` (`dev-build-astro` entry).

## Non-Goals

- Remediating the one site that shipped a placeholder (local fix). *(That site is not present in this repo — see `## Doc/Code Tensions`.)*
- Cloudflare dashboard / CI env-var injection automation — the committed-config direction dissolves that need.
- Consent-mode default-policy compliance (tracked separately).
- A per-environment analytics override layer (YAGNI). The committed sink is the single source of truth.
- **No per-blueprint logic edits.** The sweep confirmed all five analytics-bearing blueprints purely delegate to the shared subroutines; delivery is via the shared surfaces only.
- The `consent-lifecycle` gate is untouched; secret/env handling for genuinely secret values is untouched.

## Deliverables

1. A committed JSON sink in the generated project's `src/data/` at the framework-constant path `src/data/analytics.public.json` (Fork A), keyed per provider (`gtm_container_id` xor `ga4_measurement_id`); the generated `Analytics.astro` imports it directly (not `import.meta.env`). The path/key are documented framework constants, not operator-tunable fields.
2. A three-tier value-resolve step in `dev-build-astro` analytics (Fork B), in `apply-config.md` after config validation and before provider dispatch, with strict ordering: a present `outputs.json` always wins (apply mode) → else the existing committed sink supplies rerun idempotency only when no fresh `outputs.json` exists → else `AskUserQuestion` the operator, stating the exact file+key → else `HALT: MISSING_ANALYTICS_ID` (Fork E build-time leg). The resolved value is written into the committed sink.
3. Removal of the silent `gtmId && gtmId !== 'undefined'` no-op (and the `ga4-direct` equivalent); stop appending the dead analytics `.env.example` keys.
4. NEW `verify-analytics-id.js` gate: positive-format + placeholder-denylist check (Fork F) over `dist/**/*.html` when analytics is configured; also fails the config-says-analytics-but-`dist`-has-no-real-ID case; registered in `verification-gates.json`; with five `--self-test` fixtures (real-ID pass, placeholder fail, empty/undefined fail, wrong-provider fail, no-analytics pass), wired into the existing `test-verification-gates.ts` / `validators:verify-fixtures` CI lane for the new gate only.
5. A single-purpose shared validity-literals source under `scripts/` (positive regex + placeholder denylist) imported by `verify-analytics-id.js` and referenced **by path** from `apply-config.md`'s HALT rule, with a parity fixture guarding drift. The gate is the executable authority over shipped `dist`; the markdown HALT cites the same physical rule source. Not a general framework validation abstraction.
6. Schema/template/upstream-decision changes (Fork D): remove `public_env` ID fields, replace with the committed-sink descriptor (documents the constant path/key, does not parameterize it); update `container-type.md`, `analytics-config.yaml.j2`, `write-deliverables.md`; update `test-analytics-config-contracts.ts` in the same commit where it asserts schema/example shape.
7. Doc/anchor updates listed in `## Scope`.

## Inputs Reviewed

- Seed report: `issues/open/analytics-id-provisioning.md` (imported as pre-planning source material).
- Live grounding pass over the surfaces in `## Grounding Anchors`.
- Three parallel grounding sweeps (env-var/placeholder blast radius; gate/fixture/hook wiring; blueprint + prompt-pattern + dispatch) — results in `## Findings`.

## Findings

1. **Schema models names, not values (confirmed).** `config-schema.yaml` 41–45 / 63–68 define the IDs as env-var NAMES; no subroutine fills those env values into a build-readable surface.
2. **Component reads env + silent guard (confirmed).** `gtm.md` → `const gtmId = import.meta.env.PUBLIC_GTM_CONTAINER_ID; const hasGtm = gtmId && gtmId !== 'undefined';`. `ga4-direct.md` identical for the measurement ID.
3. **Placeholder is what ships (confirmed).** Both subroutines append `GTM-XXXXXXX` / `G-XXXXXXXXXX` to `.env.example`; with no value that exact placeholder reaches `dist`.
4. **Gate-scope gap (confirmed).** `verify-consent-lifecycle.js` detects analytics by `googletagmanager.com/gtm.js` presence and checks only consent wiring; a placeholder ID with correct consent passes and deploys.
5. **Upstream placeholder source (sweep).** The `.env.example` append is *driven* by `arch-create-analytics-config/subroutines/decisions/container-type.md`'s `ENV_VARS` block + the `analytics-config.yaml.j2` template — wider than the seed's named anchors.
6. **Real ID already exists in apply mode (sweep).** `contracts.md` Rule 7: "Real IDs go in `outputs.json` only"; the GTM API connector returns the real `publicId`. So collection should **resolve from `outputs.json` first, prompt only when absent** (mirrors the existing consent-regions ask). Pure prompting would ignore a value the framework already has.
7. **Prompt convention lives in the arch skill (sweep).** `AskUserQuestion` mid-flow prompts exist in `arch-create-analytics-config` (`prep/analyze-requirements.md`, `decisions/clarity-decision.md`), not in `dev-build-astro`. Putting the prompt at the implementation phase (Fork B) introduces that pattern into `dev-build-astro`, which currently has no structured mid-build ask. Noted as a tension, not a blocker.
8. **Analytics is an explicitly-dispatched subroutine (sweep).** It is not in the `whole-skill-default` DAG; it runs only when the orchestrator dispatches `subroutines: ["analytics/apply-config"]` with a required `analytics_config_path`. The value step slots into `apply-config.md` right after config validation.
9. **New gate = JSON-only (sweep).** Adding a gate needs only a `verification-gates.json` entry (runner is data-driven via `posttool-skill.ts`; no hook code change). It can reuse the already-templated `${project_path}` + `${analytics_config_path}`. Fixtures live at `scripts/fixtures/<gate-slug>/` (each dir = `dist/index.html` + optional `analytics-config.yaml`), self-test wired in-script. No existing gate self-test is wired into `package.json`, so adding `verify-analytics-id --self-test` to `framework:verify` is an optional (recommended) deliberate addition, not a parity requirement.
10. **No blueprint edits (sweep).** All five analytics-bearing blueprints purely delegate; none hardcode env-var names or placeholders.

## Decision Framing — RESOLVED (operator-locked)

- **Fork A — Sink form/location:** Committed **JSON in `src/data/`** (matches the canonical-data-source convention; single-purpose, not a Prohibition-4 bundle).
- **Fork B — Collection owner:** **Implementation phase (`dev-build-astro`)** — refined by Finding 6 to *resolve-from-`outputs.json`-then-prompt*.
- **Fork C — Source of truth:** **Committed sink only**; `analytics-config.yaml` stops carrying value semantics.
- **Fork D — Schema migration:** **Remove `public_env` ID fields; replace with a committed-sink descriptor** (and propagate to `container-type.md` + the `.j2` template).
- **Fork E — Enforcement:** **Both** — build-time HALT (no value resolved/collected) *and* a post-build dist gate.
- **Fork F — Validity check:** **Both** — positive format (`GTM-[A-Z0-9]+` / `G-[A-Z0-9]+`) *and* known-placeholder denylist (`GTM-XXXXXXX`, `G-XXXXXXXXXX`, empty, `undefined`).
- **Scope lock:** Generators + schema + gate + fixtures + doc anchors only; no per-blueprint edits, no in-repo website remediation, consent gate untouched. Widened per Findings 5 to include the arch upstream surfaces.

## Judge Synthesis

Both consultants converged on the spine — the defect is a category error (stable non-secret per-site public IDs modeled with secret/env machinery whose value-fill step nothing owns), and the fix is a committed `src/data/` JSON sink, `outputs.json`-first resolution, dual enforcement, and a hard `public_env` deletion. One rebuttal round plus an operator-requested deeper-debate round closed every open seam; both sides independently attest zero synthesis-blocking disagreements. The judge weighed each remaining refinement against host-codebase fit and banks the following resolutions:

1. **Resolve ordering is strict, not just "outputs.json first."** A present `outputs.json` always wins, even over a populated sink; the committed sink supplies *only* rerun idempotency when no fresh apply output exists; prompting is last; absence HALTs. This keeps a stale committed ID from overriding a freshly applied analytics resource (the failure Codex flagged) while preserving idempotent local rebuilds (the tier Claude held). Adopted as the canonical ladder.

2. **The "single validity authority" is gate-executable + one shared literals file, not a shared runtime validator.** `apply-config.md` is a markdown subroutine the build agent reads; it cannot `import` the gate script, so there is no runtime object serving both surfaces. Resolution: the gate (`verify-analytics-id.js`) is the executable authority over shipped `dist`; the regex + denylist literals live in one tiny single-purpose file under `scripts/` (e.g. `analytics-id-rules`) that the gate imports and `apply-config.md` references **by path** for its HALT rule; a parity fixture guards drift. This removes the hand-copied-literal risk that "name the same regex in prose" still leaves, without inventing a general validation abstraction.

3. **Sink path/key are framework constants documented by the descriptor, not operator-tunable.** Replacing an env-name channel nobody feeds with a free-form path field would reintroduce the two-sources-of-truth risk. The descriptor records `src/data/analytics.public.json` + provider key for legibility; the provider templates hard-import that one path.

4. **Verification rides the existing CI lanes.** `test-analytics-config-contracts.ts` (reached by `hooks:selftest` → `framework:verify`) must be updated in the same commit that removes `public_env`, or the migration is not green. The new gate's fixtures wire into the existing `test-verification-gates.ts` / `validators:verify-fixtures` chain rather than a parallel `test:analytics-id` script. Self-test wiring is scope-fenced to the new gate; the consent gate's un-wired fixtures are logged as a separate latent gap, not actioned here.

5. **Fixture matrix is five cases:** real-ID pass, placeholder fail, empty/undefined fail, wrong-provider fail (a `G-…` ID under a `gtm` container or vice versa — the exact mistake `container.type` exclusivity exists to prevent), no-analytics pass.

6. **"Gate alone" is a labeled future reduction, not a live fork.** The operator locked dual enforcement (Fork E); the build-time HALT is cheap because the resolve ladder already computes presence. Kept in the brief only as a future option.

## Decision

Proceed with the locked Forks A–F as refined above. Net shape:

- **Sink:** committed `src/data/analytics.public.json`, provider-keyed, framework-constant path, imported by `Analytics.astro`.
- **Resolve:** strict three-tier ladder in `apply-config.md` (fresh `outputs.json` → sink rerun-fallback → prompt → HALT).
- **Validity:** one shared literals file under `scripts/`; gate is `dist` authority; HALT references it by path; parity fixture.
- **Enforcement:** build-time HALT + new `analytics-id-presence` `dist` gate (positive format + denylist + config-says-yes-but-no-real-ID).
- **Migration:** delete `public_env` ID fields across schema/decision/template/deliverables/docs; update `test-analytics-config-contracts.ts` same-commit; final `grep` proves no live surface still asserts the env-var contract.

No unresolved fork remains. The phase is ready for the operator to approve implementation planning.

## Detailed Checklist

### Workstream 1 — Committed public-config sink (generated project)
- [ ] Decide the exact sink path + key (recommend `src/data/analytics.public.json`, key `gtm_container_id` / `ga4_measurement_id`); document in `apply-config.md`.
- [ ] Generated `Analytics.astro` (both `gtm.md` and `ga4-direct.md` templates) imports the JSON and reads the ID from it; no `import.meta.env` read.
- [ ] Confirm the single-purpose JSON is within the data-granularity budget and not flagged by Prohibition 4.

### Workstream 2 — Value resolve/collect + placement (`apply-config.md`)
- [ ] After config validation and before provider dispatch, resolve the real ID via the strict three-tier ladder: (1) fresh `outputs.json` present → use it, always wins; (2) else committed sink already holds a real value → reuse it (rerun idempotency only, never overrides a fresh apply output); (3) else `AskUserQuestion` the operator for the real ID, stating the exact file+key.
- [ ] Write the resolved value into the committed sink at `src/data/analytics.public.json` under the provider key.
- [ ] Remove the `.env.example` analytics-append steps from `gtm.md` / `ga4-direct.md`.
- [ ] `gtm`: container ID only. `ga4-direct`: measurement ID only. GA4 measurement ID + Clarity stay GTM-side under `gtm`.

### Workstream 3 — Remove silent fallback (build-time HALT) + shared validity literals
- [ ] Replace `gtmId && gtmId !== 'undefined'` (and `ga4-direct` equivalent): a missing/placeholder value HALTs the subroutine with `HALT: MISSING_ANALYTICS_ID` (Fork E build leg, Fork F definition).
- [ ] Create the single-purpose shared literals source under `scripts/` (positive regex `^GTM-[A-Z0-9]+$` / `^G-[A-Z0-9]+$` + denylist `GTM-XXXXXXX`, `G-XXXXXXXXXX`, empty, `undefined`); `verify-analytics-id.js` imports it.
- [ ] `apply-config.md` references that literals file **by path** as the canonical HALT rule rather than re-typing the literals in prose.

### Workstream 4 — New ID-presence gate
- [ ] `scripts/verify-analytics-id.js`: when analytics output present in `dist/**/*.html`, assert a real ID (positive regex from the shared literals) and reject the placeholder denylist; fail the config-declares-container-but-no-real-ID-in-`dist` case; pass when no analytics output exists; reuse the `dist`-scan + config-read shape of `verify-consent-lifecycle.js`.
- [ ] Register in `verification-gates.json` (`id: analytics-id-presence`, `blocking: true`, args `["${project_path}", "--analytics-config-path", "${analytics_config_path}"]`).
- [ ] Add `scripts/fixtures/analytics-id/` fixtures — `real-id-pass`, `placeholder-fail`, `empty-undefined-fail`, `wrong-provider-fail`, `no-analytics-pass` — plus a `--self-test` runner mirroring the consent gate, and a parity fixture proving the HALT rule and gate rule share one literals source.
- [ ] Wire this new gate's `--self-test`/fixtures into the existing `test-verification-gates.ts` / `validators:verify-fixtures` CI lane (new gate only; do not retrofit the consent gate).

### Workstream 5 — Schema + arch upstream + template + contract test
- [ ] `config-schema.yaml`: remove `public_env` ID fields; add committed-sink descriptor documenting the constant file/key (not an operator-tunable path).
- [ ] `subroutines/decisions/container-type.md`: drop the `*_env` name assignment + the `ENV_VARS` placeholder block; emit the sink descriptor instead.
- [ ] `kit/templates/analytics-config.yaml.j2`: stop rendering `public_env:`; render the sink descriptor.
- [ ] `subroutines/output/write-deliverables.md`: update the template-var table.
- [ ] `test-analytics-config-contracts.ts`: update in the same commit wherever it asserts the `public_env` schema/example shape, so `hooks:selftest` → `framework:verify` stays green.

### Workstream 6 — Doc/reference accuracy
- [ ] Update `quickref.md`, `contracts.md` (Rules 6 & 7), `SKILL.md`, `generate-desired-state.md` example, `analytics-tracking.md` diagrams, `reference-index.md` `dev-build-astro` entry.

### Preservation constraints (must not regress)
- [ ] `consent-lifecycle` gate behavior unchanged. [ ] `container.type` mutual exclusivity unchanged. [ ] Secret/env handling unchanged. [ ] GA4-inside-GTM single-stack rule preserved. [ ] No new per-blueprint coupling.

## Acceptance Criteria

- The committed `src/data/analytics.public.json` is the single canonical home for the public ID; `Analytics.astro` imports its value from that constant path, and a production build inlines the real ID with no `.env`, dashboard, or CI env configuration.
- The analytics phase resolves the real ID via the strict ladder — a present `outputs.json` always wins, the committed sink supplies rerun idempotency only when no fresh apply output exists, prompting is last — and states the exact file and key where the value is written.
- A missing or placeholder ID HALTs the build, and the new `analytics-id-presence` gate rejects any shipped `dist` that still contains a placeholder or whose config declares a container with no real ID present (positive-format + denylist).
- The build-time HALT rule and the gate share one physical literals source under `scripts/` (gate imports it, `apply-config.md` references it by path), and a parity fixture proves they cannot drift.
- `test-analytics-config-contracts.ts` and the existing verification CI lanes stay green after `public_env` removal; a final `grep` for `public_env` / `PUBLIC_GTM_CONTAINER_ID` / `PUBLIC_GA4_MEASUREMENT_ID` returns only historical/issue files.
- The capability is delivered via the shared subroutines/schema; every analytics-bearing blueprint inherits it with no per-blueprint edits.
- Under `gtm`, exactly one operator value (the container ID) is requested/injected; GA4 measurement ID and Clarity stay GTM-side and are not emitted as a second client script.

## Done Means

Every analytics-bearing blueprint, by construction, resolves the real public ID at the analytics phase, writes it to one committed greppable home in `src/data/` that the build reads directly, and fails loudly at build and at the new gate if the value is missing or still a placeholder — with no `.env`, dashboard, or CI env configuration anywhere in the path.

## Grounding Anchors

- `.claude/skills/arch-create-analytics-config/kit/config-schema.yaml`
- `.claude/skills/arch-create-analytics-config/subroutines/decisions/container-type.md`
- `.claude/skills/arch-create-analytics-config/kit/templates/analytics-config.yaml.j2`
- `.claude/skills/arch-create-analytics-config/subroutines/output/write-deliverables.md`
- `.claude/skills/arch-create-analytics-config/kit/{quickref.md,contracts.md}`, `SKILL.md`
- `.claude/skills/arch-create-analytics-config/subroutines/prep/analyze-requirements.md`, `subroutines/decisions/clarity-decision.md` (AskUserQuestion pattern)
- `.claude/skills/dev-build-astro/subroutines/analytics/{apply-config,gtm,ga4-direct,consent-lifecycle}.md`
- `.claude/skills/dev-build-astro/scripts/verify-consent-lifecycle.js`, `scripts/fixtures/consent-lifecycle/` (fixture pattern)
- `.claude/skills/dev-build-astro/verification-gates.json`, `subroutines/phases/verification-gates.md`
- `.claude/hooks/posttool/posttool-skill.ts`, `.claude/hooks/infrastructure/enforcement/rules/verification-gate-failure.ts` (gate runner — no change needed)
- `.claude/skills/dev-build-astro/test/canonical-data-source-fixtures/` (src/data convention)
- `.claude/docs/analytics-tracking.md`, `.claude/docs/reference-index.md`
- `issues/open/analytics-id-provisioning.md` (imported seed)

## Doc/Code Tensions

- **`website/` anchors do not resolve (diverged).** The seed lists `website/astro.config.mjs` and `website/src/data/` as live surfaces; neither exists. This is a framework repo that *generates* Astro projects. The sink lives in the *generated* project; the in-repo deliverable is the *generators* + the gate fixtures, and "the build inlines the real ID" is proven via gate fixtures, not a committed `website/` project.
- **Seed under-scoped the arch side (diverged).** The seed named only `config-schema.yaml` + `write-deliverables.md`, but the placeholder `.env.example` instruction actually originates in `decisions/container-type.md` and the `analytics-config.yaml.j2` template. Both must change.
- **Prompt pattern lives in the wrong skill for Fork B (tension).** `AskUserQuestion` mid-flow prompts exist only in `arch-create-analytics-config`; the locked decision puts the prompt in `dev-build-astro`, introducing that pattern there. Mitigated by resolving from `outputs.json` first so the prompt is the fallback, not the default.
- **`outputs.json` already carries the real ID (tension).** `contracts.md` Rule 7 says real IDs live in `outputs.json` (apply mode); the value step must consume it rather than re-prompt.
- **No-placeholder promise vs shipped placeholder (confirmed).** `write-deliverables.md` asserts "No placeholder text in deliverables," yet `.env.example` ships `GTM-XXXXXXX`, which reaches `dist` absent a value.
- **`public_env` names a channel nothing feeds (confirmed).** Schema declares env-var names for the IDs; no subroutine writes those values anywhere.
- **Gate scope gap (confirmed).** `verify-consent-lifecycle.js` gates consent only; a placeholder ID passes.

## Addendum Log

- Imported from seed `issues/open/analytics-id-provisioning.md` via consult-issue Portable Seed Report Import Flow.
- Planning grill pass (operator-invoked): Forks A–F resolved across two category-batched `AskUserQuestion` rounds (sink form, collection owner, source-of-truth, schema migration; enforcement points, validity check, gate home, scope lock). Scope confirmed via three parallel grounding subagents, which widened the arch-side scope (Findings 5–6) and confirmed no per-blueprint edits (Finding 10).
- Planning synthesis: merged both independent positions plus both rebuttal rounds (one standard + one operator-requested deeper-debate round) into one decision brief. Banked refinements — strict `outputs.json`-wins ladder ordering; single shared validity-literals file under `scripts/` (gate imports, `apply-config.md` references by path) with parity fixture; framework-constant sink path/key; five-case fixture matrix; same-commit `test-analytics-config-contracts.ts` update riding existing CI lanes; self-test scope-fenced to the new gate. Zero unresolved forks; phase awaits operator approval to begin implementation planning.
