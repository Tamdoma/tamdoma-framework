# Review A: renderer-pair-release

Base: `9586d012` (origin/main, AKROGON_BASE). Reviewed head: `c1ea057b` (commits `70721158a` tests + `c1ea057b` implementation, tree `eec4f8d`).

`debate: no` — no positions or rebuttals, expected.

## Evidence read

- Diff `9586d012...c1ea057b` (68 files; product diff is `tokens-css.ts`, `styles.ts`, `render-sites.ts`, `modules.json`, `SKILL.md`, `kit/quickref.md`, `design-render.test.ts`, plus new `renderers/1.11.1/` and `test/fixtures/renderer-expectations/1.11.1.json`).
- `implementation/report.md` and run-check logs: `check-renderer-pair-release-criteria: 0` (10 pass on the implementation tree), `check-renderer-expectations: 0` (all versions reproduce on Bun 1.4.4 incl. `current source reproduces frozen 1.11.1`), `check-render-satellite-suite: 1` (10 fails, all `RENDERER_RUNTIME_UNTESTED` on older frozen pins — the 2026-10-23 LESSONS.md environment-mismatch mechanism, no touched file or plausible cause in this diff), `verify cheap: 0` receipt `4606f894`.

## Criteria check

1. Rendered under `render.js 1.11.1` with `--fg-light-base-muted: #e8e8e8` emitted, `render.js 1.11.0` `SEMANTIC_CONTRAST` — proof at the real boundary (frozen bundle subprocess), red-before/green-after on the same file.
2. `#fff` → `TOKEN_SEMANTIC_MISSING`, `text.missing` → `TOKEN_VERIFY_FAILED`, identical codes on both bundles; `resolveHex` keeps `TOKEN_REF_UNRESOLVED`. Kept behavior proven.
3. `loadVariantModuleTable("1.11.1")` resolves; `modules.json` carries `1.11.1`; source reproduces the frozen bytes.
4. `closure.json`/`runtimes.json` sealed; expectations record 4 sites; every earlier `renderers/<v>/` file equals its committed git blob (`git ls-files -s` vs `git hash-object`). Criterion met.

Docs: `SKILL.md` and `quickref.md` halt lists scoped `SEMANTIC_CONTRAST` to ≤ 1.11.0 per D8. `subroutines/phases/run.md` names no removed halt.

Report gap worth noting, not blocking: `akrogon verify` runs only `checks` (`cheap`); the 10 `RENDERER_RUNTIME_UNTESTED` e2e reds live under `merge_checks`' `test:render-satellite` and will be re-observed at merge. Recorded in the report as a limitation; the retry/known-red disposition belongs to the merge seat, not this review.

## Findings

### F1 (Fix) — `kit/quickref.md` carrier-contract line still claims the removed gate

`kit/quickref.md:12`: `Carrier contract: ... AA asserted at build.` The line below it now scopes `SEMANTIC_CONTRAST` to frozen versions ≤ 1.11.0, but this sentence asserts the deleted `assertSemanticCarrierPair` gate for all versions. Realistic source: an operator or agent diagnosing a render halt or a low-contrast build on renderer ≥ 1.11.1 reads a contract the code no longer enforces and looks for a halt that cannot fire. Consequence today: the doc contradicts the code the leaf just landed — the same "which version halts" correction D8 applied to the halt list one line down. Repair: scope or drop the clause (e.g. `AA asserted at build only in frozen versions ≤ 1.11.0`, or delete it — the audit's measured check owns contrast now).

### N1 (Nit) — Proof run deviated from plan.md's `-t` filters

plan.md maps criteria to `-t`-filtered commands; implementation ran the whole test file (`renderer-pair-release-criteria`). Same tests and cases ran and a deliberate break still fails, so the equivalence guard holds; the deviation record under the proof-command rule is absent from report.md. Deferred: the superset run proves every criterion anyway. Would become a Fix only if the filtered commands diverged in outcome.

### N2 (Nit) — `subroutines/phases/run.md:33` "need the upgrade pin to reach renderer 1.11.0"

Literally still true (1.11.0 is the minimum for design render; a pin to 1.11.1 also works); slightly dated wording, no wrong claim today.

## Verdict: fix

One Fix (stale carrier-contract claim). Everything else green: criteria proofs, freeze seal, byte identity, trailers, `akrogon verify` receipt.
