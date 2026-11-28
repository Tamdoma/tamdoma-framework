# Slot B review

Phase `check.review`, 2026-11-25. Base `90087820c209e1be4c71da0570e43479d7dc120a`. Reviewed head `c1243e6df78cef47c6fcf652a8e9c6555f8e95e5`.

Verdict: `fix`.

## Fix

**C2 proof misses desktop nav groups.** The site-design unit permits `{{{nav_links}}}`; the frozen renderer emits a `details.site-nav-group` for a selected parent and its children. A visitor can open one from its summary at desktop widths, where package CSS styles the links in its panel. The three committed chain packages use only `{{{nav}}}`, and the state-contrast test's deliberate break is confined to `details.site-menu`. The separate `package-nav-groups.test.ts` exercises the renderer and native disclosure behavior. It never runs the save checker. Removing both `.site-nav-group` selectors from the contrast state enumeration left all eight planned CLI tests green ([mutation log](implementation/check-review-b-skip-nav-groups-1795570360403-679132.log), `check review-b-skip-nav-groups: 0`). The suite would accept a save checker that silently skips unreadable links inside closed-at-rest desktop nav groups. C2 expressly requires opening each nav group. Extend the existing unstubbed CLI proof with a low-contrast link exposed only by opening a renderer-emitted nav group. Show the case failing when nav-group measurement is deliberately removed and passing on the intact implementation.

## Verification

| Criterion | Planned command and current-head evidence |
|---|---|
| C1 | `bun test --timeout=180000 ./.claude/skills/dev-render-satellite/test/link-states-stylesheet.test.ts` passed both schemes. [Log](implementation/check-c1-stylesheet-1795569715035-433514.log). `bun run test:renderer-expectations` reproduced all frozen versions and matched current source to 1.19.0. [Log](implementation/check-c1-renderer-expectations-1795569741403-434501.log). |
| C2–C6 | `bun test --timeout=600000 ./.claude/skills/_shared/scripts/check-site-design-state-contrast.test.ts` passed all eight, including the unchanged committed packages. The desktop nav-group gap is above. [Log](implementation/check-c2-c6-state-contrast-1795569777180-444582.log). |
| C7 | `bun run test:satellite-fixture-network` passed after the [live capture of all three states](implementation/check-u6-chain-capture-1795569256096-3519384.log). [Replay log](implementation/check-c7-chain-replay-1795569794200-452458.log). |
| C8 | `bun test --timeout=120000 ./.claude/skills/_shared/libraries/page-measure-text-style.test.ts` passed reader agreement. [Log](implementation/check-c8-reader-agreement-1795569743300-443736.log). |
| Configured checks | `akrogon verify` receipt `176d4d5d-d72a-47c7-a258-0c12bf7357b8` records setup and `cheap` green at this head. [Log](implementation/check-cheap-1795569819586-455737.log). |

The runner diff adds the three planned tests to the existing entry points. The final runs include the corrected C4 staging and every planned case. `git diff --check` passed. No paid sessions.

## Test-Change trailers in `origin/main..HEAD`

- `7627d43c4b`: `.claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.19.0.json recorded by freeze-renderer.ts for the new frozen version`. Accepted as a new generated expectation. The full sweep reproduces 1.19.0.
- `7c15b7f351`: `.claude/skills/_shared/scripts/check-site-design-state-contrast.test.ts stageBandHover selector corrected per real output check-u3-state-contrast-1795567757659-2962954.log; the C4 expectations are unchanged, and the 1.18.1 case still refuses`. Accepted. The cited run records the current-renderer case exiting 1. The old `header a` selector loses to the rest color; `header a.text-role-link` wins at rest and still loses to the old renderer's hover selector. Both C4 cases run with their original assertions and pass on the reviewed head. [Cited run](implementation/check-u3-state-contrast-1795567757659-2962954.log), [reported navy-band case](https://github.com/Tamdoma/tamdoma-framework/issues/867).
- `c1243e6df7`: `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/audit-evidence/manifest.json recaptured by bun run chain-evidence:capture under renderer 1.19.0 — CHAIN_EVIDENCE_STALE in test:satellite-fixture-network`. Accepted. The replay refused the 1.18.1 manifest under renderer 1.19.0. The recorded capture refreshed all three states and the replay passed. [Stale evidence refusal](implementation/check-c7-chain-replay-1795568368524-3465020.log).

## Docs

The renderer skill names 1.19.0 and describes the hover and focus changes. The design and repair contexts read the new rule through `SITE_PACKAGE_RULES`. The fixture spine README and reference index still point to the capture command and replay evidence. The diff touches no `AREA.md` and changes no index pointers.

## 2026-11-25 check.repair

Starting head `c1243e6df78cef47c6fcf652a8e9c6555f8e95e5`.

### Repaired in slot B

C2 desktop nav-group proof, commit `8ca30a71fd`. The existing unstubbed `check-site-design.ts` suite now prepares site-1 with `{{{nav_links}}}` and a hover color that matches the open group's panel. The added case requires a 1440 px light-scheme refusal on a link inside the renderer-emitted group, with contrast `1.00 below 4.50`.

- `check repair-b-desktop-nav-green: 0`. The planned C2–C6 command ran all nine cases in 38 s, and all passed. [Green run](implementation/check-repair-b-desktop-nav-green-1795570665357-932548.log).
- `check repair-b-desktop-nav-break: 1`. Temporarily removing `details.site-nav-group` from both state selectors left the CLI output empty and failed the new case. The other eight passed in the same 38 s run. The temporary edit was restored before committing. [Deliberate break](implementation/check-repair-b-desktop-nav-break-1795570703416-941319.log).

The other criterion proofs retain their earlier green evidence. The only committed change is the added case in the C2–C6 suite.

## Handed to A

- Review A F1: The hover probe aims at the bounding-box center of a wrapped link and skips visible text on real site-2 content. Repair the hover aim and add a red-first CLI reproduction of unreadable hover text on a wrapped link. The existing proof suite has no case that accepts this product repair, so the product change and its proof go together to A. See `review-A.md` for the site-2 evidence.

## 2026-11-25 check.review after repair

Reviewed head `6c7fa4b3bf5e6ebb47ec1c7499759a0edec89a9e` on base `2ad6ddbc5eacc738c0a81ca3f639d03f1a50fb11`. Verdict: `ready`.

`git range-diff 90087820c2..c1243e6df7 2ad6ddbc5e..6c7fa4b3bf` matched all eight originally reviewed patches and showed the desktop proof and wrapped-link test and fix as the three additions. `git range-diff 90087820c2..8ca30a71fd 2ad6ddbc5e..5de68a16fb` also matched B's proof patch through the rebase. Main's commits were outside review scope.

- **Wrapped link (review A F1, C2 and C3).** The hover probe scrolls the target into view and tries the center of each non-empty fragment, so separate lines no longer send the pointer to the gap between them. The regression in `2c4f4abde7` failed before the product fix because the save check exited 0. It passed on `6c7fa4b3bf`, where the check refused the specific dark hover link. [Red run](implementation/check-fix-f1-repro-red-1795570811011-968715.log), [full green suite](implementation/check-fix-c2-c6-state-contrast-1795571155748-1337761.log).
- **Original site-2 fixture.** I reran the unstubbed save check against the committed seed and package. `check review-b-fixed-site2: 0`. All four body-link hit-test misses from review A were absent. Only the off-screen skip link was listed once per width. [Original run](implementation/check-review-site2-stderr-1795570324986-532258.log), [re-check run](implementation/check-review-b-fixed-site2-1795571290995-1394547.log).
- **Desktop nav group (review B, C2).** The rebased `5de68a16fb` case is unchanged. It and the wrapped-link regression passed in the full 10-case C2–C6 suite. [Suite log](implementation/check-fix-c2-c6-state-contrast-1795571155748-1337761.log).

### Test-Change trailers

- `5de68a16fb` carries the accepted trailer for `.claude/skills/_shared/scripts/check-site-design-state-contrast.test.ts`: the added unstubbed desktop nav-group case proves C2, and existing expectations are unchanged.
- `2c4f4abde7` carries the trailer for the same test file: the new wrapped-link refusal case cites the site-2 save-check output from review A. The original output, before-fix failure and repaired-head pass support the case. Existing expectations are unchanged.
- The earlier accepted trailers map unchanged to `6d25dedb70` (renderer expectations), `93b149d9a0` (C4 band staging) and `7775e11ee7` (chain evidence).

The report's C1 stylesheet and frozen-renderer checks, C7 chain replay and C8 reader agreement passed on this head. Configured `cheap` checks passed under receipt `34ab8a9d-5b75-40ef-9bc2-ac955f31b66f`. `git diff --check` passed and the worktree is clean. The writer-facing rule still describes the measured behavior. No docs or `AREA.md` files changed in the repair. [Configured check log](implementation/check-cheap-1795571201123-1368006.log).
