# Review B: script-execution-gate

Base: `a89499d1c88e16cb1f2b2e4627dea393249963e5` · Reviewed head: `66af66e82` · Debate off (`debate: "no"`), no positions/rebuttals expected.

## Verdict: nits

All four done-criteria hold. The gate serves `dist/` on an ephemeral loopback port, drives it through the canonical adapter (`node <…/browser-core/scripts/browser-core.mjs> <op>` — verbatim the approved `browser-core-adapter` shape, criterion 2 satisfied with zero hook changes), asserts the container global via `eval` and the loader request via `network`, no-ops with a recorded reason when nothing is declared, and leaves `.script-execution-report.json` on every normal path. The self-test is honest: the stub adapter simulates execution by fetching the page and loader over the gate's own HTTP server and only marks the container global when the served script body installs it — pass/fail is decided by fixture content, not canned answers. ga4-direct coverage (plan D4) is the right call: a declared ga4 config would otherwise false-fail the GTM-shaped check.

## Findings

- N1 (nit): `.script-execution-report.json` is not written on crash paths — malformed `analytics-config.yaml` (`readConfig` at verify-script-execution.js:267 runs outside try/catch) or a `serveDist` bind failure exits 1 via the top-level `.catch` with a stack and no artifact. The gate still fails closed, and sibling gates share the same unguarded `readConfig` pattern; the gap is artifact completeness on malformed input, not verdict correctness.
- N2 (nit): `netStr` truncates resource names at 120 chars (`cdp-core.mjs:1131`). A `gtm.js`/`gtag/js` URL whose `id=` parameter lands past char 120 (long proxy path or extra params) is invisible to `loaderMatch` → false-negative fail. Narrow edge; the fix belongs to browser-core (excluded scope) or an `eval`-based resource check.
- N3 (nit): `gtm.md` now says the gate "proves the `gtm.js` loader request fires per page load" — the gate asserts ≥1 request, not exactly one, so the old bullet's double-init concern is not covered. Harmless wording; the done-criterion only required dropping the manual instruction.

## Context (not findings)

Three suite failures reproduce identically on clean base `a89499d1c` and are unrelated to this diff: `lifecycle.ts --self-test` (recursive-yaml-alias expected malformed, got unsupported-future), `docs:check-merge-recipe-coverage` (unmatched operator actions), `test:integrations` (Lens resolve closure boundary).

## Verification evidence

- `node .claude/skills/dev-build-astro/scripts/verify-script-execution.js --self-test` → exit 0; gtm-pass pass (both checks true), gtm-missing-fail exit 1 verdict fail, no-config-noop + missing-config-path exit 0 verdict noop with reasons, ga4-pass pass.
- `bun run hooks:parity` → 36 pass / 0 fail. `bun run contracts:verify` → ok. `bun run hooks:selftest` → 1507 pass / 0 fail, including repo-wide default-browser-policy scan (0 violations across 2320 files — new script files clean).
- `bun run framework:verify` → all steps pass except the three pre-existing base failures above.
- No `AREA.md` files in the diff; the area-path check is not applicable.
