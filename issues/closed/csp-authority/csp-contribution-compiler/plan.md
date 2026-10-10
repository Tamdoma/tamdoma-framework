# Plan: csp-contribution-compiler

Synthesis from brief and locked design; `debate: no`, no positions/rebuttals. `blocked-by: dist-root-binding` (in `merge` phase; its `dist_root` input keys already land on main through `post-build-gate.md`/`build-verify.md`). No credentials named by the design; `akrogon status` shows no `Missing:` lines. The only outside call is the recorded stage-1 model run via `launchSkillSession`.

## Decisions

- D1 — Contribution format (owned here, stated in security-hints.md for producers): `{ producer: string, origin: <where it came from: analytics-config | forms.yaml | font-delivery | embed>, directive: CspDirective, source: string, request_kind: RequestKind, applicability: "production" | "review" }`. `CspDirective` and `RequestKind` live in the shared directive model (D2). Anything `applicability: review` is dropped before compilation emits production text.
- D2 — Shared directive model at `.claude/skills/_shared/libraries/csp/directive-model.ts`: the CSP directive list, fallback chains (`default-src` fallback per fetch directive), and `RequestKind → directive` mapping. csp-effective-policy-check imports this same module (design handshake A,B); this leaf exports it.
- D3 — Pure compiler at `.claude/skills/_shared/libraries/csp/compile.ts`: `compileCsp(contributions, posture) -> { header: string, meta?: string }`. Deterministic directive order, dedupe, `'self'` token quoting, `posture` carries `{ script_src_inline: boolean, style_src_inline: boolean }` (today always `'unsafe-inline'` per the approved inline posture). No I/O.
- D4 — Build-owner materialization: `dev-build-astro` gains a pre-build policy step (in `phases/setup.md` beside the other kit copies, plus a `compile-policy` doc line in `csp-security-guide.md`). A new script `.claude/skills/_shared/libraries/csp/scripts/write-policy.ts` reads the project's collected contributions (`analytics-config.yaml` `security.csp_contributions`, `forms.yaml`, `_font-delivery.json`, provider-embed notes) and writes `public/_headers` (`/*` block) plus `csp-policy.json` (contributions + `contributions_sha256` + compiled header). `astro build` then copies `public/_headers` into `dist/` verbatim.
- D5 — Build-identity binding: `pattern-build-origin.cjs` adds `csp: { header: <dist/_headers CSP line value or null>, contributions_sha256 }` to `.build-origin.json` / `.build-published.json`. A contribution change after a build makes `contributions_sha256` differ from a fresh write-policy read, which is the staleness signal returning the site to the build owner (checked in spine stage 4/5).
- D6 — security-hints.md rewritten to emit `security.csp_contributions` (typed list per D1) instead of `security.csp_hints`/`security.headers`. Drops step 5 (Lens `lens.tamdoma.ai`, `*.pages.dev`, `*.workers.dev`), step 7 header rendering, and the headers output row. `apply-config.md` writes the contributions block through.
- D7 — emit-deploy-config/deploy-core.ts: `analytics_config_path` input is replaced by `dist_root` (path; the published build root) for header shipping. Prep reads `dist_root/_headers` and writes the same bytes into `project_root/public/_headers` for the Workers Builds clone (byte-equal, no recompile). The `!emdash` analytics gate at deploy-core.ts:1883 goes; a site with no `_headers` in the published build logs `csp_headers_absent` and ships without them (forms-only sites still ship their compiled file). dev-cf-pages-deploy has no such skip (verified) — no change.
- D8 — Worker-generated responses: the only Worker-generated responses the emitted configs can serve are EmDash (`runtime: emdash` → `src/worker.ts` redirect/410 responses; `main` absent for static profile, review wrapper is the unchanged serve-time overlay). Explicit path: `pattern-emdash-worker.ts` imports `csp-policy.json` (written by D4 as `src/emdash/csp-policy.json` for emdash sites) and sets `Content-Security-Policy` on every response it generates. EmDash headers are compiled in — not excluded — via this path. Spine stage 6 calls the emitted worker module in process with a request.
- D9 — CSP spine test at `.claude/hooks/tests/csp-spine.test.ts` with fixtures under `.claude/hooks/tests/fixtures/csp-spine/` (mirroring composition-spine layout: `recordings/stage-1/`, `site/` fixture, `scripts/capture.ts`). Runs under `bun run hooks:selftest`. Stages 7–8 belong to csp-effective-policy-check and are left as labelled stand-ins, as composition-spine does for non-owned stages.
- D10 — Fixture site: minimal Astro project under `fixtures/csp-spine/site/` with `package.json` depending on the framework's astro 7.3.3, `pattern-build-origin.cjs`, a Formspark + Botpoison `forms.yaml` at the canonical path shape, a `_font-delivery.json` with a google `<link>` + provider-embed entry, one provider embed on a page, and an `analytics-config.yaml` variant for the analytics-on run. Stage 4 runs a real `astro build` in it.
- D11 — L11 revision by decision: the closed brief `issues/closed/website-build-contracts/astro-assembly-and-seo/brief.md` line 5 is not editable. The revision lands as doc edits in `csp-security-guide.md` and `emit-deploy-config.md` (the surfaces that still teach "analytics writes the header, deploy copies it"), so no live surface claims analytics is the CSP authority.
- D12 — `csp-policy.json` is also the spine's compiled-policy anchor for stages 3, 5, 6 comparisons (the single artifact every stage diffs against).

## Read-first

- `.claude/skills/arch-create-analytics-config/subroutines/output/security-hints.md` (rewritten by D6; :32-139 steps 1-8, :90-105 Lens origins, output table)
- `.claude/skills/dev-build-astro/libraries/csp-security-guide.md` (:160-162 "Derived from the analytics phase's csp_hints" + the relaxed-config example)
- `.claude/skills/dev-build-astro/subroutines/analytics/apply-config.md` (:257-281 `security:` block)
- `.claude/skills/dev-build-astro/subroutines/phases/setup.md` (:78 kit copies — where the policy step + `csp-policy.json` hook)
- `.claude/skills/dev-build-astro/subroutines/phases/font-setup.md` (:89-123 `_font-delivery.json`, provider-embed CSP note)
- `.claude/skills/dev-build-astro/subroutines/finalize/forms-declaration.md` + `.claude/skills/_shared/schemas/forms-config.md` (forms.yaml shape)
- `.claude/skills/dev-build-astro/kit/pattern-build-origin.cjs` (D5 extension)
- `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-worker.ts` (D8)
- `.claude/skills/dev-cf-workers-deploy/subroutines/prep/emit-deploy-config.md` (inputs + steps 1-2) and `scripts/deploy-core.ts` (`loadAnalyticsHeaders` :1218, `writePublicHeaders` :1265, `runPrep` :1863-1900, `wranglerConfigFromProject` :623)
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` + `test/fixtures/` (prep fixtures: `artifact-authority-project`, `static-baseline`, `emdash-project`)
- `.claude/hooks/tests/composition-spine.test.ts` + `fixtures/composition-spine/` + `scripts/capture.ts` (recording/replay pattern, tier pin)
- `.claude/workflow/scripts/lib/session-trace.ts` (`launchSkillSession`, `checkChildTier`)
- `.claude/skills/dev-cf-workers-deploy/kit/lens-review-worker.mjs` + `integrations/lens/review-csp-contract.ts` (unchanged overlay, stage-6 boundary)
- `package.json` scripts (`hooks:selftest` = `bun test --isolate ./.claude/hooks/tests`; add new files to `skills:typecheck`/`test:migrate-deploy-workers:typecheck` lists if imported there)
- `learnings/LESSONS.md` (bun test path prefix, exec-bit shims, fixture temp parents)

## Interfaces

- `csp/directive-model.ts` exports: `CSP_DIRECTIVES`, `REQUEST_KINDS`, `requestKindToDirective(kind)`, `directiveFallback(directive)`.
- `csp/compile.ts` exports: `type CspContribution` (D1), `type CspPosture`, `compileCsp(contributions, posture) -> { header: string, meta?: string }`.
- `csp/scripts/write-policy.ts` CLI: `bun write-policy.ts --project <root> --analytics <path?> --forms <path?> --font-delivery <path?> --out-headers <public/_headers> --out-policy <csp-policy.json>`; exit non-zero naming malformed input.
- `.build-origin.json` gains `csp: { header: string | null, contributions_sha256: string }` (additive, existing readers keep working).
- emit-deploy-config: `analytics_config_path` → `dist_root` (brief/design named the built output as the source; the input rename is the smallest surface that makes "ships built headers" true).

## Work units and waves

Wave 1 (disjoint owned paths, no order between them):

- U1 — Directive model + pure compiler: owns `.claude/skills/_shared/libraries/csp/{directive-model.ts,compile.ts,compile.test.ts}` and `csp/scripts/write-policy.ts` + its unit tests. Tests: Formspark+Botpoison contribution set, analytics on/off sets, review-only contribution dropped, inline posture, malformed input rejection.
- U2 — security-hints.md + apply-config.md doc rewrite (D6, D11 part): owns `arch-create-analytics-config/subroutines/output/security-hints.md`, `dev-build-astro/subroutines/analytics/apply-config.md` `security:` block, `dev-build-astro/libraries/csp-security-guide.md`. Note: `apply-config.md` and `csp-security-guide.md` are touched again by U3's build-owner step text — U2 writes the contribution-format contract, U3 writes the build-owner procedure; keep them in the same wave only if U2 does not touch `csp-security-guide.md`. Decision: `csp-security-guide.md` belongs to U3; U2 owns the two producer docs.
- U3 — Build materialization + emdash worker: owns `dev-build-astro/subroutines/phases/setup.md` (policy step), `dev-build-astro/libraries/csp-security-guide.md` (D11 text + new example), `kit/pattern-build-origin.cjs` (csp record), `kit/emdash/pattern-emdash-worker.ts` (csp-policy.json import + header set), `kit/emdash/pattern-emdash-astro-config.mjs` only if the config must declare the new file. Depends on U1 for `csp-policy.json` shape → keep in wave 2.

Wave 2:

- U3 (from above) — needs U1's policy file shape.
- U4 — Deploy shipping: owns `dev-cf-workers-deploy/subroutines/prep/emit-deploy-config.md` (input rename `analytics_config_path`→`dist_root`, step 2 rewrite), `dev-cf-workers-deploy/scripts/deploy-core.ts` (`loadAnalyticsHeaders`→`loadBuiltHeaders` reading `dist_root/_headers`; drop the `!emdash && analytics_config_path` gate; `writePublicHeaders` unchanged), deploy handoff/project-deploy schema files that declare `analytics_config_path`, and `dev-cf-workers-deploy/test/deploy-core.test.ts` + fixtures updates. Depends on U1 (reads `csp-policy.json` semantics for staleness check vs `contributions_sha256`).
- U5 — Spine fixture + test skeleton: owns `.claude/hooks/tests/csp-spine.test.ts`, `fixtures/csp-spine/**` including `scripts/capture.ts`. Depends on U1 (compile in stage 3) — and its stage-1 recording needs U2's rewritten security-hints.md → move to wave 3.

Wave 3:

- U5 — CSP spine test: stage 1 replay recording (real `launchSkillSession` run against the trusted consumer with U2's docs live), stages 2–6 real runs (fixture build, dry-run `run-prep`, in-process emdash worker fetch, `contributions_sha256` staleness case). Depends on U1–U4 all landed. Shared test resource: the fixture site's `public/_headers`/`dist/` tree and recordings; serial with nothing else — alone in wave.

Doc checklist (affected docs): `security-hints.md` (D6), `apply-config.md` (D6), `csp-security-guide.md` (D3/D11), `phases/setup.md` (D4), `emit-deploy-config.md` (D7), `dev-cf-workers-deploy/SKILL.md` if `analytics_config_path` appears in its input table, `forms-config.md`/`forms-declaration.md` (no change — consumer only). Human/operator docs: none beyond the above.

## Done-criterion proof map

| # | Criterion | Proof command | Catches | Size | Rerun trigger |
|---|-----------|---------------|---------|------|---------------|
| 1 | Formspark+Botpoison fixture compiles a policy allowing every declared form request | `bun run hooks:selftest` (csp-spine stages 2-3) | forms.yaml parse misses, wrong directive mapping | minutes | U1/U5 edits |
| 2 | Analytics on → resolved analytics requests allowed; off → forms/fonts/embeds policy still shipped; deploy doesn't skip | `bun run hooks:selftest` (csp-spine stage 5, two prep runs) | deploy-core.ts:1883 skip regression, missing `_headers` | minutes | U4/U5 edits |
| 3 | No Lens/preview/staging origin in production policy; review-only never ships | `bun run hooks:selftest` (csp-spine stages 1+3 assertions) | security-hints step-5 residue, applicability leak | minutes | U2/U1 edits |
| 4 | Policy written pre-build; built `dist/_headers` is the published identity's; deploy ships it byte-equal | `bun run hooks:selftest` (csp-spine stages 4-5 byte-diff) | recompile in prep, wrong header source | minutes | U3/U4 edits |
| 5 | Contribution change after build marks evidence stale → build owner | `bun run hooks:selftest` (csp-spine `contributions_sha256` mismatch case) | missing/drifted fingerprint in `.build-origin.json` | minutes | U3/U5 edits |
| 6 | Worker-generated responses carry compiled CSP; EmDash included | `bun run hooks:selftest` (csp-spine stage 6 in-process fetch) | pattern-emdash-worker dropping the header | minutes | U3/U5 edits |
| 7 | security-hints.md + csp-security-guide.md emit no final header, no Lens/preview origins | `bun run hooks:selftest` (doc-grep assertions in spine stage 1) | stale doc lines reintroduced | seconds | U2/U3 edits |
| 8 | One real recorded security-hints run via `launchSkillSession`, `skipPermissions:false`, trusted consumer, Sonnet 5.5 effort-writing child, replayed as stage 1 | `bun run hooks:selftest` (stage 1 replay + `checkChildTier`) | hand-patched recording, wrong tier | minutes | capture rerun only when security-hints.md changes |
| 9 | Stages 1-6 green in `bun run hooks:selftest`; contribution missing from emitted headers turns stage 5 red | `bun run hooks:selftest` | the listed red cases | minutes | any U edit |

Merge checks: `bun run framework:verify` (configured `merge_checks.verify`) at merge time only; the leaf's blocking check is `selftest` plus `checks.test` (`hooks:parity && contracts:verify`) per repo config.

## Restart boundaries (slow run)

Stage 1 recording is one ~30-min-max `claude -p` run done once by `scripts/capture.ts` and committed; rerunning it is only needed if security-hints.md changes. `bun run hooks:selftest` is a single bounded command; failure boundaries are per-test-file, so a red spine reruns independently of the rest of the suite.

## Open limitation

`csp-effective-policy-check` (stages 7-8, effective-policy rule) is a separate leaf blocked on this one; this plan ships the directive model it imports and the spine fixture it extends, but the effective-policy function check itself is out of scope here. Live Worker serve (stage 8's real capture) is not a merge requirement by design.

## Implementation notes (2026-10-07)

- N1 — `csp-policy.json` layout refined by D8: written at project root for static sites; for emdash sites also at `src/emdash/csp-policy.json` so `pattern-emdash-worker.ts` can import it as a JSON module (matches the existing `worker-redirects.json` convention). Refines D8, changes no locked decision.
- N2 — `.claude/skills/_shared/libraries/csp/` needs an entry in `.claude/workflow/scripts/test-changed-ownership.json` or `test:changed` refuses the run ("leaf with no auto-detectable skill folder and no entry refuses"). Refines test wiring; the leaf's blocking `checks.test` stays `hooks:parity && contracts:verify`.
- N3 — The `csp_hints` surface is wider than the design's two file cites: `arch-create-analytics-config` kit `config-schema.yaml`, `templates/analytics-config.yaml.j2`, `contracts.md`, `quickref.md`, `subroutines/decisions/clarity-decision.md`, `subroutines/output/clarity-config.md`, `subroutines/output/write-deliverables.md`, and `SKILL.md` (:217, :380) all emit or consume it. The producer rewrite covers all of them; a doc left emitting `csp_hints`/`headers` keeps the old contract alive. Refines D6's file list, same contract.
- N4 — dev-cf-pages-deploy's `deploy-core.ts` has no `analytics_config_path`/`loadAnalyticsHeaders` skip (verified by grep); the design's "same skip in dev-cf-pages-deploy if present" resolves to absent — no change there.
