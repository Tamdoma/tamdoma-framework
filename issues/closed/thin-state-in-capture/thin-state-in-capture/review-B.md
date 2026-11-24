# Slot B review

Date 2026-11-23. Verdict `ready`.

- Base `c22ca5805e994a3355b53950187d9ad7534c0d7b`.
- Reviewed head `86cbc37b12c6714c865d8aa663796af80da688dd`.

## Findings

All three brief criteria are satisfied.

- F1. The shared Chromium measurement emits `state: "single"` on the marked section. An absent or empty attribute leaves the key out of the measured JSON. The browser case checks both omissions on `/sa` and the recorded state on `/sb`.
- F2. Selection runs the same cover calculation for each page-file/template unit, using the section name and state as the key. The full and thin members are both selected, and the no-attribute case selects the same routes as base. On the component build path, section names derive from validated component IDs and cannot contain the separator. The encoding therefore preserves the full state value. An injected empty state is treated as absent, in line with the design.
- F3. The prior-light comparison serializes the full signature and the render key includes it through `REVIEW_EVIDENCE_FIELDS`. The bound prior-run case shows a changed member losing the selection tie. The render-key case shows only the changed route losing carry. Older signatures with an omitted state remain readable.

Followed the reference index through the Skills area to `test-verify` and its finished-site review instructions. Its manifest description and the CLI comments describe the state-aware unit coverage. The review judgments, state declaration, and rendering stay outside this leaf's scope.

## Verification

Slot A's kept full-file runs passed 12 and 9 tests on this head after the planned test commit. The full-file runs included all four planned cases. Slot B also ran the plan's focused commands and combined full-file command on the reviewed head. All log paths below are relative to this leaf.

| Check | Exit | Kept log |
| --- | --- | --- |
| `review-b-measured-signature` | 0 | `implementation/check-review-b-measured-signature-1795428819200-3229213.log` |
| `review-b-union-keys` | 0 | `implementation/check-review-b-union-keys-1795428819596-3247069.log` |
| `review-b-demotes-prior` | 0 | `implementation/check-review-b-demotes-prior-1795428819983-3248077.log` |
| `review-b-data-state-carry` | 0 | `implementation/check-review-b-data-state-carry-1795428820392-3248962.log` |
| `review-b-capture-full` | 0 | `implementation/check-review-b-capture-full-1795428890420-3228455.log` (21 passed) |
| `skills-typecheck` | 0 | `implementation/check-skills-typecheck-1795428618314-2665936.log` |
| Configured `cheap` | 0 | `implementation/check-cheap-1795428655322-2740297.log` (leaf receipt `695c3b1e-d0a6-4723-86a5-49431adc2c95`) |

The base-red log `implementation/check-thin-state-crit12-base-red-1795428208714-1370708.log` shows the name-only cover dropping the thin member. The deliberate measurement break in `implementation/check-thin-state-emit-break-1795428219943-1394551.log` fails the absent-key assertion. The carry case was green at base because it exercises the existing signature comparison. Runner configuration is intact. All proof activity was local and unpaid. The worktree and diff whitespace check are clean.

## Test-Change trailers

Both changed test files match the installed `src/test-files.ts` rule. Both trailers are on `3b12262d9db3defcfce6881bc9a2783a85169469`.

- `Test-Change: .claude/skills/test-verify/test/site-capture-by-unit.test.ts thin-state-in-capture brief criteria 1-3: the measured signature must record each section root's non-empty data-state, the family-coverage union must key on (section, state) pairs so a thin and a full member are both looked at, and a state change must demote the prior looked-at member.` Accepted. The added cases exercise those three brief outcomes at capture boundaries and preserve existing assertions.
- `Test-Change: .claude/skills/test-verify/test/site-capture-reuse.test.ts criterion 3: a data-state-only change must invalidate the render-key carry on the looked-at page.` Accepted. The design names the existing whole-signature comparison, and the case exercises its complementary render-key consumer through a bound prior review.
