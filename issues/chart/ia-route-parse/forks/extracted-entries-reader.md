# Extracted-entries reader

## Question

Q1. Does `check-extracted-entries.js` move to the IA contract reader in the same leaf as `check-candidate-bindings.js` and the composition spine?

Research: better-than-training · `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js:227-234,896,1051-1052`, `.claude/skills/dev-build-astro/subroutines/finalize/coverage.md:24-26,105`, `.claude/skills/dev-build-astro/scripts/verify-check-extracted-entries-fixtures.ts:131`, origin/main e7a086156c, read 2026-12-18 · The checker always runs with a landing census and the documented offer-lane command passes no `--ia`, so the reported trigger reaches this copy only through the fixture runner or a hand-passed `--ia`; 17 fixture cases depend on its IA routes · Turned the question from "convert or not" into three options, one of them deleting `--ia`, which the probe rules out.

- 1a. Switch it to `parseIaRows` with the other two readers and convert the seven distinct fixture IA contents (48 `ia.md` files) to `## Page Hierarchy` rows holding the same routes. Reason: one meaning of an IA route in every checker, and the third regex copy is deleted (signpost 3a). Cost: 48 fixture files rewritten in the leaf.
- 1b. Leave its scan as is and fix only the composition checker and the spine. Reason: no documented run reaches it with an IA file. Cost: two meanings of an IA route stay, a hand-passed default-policy IA still drops slash-free routes there, and the copy signpost 3a asked to delete stays.
- 1c. Delete `--ia` from the checker and the optional `ia_path` input from coverage.md. Reason: the offer lane's census is its route source. Cost: the charting probe fails 17 fixture cases; landing links to site routes lose their only route source.

### Carries

- Signposts (A's picks, Full autopilot): 3a remove the cause with what the repo already has, prefer deleting a copy or reusing a helper; 4a current producer contracts decide; 5a small free local runs of the real code, no paid or live call. Copy: forks/signposts.md.
- Shared map: issues/chart/shared-promotion-path/slots/merged/map.md, points M10-M16 and the `map-rebuttal` section (B on M12 raised this fork; B on M13 narrowed the input states).
- IA contract: `.claude/skills/arch-create-ia/kit/contracts.md:216-224` (`## Page Hierarchy` is the only form; routes follow the URL policy, slash-free by default).

## Findings

- Trace: `iaRoutes` in `check-extracted-entries.js:227-234` is a byte copy of `check-candidate-bindings.js:283-289`. It runs at `:1051-1052` for every manifest unit when `--ia` is set. `:896` refuses a run without `--landing-census`, and `coverage.md:105`, the only documented command, passes no `--ia`; `coverage.md:24-26` keeps `ia_path` as an optional input.
- All 48 fixture `ia.md` files lack `## Page Hierarchy`; seven distinct contents, each a `| Route | Page |` table or bare route cells. `parseIaRows` throws `IA_TREE_INVALID` on all seven.
- The spine fixture `.claude/hooks/tests/fixtures/composition-spine/family/ia/architecture.md` parses with `parseIaRows` to `/`, `/services/plumbing/`, `/services/drain-cleaning/`, `/contact/`.

- Notes and rebuttal: slots/merged/extracted-entries-reader-notes-1.md (skipped batch, seat B, points N1-N12; rebuttal: no disagreement).
- Parser ownership: `.claude/hooks/tests/page-identity.test.ts:371-378` keeps the tree-row parser inside arch-create-ia (B, N8, checked by A).
- Secondary links: `normalizeRouteValue` is exported from `.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js:1170` (B, N9, checked by A).
- Dissent: none.

## Charting proofs

- 2026-12-18, A, free, local. Command: `bun issues/chart/ia-route-parse/direct/no-ia-runner-probe.ts`, a copy of `verify-check-extracted-entries-fixtures.ts` with `SCRIPT_DIR` set to the real scripts folder and the `--ia` push deleted. Baseline `bun .claude/skills/dev-build-astro/scripts/verify-check-extracted-entries-fixtures.ts` exit 0 (`check-extracted-entries fixtures verified`). Probe exit 1, `17 case(s) failed`, e.g. `landing-page nav unresolved-ref links[0].href=/whetstones/kasumi/`. Identity: local bun, origin/main e7a086156c. Cleanup: probe file kept under direct/ as the capture. Limits: proves fixtures depend on IA routes; says nothing about consumer runs.
- 2026-12-18, A, free, local. Command: `bun issues/chart/ia-route-parse/direct/parse-probe.ts <spine architecture.md> <one ia.md per distinct content>`. Result as under Findings. Limits: parser behaviour on these files only.

## Taken

A's pick under Full autopilot, 2026-12-18, not operator words: 1a.

Decided by signpost 3a (delete the copy, reuse the helper) and the probe evidence: a third reader keeps the defect class for any run that passes `--ia`, and 1c breaks 17 cases. Rejected: 1b, it keeps two meanings of an IA route and a Notes-only link passing; 1c, for the probe result and the declared `ia_path` input.

Binding mechanisms carried into the leaf:

- One routes-only reader owned by `.claude/skills/arch-create-ia/scripts`, built on `parseIaRows`. `check-candidate-bindings.js`, `check-extracted-entries.js` and the composition spine take IA routes only from it and never parse tree rows or name `parseIaRows`. All three regex copies are deleted.
- Routes are normalised before the union, once per IA. In extraction they join the shared route set before the unit loop; each unit's own frontmatter route stays per unit.
- Secondary links compare normalised targets against normalised routes, reusing the exported `normalizeRouteValue`.
- Omitted IA, `-` and a missing file give no IA routes, as today. A supplied IA without `## Page Hierarchy`, or with a recognised short row, surfaces `IaTreeError`. A non-row line inside the hierarchy is skipped.
- The 48 fixture `ia.md` files become `## Page Hierarchy` rows holding the same routes, and the fixture runner keeps its expectations. Direct test callers that pass their own route lists stay as they are.

Traps avoided: one regex per spelling (3a); a parser branch for an off-contract file (4a).
