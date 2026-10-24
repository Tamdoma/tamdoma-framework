# Config evolution, merged (A, B), 2026-10-19

Sources: [A](config-evolution-A.md), [B](config-evolution-B.md).

## Q1 legacy configs
- Accept the four retired drip keys as deprecated optional properties; never rewrite, default or delete config bytes (A,B). Cost: one legacy policy file read for old networks (A,B).
- Exactly one ban source: inline array or legacy path; both or neither refuse; `[]` valid (A,B). A enforces "exactly one" in the schema (`oneOf`); B at the config boundary. Same rule.
- One resolver for the ban list, used by `proposal-context.ts` and `run-drip-cadence.ts` (A,B); engine still rejects a banned target at apply (B).
- Legacy path base: A resolves against the repo root (all recorded values are `.spec/...` repo-relative; old engine `resolveFromCwd` at d0e4ab171~1:322 worked only from root). B: "preserve the historical path resolution semantics, without a new path base". Differ in wording; root-relative equals historical behaviour under the only launch that ever worked.
- Rejected: missing = [] (A,B), migration/rebind (A,B), refuse until hand edit (B), prioritised dual sources (B), hash excluding `drip_cadence` (A).
- Evidence: dda95eaaa schema diff; d0e4ab171 engine switch; B's Ajv probe: historical fixture passes old schema, fails current with exactly five violations (B).
- Pitfalls: schema fixed but cadence still refuses → shared resolver in both (A,B); hash drift → config never mutated, prove bytes/hash/seeds/binding (A,B); missing legacy file silently drops bans → refuse naming path (B); cwd dependence → root-relative (A).
- B U1: hand-edited mixed configs are refused; they already break the binding.

## Q2 next break
- Frozen historical configs (pre-dda95eaaa and inline 0.6.0) in the blocking suite, through the real readers, hash and identity boundary (A,B). Adding an unsatisfied required field must turn it red (B).
- Keep 0.6.0 now; a future incompatible change declares a new version with explicit old-version reading, built only when it exists (B). A: a stamp proves nothing here because both shapes live under 0.6.0.
- Rejected: docs only (A,B), bump-only check (A,B), schema-diff linter (A,B), factory updater's version check (B: wrong scope).

## Q3 per-site target
- Optional `sites[].client_target_url`; effective = site value ?? `client.primary_site`; resolved once in planning; never materialised into config (A,B). Not in overrides (A,B).
- Adding or changing a target on a bound network is still a hash mismatch; this does not retarget in-flight networks (B).

## Q4 consumers
- Routing only: link-plan `client_url`, client links and URL-derived anchor handling follow the site target; naked anchor stays hostname (B). JSON-LD client identity, author url/sameAs, provider discovery and dossier stay on `primary_site` (A,B).
- Same origin as `primary_site`, validated at the shared config boundary before writes (A,B).
- Gap: `checkLinkPayload` (`audit-core.ts:1050`) filters rendered anchors by host only; add full-href compare to the planned URL with a same-origin wrong-path negative (A,B).
- Rejected: cross-origin (A,B), identity follows target (B), allocation-only change (B).

## Q5 split and proof
- One issue, two parallel leaves, no blocked-by: compat (Q1,Q2) and site target (Q3,Q4) (A,B).
- Proof: existing suites and deterministic stage fixtures (`one-client-link-e2e.test.ts`), legacy fixture red before / green after, a ten-site five-target plan through the real link gate; no outside calls, no paid launches (A,B).
- Adoption into the held CVVA consumer network is off route (A; B U5 asks the same).

## Differences
- Legacy path base wording (A root-relative, B "historical semantics").
- Where "exactly one source" is enforced (A schema `oneOf`, B boundary). Both refuse before cadence work.
