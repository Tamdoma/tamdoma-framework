# Browser Platform Tracker

Status: Issues 01-02 merged; issue 03 implementation is complete and ready for
review (`C-ready`); issue 04 still in planning; issue 05 is checked and
ready to merge (`D-merge`) after the authored proving pack landed at
`.claude/browser-packs/local-business-competitor-search/`;
issue 06 (render-engine revision, independent of 03-05) opened as a new
planning draft; issue 07 (canonical-op surface expansion audit, filed
from issue 05 scope amendment) opened as a new planning draft; issue 09
(auth-surface contract) is implemented and ready for review (`C-ready`)
with contract-only scope; secret-store follow-on design approved (no
framework-owned backend; env-var lookup at op-dispatch time);
canonical-op follow-on owns activation; issue 10 (request-interception
trust contract) is implementation-complete and `D-merge` (merge-ready; not
yet merged) with contract-only scope; activation and `eval`-gap follow-ons
remain open as tracker placeholders

This file is the top-level checklist for the browser platform program.
It tracks the ordered issue sequence and the dependency chain across the
modular issue set.

## Program Intent

- Replace the old extension-relay browser automation stack.
- Remove stale `.claude/services` relay-era browser machinery instead of
  reusing it as the seed of the new system.
- Introduce one user-global `browser-core` capability usable by both Codex
  and Claude.
- Use the tested global `chrome-cdp` skill path as the reference delivery and
  attach model, while shipping our own global `browser-core` runtime with
  CDP-first control and an internal Playwright rendering path where it lowers
  complexity.
- Keep the framework aligned with existing Tamdoma concepts:
  workspaces, blueprints, phases, skills, subroutines, and `.spec` state.
- Start with dry-run and mixed-autonomy workflows, then promote proven
  runs into project recipes and eventually global packs.

## Execution Order

Legend: a checked box below means the issue's current phase is complete; the
workflow action (`check-issue`, `merge-issue`) may still be pending. See each
entry's state prefix and the top `Status:` paragraph for workflow state.

- [x] 01 `merged — 01-browser-core`
  Foundation for one global `browser-core` capability, dual global-skill
  delivery for Claude and Codex, CDP-first attach/control, an internal
  Playwright rendering path for exact-size render workflows, and a greenfield
  runtime informed by `chrome-cdp` reference behavior rather than by the
  installed skill itself.
- [x] 02 `merged — 02-framework-adapter`
  Framework-owned integration layer that replaces the old
  `.claude/services/browser-automation` path and lets blueprints reference
  reusable browser packs.
- [x] 03 `C-ready-03-default-browser-capability`
  Framework-wide default browser entrypoint for website work, development
  checking, and any other browser-requiring flows so ad hoc launch paths stop
  proliferating across blueprints and skills. Implementation landed with docs,
  seven migration rewrites, scoped verifier coverage, pack-registry connector
  parity, chain-check regression proof, and a clean QA pass; review is next.
- [ ] 04 `P-draft-04-project-overlays`
  Project-state model for recipes, overrides, runtime logs, and promotion
  from exploratory dry runs into reusable automation.
- [x] 05 `D-merge-05-pack-promotion`
  Pack authoring, verification, promotion rules, and first proving workflow.
  Implementation landed with post-synthesis scope amendment: proving pack
  redirected from `amazon-product-search` to
  `local-business-competitor-search` for SMB dev/marketing/ops mission
  alignment; one user-approved new canonical op `set_geolocation`
  (CDP `Emulation.setGeolocationOverride`) added to unblock the renamed
  pack — broader op-surface audit deferred to new issue 07.
  Four-stage confidence ladder, optional `status:` manifest field,
  `{ input: "<name>" }` binding-form convention closing a
  documented-but-unspecified schema property, reviewer doc with named
  evidence categories. `amazon-add-to-cart` and `amazon-review-extract`
  retained as candidates-doc specs for consequential-action and
  paginated-extraction capability demos. Authored proving pack:
  `.claude/browser-packs/local-business-competitor-search/`.
  Review confirmed the strict `set_geolocation` parsing repair for malformed
  coordinate and accuracy strings; merge is next.
- [ ] 06 `P-draft-06-unify-render-engine`
  Revisit the browser-core render engine: decide whether to keep Playwright
  or replace it with a pure-CDP render module. Preserves canonical op
  signatures (`render_html`, `capture_creative`) and the connector contract.
  Independent of issues 03/04/05; branches off issue 01's engine choice.
- [ ] 07 `P-draft-07-expand-canonical-ops`
  Canonical `browser-core` op-surface expansion audit for SMB
  dev/marketing/ops automation. Seeded from issue 05's scope-amendment
  research. Critical candidates (`press_key`, `scroll`, `select_option`,
  `wait_for_selector`), high-value (`emulate_device`/`set_viewport`,
  `set_user_agent`, `upload_file`, `back`, `get_console_logs`), useful
  (`get_performance_metrics`, `set_cookie`/`clear_cookies`,
  `get_accessibility_audit`), and scope-risk (`auth_basic`,
  `inject_script`/`inject_css`, `intercept_request`). Pending consultant
  prioritization, flat-ops contract clarification for
  `wait_for_selector`-class ops, `eval` scoping, and scope-risk
  disposition. Independent of 03/04/05/06; branches off issue 01's
  op-surface choice. Does not modify `set_geolocation` (shipped with
  issue 05). Carries audit debt for the `set_geolocation` canonical op,
  which shipped under issue 05 via scope amendment and must be reconciled
  with issue 07's final op surface rather than treated as a fresh nomination.
- 08 reserved slot. Not open for work; intentionally reserved for future
  browser-core issues so existing issue numbers do not shift.
- [x] 09 `C-ready-09-design-auth-surface`
  Contract-only credential surface for future auth-bearing ops. Ships
  the reserved `{ secret_env }` binding shape, shared validator
  enforcement, empty secret-field allowlist, redaction helper, docs,
  and tracker notes. Explicitly does not ship `auth_basic`, a runtime
  resolver, `missing_secret_env`, or the blueprint shorthand. The
  approved secret-store decision is: no framework-owned secret-store
  backend; `{ secret_env }` keeps env-var name semantics; canonical-op
  follow-on owns the first live allowlist entry and activation path.
- [x] 10 `D-merge-10-design-request-interception`
  Contract-only request-interception trust surface. Ships the reserved
  `network_mutation` manifest contract, bounded interception scope
  validation, empty interception-op allowlist, sibling intercepted-
  request redactor, docs, tracker notes, and a candidate-only status
  guard for interception-capable manifests. Explicitly does not ship
  `block_request` or `intercept_request` runtime handlers, `Fetch.*`
  CDP wiring, checkpoint registration, or the audit-event schema.
- [ ] follow-on `P-draft-design-request-interception-activation`
  Live interception runtime, `Fetch.*` binding, checkpoint registration,
  and audit-event schema for the reserved request-mutation surface
  shipped in issue 10. Open only after issue 10 merges.
- [ ] follow-on `P-draft-eval-request-mutation-gap`
  Close or formally bound the residual `eval` path that can still shape
  request-affecting browser behavior outside the reserved interception
  contract. Open only after issue 10 merges.

## Dependency Graph

```text
01 browser-core
   ->
02 framework-adapter
   ->
03 default-browser-capability
   ->
04 project-overlays
   ->
05 pack-promotion

01 browser-core
   ->
06 unify-render-engine  (independent engine revision)

01 browser-core
   ->
07 expand-canonical-ops  (independent op-surface expansion;
                          issue 05 already scope-amended in
                          one op, `set_geolocation`)

07 expand-canonical-ops
   ->
09 design-auth-surface  (credential transport contract only;
                         canonical-op activation deferred)

07 expand-canonical-ops
   ->
10 design-request-interception  (request-mutation contract only;
                                 runtime activation deferred)
```

Note: the `04 -> 05` edge is historical. Issue 05 advanced first via a scope
amendment (proving-pack rename and `set_geolocation` canonical-op addition)
before issue 04's project-overlay planning finalized. The edge is retained for
traceability, not as an active blocker.

## Program Checklist

- [x] Lock the implementation direction for issue 01 and planning decisions
      for issues 02-03.
- [x] Approve issue 01 implementation brief and advance to `I-ready`.
- [x] Approve issue 02 planning after issue 01 browser-core contract is
      stable.
- [x] Approve issue 03 planning after issue 02 capability routing is stable.
- [ ] Approve issue 04 planning after issue 03 default-path policy is stable.
- [ ] Approve issue 05 planning after issue 04 project-overlay surfaces are
      stable.
- [ ] Approve issue 06 planning independently; it does not block 03/04/05.
- [ ] Approve issue 07 planning independently; it does not block 03/04/05/06.
      Issue 05 already scope-amended in exactly one op
      (`set_geolocation`); issue 07 handles the broader audit.
- [x] Execute issue 09 after implementation synthesis and narrowed-scope
      reapproval on the blueprint shorthand deviation.
- [x] Execute issue 03 after planning approval and implementation synthesis.
- [ ] Execute the remaining numbered issues in order unless a later issue can prove it
      has no unresolved dependency on an earlier one.
- [ ] Keep this tracker updated when any issue changes state.

## Notes

- Blueprints should reference browser packs instead of owning full workflow
  copies by default.
- Blueprint-local wrappers are allowed only as a rare exception.
- Browser automation is a capability inside existing workspaces, not a new
  top-level workspace by default.
- The new browser capability should become the default framework path for
  browser opening, browser-based development checks, and website-facing
  validation unless an issue explicitly documents a justified exception.
- The new browser seed must not depend on or wrap the outdated relay/service
  elements under `.claude`; those should be removed as part of the migration.
- Downstream issues should describe browser-core operations and modes, not
  reopen internal engine choices unless they are explicitly working on
  browser-core internals. Exception: issue 06 explicitly revisits the render
  engine choice from issue 01.
- The installed `chrome-cdp` skill is reference seed material and delivery
  reference only, not the final production browser runtime.
- Issue 09 is intentionally contract-only: the first live credentialed
  op remains a separate canonical-op follow-on, and the approved
  secret-store posture is "no framework-owned backend; env-var lookup
  at op-dispatch time."
