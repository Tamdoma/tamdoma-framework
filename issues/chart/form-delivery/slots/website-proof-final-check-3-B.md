# Shape 3 check, slot B

## S3-1

none

## S3-2

none

## S3-3

none

## S3-4

none

## S3-5

**F4: The default full build still bypasses the new producer step.** `dev-build-astro/SKILL.md`, `routes`, resolves `default` solely to `phases/whole-skill-default`. That document's **Phase 2: Setup** loads setup early, while **Phase 15: Build** runs `npm run build` directly. It does not call `phases/build-verify`. Updating the latter therefore does not compile immediately before the default build or declare its newly assembled forms. The new default gate can detect the failure, but the proposed producer repair does not reach that route. Include the default producer path explicitly.

## S3-6

**F3: A recorded `csp` block does not establish compiler ownership.** `kit/pattern-build-origin.cjs`, `astro:build:done`, always writes a `csp` object, including for hand-written headers without `csp-policy.json`. I invoked its real config/build hooks on a temporary project with only hand-written `dist/_headers`, no policy file. Result: `{"header":"default-src 'self'","contributions_sha256":null}`. The temporary project was deleted. The proposed predicate therefore compiles over hand-written headers on such an existing site. Even a legacy site initially lacking the block acquires it on its first canonical targeted rebuild and is misclassified on the next edit. Decide ownership using actual compiler evidence rather than object presence.

## S3-7

**F5: A scope check inside the script cannot prevent new blocks outside website projects.** `verification-gates.ts`, `executeVerificationGates`, resolves every argument before `spawnSync`; `resolveGateDistRootUncached` refuses an absent or older build record. A landing-page `apply-change` that previously needed no build now fails this binding before `verify-form-delivery` can report out of scope. Requiring the new `project_path` can likewise fail before launch. Place the scope decision before those new requirements, or explicitly settle the broader block. The current script-only scope decision does not implement the claimed boundary.

## S3-8

none

## S3-9

none

## S3-10

See **F5** under S3-7: the proposed gate adds pre-launch requirements outside website projects, so its new blocks are not limited as stated.
