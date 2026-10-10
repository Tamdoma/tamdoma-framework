# Review A — finished-site-review

Base: `286235e6e7d27ff78da601d7eb83c551466aa106`
Reviewed head: `5f2a98095` (branch `finished-site-review`, worktree `issues/worktrees/finished-site-review`)

## Verdict: fix

One Fix. The capture layer assumes `build.format: 'directory'`; the shipped website template builds `format: 'file'`, so the review cannot read a real multi-page build.

## Fix 1 — capture maps routes to `index.html` but real builds emit flat `.html` files

**Source:** a real `local-business-website`/`ecommerce-website`/`national-brand-website`/`advertising-landing-page` build. `.claude/skills/dev-build-astro/kit/pattern-astro-config-template.mjs:106` ships `build.format: 'file'` with `trailingSlash: 'never'`. The committed `dev-build-astro` fixture `.claude/skills/dev-build-astro/scripts/fixtures/archetype-intent/pass/dist/` (real emit shape) has `routes: ["/thank-you"]` beside file `thank-you.html` — flat files, not `thank-you/index.html`.

**Defect, three compounding points:**

1. `site-capture.ts` `pageDistFile` maps `/services/drain-clearing` → `services/drain-clearing/index.html` only. Under `format: 'file'` that path never exists, so `captureFinishedSite`'s pre-flight loop throws `HALT: ROUTE_FILE_MISSING` before any capture.
2. Even if the pre-flight used a wider mapping, `serveStatic` (`static-http.mjs`) resolves URL `/services/drain-clearing` to `<route>/index.html` with no `<route>.html` fallback, so the browser gets a 404 body.
3. A 404 capture is not a hard failure: `capturePage` records whatever body it gets, so every non-root route on a file-format build would review the `404.html` page as if it were the route — silent mis-review, the worst outcome for a judgment gate.

**Consequence today:** on the first real run against any shipped multi-page website build, `verify/finished-site-review` halts `ROUTE_FILE_MISSING` on the first non-root route — or, once the pre-flight is relaxed, silently judges the 404 page. The subroutine is dead code for the builds it exists to check. The new leaf's own fixtures (`acceptable/dist/services/drain-clearing/index.html`) encode the wrong layout, so the recording and stub tests cannot catch it — the fixture dists must be reshaped to `format: 'file'` emit (`index.html` at root stays; non-root routes become `<slug>.html`, `404.html` already correct).

**Criterion/check hit:** brief DC1 "review covers exactly `.build-origin.json` routes" is unsatisfiable in production; the recorded run proves the wrong file layout. Fix scope: route→file resolution in `site-capture.ts` (probe `route.slice(1) + '.html'` first, then `route/index.html`), a `.html` fallback in `serveStatic` (or a caller-supplied resolver), fixture reshaping, and a re-recorded run per the recording rules.

## Nits

- N1 — `validate-handoff-schema.test.ts` `KNOWN_RUNNER_KEY_DEFECTS`: the four removed entries left blank lines inside the literal set. Cosmetic; compaction churn only.
- N2 — subroutine doc line "These are the only HALT paths" vs `SiteCaptureHalt` codes `BUILD_ORIGIN_ROUTES_MISSING`/`ROUTE_FILE_MISSING`, which also halt on non-zero exit. Doc overshoot; the real behavior (halt on malformed build record) is right. Fix 1's repair may close this incidentally by rewording Step 1's halt list.
- N3 — `write-batch` `reads.repair` is `[spec_path, path]` and gains nothing for `rendered_review`'s `output_path`/`component_map` inputs; matches the pre-existing `violations`/`missing_sections` shape, so deferred — a future `check-batch-reads` complaint would need a live caller first.

## Verification evidence

- `bun run hooks:parity` — 23 pass / 0 fail (lane head).
- `bun run contracts:verify` — `contracts: ok`.
- `bun run hooks:selftest` — 2281 pass / 0 fail (after the two A reconcile commits; U4's earlier "pre-existing" claim for the catalog/T-LIVE reds was wrong — both were leaf drift, repaired in `c2c847294`).
- `bun test ./.claude/hooks/tests/finished-site-review.test.ts` — 12/12; `site-capture.test.ts` — 12/12; `gate-repairs-adapter.test.ts` — 16/16; `validate-handoff-schema.test.ts` — 307/307; `parallel-execution-mandate.test.ts` — 16/16.
- Recording `recordings/review-unacceptable/` inspected: real `claude -p` run, three seeded defects found with evidence cites, `producer: dev-assemble-batch` passthrough into `repairs.json`, `unproven` filled.
- `assertSiteDistRoot` port verified line-by-line against `dist-dir.js`: identical check order, codes, message shape.

## Changed-behavior docs

- `parallel.md` step 4 (per-producer dispatch) — doc matches `batch-lane.ts` behavior including the coalesce rule; verified against `repairs-envelope.ts`/`batch-lane.ts`.
- `test-verify/SKILL.md` route tables — `render`/`render-minimal` rows present; `fixture-final`/`remediation` correctly untouched.
- Blueprint `inputs:` blocks — three website blueprints carry all four design paths; `advertising-landing-page` omits `page_mockups_path` per plan D8. PCC rows added and `contracts:verify` accepts them.

## AREA.md sweep

AREA.md files exist at `.claude/skills/`, `.claude/hooks/`, `.claude/workflow/`; the paths they name (`batch-lane.ts`, `inject-context.ts`, `generate-checksums.ts`, `skill-shape-contract.md`, `README.md`, `docs/validation.md`) all exist at HEAD. No dead pointers introduced; `checksums.json` regenerated after the last hook-tree write.
