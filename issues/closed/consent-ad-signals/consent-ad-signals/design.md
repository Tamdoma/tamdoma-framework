# Design: consent-ad-signals

## Binding decisions, verbatim

### Signposts (issues/chart/site-output-signal/forks/signposts.md, Taken)

A's picks under full autopilot, not operator words: `1a 2a 3a 4a 5a 6a 7a`.

- 1a: decided by harm and speed. The first chart's five point defects are independent and quick to chart, and three of them stop live client work today (#631, #634, #649). Rejected 1b: no first-chart leaf depends on test-proof-integrity. Standing dissent: C would take test-proof-integrity and installed-site-recovery first.
- 2a: decided by the systems pass: the check stock only grows, and 19 seeds are checks that fail correct work or pass broken work. Removal over adding. Rejected 2b. No dissent.
- 3a: decided by the lessons-to-checks loop (12 lesson-mined seeds) and the operator's message 4 asking that the essence gets fixed so these do not recur. Rejected 3b. No dissent.
- 4a: decided by the self-pinning finding (C,D,E). Function over form. Rejected 4b. No dissent.
- 5a: decided by the fresh-install loop (all seats). Simplest rule that removes the dead ends without writing consumer project files. Rejected 5b (keeps the lockout) and 5c (writes client files from an update). No dissent.
- 6a: decided by 16 or more seeds read on older installed copies and #647's partial landing at head. Rejected 6b. No dissent.
- 7a: decided by the systems pass and every seat's leaf-size answer. Rejected 7b. No dissent.

Session account: this session prioritizes removing the four root mechanisms over patching each report, and it gives up speed on the low-harm text and feature seeds, which go last.

Hard limits, recorded once: charting proofs and leaves read client repos read-only; no live client writes, deploys, redirect reruns, network-plan reruns or paid calls without an operator grant row; committed fixtures use scrubbed synthetic domains.

Session instructions carried to every chart (operator messages 2 and 3, verbatim in INTAKE.md): after each chart is handed off, A nudges the w-framework tab agent (hc t1xw) so it can start `akrogon next`. The standing grant applies to leaf reviews as recorded under Needs.

### Q2 (issues/chart/site-output-signal/forks/consent-ad-signals.md, Taken)

A's pick under full autopilot, not operator words: 2a, with round-1 final-check repairs (slots/final-check-{B,C,D,E}.md).

- The privacy-context record gains optional `advertising: on | off` (absent = off), an operator-supplied input with no producer skill (`skill-dependencies.yaml` `producer_skill: null`); its reader boundary is `load-handoff.md` and `_shared/business-data-discovery.md`, and no record is migrated (B,C leaf review). The emitted config carries the key through `kit/templates/analytics-config.yaml.j2` (B,E leaf review). The analytics config derives `privacy.consent.ad_signals: true | false` from it as a record-owned key (differing overlay value logs HANDOFF_CONFLICT, record value kept, like `clarity`). `ad_signals: true` makes `consent.required` true, as `clarityRisk` does, so `mode: none` never carries it; the verifier fails `mode: none` with `ad_signals: true` (C Q2-1, E F3).
- `simple_banner`: the default command always denies the three ad signals (D RB12). `consent-lifecycle.md` is the one owner of the banner contract and now fixes: the reject control marker `data-consent-reject` beside `data-consent-accept` (B,C,D,E round 2); the stored choice in `localStorage` under one fixed key, holding the scope shown (the signal set offered) and the choice (accept or reject) (D2.1, B Q2a, E F2).
- Restore on load: same scope restores the choice as given. Scope differs: a prior reject stays all-denied; a prior accept keeps only previously granted purposes still offered; the banner shows again; nothing is promoted to ad consent (B round 2). A legacy bare `'granted'` under the fixed key counts as a prior analytics-only accept. A site whose old banner used another key finds nothing, re-asks and restores nothing (E F2, safe).
- `external_cmp` forwards the CMP's decision as given; the contradicting analytics-only line is rewritten (D RB11).
- One owner: the other copies (`gtm.md`, `apply-config.md`, `ga4-direct.md`, `consent-patterns.md`, `.claude/docs/analytics-tracking.md`) point to `consent-lifecycle.md`. Deleted: the dead `CONSENT_AD_SIGNAL_UNSUPPORTED` halt and the unread `$us_defaults` block.
- Proof is behaviour, not source patterns (B Q2b, D2.1): a dedicated Bun test runs `verify-script-execution.js` with real `blepsis` against built fixture pages, browser runtime isolated through `mintBrowserRuntime` as in `dev-build-emdash/test/simple-banner.test.ts` (C; the `--self-test` stub runs no page script, B,C,D,E). In both branches the accept click itself must queue a consent update granting `analytics_storage` (B,D,E round 3). With `ad_signals` absent or false that update grants no ad signal, and nothing more is required, so installed sites without a reject marker or restore call still pass (C, lock 5a). With `ad_signals: true` the gate clicks accept and reject, then reloads without seeding storage and checks the same-scope result, which proves the choice is saved (B round 3). Reject and reload cases read the effective consent state folded across `dataLayer` (default plus ordered updates); the banner showing is read as `[data-consent-accept]` visible (C leaf review). The fixture page references only a local loader served on loopback and no Google host, so no Google call happens (B leaf review); seeded values are used only for the changed-scope and legacy cases. One good and one broken fixture each for: accept, reject, reject then scope expands, accept then scope changes, legacy `'granted'`. Loader polling stays on the accept branch only (B).
- `verify-consent-lifecycle.js` keeps its default-block, region/mode and `mode: none` with `ad_signals: true` checks. Its in-callback literal pin `hasSimpleBannerAcceptWiring` (`:206-216`) is replaced by a page-level AST check that an executable script calls `gtag('consent', 'update', ...)` and references the fixed storage key, so the four static gates without script execution (`deferred-gates-enable.test.ts:250`, `simple_banner-denied-fail`) still catch a banner with no update, and correct shared-helper banners pass (C round 3, lock 2a). The in-callback self-test cases `simple_banner-cosmetic-marker-fail`, `simple_banner-reject-only-fail` and `simple_banner-expression-listener-fail` (`:358-360`) are retired, because the behavioural accept case covers them (lock 4a).
- Limits stated: the derivation proof is the mirror in `test/run-fixtures.ts`, as for `clarity` (E F4); the post-build gate catches a wrong model-written banner on every real build; the legal page does not read `advertising`, so policy text can still disagree (D note, Off route).
- The csp-spine stage-1 recording stays valid: it asserts `security.*` only (`csp-spine.test.ts:426-438`, E), and the field does not touch `csp_contributions` (D).
- Reason: decided by signpost 5a and simplicity: one record owns consent facts, one boolean matches a one-button accept.
- Rejected: config-only field (E); per-purpose allowlist (B); granular banner (C F2c); literal prescribed snippet with static checks (E F4: behavioural proof needs no literal pin).
- Standing dissent: B (per-purpose), E (config-only field, CSP reminder).

Leaf split: four independent standalone issues from this chart, no blocked-by. #682 is parked on N8. Excluded here: the other forks' picks belong to their own leaves.

### Standing design

/home/ivan/.akrogon/current/skills/chart-issues/assets/standing-design.md: interpretation for this leaf. Each criterion is proven at a script boundary: the derivation by the `run-fixtures.ts` mirror (the same ceiling as `clarity`; the model-run derivation is not under test), the banner by a real-browser test on built fixture pages, which the post-build gate repeats on every real build. No model stage is re-run: the csp-spine stage-1 recording asserts `security.*` only and stays valid. No Google call, live tag or client write. Retired self-test cases pinned a literal heuristic (signpost 4a); the behavioural accept case covers their failures (signpost 2a).

## Leaf architecture

Owned: `arch-create-analytics-config/kit/config-schema.yaml` `privacy.consent`, `kit/templates/analytics-config.yaml.j2`, `kit/contracts.md`, `kit/quickref.md`, `subroutines/prep/load-handoff.md` record validation, `subroutines/prep/analyze-requirements.md` derivation, `test/run-fixtures.ts` and its fixtures; `_shared/business-data-discovery.md` record prose (B,C,E); `dev-build-astro/subroutines/analytics/consent-lifecycle.md`; pointer edits in `gtm.md`, `apply-config.md`, `ga4-direct.md`, `arch-create-analytics-config/libraries/consent-patterns.md`, `.claude/docs/analytics-tracking.md`; `kit/gtm-templates/consent-mode-tag.json` `$us_defaults`; `scripts/verify-script-execution.js`, `scripts/verify-consent-lifecycle.js` and their fixtures.

Consumers of the changed state:
- `verification-gates.json` blocking gates: both verifiers stay registered as today.
- `deferred-gates-enable.test.ts`: runs the static gates without script execution; it keeps failing a banner with no update through the page-level check.
- `dev-build-emdash/test/simple-banner.test.ts`: precedent for real `blepsis` with `mintBrowserRuntime`; its fixture is ads-off and must still pass.
- `.claude/hooks/tests/csp-spine.test.ts` stage 1: asserts `security.*` only, unaffected.
- `.claude/hooks/tests/inject-context.test.ts`, `validate-handoff-schema.test.ts`, `gate-route-binding-replay.test.ts` and `analytics-config-contracts.test.ts`: pin the subroutine inputs, handoff entries, verifier name and template; expected unchanged or updated with the template, run in the leaf's verification (C,D).
- `privacy_context_path` in `.claude/workflow/skill-dependencies.yaml`: `producer_skill: null`, the operator supplies the record; no writer skill changes (B,C).
- `external_cmp` path in `consent-lifecycle.md`: forwards the CMP decision; its analytics-only line is rewritten.

Open for the plan:
- the fixed storage key name and value encoding;
- how `verify-script-execution.js` reads queued consent commands from `dataLayer` after a reload.

Excluded: ad-tag hosts in `csp_contributions`, per-purpose fields, the legal page's advertising text (Off route), any live tag or Google call.
