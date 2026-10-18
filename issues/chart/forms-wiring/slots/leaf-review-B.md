# Leaf review B: forms-wiring

Draft paths below are relative to `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/773ba851-3d2f-4491-861b-1432f9e5c45a/scratchpad/fw/`. Read all four files for each leaf. Review is read-only except this report. No proof sessions or provider calls were run.

| Leaf | Verdict |
|---|---|
| forms-capture-cases | F1, F2, F3 |
| forms-declaration-scope | F1, F4 |
| shown-prop-coverage | F4 |
| deferred-form-action | F2, F3, F4 |
| project-status-pages | F2, F4 |
| formspark-settings-update | F5, F6 |
| emdash-forms | F7, F8 |
| satellite-no-inert-form | F4. Otherwise agree with keeping sitemap routes and explicitly excluding live-network copy adoption. |

## F1. The selected fresh-empty CLI case does not exist under the named identifier

Drafts: `forms-capture-cases/forms-capture-cases/brief.md:11`, `forms-declaration-scope/forms-declaration-scope/brief.md:14`, `forms-declaration-scope/forms-declaration-scope/design.md:22`.

Evidence: `.claude/workflow/scripts/run-formspark-build-wiring-proof.ts:1553` registers `landing-noform`; `:943-945` prefixes registrations with `real-`; `:2156-2163` selects exact registered names. Thus the callable case is **real-landing-noform**. `real-site-noform` at `:1607` is an internal session label. The existing case binds `offer_slug` (`:1558-1559`), so it also does not prove an unbound site avoids an offers.yaml obligation.

Exact change: use `--case real-landing-noform` in the design's proof mapping. Assign the new repeat-empty case an unbound site route so it also proves the no-offers behavior. Specify the actual registered CLI names for both new cases consistently. Do not rename an existing public case merely to match these drafts.

## F2. A seeded ready receipt does not guarantee read-only provider access

Drafts: `forms-capture-cases/forms-capture-cases/brief.md:8`, `:15-16`, `forms-capture-cases/forms-capture-cases/design.md:26`, `:31`; `deferred-form-action/deferred-form-action/design.md:23`; `project-status-pages/project-status-pages/design.md:24`.

Evidence: `integrations/formspark/provision-run.ts:219-222` reads identity/workspaces and `:244` reads the form. A ready entry whose live protection is not BOTPOISON enters the PATCH path (`:333-349`, `:153`). The existing call-log shim forwards requests after logging (`.claude/workflow/scripts/lib/fetch-call-log-shim.ts:54-61`). A zero-mutation assertion therefore detects a write after it happened. Also, the draft's named `zero` budget rejects GETs too (`run-formspark-build-wiring-proof.ts:177-183`), contrary to the intended first-form path.

Exact change: have the capture prerequisite supply a proof-only read-only request boundary for these cases, allowing real GETs and refusing provider mutations before sending them. Keep product provisioning unchanged. Use `get-only` for ready-form captures and `zero` for empty captures. Prove the refusal with a synthetic attempted mutation, not an actual ungranted provider write. Downstream designs must consume that boundary. Record the real retained form used and its read-back readiness rather than treating a locally seeded receipt as outside-state proof.

## F3. The marker leaf needs a prerequisite for its non-submitting marker capture

Drafts: `deferred-form-action/deferred-form-action/design.md:21`, `:34`; `deferred-form-action/deferred-form-action/state.yaml:6`; `forms-capture-cases/forms-capture-cases/brief.md:4-6`.

Evidence: `real-site-form` unconditionally calls `submitBuiltPage` (`.claude/workflow/scripts/run-formspark-build-wiring-proof.ts:1532`), using Blepsis (`:1311`). The CLI has no stop-before-submit option (`:800-828`). Its planted composition already contains the final endpoint, not the marker (`.claude/workflow/scripts/lib/blueprint-fixture.ts:91-101`). Thus even cutting off the submit would not prove marker resolution. The composition fixture's documented component set is content, stats and CTA (`.claude/hooks/tests/fixtures/composition-spine/scripts/capture.ts:202-210`).

Exact change: assign the capture prerequisite a marker-to-built-endpoint case using the real gate and build consumers, seeded ready receipt, F2's boundary and no submit. Add forms-capture-cases to the marker leaf's dependencies and name the delivered case in its design. Keep existing submission cases unchanged. If the marker leaf changes a producer prompt, its capture must exercise that changed form-producing path. A generic composition recapture cannot substitute for it. Do not instruct the product leaf to extend the runner itself.

## F4. Product done-criteria name tests or assertions instead of outcomes

Drafts: `forms-declaration-scope/forms-declaration-scope/brief.md:14`, `shown-prop-coverage/shown-prop-coverage/brief.md:12`, `deferred-form-action/deferred-form-action/brief.md:12`, `project-status-pages/project-status-pages/brief.md:14`, `satellite-no-inert-form/satellite-no-inert-form/brief.md:13`.

Evidence: this review's contract explicitly prohibits criteria naming tests (`issues/chart/forms-wiring/slots/leaf-review-brief-B.md:12`). The cited wiring cases and composition recorder are proof tools, and the satellite replay invokes its own E2E suite (`.claude/workflow/scripts/run-satellite-live-replay.ts:3-13`).

Exact change: move runner names, assertions and capture commands into each design's proof mapping. Keep behavioral criteria: empty declarations preserve data and pass the real output consumers; fresh shown props resolve without stale declarations; a marker becomes the receipt endpoint in built output; missing status assets are produced and admitted; fresh satellite copy reaches rendered output without inert forms or false receipt claims. Keep revision/date/command recording and real producer capture requirements in the designs. The capture prerequisite may name its own CLI interfaces because those are its product.

## F5. Remote identity mismatch cannot always fail before any request

Drafts: `formspark-settings-update/formspark-settings-update/brief.md:11`, `formspark-settings-update/formspark-settings-update/design.md:23`.

Evidence: the brief itself requires reading the form before checking identity (`brief.md:4`). Existing identity/workspace verification uses `/me`, `/workspaces` and `/forms/{id}` (`integrations/formspark/provision-run.ts:219-222`, `:244-248`). A local receipt cannot establish which account a credential currently authenticates. Standing design also forbids mocked authentication (`/home/ivan/.claude/skills/chart-issues/assets/standing-design.md:3`).

Exact change: reject invalid fields and unknown keys before requests. Reject remote account/workspace/form mismatches after read-only verification and before PATCH or receipt adoption. Keep synthetic client-response cases as comparison-logic evidence only, not proof of authentication. The real G1 operation must exercise actual authenticated reads and the real identity check.

## F6. Unrelated drift has no acceptance criterion

Drafts: `formspark-settings-update/formspark-settings-update/brief.md:4`, `:9-14`.

Evidence: the binding decision requires unrelated drift to be reported and never adopted (`issues/chart/forms-wiring/forks/settings-update.md:17`). Existing provision compares the receipt against read-back (`integrations/formspark/provision-run.ts:97-110`, `:244-259`). None of the draft's done-criteria catches an updater that copies unrelated dashboard changes into the receipt while applying the requested field successfully.

Exact change: add a criterion that an unrelated remote change is reported without PATCH or receipt adoption, while the explicitly requested field may differ as part of the requested update. Cover both initial execution and interrupted-run reconciliation. Keep this within the settings leaf.

## F7. The EmDash browser proof needs provider acceptance and a retained trace

Drafts: `emdash-forms/emdash-forms/brief.md:14`, `emdash-forms/emdash-forms/design.md:21`.

Evidence: the known real browser proof recorded provider acceptance and redirect, not only arrival at thank-you (`issues/chart/formspark-api/proofs.md:32`). The EmDash suite defaults tracing off (`.claude/skills/dev-build-emdash/test/playwright.config.ts:41`), whereas standing design requires trace on (`/home/ivan/.claude/skills/chart-issues/assets/standing-design.md:9`).

Exact change: require the built/converted EmDash form's actual POST to be accepted by the protected provider and then reach its bound thank-you route. Put the Playwright command and trace-on invocation in the design, with headless Chromium, no video and the retained artifact path. A local navigation to thank-you is insufficient evidence of a submission.

## F8. G2 must identify an already protected target or include its preparation prerequisites

Drafts: `emdash-forms/emdash-forms/design.md:21`, `:34`; `emdash-forms/emdash-forms/readiness.yaml:1-5`.

Evidence: the grant is currently only a proposed submission on a disposable form (`issues/chart/forms-wiring/CHART.md:31`). Enabling Botpoison can require a dashboard secret paste (`integrations/formspark/provision-run.ts:153-164`), and the previous fixtures received that operator preparation (`issues/chart/formspark-api/proofs.md:30`). No preceding leaf promises an EmDash-ready protected target.

Exact change: before releasing the held leaf, bind G2 to a named retained protected form with confirmed readiness, or record creation/cleanup authority and complete the required dashboard preparation for a new target. Include those concrete inputs and retention ownership in readiness. Do not let the implementation discover a human-only prerequisite after opening. This does not request another submission grant or authorize use of the earlier grant.
