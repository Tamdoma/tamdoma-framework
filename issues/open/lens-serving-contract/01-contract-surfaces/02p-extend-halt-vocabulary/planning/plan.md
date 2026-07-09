# Planning Brief

Parent seed: `issues/open/lens-serving-contract.md`
Series: `issues/open/lens-serving-contract/`
Phase: `01-contract-surfaces`
Issue root: `issues/open/lens-serving-contract/01-contract-surfaces/02p-extend-halt-vocabulary/`
Status: Synthesized — awaiting operator approval to begin implementation planning.

## User Intent Snapshot

Extend the dev-lens-connector halt vocabulary with a distinct identity-tier failure for a reachable Worker whose content lookup misses, instead of overloading `MOCKUP_HOST_UNREACHABLE`.

- Requested change: give "reachable Worker, content not served" its own halt name across the inventory, the SKILL.md halt table, and the publish Step 5 mapping, with fixture coverage.
- Outcome sought: the typed halt a publish-lane failure raises has a documented meaning that matches what happened; `MOCKUP_HOST_UNREACHABLE` stays reserved for the reachability tier (DNS/TLS/HTTP probe failures).
- Why this matters now: in the production incident the connector halted correctly but named the failure "unreachable" on a reachable, TLS-healthy host with cause `other` — the operator lost diagnosis time to a mislabel the vocabulary forced.
- Constraints and exclusions: no integration-guide changes (leaf 01); `doctor.md` reachability semantics unchanged; the prose/code non-divergence rule for halt codes must hold.
- Decision trigger: operator approval of this synthesized brief advances the leaf to implementation planning.

## Observed Symptom

`connectors/publish` Step 5 (Identity Round-Trip, BLOCKING): "A round-trip mismatch is `HALT: MOCKUP_HOST_UNREACHABLE` with cause `other` and the mismatch detail" (`.claude/skills/dev-lens-connector/subroutines/connectors/publish.md:70`). But the halt inventory defines that code as "HTTPS probe of the active partner `mockup_host` failed at the DNS/TLS/HTTP layer" (`.claude/skills/dev-lens-connector/SKILL.md:113`), and the probe's cause taxonomy is `dns | tls | timeout | other` — HTTPS-layer classifications (`.claude/skills/dev-lens-connector/scripts/probe-mockup-host.ts:8`). In the incident the host was reachable and TLS-healthy; the identity tier failed on content, and the halt vocabulary had no name for it.

## Expected Behavior

An identity round-trip failure on a reachable host halts with `MOCKUP_CONTENT_NOT_SERVED`, whose documented meaning claims only the observable: the mockup host answered, but the served content was missing or mismatched against the verified upload. Operator guidance points at the serving contract (leaf 01's subsection) and the Worker's miss-class header value when the response carries one. `MOCKUP_HOST_UNREACHABLE` remains exclusively the reachability tier.

## Scope Of The Leaf

- `.claude/skills/dev-lens-connector/scripts/libraries/connector-halt-codes.ts` — add the code to `CONNECTOR_HALT_CODES` (mockup-host group position).
- `.claude/skills/dev-lens-connector/SKILL.md` — halt-table row (meaning + operator action) and the two-tier liveness invariant bullet (`:129`), which must name the new code as the identity tier's halt.
- `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md` — Step 5 mapping rewritten to the new code with the halt context contract; `cause: other` language removed.
- `.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts` — the `halt-code-inventory` check covers SKILL.md automatically (`:372`); add a publish identity gate plus fixtures (the gate is not currently modeled — covered-paths header at `:11-13`), and extend that header to list the new covered path.

## Non-Goals

- No change to `doctor.md` or the reachability probe (`probe-mockup-host.ts`) — the `dns | tls | timeout | other` taxonomy stays the reachability tier's own.
- No integration-guide text and nothing under `integrations/lens/` (leaf 01's surface per the series files-disjoint claim). If implementation discovers guide wording to synchronize, it is handed to leaf 01, not absorbed here.
- No new runner commands — the halt is raised by the skill's publish subroutine logic, not the upload runner.
- No renaming of existing halt codes (churn without diagnostic gain).
- No connector-authored mismatch taxonomy in halt context (see `## Decision`).

## Deliverables

- New halt code in the inventory with type-level inclusion (`ConnectorHaltCode` union updates automatically from the const array).
- SKILL.md halt-table row plus the updated two-tier liveness invariant bullet; publish.md Step 5 mapping; consistency across every prose surface that enumerates halt codes.
- Halt context contract in publish prose: fetched URL, HTTP status when available, expected content evidence (gallery title / variant links), optional `X-Lens-Mockups-Miss` value verbatim.
- Fixture coverage: a pure publish identity gate in the runner's existing style with pass, missing-content, and mismatched-content cases; `bun run test:lens-connector` green including the SKILL.md-mentions-every-code check.

## Inputs Reviewed

- Parent seed `issues/open/lens-serving-contract.md` and the lens-repo incident seed (tertiary scope item).
- `.claude/docs/reference-index.md` rows for `dev-lens-connector`.
- Live surfaces: `SKILL.md` (halt inventory table, `:105` non-divergence rule, `:113` row, `:129` invariant), `subroutines/connectors/publish.md` (Step 5), `subroutines/connectors/doctor.md` (probe semantics, `:68`), `subroutines/connectors/provision.md` (`:98` — precedent for *not* overloading `MOCKUP_HOST_UNREACHABLE`), `scripts/libraries/connector-halt-codes.ts`, `scripts/verify-connector-fixtures.ts` (`:11-13`, `:236`, `:372`), `scripts/probe-mockup-host.ts`, `package.json:33`.
- Both consultant positions and both rebuttal rounds in `planning/claude.md` and `planning/codex.md` (one operator-requested round-2 debate).
- Cross-repo: the lens repo's synthesized planning brief for `mockup-serving-contract/02-serving-hardening/02p-differentiate-serving-404s` (the producer of the miss-class header this leaf consumes), read during synthesis for contract consistency.

## Findings

- The codebase already enforces exactly the discipline this leaf extends: `provision.md:98` explicitly forbids mapping refresh failures to `MOCKUP_HOST_UNREACHABLE` ("that code is reserved for the HTTPS probe") — Step 5's mapping is the one surviving violation of the reservation.
- The halt inventory is a typed const array with a fixture check that fails when SKILL.md omits any code (`verify-connector-fixtures.ts:372`). The planning-pass grep verified additions are non-breaking: the only code consumers of the halt-code set are the inventory and the fixture runner, which iterates the array; no consumer pattern-matches on the set.
- The same grep confirmed `publish.md:70` is the *only* identity-tier use of `MOCKUP_HOST_UNREACHABLE`; every other mention (`doctor.md:68`, `provision.md:98`, `SKILL.md:113`, `probe-mockup-host.ts:8`, `reference-index.md:141`) is reachability-tier and stays correct unchanged. `SKILL.md:129` (two-tier liveness invariant) is the one prose surface that describes the identity tier without naming its halt — a required update, not a maybe.
- The fixture runner's covered halt paths (`verify-connector-fixtures.ts:11-13`) do not include the publish identity round-trip gate; fixture work is a definite addition in the runner's existing pure-gate style (`GateResult` + `expectHalt`, `:236`), not a conditional.
- Halt reports already carry structured scalar context (`ConnectorHalt.context`), so the new context contract needs no new machinery.
- Cross-repo consistency (verified against the lens repo's synthesized leaf-02p brief): the Worker's frozen miss contract is header `X-Lens-Mockups-Miss: unknown-host | invalid-path | no-object`, body equal to the class value, status 404 for **every** miss class, plus `X-Lens-Worker: mockups` and `Cache-Control: no-store` on misses. Two consequences bind this leaf: (a) HTTP status alone can never distinguish the three miss classes — only the header can, so the connector must carry the header value verbatim when present and derive nothing from status beyond recording it; (b) the lens leaf is itself pre-approval, so the header stays strictly optional context — a halt that requires it would couple the connector's correctness to the other repo's deploy order. The lens brief names this leaf as the consumer of those frozen strings.

## Judge Synthesis

Both consultants independently converged on every fork the brief framed: one new top-level code named `MOCKUP_CONTENT_NOT_SERVED` (not a new `cause` under `MOCKUP_HOST_UNREACHABLE`), one code covering both 404-on-path and served-bytes mismatch, the miss-class header as optional context, and fixture-runner extension in the runner's own style. The rebuttal rounds settled the deltas: Claude adopted Codex's three-case fixture shape, the `bun run test:lens-connector` verification command, and the prose-only-remap rejection; Codex conceded mandatory (not conditional) fixture coverage, the `SKILL.md:129` invariant as a required prose target, withdrawal of its `integrations/lens/**` escape hatch, withdrawal of its connector-authored "mismatch class" context field, and narrowing of the SKILL.md row meaning to the observable ("served from the wrong surface" is diagnosis, not observation). The cross-repo read during this synthesis confirmed the mismatch-class withdrawal was the only consistent outcome: the Worker answers 404 for all three miss classes, so any status-derived local taxonomy (e.g. 404 → `not_found`) would collapse distinctions the Worker's header carries and duplicate a vocabulary this repo does not own. No fork remains for the operator.

## Decision

- **Code:** add `MOCKUP_CONTENT_NOT_SERVED` to `CONNECTOR_HALT_CODES`, positioned with the mockup-host group. One code for both identity-tier shapes (404 on the fetched path and served-bytes mismatch); the distinction lives in context, not in code identity.
- **Meaning (SKILL.md row):** claims only the observable — the mockup host answered, but the served content was missing or mismatched against the verified upload. Operator action: consult the serving contract (integration guide) and the miss-class value carried in halt context when present. No "wrong surface" speculation in the meaning column.
- **Two-tier prose:** the `SKILL.md:129` liveness invariant bullet names `MOCKUP_HOST_UNREACHABLE` as the reachability tier's halt and `MOCKUP_CONTENT_NOT_SERVED` as the identity tier's halt.
- **Publish Step 5 mapping:** round-trip mismatch → `HALT: MOCKUP_CONTENT_NOT_SERVED`; the `cause: other` language is removed from the identity path.
- **Halt context contract:** `url` (fetched gallery URL), `status` when available, expected content evidence (gallery title / variant-link marker), and `miss_class` — the verbatim `X-Lens-Mockups-Miss` value (`unknown-host | invalid-path | no-object`) when the response carries the header, absent otherwise. No connector-authored mismatch taxonomy; the Worker's header is the only classification vocabulary, and it is optional input.
- **Fixture coverage (mandatory):** one pure publish identity gate in `verify-connector-fixtures.ts` in the existing `GateResult`/`expectHalt` style, with pass, missing-content, and mismatched-content cases; the covered-paths header (`:11-13`) gains the new path. Verification via `bun run test:lens-connector` (`package.json:33`).
- **Scope boundary:** nothing under `integrations/lens/` is edited; guide wording that references the new code is leaf 01's, coordinated as a merge-order note at check time (both leaves share the phase).

## Dependencies

- Lens repo leaf `mockup-serving-contract/02-serving-hardening/02p-differentiate-serving-404s` produces the `X-Lens-Mockups-Miss` header (frozen values `unknown-host | invalid-path | no-object`). This leaf consumes it as optional context only, so there is no landing-order dependency; the halt is fully functional against older Worker deployments that omit the header.
- Sibling leaf 01 (`01p-document-serving-contract`) owns the integration-guide surface that should name this code once it exists — merge-order coordination note, not an edit target or acceptance criterion here.

## Detailed Checklist

- [ ] `connector-halt-codes.ts`: add `MOCKUP_CONTENT_NOT_SERVED` to `CONNECTOR_HALT_CODES` (mockup-host group position); no second enum, dictionary, or type alias.
- [ ] `SKILL.md` halt-table row: meaning limited to the observable ("host answered; served content missing or mismatched against the verified upload"); operator action pointing to serving-contract diagnosis and the optional miss-class context value.
- [ ] `SKILL.md:129` two-tier liveness invariant: name the new code as the identity tier's halt alongside `MOCKUP_HOST_UNREACHABLE` as the reachability tier's.
- [ ] `publish.md` Step 5: mismatch → new code; context contract `{ url, status?, expected content evidence, miss_class? }` with `miss_class` defined as the verbatim `X-Lens-Mockups-Miss` value when present; drop the `cause: other` language.
- [ ] Sweep (verified list from planning grep): `publish.md:70` and `SKILL.md:129` are the only two surfaces to rewrite/extend; re-grep `MOCKUP_HOST_UNREACHABLE` at implementation time and verify only reachability-tier references remain (`doctor.md`, `provision.md`, `SKILL.md:113`, `probe-mockup-host.ts`, `reference-index.md`).
- [ ] `verify-connector-fixtures.ts`: add a pure publish identity gate (`GateResult` style) with pass, missing-content, and mismatched-content cases via `expectHalt`; extend the covered-paths header (`:11-13`); inventory check stays green.
- [ ] Verification: `bun run test:lens-connector` green; grep-based prose/code consistency check across SKILL.md + subroutines.
- [ ] Pre-merge re-run of the repo-wide halt-code consumer grep (verified clean at planning time — only the inventory and fixture runner touch the code set).
- [ ] Preservation constraints: `doctor.md` probe flow and its exact operator prompt untouched; existing halt codes and their meanings untouched; nothing under `integrations/lens/` edited; `provision.md:98`'s reservation statement is globally true after the change.
- [ ] Cross-repo constraint: treat `X-Lens-Mockups-Miss` values as opaque frozen strings owned by the lens repo (`unknown-host | invalid-path | no-object`); record them verbatim, never translate or re-classify.

## Acceptance Criteria

- Inventory, SKILL.md table, SKILL.md two-tier invariant, publish.md mapping, and fixtures agree on the new code; the halt-code-inventory check passes.
- A reachable-host content miss reports `MOCKUP_CONTENT_NOT_SERVED` with actionable context — never `MOCKUP_HOST_UNREACHABLE` — satisfying the parent acceptance line ("a serving failure on a reachable host is distinguishable in the halt detail from an unreachable host").
- `MOCKUP_HOST_UNREACHABLE`'s documented meaning is exclusively reachability-tier after the change.
- The halt works with and without the Worker miss-class header; when present, the header value appears verbatim in halt context.

## Constraints And Exclusions

- Halt-code prose and code must never diverge (`SKILL.md:105`) — every enumeration surface updates in the same change.
- The miss-class header is optional input (cross-repo, lens leaf `02p-differentiate-serving-404s`); the halt works without it, and its values are the lens repo's frozen vocabulary.
- Files disjoint from leaf 01: nothing under `integrations/lens/`.

## Done Means

The next identity round-trip failure halts with a name whose documented meaning matches the failure, carrying enough context (URL, status, miss class when present) that the operator's first action is diagnosis, not vocabulary archaeology.

## Grounding Anchors

- `.claude/docs/reference-index.md` - grounding index; `dev-lens-connector` rows consulted (coverage: partial — unrelated skills/workspaces not consulted).
- `.claude/skills/dev-lens-connector/scripts/libraries/connector-halt-codes.ts` - the typed inventory this leaf extends.
- `.claude/skills/dev-lens-connector/SKILL.md` - halt table (`:113`), non-divergence rule (`:105`), two-tier liveness invariant (`:129`); re-read during synthesis.
- `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md` - Step 5 mapping (`:70`), the violation being fixed; re-read during synthesis.
- `.claude/skills/dev-lens-connector/subroutines/connectors/provision.md` - `:98`, the reservation precedent the fix completes.
- `.claude/skills/dev-lens-connector/subroutines/connectors/doctor.md` - reachability-tier semantics preserved (`:68`).
- `.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts` - covered-paths header (`:11-13`), gate/fixture patterns (`:236`), halt-code-inventory check (`:372`); re-read during synthesis.
- `.claude/skills/dev-lens-connector/scripts/probe-mockup-host.ts` - the `dns | tls | timeout | other` taxonomy that stays reachability-only.
- `package.json` - `test:lens-connector` script (`:33`), the verification entry point.

## Doc/Code Tensions

- `publish.md:70` maps an identity-tier failure to a code whose `SKILL.md:113` definition is HTTPS-layer probe failure — the conflation this leaf removes (re-confirmed live during synthesis).
- `provision.md:98` asserts the code "is reserved for the HTTPS probe" while `publish.md:70` violates that reservation — after this leaf, the reservation statement becomes globally true.
- `SKILL.md:129` describes the identity tier in prose without naming any halt code for it — resolved by this leaf's decision to name `MOCKUP_CONTENT_NOT_SERVED` there.

## Addendum Log

- 2026-07-08: Leaf materialized from parent seed `issues/open/lens-serving-contract.md` (split from the lens-repo incident seed) during series import; no grill round ran.
- 2026-07-09: Planning synthesis: merged both consultant positions and two rebuttal rounds (round 2 operator-requested); mismatch-class field withdrawn in favor of the verbatim optional Worker header; SKILL.md row meaning narrowed to the observable; fixture gate made mandatory with three cases; cross-repo consistency verified against the lens repo's synthesized `02p-differentiate-serving-404s` brief (frozen `X-Lens-Mockups-Miss` values, all-classes-404, optionality).
