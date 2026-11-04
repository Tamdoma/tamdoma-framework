# Slot B review: directions-variety-axes

Date: 2026-11-03
Phase: check.review (initial review)
Base: `77206757568c265027fca044f970fc0e40d700df`
Reviewed head: `edaf87850966030f45a903c63c8f4baa75d5c756`
Verdict: **fix**

Reviewed the complete base-to-head diff against brief criteria 1–4, design, plan, implementation report, instruction pages, fixture README, renderer consumer and test-file path rule. No peer review was read. No product files or commits were changed.

## F1 — Fix: chrome style blocks bypass the pinning contract

Location: `.claude/skills/_shared/libraries/site-design.ts:799–801`, `checkPackagePinning`.

The function parses chrome to locate the header but scans only `pkg.stylesheet` for CSS. Plan D5 explicitly includes both the declared stylesheet and `<style>` contents in `chrome.html`.

**Source and consequence today:** the site-design writer can put `<style>header { position: sticky; top: 0; }</style>` inside the chrome body. This is accepted package markup. The real renderer's `chromeParts` preserves the body's inner HTML, and its page emitter expands it into each emitted page (`site-package-render.ts:93–109,476–497`). The save check nevertheless accepts this pinned header under a `static` spec. It also refuses the same valid pinned header under a `sticky` spec. This breaks brief criterion 4 and plan D5's CSS input contract.

**Live trace:** staged the committed site-1 seed and package, wrote the spec at the exact sibling path the CLI reads, and invoked the real `check-site-design.ts`. Only the location of the same CSS rule and the spec's pinning value changed:

| CSS location | Spec | Expected exit | Actual exit |
| --- | --- | --- | --- |
| site.css | sticky | 0 | 0 |
| site.css | static | 1 | 1 |
| style element inside chrome body | sticky | 0 | 1 |
| style element inside chrome body | static | 1 | 0 |

Evidence, read back with `akrogon log`:
`check review-b-chrome-body-style: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-spread/directions-variety-axes/implementation/check-review-b-chrome-body-style-1793714767908-4139317.log`.

The proof reported two mismatches and confirmed absence of its temporary fixture root after cleanup. The renderer trace is kept in:
`check review-b-render-contract: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-spread/directions-variety-axes/implementation/check-review-b-render-contract-1793714768118-4140047.log`.

**Required repair:** include chrome style-element CSS in the existing pinning scan and add the smallest CLI regression covering the static refusal and sticky acceptance. No design change or new proof machinery is needed. The planned C4 test command must pass on the repaired head.

## Verification evidence

All five reported criterion runs are newer than the final product commit and every changed test/helper/fixture. Their saved logs were read back. No planned runner, case, assertion or configuration was skipped or disabled, and no proof-command correction was recorded or needed.

- `check directions-axes-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-spread/directions-variety-axes/implementation/check-directions-axes-green-1793714447084-3898452.log` — planned homepage-directions command, 16 pass / 0 fail. The 10-site refusal and acceptance cases, invalid/missing fields and 2-site exemption run through the real CLI.
- `check prep-axes-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-spread/directions-variety-axes/implementation/check-prep-axes-green-1793714465474-3899513.log` — planned design-prep command, 35 pass / 0 fail. Covers first-design/repair spec propagation and the field-less-to-repaired sequence.
- `check instructions-axes-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-spread/directions-variety-axes/implementation/check-instructions-axes-green-1793714470599-3918003.log` — planned design-instructions command, 12 pass / 0 fail. Includes shared-rule agreement and spec key admission.
- `check pinning-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-spread/directions-variety-axes/implementation/check-pinning-green-1793714477908-3921306.log` — planned check-site-design command, 31 pass / 0 fail. Its external-stylesheet cases do not catch F1.
- `check spine-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-spread/directions-variety-axes/implementation/check-spine-green-1793714479861-3931315.log` — planned homepage-chain-spine command, 8 pass / 0 fail.
- `check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-spread/directions-variety-axes/implementation/check-cheap-1793714505177-3934293.log` — existing configured verification on the reviewed head. The planned `test:satellite-fixture-network` command is included and completed; its real `chain-per-site-design-check` reports pass, “design check x2.” The whole configured suite was not rerun because its current green evidence is complete.

Planning's directions and pinning red logs were also read back and show the relevant new cases failing before implementation. No test expectation was weakened. The known limitations concerning model output and lockup artwork remain accurately stated.

The successful F1 reproduction uses `bun -e` with temporary staged package trees. Earlier diagnostic launch attempts using stdin or a script surviving across run-check invocations did not run the proof and are not verification evidence. An earlier script-appending variant placed the style outside the body and was superseded by the inside-body trace above.

## Documentation and area pointers

Opened `docs/reference-index.md`, `.claude/skills/AREA.md`, the network-plan/site-design/repair instruction pages and the fixture README. Changed behavior is documented, and shared instruction agreement is covered by the planned tests.

One shell command listed the paths named by the changed AREA.md from the repository root:
`check review-b-area-paths: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-spread/directions-variety-axes/implementation/check-review-b-area-paths-1793714597551-4000585.log`.
Its root-relative paths exist. Contextual artifact paths and skill-relative paths were resolved in their documented contexts, including the newly mentioned shared checker, renderer, research checkers and forms fixture directory. No actionable dead pointer was found.

## Test-Change trailers

Listed from `77206757568c265027fca044f970fc0e40d700df..HEAD`; the path rule in akrogon's `src/test-files.ts` includes both tests and fixture paths.

Commit `12e6b8c3f9`:

```text
Test-Change: .claude/skills/design-satellite-homepage/test/homepage-directions.test.ts plan C1 adds spread, field-refusal and exemption cases
Test-Change: .claude/skills/design-satellite-homepage/test/design-prep.test.ts plan C2 adds spec-field propagation and field-less repair cases
Test-Change: .claude/skills/design-satellite-homepage/test/design-instructions.test.ts plan C3 adds spread-verbatim, pinning-rule and spec-key cases
Test-Change: .claude/skills/design-satellite-homepage/test/repair-regressions.test.ts plan D1 gives its literal directions the new required fields
Test-Change: .claude/skills/_shared/scripts/check-site-design.test.ts plan C4 adds pinning accept/refuse and no-spec cases
Test-Change: .claude/hooks/tests/unit-path-authority.test.ts plan D1 gives its literal directions the new required fields
Test-Change: .claude/hooks/tests/record-design-step-timing.test.ts plan D1 gives its literal directions the new required fields
Test-Change: .claude/skills/dev-render-satellite/test/photo-gate.test.ts plan D1 gives its literal directions the new required fields
Test-Change: .claude/skills/write-satellite-content/test/chrome-gate.test.ts plan D1 gives its literal directions the new required fields
Test-Change: .claude/workspaces/seo/satellite-network/test/homepage-chain-spine.test.ts plan C3 asserts the fixture declares both fields
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/design-plan/homepage-directions.json plan C3 declares both fields per entry
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/design-plan/HAND-WRITTEN.md plan C3 notes the declared fields
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/seed/PROVENANCE.md plan D7 records the seeded design specs
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/seed/00-network/homepage-design-specs/site-1.yaml plan D7 seeds site-1's declared spec
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/seed/00-network/homepage-design-specs/site-2.yaml plan D7 seeds site-2's declared spec
```

Judgment: the C1–C4 additions match their cited brief outcomes. D1 adaptations add the now-required fields to existing test inputs without changing their asserted behavior. The hand-written fixture edits and seeded specs match C3/C4 and plan D7.

Commit `af217c986c`:

```text
Test-Change: .claude/skills/design-satellite-homepage/test/design-prep.test.ts gives the non-string-direction literal the declared fields so the violations stay its own two
```

Judgment: valid input adaptation under brief criterion 1 / plan D1. The old expectation still isolates the existing non-string-direction and missing-kind violations. The added field validation is separately tested. No other commit changes an existing test-path file without its trailer.

Trailer evidence:
`check review-b-review-metadata: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-spread/directions-variety-axes/implementation/check-review-b-review-metadata-1793714797860-4169302.log`.

## Nits and operator actions

None. F1 is repairable by slot B within the locked scope.

## check.repair — 2026-11-03

Reviewed both initial review files. A recorded no Fixes. B's F1 was the only Fix and is repaired without changing the brief, design, plan, existing expectations or proof commands.

Repair starts at `edaf87850966030f45a903c63c8f4baa75d5c756` and ends at `e36647e536a79aab23b01ed2b520400680a34502`.

- Reproduction commit `396dc8dfa867742a8a2945288ec5c975ceb5c8f4` adds one CLI regression to the existing save-check test file. It stages the committed site package and puts the designer-authored position rule inside the chrome body, which the real renderer preserves. Its final-block Test-Change trailer cites that source and F1.
- Fix commit `e36647e536a79aab23b01ed2b520400680a34502` joins all chrome style elements' raw CSS with the declared stylesheet before the existing pinning scan. The shared function is the sole pinning implementation and the save-check CLI is its sole caller, confirmed by repository search. No duplicate scanner or dependency was added.

### Red and green evidence

`check repair-b-f1-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-spread/directions-variety-axes/implementation/check-repair-b-f1-red-1793714944458-42409.log` — product still at reviewed head: 31 existing tests pass and the new regression fails. Sticky/static exits are [1, 0], while the required exits are [0, 1]. The regression was committed before the product fix.

`check repair-b-pinning-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-spread/directions-variety-axes/implementation/check-repair-b-pinning-green-1793715004665-88432.log` — same planned C4 command after the fix: 32 pass, 0 fail, including the new regression and A's original acceptance/refusal/no-spec cases. This is the planned proof A wrote, with one added bug reproduction.

The shared library is also imported by other planned proofs, so all five planned test-file commands were rerun on the committed repaired head. Remaining logs:

- `check repair-b-prep-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-spread/directions-variety-axes/implementation/check-repair-b-prep-green-1793715015562-88434.log` — 35 pass.
- `check repair-b-instructions-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-spread/directions-variety-axes/implementation/check-repair-b-instructions-green-1793714998331-88437.log` — 12 pass.
- `check repair-b-directions-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-spread/directions-variety-axes/implementation/check-repair-b-directions-green-1793714997910-88447.log` — 16 pass.
- `check repair-b-spine-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-spread/directions-variety-axes/implementation/check-repair-b-spine-green-1793714998046-88449.log` — 8 pass.

These commands match the plan and all completed after the test and product commits. The cited red/green logs were read back with akrogon log. Each dependency proof followed the configured setup under the install lock. No model or external mutation was needed. Test fixtures use the existing finally cleanup and run-check's isolated temporary directory.

`check repair-b-final-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-spread/directions-variety-axes/implementation/check-repair-b-final-diff-1793715021651-120973.log` — clean worktree, clean whitespace check, two changed files, separate reproduction and fix commits. The repair restores the documented pinning rule, so no instruction/index edit is required.

The first merge move refused with “No green leaf verify receipt for e36647e536a79aab23b01ed2b520400680a34502 under the current config; run akrogon verify on this commit.” Unlike the skill's stated automatic verification, this installed command requires a prior receipt. Ran `akrogon verify` on the committed repaired head to satisfy that requirement before retrying the move. Its configured checks include the planned satellite fixture-network command and real chain package gate. No merge_checks command was run by this repair seat.

Verification completed: `verify leaf e36647e536a79aab23b01ed2b520400680a34502: green`. Setup and cheap passed. The cheap log was read back and the real `chain-per-site-design-check` passed for both sites:
`verify cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-spread/directions-variety-axes/implementation/check-cheap-1793715104743-190505.log`.

### Disposition

F1 resolved. Nothing handed to A and no operator action remains. No reusable Nit is held by B. A's cosmetic concern, unsupported-selector concern without a real generated source, universal-selector judgment and acknowledged lockup limitation do not require changes in this repair.

Request: `akrogon phase directions-variety-axes merge --slot B`.

## merge — 2026-11-03, attempt eb915862-d688-4251-baa3-57a279428b0e

Solo rebase target: `origin/main` at `e9c38efadb2057b2a565df0aacf99289a03a387c`.
Prior reviewed/repaired head: `e36647e536a79aab23b01ed2b520400680a34502`.
Old base: `77206757568c265027fca044f970fc0e40d700df`.
Resolved head: `248a1899b8706493201653a17e17ed56d0bdc010`.

One conflict in check-site-design.ts imports: preserved main's network package-text check and filesystem imports alongside this leaf's pinning check, path helpers and YAML import. No expectation or fixture changed during resolution. All seven commits replayed. The range diff shows only that import integration changing the original product commit; all other commits are equivalent.

Command: `git range-diff 77206757568c265027fca044f970fc0e40d700df..e36647e536a79aab23b01ed2b520400680a34502 e9c38efadb2057b2a565df0aacf99289a03a387c..248a1899b8706493201653a17e17ed56d0bdc010`.
Evidence, read back with akrogon log:
`check merge-b-rebase-range: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-spread/directions-variety-axes/implementation/check-merge-b-rebase-range-1793716094681-734981.log`.

Retired-lesson helper returned `none`, so no retirement commit was needed:
`check merge-b-retired-lessons: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-spread/directions-variety-axes/implementation/check-merge-b-retired-lessons-1793716095188-735812.log`.

Worktree and whitespace check are clean. Running merge verification on the resolved head under the supplied attempt.

### Merge verification and fixture integration

First command: `akrogon verify --attempt eb915862-d688-4251-baa3-57a279428b0e`.
Rebase target: `e9c38efadb2057b2a565df0aacf99289a03a387c`.
Rejected head: `248a1899b8706493201653a17e17ed56d0bdc010`.
Result: `verify merge 248a1899b8706493201653a17e17ed56d0bdc010: red`.
`verify verify: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-spread/directions-variety-axes/implementation/check-verify-1793716392721-737258.log`.

The log was read back and contains one failing test: `network sentence-repeat pass > refusal writes design-review-request.json and design-prep routes the site to repair`. It fails opening `00-network/homepage-design-handoffs/site-1.json` with ENOENT. The newly merged package-text-repeat fixture supplies directions without lockup/pinning, so this leaf's required-field validation correctly routes it to network-plan repair instead. This has a direct cause in the leaf's diff and is not a base-red or inconsistent failure.

Mechanical schema adaptation commit: `f158fd0b07246220dc5e7780d2f3db83c7854e25`. Adds only the required lockup/pinning fields to that fixture's two existing entries. Both use static pinning to match their existing headers. No test expectation, assertion, product behavior, proof command, brief or design changed. Its Test-Change trailer cites brief criterion 1 / plan D1 and the existing repair fixture.

Narrow reproduction command, identical before and after: `bun test ./.claude/skills/_shared/scripts/check-site-design-network.test.ts`.
- `check merge-b-network-fixture-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-spread/directions-variety-axes/implementation/check-merge-b-network-fixture-red-1793716427755-945060.log` — 8 pass, 1 fail, same missing handoff.
- `check merge-b-network-fixture-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-spread/directions-variety-axes/implementation/check-merge-b-network-fixture-green-1793716434212-945621.log` — 9 pass, 0 fail.

Both narrow logs were read back. Rerunning the exact merge verification command under the same attempt on `f158fd0b07246220dc5e7780d2f3db83c7854e25` before the merge gates.

The run on `f158fd0b07246220dc5e7780d2f3db83c7854e25` completed red on a different unit: `autoplay rejection records the reason instead of passing the toggle proof`. The playback runner reports `browser_already_running` at port 45267 during blepsis eval. Its playback and page-measure files are unchanged by this leaf, and the fixture repair only adds required directions fields. No plausible cause in this diff reaches browser-session ownership. The originally failing network-repair fixture no longer fails.

Command: `akrogon verify --attempt eb915862-d688-4251-baa3-57a279428b0e`.
Target: `e9c38efadb2057b2a565df0aacf99289a03a387c`.
Head: `f158fd0b07246220dc5e7780d2f3db83c7854e25`.
`verify verify: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-spread/directions-variety-axes/implementation/check-verify-1793716715786-946498.log`.
Read back the failure and checked the untouched source paths in:
`check merge-b-unrelated-red-log: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-spread/directions-variety-axes/implementation/check-merge-b-unrelated-red-log-1793716723823-1140926.log`.

Applying Shared endings: one exact merge-verification retry on the unchanged head under the same attempt. No browser processes are stopped or shared browser state changed.

The unchanged-head retry completed green:
`verify merge f158fd0b07246220dc5e7780d2f3db83c7854e25: green`.
`verify verify: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-spread/directions-variety-axes/implementation/check-verify-1793717002555-1140827.log`.
The prior red is **inconsistent**, with the red log above and this green log kept. The green log was read back: the playback rejection test and the network-repair fixture both pass, with no failed test entries. No base-red filing is warranted for a green retry, and no advisory failure remains.

Final tested head: `f158fd0b07246220dc5e7780d2f3db83c7854e25`, on target `e9c38efadb2057b2a565df0aacf99289a03a387c`. Worktree is clean. Proceeding to the attempt-scoped merged check and command-owned push. Completion owner's three leaf briefs (heading-floor-scale, directions-variety-axes and package-text-repeat) were gathered before landing.

`akrogon phase directions-variety-axes merged --slot B --check --attempt eb915862-d688-4251-baa3-57a279428b0e` returned `ok`. The tested-head receipt and Test-Change trailer gates passed.


