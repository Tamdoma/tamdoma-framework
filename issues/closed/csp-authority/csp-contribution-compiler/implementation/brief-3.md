# Sub-brief 3: Build materialization — build owner writes the policy, build-origin records the CSP fingerprint, emdash worker carries it

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/csp-contribution-compiler-u3

## 1. Goal

Plan D4, D5, D8, D11: `dev-build-astro` documents and uses the pre-build policy step; `pattern-build-origin.cjs` binds the compiled policy into the completed-build identity; `pattern-emdash-worker.ts` sets the compiled CSP on Worker-generated responses; `csp-security-guide.md` stops teaching the old analytics-rendered header.

## 2. Acceptance criteria

1. `phases/setup.md` gains a pre-build policy step in the same style as the other kit-copy steps: after inputs exist (`analytics-config.yaml`, `forms.yaml` at `/.spec/workspaces/[workspace]/deliverables/development/forms/forms.yaml`, `_font-delivery.json`, embed notes), run `bun .claude/skills/_shared/libraries/csp/scripts/write-policy.ts --project [output_path] --analytics <analytics-config path> --forms <forms.yaml path> --font-delivery <_font-delivery.json path> --out-headers [output_path]/public/_headers --out-policy [output_path]/csp-policy.json` before `astro build`; for emdash projects additionally write `--out-policy [output_path]/src/emdash/csp-policy.json`. The step states it runs before the build so `astro build` copies `public/_headers` into `dist/` verbatim, and that a contribution change after the build makes the built record's `contributions_sha256` differ from a fresh run — stale evidence, return to the build owner.
2. `pattern-build-origin.cjs` records `csp: { header: <string|null>, contributions_sha256: <string|null> }` in both `.build-origin.json` and `.build-published.json`: read `csp-policy.json` (project root) and the built `dist/_headers` CSP line at `astro:build:done`; `header` is the `Content-Security-Policy` value from the built `_headers` file or null when absent. Null is legal (no-integrations site), not an error.
3. `pattern-emdash-worker.ts` (kit template) imports `./emdash/csp-policy.json` the same way it imports `worker-redirects.json`, and sets `Content-Security-Policy` on every response `fetch` generates (redirect, 410, and the emdash handler fallthrough — set on the returned response object uniformly). Keep the `worker-redirects.json` comment convention ("the file is written by <writer> and always matches the contract shape") adapted to name write-policy.ts.
4. `csp-security-guide.md` rewritten: the "Relaxed for Third-Party Services" example and :160-162 "Derived from the analytics phase's `security.csp_hints`" line are replaced by the contribution model (producers → `compileCsp` → `public/_headers` before build → deploy ships `dist/_headers`); the guide documents `write-policy.ts` invocation and the `csp-policy.json`/`contributions_sha256` invalidation contract. `frame-src` example may keep GTM only as an illustrative contribution, not a rendered header readers copy.
5. Test (fail-first): `.claude/hooks/tests/csp-build-materialization.test.ts` — (a) `pattern-build-origin.cjs` exercised in-process against a synthetic dist containing a `_headers` file and a `csp-policy.json` produces a record with `csp.header` equal to the file's CSP value and `csp.contributions_sha256` matching the policy file; missing `csp-policy.json` → `contributions_sha256: null`, missing `_headers` → `header: null`; (b) static check: `phases/setup.md` names `write-policy.ts` and `--out-headers` and `csp-policy.json`; (c) `pattern-emdash-worker.ts` source imports `csp-policy.json` and sets `Content-Security-Policy` on its fetch path (source assertion, since the fixture worker module imports `@emdash-cms/cloudflare` which is unavailable — assert on the source text of the redirect branch only if the module cannot be imported; if a light import is possible, prefer a real fetch call returning a redirect with the CSP header).
6. No regression in existing tests touching these files: run `bun test ./.claude/skills/dev-build-astro/test/emdash-kit/` (or the emdash-kit test script) and any build-origin consumer test (`post-build-gate` docs only — verify `test:sitemap-shape`-adjacent tests still pass if they parse `.build-origin.json`; additive field keeps them green).

## 3. Read-first

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/csp-authority/csp-contribution-compiler/plan.md` (D4, D5, D8, D11, N1)
- `issues/open/csp-authority/csp-contribution-compiler/design.md` leaf architecture
- `.claude/skills/dev-build-astro/kit/pattern-build-origin.cjs` (extension point: `astro:build:done`)
- `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-worker.ts` + `pattern-emdash-astro-config.mjs`
- `.claude/skills/dev-build-astro/subroutines/phases/setup.md` (:78 kit-copy style) and `build-verify.md`
- `.claude/skills/dev-build-astro/libraries/csp-security-guide.md` (rewrite)
- `.claude/skills/dev-cf-workers-deploy/test/fixtures/emdash-project/starter/` (fixture shape for emdash)
- `ponytail.md` (this skill folder)

## 4. Change list and interfaces

Owns: `pattern-build-origin.cjs`, `pattern-emdash-worker.ts`, `phases/setup.md`, `csp-security-guide.md`, `.claude/hooks/tests/csp-build-materialization.test.ts` (new). `pattern-emdash-astro-config.mjs` only if csp-policy.json needs registration (report the decision).

Consumed interfaces (landed by brief-1, already on your worktree base):
```ts
export interface CspContribution { producer: string; origin: 'analytics-config' | 'forms.yaml' | 'font-delivery' | 'embed'; directive: CspDirective; source: string; request_kind: RequestKind; applicability: 'production' | 'review'; }
export interface CspPolicyFile { contributions: CspContribution[]; contributions_sha256: string; header: string; }
```
`csp-policy.json` on disk = CspPolicyFile. CLI: `bun write-policy.ts --project <root> [--analytics p] [--forms p] [--font-delivery p] --out-headers p --out-policy p`.

## 5. Do-not

- Do not compile anything inside `pattern-build-origin.cjs` or the worker — the build is byte-copied CJS with no imports beyond node builtins; it reads `csp-policy.json`, never recompiles (deploy ships built headers; recompile anywhere is the excluded failure).
- Do not touch `deploy-core.ts`, `emit-deploy-config.md`, `security-hints.md`, `apply-config.md` (other units own them).
- Do not add `csp-policy.json` generation inside `pattern-build-origin.cjs` — the build owner writes it pre-build; the integration only reads.
- Do not change the `.build-origin.json` existing fields (`site, base, built_root, build_id, built_at, routes`) — additive `csp` only; post-build-gate's sitemap-shape parsing depends on them.
- A mismatch with the interface in §4 returns to A with evidence, not a silent change.

## 6. Ordered steps

1. Write `csp-build-materialization.test.ts` failing cases (record extension + doc assertions).
2. Edit `pattern-build-origin.cjs` (`astro:build:done` reads `<builtRoot>/_headers` and `<state.root>/csp-policy.json`).
3. Edit `pattern-emdash-worker.ts` (JSON import + header set on all fetch responses).
4. Edit `phases/setup.md` (new step text beside the other copies) and rewrite `csp-security-guide.md`.
5. Green the test; run the emdash-kit test suite and `bun run hooks:parity && bun run contracts:verify`.

Advisory size: ~5 files, ~25 turns.

## 7. Commands

`AKROGON_BASE=286235e6e7d27ff78da601d7eb83c551466aa106 && bun run hooks:parity && bun run contracts:verify` plus `bun test ./.claude/hooks/tests/csp-build-materialization.test.ts` and the emdash-kit tests (`bun run test:emdash-kit` if present in package.json, else `bun test ./.claude/skills/dev-build-astro/test/emdash-kit/`).

## 8. Done-when

All criteria green, commits in your worktree on top of HEAD 286235e6, report below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
