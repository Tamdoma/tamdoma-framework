# Review-A: media-manifest-relocation

Base: `e9b0104bd61490c3cbe5abf4145e93412c3bdc58`. Reviewed head: `5a6fe1b0c9948bf840da3aae19f23c510dc570f6`. Blind review; no peer review read.

## Coverage

All 10 plan checklist files landed, no other files in the diff. Plan D1–D9 each trace to the diff: D1 produces block (3-line schema minimum after the size repair), D2 verbatim pattern in yaml + 4 docs, D3 no-op confirmed (no `shared_business_mode` on media entries), D4 no hook-source change (only `tests/*.test.ts` + `checksums.json` under hooks/), D5 `[workspace]`-with-resolution wording, D6 no migration content, D7 photos/brand lines intact (yaml `media_path` block byte-identical). Design exclusions hold.

Unchanged pages describing adjacent behavior stay true: handoff-schema `deliverable_dir` recursive authority, input-resolution Step 2.6 (`media_path` auto-discovery from the photos dir), whole-skill-default Phase 4D (invokes resolver, names no path). No AREA.md in the diff, so no pointer listing applies.

## Verification evidence

- Review-rerun: declared-output-window 30/30, handoff-resolver 88/88, media-manifest-relocation 1/1, `contracts:verify` ok.
- Implement-seat full suite witnessed in-thread: 1999 pass, 0 fail (after the brief-4 size repair).
- Criterion mapping: C1 → new caller-matrix cases (worker admitted, main null/empty denied with `caller=main`, sibling denied, old path unmatched) + live-registry no-old-producer assertions; C2 → live placeholder assertions + `acme` draft resolving with `canonical_path` source; C3 → `.claude/` scan (concatenated literal), plus my own repo-wide grep returning no matches outside `issues/` history.
- Checksums for the 3 touched/new test files recomputed and MATCH.

## Findings

No Fix. Two Nits, both deferred:

- **N1 — Redundant second loop in the old-path registry test.** After scanning every skill contract, the test re-checks `getSkillContract('dev-build-astro')` and only records a hit the first loop missed, which cannot happen. Reproduction: read the appended test in `declared-output-window.test.ts`. Deferred because it is unreachable dead code with no behavioral effect. Promote to Fix if a future registry shape makes the loops disagree.
- **N2 — Regen dropped `fallback_option: null` from the media_manifest_path yaml entry.** The generator preserves that manual field only when truthy, so the regenerated entry omits the explicit null. Reproduction: diff of `skill-dependencies.yaml` media block. Deferred because explicit null and absent are semantically identical to every reader (`?.`/truthiness access) and contracts + resolver tests are green. Promote to Fix if any reader is found distinguishing missing from explicit null.

## Verdict

`nits` — ready to merge; findings are cosmetic with no realistic source of wrong behavior today.
