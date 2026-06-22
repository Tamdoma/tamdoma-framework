# Position

The load-bearing defect is exactly one thing: `run-reconcile.ts` consumes repo-root handoff path fields (`workspaces_root`, `log_path`) and hands them straight to `fs` without routing them through the framework's canonical `resolveRepoPathField` (`.claude/hooks/infrastructure/paths.ts:130`). The file imports nothing from `paths.ts` at all (its imports are `node:child_process`, `node:fs`, `node:path`, `js-yaml`). On a Windows checkout a leading-slash `/.spec/...` path resolves against the drive root, so `enumerateWorkspaceStates` finds zero `state.md` files and the log write targets an unreachable path — the documented non-bypassable gate silently produces no outcome.

I challenge the seed's second defect. The seed presents claim #2 — the default `import yaml from "js-yaml"` "throws at import evaluation" because the dependency "exposes no default binding" — as an *independent* load failure that also reproduces the halt. It does not reproduce against this repository. The pinned dependency is `js-yaml@4.1.1`; its `exports["."].import` resolves to `dist/js-yaml.mjs`, whose final export line is `export { … jsYaml as default, dump, load, … }`. The default binding exists, and under the framework's Bun runtime `yaml.load(...)` works. The default-import shape is also not a one-off: it appears in `humanizer-validator` (three scripts), `mockup-paragraph-coverage/writer-extractor.ts`, and `arch-create-wireframe/verify-section-traceability-fixtures.ts`. The codebase has no single namespace standard — it mixes `import * as yaml`, `import { load }`, default, and `require`. So the seed's "throws at import evaluation" contract resolves to nothing here, and I have recorded that under `## Doc/Code Tensions`.

This matters for honesty of scope: if we ship the import change framed as "fixed a second startup crash," we are claiming a repair for a failure that did not occur on the supported runtime. The fix that restores the gate is the path resolution. The import is, at most, optional consistency.

# Recommended Direction

1. **Mandatory — path resolution.** Import `resolveRepoPathField` and resolve both repo-root fields once at the CLI boundary (inside `import.meta.main`), then thread the resolved values into `enumerateWorkspaceStates`, `hasPendingHandoffs`, the per-entry reads, `mkdirSync`, `writeFileSync`, and the `Log:` line. Resolve at the boundary, not inside the pure helpers — that preserves the existing pure-core/CLI split and keeps the exported helpers signature-stable and unit-testable. This reuses the exact primitive every other handoff core already uses (teardown-core, dev-cf-pages-deploy, content-quality-core, audit-core, arch-define-entity), so it is the lowest-net-complexity, best-host-fit option. No new resolver, no new convention.

2. **Fork A — import: normalize, but honestly labeled.** I lean toward changing `import yaml from "js-yaml"` to `import { load } from "js-yaml"` and updating the two `yaml.load` call sites in `parseStateFrontmatter`. Rationale: it is a one-line, zero-risk change; the named form is what the YAML-reading skill cores use (`test-content-quality`, `dev-cf-workers-setup`, `cast-pbn-status-report`); and it closes the *only* real version of the seed's worry — a downstream project that pins an older js-yaml without an `mjs` default export. But this must be recorded as consistency normalization, **not** as a load-defect repair, and a clean "leave it untouched, document why" position is fully defensible under the global minimal-diff rule. This is a genuine fork for synthesis.

3. **Fork B — regression guard.** I lean toward adding one focused test that asserts a leading-slash `/.spec/...` `workspaces_root` is resolved under the repo root before enumeration, placed beside the existing `.claude/hooks/tests/test-workspace-paths.ts`. The existing tests cover `resolveRepoPathField` in isolation but not the core's *use* of it — the regression we are fixing is precisely "the core forgot to call the resolver," which an isolated resolver test cannot catch. A thin guard at the core's boundary is the durable protection the seed asks for in recommended-direction #3.

4. **Audit — name it, do not bundle it.** The `resolveRepoPathField` grep shows the other `/.spec`/`/.claude` handoff consumers already resolve their fields; `run-reconcile.ts` is the outlier. A repo-wide audit is therefore low-yield and out of scope for this fix. Surface it as an optional follow-up, exactly as the seed framed it.

# Risks

- **Over-resolving a genuine absolute path.** Low. `resolveRepoPathField` already passes through Windows drive paths, UNC paths, and foreign POSIX absolutes (`/etc/...`) unchanged; only leading-slash repo-root-marker paths (`.spec`/`.claude`/`.temp`) and bare relatives are rewritten under the repo root. Handoff fields here are repo-root `.spec` paths, which is exactly the resolved case.
- **Behavioral drift on POSIX.** Low. If a POSIX handoff already passed an effectively-correct path, resolution yields the same on-disk target; deterministic classification/repair output stays byte-identical. The verification checklist asserts this.
- **Scope creep via the import.** Medium if mislabeled. The real risk is narrative, not code: claiming the import fixed a crash it did not. Mitigated by the honest-labeling constraint in the brief's acceptance criteria.
- **Relative import path correctness.** Low. `../../../hooks/infrastructure/paths` from `.claude/skills/admin-apply-framework-update/scripts/` resolves to `.claude/hooks/infrastructure/paths`, identical to the working sibling `teardown-core.ts`.

# Simpler Alternative

Strictly minimal: do only Workstream 1 (path resolution), leave the import untouched, and rely on the existing `resolveRepoPathField` unit tests. This is the smallest diff that restores the gate and is a legitimate choice under the minimal-diff rule. I prefer adding the thin core-boundary regression test because the failure mode is "the core skipped the resolver," which only a core-level test guards against; but if the operator wants the absolute floor, Workstream 1 alone satisfies every must-have acceptance criterion.

# Checklist

- [ ] Add `import { resolveRepoPathField } from "../../../hooks/infrastructure/paths";`.
- [ ] Resolve `workspaces_root` and `log_path` once in `import.meta.main`; thread resolved values through enumeration, handoff-pending check, reads, `mkdirSync`, `writeFileSync`, and the `Log:` line.
- [ ] Keep pure exports signature-stable; no resolution inside pure helpers.
- [ ] Decide Fork A (import) and Fork B (guard) at synthesis; reflect both in `## Decision`.
- [ ] If normalizing the import: switch to `import { load }` and update both `yaml.load` sites.
- [ ] If adding the guard: core-boundary test asserting `/.spec/...` resolves under repo root before enumeration.
- [ ] `bun run hooks:typecheck` clean; deterministic output byte-identical for already-correct POSIX inputs.
- [ ] Confirm protected frontmatter / allowlist invariants untouched (this fix does not enter repair logic).

## Rebuttal Addendum

Pending rebuttal addendum against Codex's independent planning position.

## Addendum Log

- Initial independent planning position. Grounded in `run-reconcile.ts`, `paths.ts`, `admin-apply-framework-update/SKILL.md`, `commands.md`, `js-yaml@4.1.1` package/ESM-build inspection, and cross-repo import/resolver grep. Confirmed seed claim #1; challenged seed claim #2 (default export exists; default import not a one-off).
