# Position

The seed frames this as four or five additions (new config fields, a unified evaluator, root-404 handling, ordering rework, docs). The grounding pass shows the real change is smaller and sharper: a single liveness evaluator **already exists** and is **already shared** — `checkLiveness(url, phase)` is called by both bring-up (`deploy-core.ts:302`) and go-live (`deploy-core.ts:373`). The only true defect is that the two callers resolve their *target* differently — bring-up from a configurable field, go-live from a hardcoded `/` literal — and neither lets a package declare the routes it actually serves. So this is a **reshape-in-place of one function plus one additive config field**, not a new subsystem.

I therefore favor the minimum-surface design: one new optional config field, one reshaped evaluator, one backward-compatible evidence extension, and the smallest go-live ordering change that stops a healthy cutover from being mislabeled. I resist the seed's "and/or" config menu and its larger ordering rework, because the host codebase already gives us the primitives to satisfy every acceptance criterion without them.

# Recommended Direction

**Fork A — config surface: `worker.liveness_routes: string[]` alone. Reject the separate `root_404_permitted` flag.**
The seed offers a list *and/or* a boolean. A boolean is redundant: if a package declares the routes it serves and `/` is not among them, then `/` is simply never probed, so its 404 is permitted by construction. A standalone `root_404_permitted` without a route list answers "don't fail on `/`" but leaves "then what *do* we verify?" unanswered — which is exactly the false-confidence the seed warns about. One field makes the intent unambiguous and keeps the schema honest: the strict `worker` object (`project-deploy.schema.json:19-36`, `additionalProperties: false`) gains exactly one optional property. Default (absent) → probe `["/"]`, require 200 — byte-for-byte today's behavior.

**Fork B — evidence: add an optional `routes` array to the existing non-skipped `liveness_check` variant. Do not bump `_schema_version`.**
`liveness_check` is one `HttpLivenessCheck` object today (`contracts.ts:132`; `deploy-log.schema.json` `$defs/liveness`). Adding an *optional* `routes` array (path, status_code, attempts, duration_seconds) inside the existing non-skipped variant records per-route evidence (acceptance #5) while every current field and consumer keeps working. `_schema_version` is `const "1.0.0"` across the schemas; an additive optional field does not break readers, so I would keep 1.0.0 and avoid a migration that touches every evidence consumer.

**Fork C — go-live ordering: adopt C1 (scope the post-cutover probe to `liveness_routes`); recommend C2 (a pre-cutover workers.dev route reachability check) as a bounded, separable add.**
C1 is the in-scope core fix and fully satisfies the acceptance criteria: once the post-cutover probe targets declared routes instead of `/`, a healthy index-less cutover reports success. C2 — an HTTP-only reachability check on the workers.dev routes *before* the `config_declared` redeploy (`362-371`) and canonical redirect (`372`) — is what actually answers the seed's deeper complaint that "the gate cannot prevent a bad cutover, only mislabel one." I recommend C2 but keep it HTTP-only and explicitly DNS/TLS-free, because resolver/certificate classification is owned by `issues/open/custom-domain-readiness/`. If the operator wants the tightest possible diff, C1 alone closes every stated acceptance criterion; C2 is the confidence upgrade.

**Evaluator + plumbing.** Reshape `checkLiveness` into a route-list evaluator (base URL + ordered routes + phase) that reuses the existing HTML-200 check, 5-retry/30s-timeout policy, and halt codes (`deploy-core.ts:201-223`). Bring-up resolves the base from `workers_dev_url` (restored to a base-origin role) with `liveness_routes ?? ["/"]`; go-live resolves the base from `canonical_host` with the same routes. Thread the field through `contracts.ts` `ProjectDeployConfig.worker`, `projectConfigFromPrep` (`deploy-core.ts:94`, using the existing `undefined`-omitted spread pattern), `PrepHandoff.inputs` (`contracts.ts:68`), and the SKILL.md prep inputs (`SKILL.md:20-74`).

**Docs.** Update the two SKILL.md liveness rows (`SKILL.md:134,140`) and reconcile the `advertising-landing-page` blueprint, which today actively contradicts the seed by declaring "Pages Required: 1. Landing Page (`/`)" (line 1156) and emitting a `/` route (line 668). Deliverable #5 must edit that, not just append a note.

# Risks

- **Evidence consumers beyond tests.** If any orchestrator cross-check reads `liveness_check.url`/`status_code` as a scalar, keeping those fields and adding `routes` alongside protects them; replacing the shape (the Fork B alternative) would break them. Mitigation: the additive choice; grep consumers during implementation grounding.
- **`workers_dev_url` semantic shift.** Bring-up currently treats it as the probe target (`deploy-core.ts:302`); reverting it to a base origin changes behavior for any project that *deliberately* repointed it (the field-finding workaround). Mitigation: default `liveness_routes` to `["/"]` and document the disambiguation; the workaround project should set `liveness_routes` instead.
- **Blueprint edit blast radius.** The blueprint has phase contracts and validators referencing routes; editing the "Pages Required" / `/` route language must not desync `validation/no-navigation` or `variant-manifest` expectations. Mitigation: scope the doc edit to the homepage-mandate language, leave validator contracts untouched.
- **Scope creep into the readiness seed.** C2 invites DNS/TLS reasoning. Mitigation: hard line — C2 is HTTP reachability over the public path only; resolver/cert evidence stays in `custom-domain-readiness/`.
- **Cutover irreversibility unchanged.** Even with C2, go-live still mutates before the post-cutover probe; we reduce false negatives and add a pre-check, but full pre-cutover gating/rollback is explicitly out of scope per the seed.

# Simpler Alternative

If the operator wants the smallest possible change: ship **Fork A + Fork B + Fork C1 only** — one optional config field, the reshaped evaluator, the additive evidence array, and the post-cutover probe scoped to declared routes. That alone satisfies every acceptance criterion in the seed. Defer C2 (pre-cutover reachability) to a follow-up if "prevent, not just label, a bad cutover" becomes a hard requirement. This keeps the diff to `deploy-core.ts`, two schema files, `contracts.ts`, `SKILL.md`, the blueprint, and the test file.

# Checklist

- [ ] Add optional `worker.liveness_routes: string[]` to `project-deploy.schema.json` and `ProjectDeployConfig.worker`.
- [ ] Thread it through `projectConfigFromPrep`, `PrepHandoff.inputs`, and SKILL.md prep inputs.
- [ ] Reshape `checkLiveness` into a route-list evaluator reusing the existing retry/timeout/halt policy.
- [ ] Repoint bring-up (`:302`) and go-live (`:373`) at the unified evaluator with `liveness_routes ?? ["/"]`.
- [ ] Add optional `routes` array to the non-skipped `liveness_check` variant in `deploy-log.schema.json` and `contracts.ts`; keep `_schema_version` at `1.0.0`.
- [ ] Scope the go-live post-cutover probe to declared routes (C1); optionally add a pre-cutover workers.dev HTTP reachability check (C2).
- [ ] Update SKILL.md liveness rows and reconcile the `advertising-landing-page` blueprint's root-homepage mandate.
- [ ] Tests: default `/`+200 unchanged; declared routes pass with 404 root; per-route evidence recorded; go-live not reported failed when declared routes serve 200; update fixtures.
- [ ] `bun run hooks:typecheck` and the deploy-core suite green.

## Rebuttal Addendum

Pending rebuttal against Codex's independent planning position.

## Addendum Log

- 2026-06-16 — Independent planning position written from `planning/plan.md` plus a live grounding pass over `deploy-core.ts`, `contracts.ts`, `project-deploy.schema.json`, `deploy-log.schema.json`, `halt-codes.ts`, `SKILL.md`, the `advertising-landing-page` blueprint, and `test/deploy-core.test.ts`. `codex.md` not read.
