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

1. A committed JSON sink in the generated project's `src/data/` (Fork A) holding the real public ID with a self-describing key; the generated `Analytics.astro` reads it directly (not `import.meta.env`).
2. A value-resolve/prompt step in `dev-build-astro` analytics (Fork B): resolve the real ID from `outputs.json` when present (apply mode), else prompt the operator and state the exact file+key; HALT if absent (Fork E build-time leg).
3. Removal of the silent `gtmId && gtmId !== 'undefined'` no-op (and the `ga4-direct` equivalent); stop appending the dead analytics `.env.example` keys.
4. NEW `verify-analytics-id.js` gate: positive-format + placeholder-denylist check (Fork F) over `dist/**/*.html` when analytics is configured; registered in `verification-gates.json`; with `--self-test` pass/fail fixtures.
5. Schema/template/upstream-decision changes (Fork D): remove `public_env` ID fields, replace with a committed-sink descriptor; update `container-type.md`, `analytics-config.yaml.j2`, `write-deliverables.md`.
6. Doc/anchor updates listed in `## Scope`.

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

## Detailed Checklist

### Workstream 1 — Committed public-config sink (generated project)
- [ ] Decide the exact sink path + key (recommend `src/data/analytics.public.json`, key `gtm_container_id` / `ga4_measurement_id`); document in `apply-config.md`.
- [ ] Generated `Analytics.astro` (both `gtm.md` and `ga4-direct.md` templates) imports the JSON and reads the ID from it; no `import.meta.env` read.
- [ ] Confirm the single-purpose JSON is within the data-granularity budget and not flagged by Prohibition 4.

### Workstream 2 — Value resolve/collect + placement (`apply-config.md`)
- [ ] After config validation, resolve the real ID: read `outputs.json` (apply mode) → use it; else `AskUserQuestion` the operator for the real ID, stating the exact file+key.
- [ ] Write the resolved value into the committed sink.
- [ ] Remove the `.env.example` analytics-append steps from `gtm.md` / `ga4-direct.md`.
- [ ] `gtm`: container ID only. `ga4-direct`: measurement ID only. GA4 measurement ID + Clarity stay GTM-side under `gtm`.

### Workstream 3 — Remove silent fallback (build-time HALT)
- [ ] Replace `gtmId && gtmId !== 'undefined'` (and `ga4-direct` equivalent): a missing/placeholder value HALTs the subroutine with `HALT: MISSING_ANALYTICS_ID` (Fork E build leg, Fork F definition).

### Workstream 4 — New ID-presence gate
- [ ] `scripts/verify-analytics-id.js`: when analytics output present in `dist/**/*.html`, assert a real ID (positive regex) and reject the placeholder denylist; pass when no analytics output exists; reuse the `dist`-scan + config-read shape of `verify-consent-lifecycle.js`.
- [ ] Register in `verification-gates.json` (`id: analytics-id-presence`, `blocking: true`, args `["${project_path}", "--analytics-config-path", "${analytics_config_path}"]`).
- [ ] Add `scripts/fixtures/analytics-id/` pass+fail fixtures (real-ID pass, placeholder fail, no-analytics pass) and a `--self-test` runner mirroring the consent gate.
- [ ] (Recommended, optional) Add `test:analytics-id` to `package.json` and to the `framework:verify` chain.

### Workstream 5 — Schema + arch upstream + template
- [ ] `config-schema.yaml`: remove `public_env` ID fields; add committed-sink descriptor (file/key).
- [ ] `subroutines/decisions/container-type.md`: drop the `*_env` name assignment + the `ENV_VARS` placeholder block; emit the sink descriptor instead.
- [ ] `kit/templates/analytics-config.yaml.j2`: stop rendering `public_env:`; render the sink descriptor.
- [ ] `subroutines/output/write-deliverables.md`: update the template-var table.

### Workstream 6 — Doc/reference accuracy
- [ ] Update `quickref.md`, `contracts.md` (Rules 6 & 7), `SKILL.md`, `generate-desired-state.md` example, `analytics-tracking.md` diagrams, `reference-index.md` `dev-build-astro` entry.

### Preservation constraints (must not regress)
- [ ] `consent-lifecycle` gate behavior unchanged. [ ] `container.type` mutual exclusivity unchanged. [ ] Secret/env handling unchanged. [ ] GA4-inside-GTM single-stack rule preserved. [ ] No new per-blueprint coupling.

## Acceptance Criteria

- A committed JSON file in the generated project's `src/data/` is the single canonical home for the public ID; `Analytics.astro` reads its value from that file, and a production build inlines the real ID with no `.env`, dashboard, or CI env configuration.
- The analytics phase resolves the real ID (from `outputs.json` when available, else by prompting the operator) and states the exact file and key where the value is written.
- A missing or placeholder ID HALTs the build, and the new `analytics-id-presence` gate rejects any shipped `dist` that still contains a placeholder (positive-format + denylist).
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
