# Position

The codebase has already ruled on the core question. `provision.md:98` explicitly reserves `MOCKUP_HOST_UNREACHABLE` for the HTTPS probe and forbids mapping a different failure onto it — publish Step 5's `cause: other` mapping (`publish.md:70`) is the last surviving violation of a reservation the skill itself declared. So this leaf is not introducing a design philosophy; it is finishing an existing one. That settles the top fork (new top-level code, not a new cause): a cause-level split would keep the word "UNREACHABLE" in every report about a host that answered, and the skill's own precedent treats *code identity* as the reservation boundary. The mechanics are friendly: the inventory is a const array with a derived union type (`connector-halt-codes.ts:1-13`), and `verify-connector-fixtures.ts:372` mechanically fails if SKILL.md omits any code — the only unguarded surface is subroutine prose, which the checklist's grep covers.

# Recommended Direction

`MOCKUP_CONTENT_NOT_SERVED`, one code for both identity-tier shapes (404 on the fetched path *and* served-bytes mismatch), with the distinction carried in halt context: `{ url, status, expected_marker, miss_class? }`. One code because the operator's first action is identical — open the serving contract, read the miss class — and because two codes would force Step 5 to classify a failure it cannot always distinguish (a wrong-content 200 and a 404 both mean "the host is not fronting my upload"). The miss-class header must be optional context: it is the lens series leaf 02p's contract and will be absent against older Worker deployments; a halt that requires it would couple the connector's correctness to the other repo's deploy order. Name choice: `MOCKUP_CONTENT_NOT_SERVED` over `MOCKUP_IDENTITY_MISMATCH` — halt codes in this inventory name observables (`UPLOAD_COMMAND_UNAVAILABLE`, `MISSING_APPLIED_ANNOTATIONS`), not contract tiers, and an operator greps for what they saw.

# Risks

- Prose sweep completeness: SKILL.md's table is fixture-guarded, but the two-tier liveness contract is described in at least doctor.md and publish.md; any enumeration of "publish can halt with…" that misses the new code silently re-creates divergence. The grep must cover `subroutines/**` and `SKILL.md`, not just the table.
- Fixture reach: `verify-connector-fixtures.ts` covers halt-path contracts for gates it models; if the publish identity gate is not currently modeled, adding a fixture means adding a small gate function in the runner's style — do it in kind, don't bolt on a new harness.
- Downstream consumers: if any workspace tooling or issue automation pattern-matches the halt-code set, an addition could surprise it. Grounded expectation is that the const array is the single source and additions are non-breaking; verify with a repo-wide grep for `MOCKUP_HOST_UNREACHABLE`/`CONNECTOR_HALT_CODES` consumers before merge.
- Cross-repo naming echo: leaf 01's guide will describe the same failure; the guide should reference this code by name once it exists — coordinate wording at check time (both leaves are in the same phase, so this is a merge-order note, not a blocker).

# Simpler Alternative

Keep the code, add a distinct cause (`content`) to the probe taxonomy and Step 5's mapping. Smallest diff (no inventory change, no SKILL.md row), but it contradicts `provision.md:98`'s reservation rationale, leaves "UNREACHABLE" in reports about reachable hosts, and pollutes `probe-mockup-host.ts`'s HTTPS-layer taxonomy with a non-probe classification. Reject: the diff saved is a table row and an array entry; the mislabel it preserves is the whole point of the leaf.

# Checklist

- [ ] Add `MOCKUP_CONTENT_NOT_SERVED` to `CONNECTOR_HALT_CODES` (mockup-host group position).
- [ ] SKILL.md row: meaning + operator action referencing the serving contract and optional miss-class context.
- [ ] publish.md Step 5: new mapping, context contract `{ url, status, expected_marker, miss_class? }`, `cause: other` language removed.
- [ ] Grep sweep `subroutines/**` + `SKILL.md` for identity-tier failure prose and halt enumerations; align all.
- [ ] Fixture: inventory check green; publish identity-gate fixture added in the runner's existing style if that gate is modeled (extend in kind if not).
- [ ] Repo-wide consumer grep for halt-code set assumptions.
- [ ] Post-change assertion: `provision.md:98`'s reservation statement is globally true.

## Rebuttal Addendum

Pending peer independent position in `codex.md`.

## Addendum Log

- 2026-07-08: Initial independent planning position written from the materialized brief and live-surface grounding pass.
