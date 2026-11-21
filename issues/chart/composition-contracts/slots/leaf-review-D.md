# Leaf review D: composition-contracts

Slot D, 2026-11-21, framework main 0977bcd96b. Reviewed: the five leaf drafts under `slots/leaf-drafts/` against `forks/contracts.md` section Taken and against main. Every line was inspected on main today. Paths are relative to `.claude/` unless they start with `issues/`.

Commands I ran today on main, for the readiness gaps named below:

| Command | Result |
|---|---|
| `bun test --isolate ./.claude/hooks/tests/receiving-contract-draft.test.ts` | 259 pass, 0 fail |
| `bun test --isolate ./.claude/hooks/tests/writer-proof.test.ts ./.claude/hooks/tests/internal-gate-function.test.ts` | 37 pass, 0 fail |
| `bun test --isolate ./.claude/hooks/tests/client-voice-spine.test.ts` | 191 pass, 0 fail |
| `bun run test:check-extracted-entries` | fixtures verified, PASS |
| `bun .claude/skills/dev-build-astro/scripts/verify-nav-closure.js --self-test` | fixtures verified, PASS |

## office-phone-set

### P1. Wrong path for the handoff drafter

`design.md` Leaf architecture names `.claude/workflow/scripts/handoff-resolver.ts`. That file does not exist. The drafter is `hooks/infrastructure/handoff-resolver.ts`, `export function draft`.

Fix: correct the path.

### P2. Criterion 3 names no mechanism, and one already exists

"The CLI finds the record under the checkout root" leaves the root undefined (cwd, or the script's location). `skills/_shared/libraries/repo-paths/index.ts` `resolveDeclaredArtifact` already does this: `/.spec/...` resolves through the spec root, with the test override `TAMDOMA_TEST_SPEC_ROOT`. `check-candidate-bindings.js` has no root helper today.

Fix: name `resolveDeclaredArtifact` under Literal interfaces. Criterion 3's case sets the override.

### P3. The four blueprint edits may be dead weight

The drafter binds a declared `business_data_path` from the registry with no blueprint row:
- `hooks/infrastructure/handoff-resolver.ts` `resolveDependencyEntry` then `resolveCanonicalCandidate`, source `shared_business`, for an input whose registry entry has `shared_business_mode: exact` (`workflow/skill-dependencies.yaml` `business_data_path`).
- `hooks/tests/handoff-resolver.test.ts` expects exactly that: "Should carry canonical business_data_path" with source `shared_business`.
- No website or landing blueprint binds `business_data_path` in a phase row today, though several of their skills declare it. Only `workspaces/pitch/blueprints/client-pitch-presentation.md` binds it in a row.

Limit: I did not trace whether a subroutine-level declaration enters the drafter's manifest.

Fix: make the blueprint bullet conditional. The plan runs criterion 4's draft with only the subroutine declaration. It adds the four rows only if that draft lacks the input.

### P4. Readiness gaps

- Criterion 4's proof command has no readiness entry. Result is in the table above.
- The fourth proof's `command` is a paraphrase ("bun -e readGbpProfiles(<Buffalo ...>)"), not the command that ran. Record the literal command.

## recorded-photo-identity

### P5. Criterion 3 is true only for a `.webp` destination

`skills/dev-build-astro/scripts/site-media-publisher.ts` `resolveDestinations` throws `SITE_MEDIA_NAME_COLLISION` only when `dest.endsWith('.webp')`. For any other extension the second file is renamed with a `-<hash8>` suffix and both publish. Pool derivatives are always WebP (`skills/_shared/scripts/photo-intake-optimizer.ts`, `pipe.webp`), so the claim holds for pool copies.

The case also needs both items planned. A fill that names only the managed path does not put the bundle copy in the plan.

Fix: criterion 3 says "one `.webp` destination" and names the setup: one slot names the bundle copy, another names the re-encoded managed path.

No other defect. `collect` and the `entries` contract line both exist.

## template-family-key

### P6. Criterion 4 misses two replays of the live resolver

- `hooks/tests/client-voice-spine.test.ts` runs `family-membership.ts check` as a Gate 0 replay over a recorded landing finalize and expects exit 0.
- `hooks/tests/landing-composition.test.ts` expects `out.families` to equal `{}` in census mode.

Fix: add both files to criterion 4's command and to readiness. Both pass on main today (table above; `landing-composition` is in the other leaves' readiness run).

No other defect. The three diagnostics named in the brief exist.

## binding-form-rule

### P7. Criterion 5 names one replay that proves nothing and misses three that do

- `hooks/tests/internal-gate-function.test.ts` references neither `candidate-binding`, `check-candidate-bindings` nor `check-extracted-entries`. It cannot flip on this leaf.
- `hooks/tests/client-voice-spine.test.ts` runs the live `check-candidate-bindings.js` over a recorded landing composition (Gate 12 replay).
- `hooks/tests/binding-checks.test.ts` and `hooks/tests/landing-composition.test.ts` also run the checker.

Fix: criterion 5's command is `composition-spine`, `writer-proof`, `client-voice-spine`, `binding-checks`, `landing-composition`.

### P8. Readiness gaps

- `writer-proof.test.ts` has no readiness entry. Result is in the table above.
- The `test:check-extracted-entries` entry is dated 2026-11-21 but its result says "observed 2026-11-20, extraction-lane". Today's result is in the table above.

Criterion 3 checked against main and it is right. On main the form branch never reads paired labels. After the change the link branch reaches its label loop and emits `blank-shown` for the unbound label.

## built-fragment-targets

### P9. The stated consumer is wrong, and the real one is unprotected

`design.md` says `verify-nav-closure.js` "reads `status`; additive field ignored". It does not import `resolveHref`. It imports `pageAnchors`, `hrefTarget`, `walkChain`, `builtPageSet`, `builtFileSet`, `readRedirectRules` and `basePathname` from `skills/dev-build-astro/scripts/lib/link-resolution.js`.

So the additive `ok` field cannot touch it. The line that can is "Ids come from the existing parse (`pageAnchors`)". Changing what `pageAnchors` returns breaks nav-closure.

Fix: `pageAnchors` keeps returning href strings. Ids come from a sibling export. Correct the consumers line. Criterion 3 keeps its command and says "with the lib change". Readiness gains the nav-closure self-test (table above).

### P10. "With the gate's grouped line" has no single answer

- Main groups a finding only when `outcome.resolved !== undefined`, keyed by href plus `resolved` (`verify-href-gate.js` `verifyProject`).
- The self-test compares the `grouped` list exactly (`expectCase`).
- Buffalo's `fragment-targets` case lists two `missing` lines and no grouped line (practitioner tier).

The brief does not say what `resolved` is for a missing fragment, so criterion 1 cannot be written as an exact expectation.

Fix: criterion 1 states the expected grouped lines. My pick: `resolved` is the target page pathname plus `#id`. A cross-route dead id then groups across pages, and a same-page one groups per page.

### P11. Two What-lines have no done case

- "A text directive is not an id" appears in What and in no criterion.
- Nothing says whether the id comparison is percent-decoded. `#caf%C3%A9` against `id="café"` then has two possible verdicts. The gate already has an `encoding` self-test for paths.

Fix: add both to criterion 2. A text-directive fragment passes. A percent-encoded fragment matches the decoded id.

No defect in the recording claim. `skills/dev-build-astro/SKILL.md` route map has `build-verify: [phases/build-verify, phases/post-build-gate]`, so the row does change that stage's delivered prompt.

## All leaves

`ISSUE.md` files, `state.yaml.draft` sources and the empty blocked-by lists are right. No criterion contradicts another leaf, a pick or a signpost.

## What matters most

P3 can remove four file edits from the phone leaf. P7 and P6 fix proof commands that would otherwise miss the replays most likely to flip. P10 needs a decision before the fragment leaf's first criterion can be tested.
