# Gate registration for variant parity and CSP freshness

## Question

Q1 · Do variant parity (#809) and CSP freshness (#810) enter `dev-build-astro/verification-gates.json` on route `build-verify` in this chart's leaves, with their prose steps in `post-build-gate.md` deleted (keep, as both truthful-gates drafts carry it: `parity-mockup-scope/brief.md`, `csp-embed-notes/brief.md`), or do both stay hand-run prose steps and the leaves port only the walk's fixes (drop)?

### Carries

- Locks: seed decisions #809, #810, #811 (forks/seed-809.md, seed-810.md, seed-811.md): the walk's fix becomes canonical in the framework after the operator verifies the walk. N6 supplied 2026-12-03: verified, with latitude to improve (forks/signposts.md `## Needs`).
- Signposts (A's, Full autopilot, forks/signposts.md): 1a, 2a (the walk's fix is the base; the door improves it only where a hunk no longer applies, contradicts a signpost, or leaves the reported defect class alive), 3a (remove the free choice at the step the framework owns), 6a (cut over cleanly, no shims).
- Related forks: issues/chart/truthful-gates/forks/gate-path.md (A's earlier pick: the runner is the only gate path; parity and CSP freshness enter the registry in their own leaves), truthful-gates/forks/parity.md Q3, truthful-gates/forks/csp-inputs.md Q3.
- Landed: issues/closed/one-gate-path/one-gate-path/brief.md (#824): "The variant parity and CSP freshness prose steps stay until their own leaves move them into the registry."
- Map: issues/chart/parked-needs/slots/map-merged.md M1 (M1a C; M1b B, A), map-rebuttal-B.md M1, map-rebuttal-C.md M1.

## Findings

Blind notes slots/gate-registration-A.md, -B.md, -C.md; merged slots/gate-registration-merged.md; rebuttals -rebuttal-B.md, -rebuttal-C.md (2026-12-03, main 7277b65be1).

- Keep (A,B,C). B withdrew its map pick: both prose steps already block ("a non-zero exit BLOCKS completion", post-build-gate.md parity bullet; `CSP_STALE` "blocks completion", CSP evidence pre-check), so registration adds no block.
- better-than-training · issues/closed/one-gate-path/one-gate-path/brief.md What; `.claude/hooks/tests/one-gate-path.test.ts` criterion 6 pins both prose steps "until their own leaves move them" (B,C).
- better-than-training · post-build-gate.md CSP pre-check tells the agent to pass "the same contribution input flags the build entry's CSP compile step used": a caller that drops `--analytics` or `--forms` in both places gets a narrower policy that freshness accepts, the #810 class (A,B,C).
- better-than-training · `.claude/hooks/infrastructure/verification-gates.ts`: a placeholder that is not a required input of the receiving procedure fails `GATE_INPUT_UNBOUND`; a directory in `artifacts` fails `GATE_ARTIFACT_NOT_FILE` (C; unbound also B).
- better-than-training · phases/build-verify.md inputs: `project_path`, `component_library_path`, `composition_maps_path`, `analytics_config_path`, `schema_recommendations_path`, `forms_path` required; `chosen_variant_path`, `bundle_path` optional (C, A checked).
- Variant input: bind (A,C; B conceded). A checked the manifest `variant` field on three real manifests: Buffalo `"final.html"`, tamdoma website `"/.spec/shared/business/case-studies/pregled/index.html"`, declared-surfaces fixture a repo-relative path; contracts.md fixes no form. `bundle_path` is optional and absent from advertising-landing-page.md and _template.md (C).
- B pitfall 1 (a required input before the no-op): every build-verify dispatch already requires `component_library_path`, which exists only after a chosen mockup, so a required `chosen_variant_path` adds no dispatch class that cannot bind. Checked by A on build-verify.md; the leaf proves it through gate-input-sources and gate-route-binding-live-list.
- `component_library_path` on build-verify is the components folder (`local-business-website.md` development-build-verify), not an HTML file as the truthful-gates draft said (A,C).
- `whole-skill-default.md` holds no parity or freshness command; it holds `--embed` on write-policy/build-entry lines (C).
- Port and registration: one leaf per report (C; B: two ordered units inside one leaf, one completion owner). Settled at the split.

## Charting proofs

All free, local, identity: operator shell on this host, no credential. Date 2026-12-03, framework main 7277b65be1.

- Walk parity port on main. Command: scratch `git worktree add --detach <scratch>/wt main`; apply Buffalo `git diff stash@{0}^1 stash@{0}` for `verify-variant-parity.ts`, `kit/contracts.md`, `component-construction.md`, `test/variant-parity-fixtures/` and `git show stash@{0}^3` for the six new fixture folders; `bun .claude/skills/dev-build-astro/scripts/verify-variant-parity.ts --self-test`. Result: all hunks apply; exit 0 in 118 s (main alone: `bun run test:variant-parity` exit 0 in 86 s). A first run without the `fail-layout-box/dist/index.html` hunk failed "fixture fail-layout-box: expected failure, got pass" (A's patch error, not the walk). Cleanup: worktree removed, checked with `git worktree list`. Limits: proves the walk bytes are green on main; not the new CLI, registry entry or item 8 message.
- Fixture content (P4). Command: grep of the six new fixture folders for client names, places, phone numbers, emails, provider names. Result: none; text is synthetic ("Card one", "Service two", "Panel copy revealed on click."). Limits: text only.
- Existing gate and CSP tests. Command: `bun test ./.claude/hooks/tests/csp-compiler.test.ts ./.claude/hooks/tests/csp-headers-freshness.test.ts ./.claude/hooks/tests/gate-route-binding-replay.test.ts ./.claude/hooks/tests/gate-route-binding-live-list.test.ts ./.claude/hooks/tests/gate-input-sources.test.ts ./.claude/hooks/tests/one-gate-path.test.ts`. Result: 88 pass, 0 fail. Cleanup: none. Limits: main behaviour only.

## Taken

A's pick under Full autopilot, 2026-12-03. Not operator words.

Keep. `variant-parity` and `csp-freshness` enter `dev-build-astro/verification-gates.json` on route `build-verify`, and both prose steps leave `post-build-gate.md` in the same leaf that registers each gate; `one-gate-path.test.ts` criterion 6 follows.

- Parity's mockup comes from a bound handoff input: `chosen_variant_path` becomes required on phases/build-verify.md and is bound on development-build-verify in every blueprint that dispatches it, with the path each blueprint already binds on development-page-assembly. The script finds `_variant-code/manifest.json` and `_motion-record.json` under the library folder, resolving `component_library_path` as a file or a folder; `--code` and `--record` leave. A project with no `_variant-code/` passes with a no-op line.
- Parity's report folder stays named (`--out ${project_path}/.variant-parity`) and the runner's failure output names it, while `artifacts` lists no folder (B, C).
- Parity's `timeout_ms` is in `first-paint`'s class (600000); the leaf records a measured run time from the self-test (B).
- Freshness takes `${project_path}`, `${dist_root}`, `${analytics_config_path}`, `${forms_path}`; the leaf proves it passes through the runner after a fresh build entry run and fails `CSP_STALE` on a compile that dropped a contribution the handoff names.

Reason: signpost 3a (the runner owns the run and its inputs, so the caller's choice of whether and with which flags disappears) and 2a (the #810 defect class stays alive otherwise); it finishes the landed one-gate-path design instead of leaving its pin with no owner. Rejected: drop (two unrecorded prose gates, #810 class alive for analytics and forms); keep CSP only (one prose gate and its pin remain); derive the mockup from the manifest `variant` field and `bundle_path` (the field has no fixed form and `bundle_path` is optional, so it adds a guessing resolver). No standing dissent.
