# Slot B review

Base `373b2c3d55d8711f2580a42ee6290b6ab9003616` (`origin/main`). Reviewed head `974fe049cb67cdab096863127058b504d15c9220`. Verdict `fix`.

## Fixes

- **F1 (C1). The documented import lets a carried bare reset override the link color.** Tailwind setup step 2 imports `link-styles.css` with `layer(components)`, while the copied file already wraps the selector in `@layer components`. The link color lands in `components.components`. Buffalo’s carried `a { color: inherit; }` from `8c3574e2f:website/src/styles/variant.css` lands directly in `components` and wins before specificity is compared. I ran Buffalo’s installed Tailwind compiler and optimizer over the mounted styles and inspected a real unclassed paragraph link from Buffalo’s commercial pest control build in Chromium. The documented mount rendered the link in the paragraph color `rgb(15, 23, 42)`, with an underline. The same input with one layer assignment rendered `--role-link` (`rgb(0, 51, 141)`) and retained the underline. Evidence: `check review-b-buffalo-cascade: 0 implementation/check-review-b-buffalo-cascade-1795501138691-3336667.log`. The green C1 test checks the layer string in each file separately and misses their combined cascade. Fix the mount so both declarations compete in the same layer and update the proof to catch reintroducing a nested layer.
- **F2 (C2). Rounding before comparison lets an under-threshold link pass.** At `.claude/skills/test-verify/scripts/measure-text-contrast.ts:589`, `toFixed(3)` turns some actual ratios below 3 into 3 before the failure predicate runs. The real CLI returned exit 0 with zero findings for a rendered paragraph using `#1b1b1b` text and a plain `#666666` link on white, whose link-to-text ratio was `2.9998037984382777`. The fixture isolates the criterion’s explicit “under 3:1” cutoff from the existing text-to-background check. Evidence: `check review-b-link-threshold: 0 implementation/check-review-b-link-threshold-1795501219568-3461718.log` (diagnostic prints the CLI exit). Compare at full precision and keep the reported ratio consistent with the verdict. Add a near-cutoff case to the existing C2 proof. [W3C G183](https://www.w3.org/WAI/WCAG22/Techniques/general/G183)

## Verification

- Read the implementation’s C1 and C2 logs. The reported invocations match the plan: both use the specified `bun test --isolate` file, with 5 and 1 passes respectively on `b36ee4183f`. The original C1 and C2 runs were red, and the two C2 deliberate breaks were red. The contrast reuse suite passed all 6 cases.
- The configured `cheap` check passed on `b36ee4183f`; `b36ee4183f` and reviewed HEAD share tree `14ac54b1fdb89baba2b7873283aa551a26365cb2`. No planned proof case was skipped or filtered. No changed `AREA.md`.
- C3 reading: I reviewed the Tailwind setup and references, both pattern/helper pages, and the component contracts and prose examples. The running-text underline-removal example and per-component restorations were removed. The retained `prose-a:text-role-link` is the typography plugin path. Navigation and CTA role classes serve their own controls. C3 is a prose judgment and neither planned test gates it.

## Test-Change trailers

- `974fe049cb`: `package.json adds test:sb-link-style and wires it into test:sb-arch-selftests — new test script for a new test file; no existing expectation changed`. Confirmed against plan D5 and the diff. `package.json` falls outside the installed `src/test-files.ts` path matcher. The two tests and the fixture are new paths.

## check.repair — 2026-11-24

Reviewed the two initial reviews against `974fe049cb67cdab096863127058b504d15c9220`. Slot A recorded two nits and no Fix. Both Slot B fixes require changes to the behavior and to the tests that prove it, so this phase makes no branch edits or commits. The two diagnostic logs above were read back and still identify the failing behavior.

### Handed to A

- **F1 (C1)** — Pair the one-layer mount with its regression proof. The current C1 test requires the kit file’s `@layer components` wrapper and the import’s `layer(components)` clause independently. Correct either side of the mount while preserving the import after `variant.css`, then update C1 to reject the double layer using the real Buffalo cascade as the source for the changed expectation.
- **F2 (C2)** — Pair the full-precision threshold check with a near-cutoff CLI case. The current fixture’s failing ratios are far enough below 3 that the existing test passes with either comparison. Use the logged 2.9998037984382777 ratio to prove the updated test fails on this head and passes after the fix.

## check.review — 2026-11-24, head `3761ce3f6`

Base `373b2c3d55d8711f2580a42ee6290b6ab9003616`. Prior reviewed head `974fe049cb67cdab096863127058b504d15c9220`. Rechecked `3761ce3f62282d55b0ffbdd623e5e43ffc109da5`. Verdict `nits`. The range-diff maps all five original commits unchanged and adds five repair commits. The target base stayed the same.

- **F1 resolved.** The documented import after `variant.css` assigns the layer and the copied kit CSS has no wrapper. The updated C1 test went red on the nested rule and passes all five cases at the handed-off head. I also compiled the repaired kit through the documented mount against the pre-fix Buffalo variant and rendered the same real paragraph. Chromium measured the intended link color `rgb(0, 51, 141)` and underline, with block text at `rgb(15, 23, 42)`. Logs: `check c1-link-rule: 1 implementation/check-c1-link-rule-1795501716575-40647.log`, `check c1-link-rule: 0 implementation/check-c1-link-rule-1795501926502-381487.log`, and `check review-b-buffalo-cascade-fixed: 0 implementation/check-review-b-buffalo-cascade-fixed-1795501954698-424633.log`.
- **F2 resolved.** The checker compares and reports the full-precision ratio. The C2 CLI regression missed the 2.9998:1 link on the old code and now reports it at both viewports with a ratio below 3. The existing pass, fail and exclusion cases still run. Logs: `check c2-link-finding: 1 implementation/check-c2-link-finding-1795501652758-4134410.log` and `check c2-link-finding: 0 implementation/check-c2-link-finding-1795501926910-381486.log`. The six reuse cases passed in `check c2-contrast-reuse: 0 implementation/check-c2-contrast-reuse-1795501758379-95433.log`.
- **N1.** The test asserts `producer` but omits it from its local `Finding` type. A focused TypeScript run reports TS2339 at the assertion (`check review-b-link-test-types: 2 implementation/check-review-b-link-test-types-1795501966286-442938.log`). Bun executes the assertion successfully and the configured skills typecheck excludes tests. This would block if a project check compiled this test or the type mismatch prevented the CLI proof from exercising the assertion.

Configured `cheap` passed on `d5417ec624` (`implementation/check-cheap-1795501781990-109052.log`), which shares tree `8cc023bbaf35dc12ac5fd62933b49fb044774ec3` with the reviewed head. The planned invocations are unchanged and neither filters cases. The affected setup and Tailwind docs still describe the effective components-layer mount correctly.

### Repair Test-Change trailers

- `ff42040db9`: near-cutoff CLI case cites C2 and the original threshold diagnostic. The combined path line needs single-path citations, supplied by the later commits below.
- `6e27302603`: the exact test path cites the observed producer `dev-build-astro`. The red log `implementation/check-c2-link-finding-1795501663908-4152627.log` and `resolveProducer` confirm the default on this fixture.
- `1a2359b1d9`: the exact C1 test path cites the real Buffalo cascade and the corrected single-layer mount.
- `3761ce3f62`: the exact fixture path cites the near-cutoff reproduction and its 2.9998:1 ratio. The trailer-only commit changes no input.
