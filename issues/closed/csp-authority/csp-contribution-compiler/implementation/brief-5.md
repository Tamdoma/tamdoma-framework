# Sub-brief 5: CSP spine test — fixtures, stages 2-6 runner, capture driver for stage 1

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/csp-contribution-compiler-u5

## 1. Goal

Plan D9, D10, D12: the `csp-spine` test under `.claude/hooks/tests/` running under `bun run hooks:selftest`, covering done-criteria 1-6, 9. You build the fixture site, the spine test, and the capture driver; A runs the live stage-1 capture afterward — write the driver so a single command produces the committed recording.

## 2. Acceptance criteria

1. Fixture site at `.claude/hooks/tests/fixtures/csp-spine/site/`: minimal real Astro project (copy the `mpa-navigation` fixture's skeleton: `astro.config.mjs` with sitemap+build-origin+finalizer integrations, `sitemap-finalizer.cjs`, `site-url.cjs`, `build-origin.cjs` — byte-copied from the kit files in this worktree since brief-3 extended build-origin; `package.json` with `astro` 7.3.3 + `@astrojs/sitemap` deps and `"build": "astro build"`; `bun.lock` if mpa-navigation has one — copy and prune; `src/` with 2-3 pages). Site must render a Formspark form with `action="https://submit-form.com/AbCdEfGh"` + `data-botpoison-public-key` + the unpkg script tag, a google-fonts `<link>` (googleapis stylesheet), and one provider embed iframe (e.g. `https://www.youtube.com/embed/...`).
2. Fixture inputs beside the site: `fixtures/csp-spine/inputs/forms.yaml` (forms-config-v1, one formspark entry, `spam_protection: botpoison`, `action: https://submit-form.com/AbCdEfGh`, `source_ref` pointing at a committed dummy intake file inside the fixture), `inputs/font-delivery.json` (one `link-tags` family with `embed_url` googleapis, one `provider-embed` family), `inputs/embeds.json` (`[{source: 'https://www.youtube.com', kind: 'iframe'}]`), `inputs/analytics-config-on.yaml` (valid `security.csp_contributions` list covering GTM+GA4+Clarity + `csp_posture`) and `inputs/analytics-config-off.yaml` absent-by-design (documented as "no file" in the test, not an empty file).
3. `.claude/hooks/tests/csp-spine.test.ts` under `bun run hooks:selftest`, stages:
   - **Stage 1 (replay)**: reads committed `fixtures/csp-spine/recordings/stage-1/{session.json,transcript-child.jsonl,output/analytics-config.yaml}`; asserts exactly one `arch-create-analytics-config` dispatch, `checkChildTier` passes against the skill's SKILL.md pin, and the output yaml's `security` block is `csp_contributions` (+`csp_posture`), contains no `lens.tamdoma.ai`, `pages.dev`, `workers.dev`, no `csp_hints`, no `headers` key. If the recording directory is absent, `test.skip` with a note — it lands after A runs the capture; keep the rest of the stages independent of it.
   - **Stage 2 (real)**: runs `write-policy.ts` (the real script at `.claude/skills/_shared/libraries/csp/scripts/write-policy.ts`) over `inputs/` into a tmp dir; asserts the policy contains the formspark `form-action` origin, `unpkg.com` script-src + connect-src, googleapis/gstatic, youtube frame-src, baseline directives; and contains no Lens/preview/staging origin.
   - **Stage 3**: same invocation — covered by stage 2's assertions; keep as a labelled grouping in one test or separate describe, cheap.
   - **Stage 4 (real build)**: `bun install --frozen-lockfile` in the fixture site if `node_modules` absent (same pattern as mpa-navigation `run.js` :141-153), write `public/_headers` + `csp-policy.json` via write-policy.ts, `bun run build`; assert `dist/_headers` exists byte-equal to the written file, `.build-origin.json` `csp.header` equals the compiled CSP line and `csp.contributions_sha256` equals the policy file's. Then a staleness case: re-run write-policy with a changed contribution (e.g. forms.yaml copy with a second form), assert sha differs from `.build-origin.json`'s recorded value.
   - **Stage 5 (real, dry run)**: `runPrep` from `dev-cf-workers-deploy/scripts/deploy-core.ts` with a handoff mirroring `writePrepFixtureHandoff` in `test/deploy-core.test.ts` (:725ff) — `deploy_action: prep`, `dry_run: true`, `project_root` = fixture site, `dist_root` = its `dist`, plus the other required inputs copied from that helper. Assert `public/_headers` in project root byte-equal to `dist/_headers` CSP line. Second run with `dist_root` = a dist containing only baseline policy (analytics-off build or a second prepared dist) still ships headers — the :1883 regression. Keep fixtures in `.temp/` for scratch config roots like deploy-core.test.ts does.
   - **Stage 6 (real, in-process)**: copy `pattern-emdash-worker.ts` into a scratch dir with stub `emdash/worker-redirects.json` (`[{"source":"/old","destination":"https://new.example.test","status":301}]`) and stub `@emdash-cms/cloudflare/worker` (bun test mock or a rewritten import — simplest: a scratch `worker.ts` that imports the pattern file text with the package specifier redirected via `paths` or Bun.plugin; if that fights you, a minimal `tsconfig paths` shim or a small loader in the test is fine), plus `src/emdash/csp-policy.json` written by write-policy.ts; call `worker.fetch(new Request('http://x/old'), {}, {})`; assert response carries `Content-Security-Policy` equal to the policy file header.
   - A red-case proof: mutation check that removing one contribution source makes stage 2/5 assertions fail (one deliberate break, per test rules — express it as a negative assertion block or a commented mutation note plus the red-case assertions the design names: "a contribution missing from the emitted deploy headers turns stage 5 red" — implement by compiling a policy, deleting one source from the emitted `_headers`, and asserting the test's own drift check flags it; keep it as a dedicated test that simulates drift and expects failure of the equality check).
   - Stages 7-8 appear as `test.todo`/`test.skip` stand-ins labelled `csp-effective-policy-check` (composition-spine convention).
4. Capture driver `fixtures/csp-spine/scripts/capture.ts` cloned from `composition-spine/scripts/capture.ts`, adjusted: `CONSUMER = ROOT/.temp/proof-34b/consumer-csp-spine`; stage 1 builds a `handoff-v1` for `arch-create-analytics-config` (required inputs: `project_slug: 'csp-spine-fixture'`, `privacy_context_path` pointing at a committed `inputs/privacy-context.yaml` — copy `arch-create-analytics-config/test/fixtures/consent-jurisdiction/record-clarity-on-ga4-direct/record.yaml` shape — plus `outputs.deliverable_dir` under `.temp/` and `mode: plan`, `client_name`, `website_url`), prompt `Invoke the Skill tool with skill "arch-create-analytics-config" and args "<handoffRel>". Then stop.`, expected dispatch `arch-create-analytics-config`, then copies the produced `analytics-config.yaml` from the consumer's deliverable dir into `recordings/stage-1/output/`, writes `log.md` + `meta.json` (revision hint = `git rev-parse HEAD`).
5. `fixtures/csp-spine/recordings/README.md` + `stages.json` mirroring composition-spine conventions.
6. `.claude/workflow/scripts/test-changed-ownership.json`: the csp library folder now must not be unowned — run `bun run test:changed` (or evaluate `selectScripts` with your changed paths); if `.claude/skills/_shared/libraries/csp/` or `.claude/hooks/tests/` ends up unowned, add `"test:csp-spine": [".claude/skills/_shared/libraries/csp/", ".claude/hooks/tests/"]` — check existing keys first (`.claude/hooks/` may already resolve via a heuristic; verify before adding).
7. All new test files pass: `bun test ./.claude/hooks/tests/csp-spine.test.ts` green with stage-1 skipped pending capture; everything else green.

## 3. Read-first

- `plan.md` (D9-D12, stage table in design.md CSP chain spine)
- `.claude/hooks/tests/composition-spine.test.ts` and `fixtures/composition-spine/{scripts/capture.ts,recordings/README.md,stages.json}` — clone this pattern
- `.claude/skills/dev-build-astro/test/mpa-navigation/` — fixture site skeleton + install pattern in `run.js` :141-153
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` :650-770 — prep fixture helpers (`fixturePaths`, `writeFixtureRegistry`, `writePrepFixtureHandoff`, `materializeArtifactAuthorityProject`); reuse by import where possible, else copy minimal
- `.claude/skills/dev-cf-workers-deploy/test/fixtures/artifact-authority-project/` — minimal package.json/astro.config shape prep expects
- `.claude/skills/_shared/schemas/forms-config.md`, `.claude/skills/_shared/libraries/csp/scripts/write-policy.ts` (its CLI contract — read it), `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-worker.ts` (stage-6 subject)
- `.claude/skills/arch-create-analytics-config/SKILL.md` inputs (:102-132) and `subroutines/prep/load-handoff.md` (privacy-context shape)
- `ponytail.md` (this skill folder)

## 4. Change list

Owns: `.claude/hooks/tests/csp-spine.test.ts`, `.claude/hooks/tests/fixtures/csp-spine/**` (site, inputs, scripts, recordings README/stages.json — recordings/stage-1 itself comes from A's capture run), `test-changed-ownership.json` (conditional). Touches nothing else.

Interfaces consumed (already on HEAD): `write-policy.ts` CLI flags per brief-1; `CspPolicyFile` `{contributions, contributions_sha256, header}`; `runPrep(handoffPath)` signature; `.build-origin.json` `csp` block per brief-3.

## 5. Do-not

- Do not commit `node_modules`, `dist`, `.astro`, or `.temp/` content under fixtures; `.gitignore` them inside the fixture dir if needed.
- Do not run the stage-1 live capture yourself — A runs it after your work lands (it needs your committed docs+driver on the lane); write the driver so `bun .claude/hooks/tests/fixtures/csp-spine/scripts/capture.ts --stage 1` is the whole operation.
- Do not hit the network in the test: `runPrep` dry_run + local fetch spies only (deploy-core.test.ts pattern), `astro build` uses already-installed deps.
- Do not modify `deploy-core.ts`, `write-policy.ts`, or kit files to make the test pass — report a mismatch instead.
- Do not fake the stage-1 recording: absent recording → `test.skip`, never a fabricated session.json.
- Mismatch → return to A with evidence; revised brief is the only escape.

## 6. Ordered steps

1. Fixture site skeleton (copy mpa-navigation, strip to ~2 pages, add form+embed+font link), inputs files.
2. `csp-spine.test.ts` stages 2-6 red→green.
3. `capture.ts` + README + stages.json.
4. test:changed ownership check.
5. Full `bun test ./.claude/hooks/tests/csp-spine.test.ts` green + `bun run hooks:parity && bun run contracts:verify`.

Advisory size: ~15 files, ~50 turns.

## 7. Commands

`AKROGON_BASE=286235e6e7d27ff78da601d7eb83c551466aa106 && bun run hooks:parity && bun run contracts:verify` plus `bun test ./.claude/hooks/tests/csp-spine.test.ts` and `bun test ./.claude/hooks/tests/csp-compiler.test.ts ./.claude/hooks/tests/csp-build-materialization.test.ts`.

## 8. Done-when

All criteria green, commits in your worktree on top of HEAD `b36a690cc`, report below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
