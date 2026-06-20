# Position

The seed correctly diagnoses a **category error** — stable, non-secret, per-site public IDs modeled with secret/per-environment machinery (env vars) whose value-injection step the framework never owns. The locked decisions (committed JSON sink in `src/data/`, collection at the implementation phase, committed-sink-only source of truth, `public_env` removal, dual enforcement, dual validity check) are the right shape. My independent position sharpens four things the brief leaves as judgment calls and names the one decision I'd push back on.

The defect is real and grounded: `gtm.md` generates `const hasGtm = gtmId && gtmId !== 'undefined'` over `import.meta.env.PUBLIC_GTM_CONTAINER_ID` (`.claude/skills/dev-build-astro/subroutines/analytics/gtm.md`), and the only analytics gate checks consent wiring, not ID presence (`.claude/skills/dev-build-astro/scripts/verify-consent-lifecycle.js`). Nothing in the build path ever fills the env var, so the `.env.example` placeholder is what reaches `dist`.

The most important thing the grounding sweep changed: the real ID **already exists in `outputs.json` in apply mode** (`.claude/skills/arch-create-analytics-config/kit/contracts.md` Rule 7). A pure "prompt the operator" step would be asking for a value the framework already computed. The collection step must be **resolve-then-prompt**, not prompt-first.

# Recommended Direction

1. **Sink shape — commit to `src/data/analytics.public.json` with explicit per-provider keys.** One file, two possible keys: `gtm_container_id` (gtm) xor `ga4_measurement_id` (ga4-direct). JSON import in Astro frontmatter (`import analytics from '../data/analytics.public.json'`) is first-class and inlines at build, matching the established committed-data convention (`.claude/skills/dev-build-astro/test/canonical-data-source-fixtures/`). Name it `.public.json` so the "non-secret, committed on purpose" intent is legible at a glance and so it's obviously distinct from secret config.

2. **Make the resolve step a three-tier ladder in `apply-config.md`**, slotted right after config validation (where the sweep located the natural seam — `.claude/skills/dev-build-astro/subroutines/analytics/apply-config.md`):
   - Tier 1: if `outputs.json` exists and carries a real `publicId`/`measurementId`, use it (no prompt).
   - Tier 2: if the committed sink already holds a real value (re-runs), use it (idempotent).
   - Tier 3: else `AskUserQuestion` the operator for the real ID, stating the exact file+key.
   - If all three miss → `HALT: MISSING_ANALYTICS_ID`. This honors Fork B (implementation-phase ownership) while neutralizing the "prompt pattern doesn't live in dev-build-astro yet" tension — the prompt is the fallback, not the default path.

3. **Single placeholder/validity authority, shared by the HALT and the gate.** Define the positive format (`^GTM-[A-Z0-9]+$` / `^G-[A-Z0-9]+$`) and the denylist (`GTM-XXXXXXX`, `G-XXXXXXXXXX`, empty, `undefined`) in **one** place the new gate exports, and have the subroutine's HALT check reference the same definition conceptually. Two enforcement points (Fork E) must not drift into two different notions of "real."

4. **New gate mirrors `verify-consent-lifecycle.js` exactly** — `scripts/verify-analytics-id.js`, `id: analytics-id-presence` in `verification-gates.json` with args `["${project_path}", "--analytics-config-path", "${analytics_config_path}"]` (both tokens already resolved by `.claude/hooks/posttool/posttool-skill.ts`; the registry is data-driven, so no hook code changes), and `scripts/fixtures/analytics-id/` with `real-id-pass`, `placeholder-fail`, `no-analytics-pass` dirs plus a `--self-test` runner. **Wire `--self-test` into `framework:verify`** — the sweep found no existing gate self-test is in `package.json`, which means the consent gate's own fixtures aren't CI-guarded either; I'd treat that as a latent gap and not replicate it for a brand-new gate.

# Risks

- **Gate false-negative via the detection predicate.** `verify-consent-lifecycle.js` decides "analytics present" by the string `googletagmanager.com/gtm.js`. With a placeholder ID the script src is still `...gtm.js?id=GTM-XXXXXXX`, so the new gate keying off the same predicate will correctly see analytics-present and then fail on the ID — good. But if a future change emits the loader differently, the gate could miss it. Mitigation: the gate should also fail when `analytics_config_path` declares a container but *no* real ID string appears anywhere in `dist` (config-says-yes-but-dist-has-nothing is itself a failure).
- **`outputs.json` path/shape coupling.** Tier 1 depends on the apply-mode `outputs.json` location and field names. If that contract shifts, resolution silently falls through to prompting. Mitigation: resolve via the documented field, and log which tier supplied the value.
- **Schema removal blast radius.** Dropping `public_env` touches `container-type.md`, the `.j2` template, `quickref.md`, `contracts.md`, `SKILL.md` (sweep Findings 5, plus doc surfaces). Missing one leaves the docs asserting a dead contract. Mitigation: the Workstream-5/6 checklist enumerates them; a `grep` for `public_env` / `PUBLIC_GTM_CONTAINER_ID` at the end must return only historical/issue files.
- **Astro JSON-import vs per-page granularity rules.** A site-wide `analytics.public.json` in `src/data/` must not trip Prohibition 4 (centralized multi-page bundles) or the 200KB granularity gate. It won't (single-purpose, tiny), but the analytics docs should state explicitly that this file is exempt by purpose so a future reviewer doesn't "fix" it.

# Simpler Alternative

If the operator later wants less surface area: **collapse enforcement to the gate alone and drop the build-time HALT.** The gate already blocks deploy on a placeholder, and it's the durable, drift-proof guarantee. The build-time HALT is faster feedback but is a second mechanism to maintain. I do *not* recommend this now — the operator explicitly chose dual enforcement (Fork E), and the HALT is cheap because the resolve ladder already computes presence — but it's the obvious reduction if the prompt-in-dev-build pattern proves awkward in practice.

A second, smaller simplification: skip the `framework:verify` wiring and rely on the in-script `--self-test` only, matching the existing (un-wired) consent gate. Cheaper, but leaves the gate's own correctness ungated in CI; I'd accept the small `package.json` addition instead.

# Checklist

- [ ] Lock sink path/key: `src/data/analytics.public.json`, `gtm_container_id` xor `ga4_measurement_id`.
- [ ] `apply-config.md`: insert resolve ladder (outputs.json → sink → AskUserQuestion → HALT) after config validation.
- [ ] `gtm.md` / `ga4-direct.md`: read from JSON sink; delete the `import.meta.env` read, the silent guard, and the `.env.example` append step.
- [ ] `verify-analytics-id.js` + `verification-gates.json` entry + `scripts/fixtures/analytics-id/{real-id-pass,placeholder-fail,no-analytics-pass}` + `--self-test`.
- [ ] Shared validity definition (positive regex + denylist) used by gate and referenced by the HALT.
- [ ] Schema/upstream: remove `public_env` ID fields; update `container-type.md`, `analytics-config.yaml.j2`, `write-deliverables.md`.
- [ ] Docs: `quickref.md`, `contracts.md` (Rules 6 & 7), `SKILL.md`, `generate-desired-state.md`, `analytics-tracking.md`, `reference-index.md`.
- [ ] Final `grep` proves no live surface still asserts the env-var contract.
- [ ] (Recommended) `test:analytics-id` in `package.json`, appended to `framework:verify`.

## Rebuttal Addendum

Pending rebuttal — to be written after Codex's independent position exists. Per the workflow, this addendum will answer Codex's independent position only, not its rebuttal.

## Addendum Log

- Written by Claude as the grill-running agent, against the grill-sharpened `planning/plan.md`, at the operator's explicit request for a detailed planning position. No information asymmetry: all grill outcomes are captured in `plan.md`, which Codex will read independently.
