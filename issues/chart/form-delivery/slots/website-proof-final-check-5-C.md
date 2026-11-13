# Focused final-shape check 5, fork website-proof, slot C

Disagreements only. "none" means the correction is accepted as written.

## [S5-1] Verdict is the form outcome, not any violation

none. Both blocked cases are execution-proven in this check with the real `@botpoison/browser@1.2.0`, a form carrying `data-botpoison-public-key`, and intercepted hosts. `connect-src` blocking `api.botpoison.com`: `{"violations":["connect-src"],"posts":[]}`, the SDK is fail-closed, so the no-POST finding carries the cause. `script-src` blocking unpkg: `{"violations":["script-src-elem"],"posts":["n=x"]}`, one native POST whose body has no `_botpoison` field at all, so the missing-token finding catches it. No framework form producer pre-renders a `_botpoison` input (grep of `.claude/skills/_shared/subroutines/forms/` and `_shared/libraries/formspark/` for `_botpoison` finds no field markup; the SDK creates it), so field presence in the POST body means the SDK ran. Scratch deleted.

## [S5-2] Producer fix restored, new `development-build-verify` phase

- F1: One wording trap that breaks the first build if read literally. `phases/build-verify` also runs inside route `page-assembly-finalize`, before the `development-forms-declaration` phase writes `forms.yaml`. The referenced setup text is conditional ("with whichever contribution inputs exist... a flag naming a file that does not exist fails", `subroutines/phases/setup.md`, "Pre-build CSP policy"), but the shape's summary here and criterion 6 in the leaf say `--forms` bound to the declared `forms.yaml` without the existence condition. State it: pass `--forms` when the declared file exists. The rest holds: `libraries/csp-security-guide.md` does require the compile before `astro build` on every static build, and the new phase's route (`build-verify`) carries the inputs its gates bind through the same handoff shape `page-assembly-finalize` already passes (`phases/build-verify` required inputs are the project, composition, component, analytics and schema paths).

## [S5-3] Post-go-live attachment in `remediation-coverage`

none. The subroutine exists as described: INTEGRITY CHECK runs `npm run build` in the project directory (`test-verify/subroutines/verify/remediation-coverage.md`), it already accepts an optional `dist_root` input ("Freshly rebuilt Astro dist directory"), and its only blueprint caller is `website/technical-seo-fix` `verify-applied-fixes` (grep of blueprints and `test-verify/SKILL.md`).

## [S5-4] Placement per function, mutating calls only

none. Verified in `deploy-core.ts`: `runGoLive` after the unconfirmed return reaches `assertUploadKitWorkingBytes` and `assertMediaKitWorkingBytes`, then `turnReviewModeOff`, with `probeUpload` after that, so the stated point precedes every mutation; `runBringUp` and `runReviewDeploy` points are as verified in check 4. `GoLiveDependencies`, `ReviewDeployDependencies` and `BringUpDependencies` types exist for the seam in S5-5.

## [S5-5] Injection seam

none

## [S5-6] Two halt codes

none

## [S5-7] Launch and bound

none

## [S5-8] Owned consumers

none. Verified: `dev-build-emdash/scripts/launch-core.ts` passes caller dependencies through to the real `runBringUp`, whose EmDash branch returns before the call site, and `end-offer.ts` imports `runPrep` and `runBringUp` for join paths, which return through `runJoin*`. `dev-cf-workers-setup/scripts/setup-core.ts` resolves a smoke `bring_up_handoff_path` without forcing dry run, so naming it for verification is right.

## [S5-9] Block changes

none

Most important: F1 is the only correction. Without the existence condition, the compile step shared by both build routes fails the first build of every new site.
