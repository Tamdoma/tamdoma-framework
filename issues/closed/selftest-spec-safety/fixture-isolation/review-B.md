# Review B: fixture-isolation

Base: `d6e72a03015913ca91dd87ffcc5e7f7af1b064ac`
Reviewed head: `26f7cf5809af5b491109688857671acfb3cc67d4`

## Verification evidence

- Diff inspected: 2 files, +75/-10. `runParkDispatchCell` writes via `resolveRepoPathField(candidatePath)` → `<tempRoot>/.spec/...`; `cleanupParkedHandoffArtifacts` scopes to `rootSpecDir()`; site 2 mkdir/rmSync moved under `tempRoot` inside `withExistingProjectDir` with `rmSync` in `finally`; assertions unchanged.
- `freshness-predicates.resolveRepoRelativePath` mirrors `deliverable-verification.ts:28`: `.spec` first segment → `resolveRepoPathField` (spec-root seam), else `path.join(repoRoot(), normalized)`. Production-neutral (`TEST_SPEC_ROOT_ENV` unset → `resolveInRepo('.spec')`); all internal callers pass `.spec` resume/handoff/archive paths that belong under the spec root.
- Reported runs confirmed plausible: worker pasted red (279 pass / 2 fail with :3180 reverted — negative test fails, cell fails ENOENT) and green (281/0); B ran full `hooks:selftest` 1430 pass / 0 fail, `hooks:parity` 13 pass, `contracts:verify` ok.
- `git status` post-run: only the two modified files; no `.spec/` or `website/` residue.
- Hermeticity: `path.join(repoRoot(), '.spec'` sanction already covers decoy construction; `path.join(repoRoot(), 'website', ...)` matches no pattern. Worker ran the hermeticity file: 6 pass.
- No AREA.md in the diff; no docs reference `resolveRepoRelativePath` — doc/index check vacuous.

## Findings

- F1 (Fix): the negative test's decoy writes are unconditional `fs.writeFileSync` calls outside the `try`. If a real consumer file already occupies `park-blueprint-omitted-none-armed_gate.json` (the pre-existing-handoff-sharing-a-fixture-name scenario the fork names), the test overwrites it and `finally` deletes it — the same live-state destruction class this leaf exists to remove. Repair: add `{ flag: 'wx' }` to the three decoy `writeFileSync` calls and move the planting inside the `try` so `finally` still cleans created dirs when `EEXIST` throws. Criterion: brief done-criterion 2's purpose (pre-existing files byte-identical) and the chart destination (leave consumer state unchanged).
- F2 (Nit): `handoffWebsiteDir` is `.spec/workspaces/website` while `liveWebsiteDir` is `repoRoot()/website` — two different "website" directories in one test; the name invites misreading. Cosmetic.

## Verdict

fix — F1 is a concrete defect (unconditional overwrite+delete of a live path the test does not own); F2 is a nit.
