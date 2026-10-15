# Project block map

## Question
Q1: How does a project add section block types beyond the 13 kit roles?
- A validated project-owned rows file merged over the kit map, rejecting collisions before writes (A,B).
- Rows derived from each section's data shape and component (C).

Q2: When two components share one role, does conversion support both through explicit renderer identity, or refuse up front?

### Carries
- [fit-scope](fit-scope.md): incompatibilities are refused up front.
- Never offer an untyped passthrough that claims editability without a valid EmDash schema (B).

## Findings
- `build-seed.ts:263-265` loads only the kit `block-map.json`, and `block-mapping.ts:145-149` throws ROLE_UNMAPPED for other roles (C).
- `block-mapping.ts:161` and `build-seed.ts:549-553` keep the first component per slug, so components sharing a role collapse even with no duplicate keys in a rows file (B rebuttal R4). B recommends support through explicit block and renderer identity, proven by a two-components/one-role fixture.
- The runtime adapter `kit/emdash/adapters.ts:206-223` is already generic over fields and repeaters (C).
