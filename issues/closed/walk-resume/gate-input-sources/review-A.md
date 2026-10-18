# review-A.md — gate-input-sources (slot A, blind initial review)

Base: `b800b57920d74f10898f0f475bb6433efe9086f9`
Reviewed head: `0341bf68c0b5577005321107d54482c2554ee708`
Diff: 6 files, +578/−23 (2 test files, 1 gate JSON, 1 script, 2 subroutine manifests).

## Verification evidence

- `check gate-input-sources-static: 0 implementation/check-gate-input-sources-static-1792264252744-88741.log` — 9/9 pass on `0341bf68c`
- `check verification-gates-edited: 0 implementation/check-verification-gates-edited-1792264254876-89955.log` — 34/34 pass on `0341bf68c`
- `check contrast-self-test: 0 implementation/check-contrast-self-test-1792264256565-90929.log`
- `akrogon verify` on `0341bf68c` → `verify leaf 0341bf68c…: green` — `implementation/check-cheap-1792264292860-93266.log`

## Findings

### Judged against plan D1–D5 and done-criteria

- D1/D2: three same-id `token-contrast` entries each carry exactly one binding (`routes`), names `default`/`satellite`/`targeted` all declared in `design-create-design-system/SKILL.md` routes; the runner pre-validates route names (`GATE_ROUTE_UNDECLARED`) so a typo fails closed. `satellite-tokens-schema` `phase: "per-site-design-system"` → `routes: ["satellite"]`; `phase:` single-binding remains a supported legacy shape used elsewhere (`design-bootstrap-image-slots`), and the shipped blueprint maps `per-site-design-system` → satellite, so reachable behavior is preserved while the binding becomes route-explicit.
- `verify-token-contrast.ts`: `--verify`/`--stamp` now require exactly one path (exit 2 otherwise); missing file exits 1 naming it. The vacuous `return 0` and first-existing candidate selection are gone (#262). Live check of the only non-gate `--verify` caller (`declared-surfaces.test.ts`) already passes a single arg — compatible.
- Fail-closed preserved everywhere: `GATE_INPUT_UNBOUND` pre-launch (no script spawn), `GATE_ROUTE_UNRESOLVED` when a routed completion carries no route, `dist_root` foreign-build still derived. Making `component_library_path`/`analytics_config_path` optional declarations does not weaken enforcement — a gate binding an unprovided key still fails `GATE_INPUT_UNBOUND`; the declarations only satisfy the static oracle.
- C4: `project_path` required on `build-verify` and `page-assembly-finalize`; refused before any of the 16 gates launch (#240.3). `dist_root` becomes bound because `resolveGateDistRoot` derives from `project_path`.
- Tests: red-first commit `90a3cdc8e` showed all five criteria red; `Test-Change:` trailers on both commits cite real sources (#262 fixture/assertion, `kv()` 80-char truncation discovered in-run). Rewritten satellite-route test drops the vacuous-pass assertion and drops the fabricated `design_system_path` input real runs lack. No existing expectation was weakened — the only removed assertion asserted a bug.

### Docs check

No documented behavior changed. `build-verify.md`'s own body Input table already declared `project_path` Required — the frontmatter change makes the manifest match its doc. `docs/reference-index.md` and workflow docs contain no description of the old multi-candidate `args` or wildcard `phases: ["*"]` on this gate; gate-binding semantics docs are unaffected since `routes`/`phase`/`phases` shapes are all still supported.

### Non-blocking observations

- N1: `dev-build-emdash` gates bind `phases: ["development"]`, matching no shipped phase — pre-existing, informational only; unchanged by this leaf.
- N2: `project_path` has no automatic producer; operators/overlays supply it. That is criterion 4's designed refusal, not a gap.

## Verdict

**ready** — no Fixes; two informational Nits.
