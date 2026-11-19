# Implementation report: mockup-content-closes

- Base: `0b944b0f8b919e3156e2674ba6f729a9bd53ef6d` (origin/main). Committed head: `80507d9dd48bd7e32918dc85648e6413f9d73787`.
- Mode: `subagents`. There was one wave of three units (U1, U2, U3), with one worker each, and each worker ran in its own detached worktree at `6024c25c7`.

## Refreshes

1. Implement start: rebased onto origin/main. Prior base `6e5e7585493288c9f97d6b5825984a6186b0a403`, new base `0b944b0f8b919e3156e2674ba6f729a9bd53ef6d`. Prior head `1719ef6b7`, new head `6024c25c7` (the test commit, rebased). Main changed none of the owned files between the two bases.
2. After the last unit: origin/main had not moved, so the branch was already up to date at `80507d9dd`.

## Commits

- `6024c25c7` test(lens): two-root mockup content closure cases, red first (plan.synthesis, `Test-Change:` trailers for both test files)
- `9cbd9a2fc` feat(lens): resolve and verify-closures check mockup content under both roots (U1, worker commit `a0b837f44`)
- `8cb3596b6` docs(lens): connector resolve and verify-closures pass --content-dir (U2, worker commit `5eb7f8c5c`)
- `80507d9dd` docs(blueprints): mockup resolve dispatch names content_dir (U3, worker commit `ce61c35c7`)

## Changed files and reasons

- `integrations/lens/closure-proof.ts`:
  - Adds `EvidenceRoot`, `LocatedEvidencePath`, `ObservedEvidence`, `isMockupContentEvidence` and `locateEvidencePaths` (D2, D3, D5).
  - `verifyEditEvidence` applies the per-root present rule. The single-root rule and its detail strings are unchanged (D6).
  - `closureEvidencePaths` becomes `closureEvidence`, and `authorizeClosure` takes `contentRootSupplied` (D7).
  - The content matches `plan-sketch.patch` exactly, apart from the patch header prefixes.
- `integrations/lens/commands/closure-proof-input.ts`:
  - Adds `optionalContentRoot` (D1).
  - `loadObservedContent` refuses a mockup content entry that has no `--content-dir` before it reads anything (D5).
  - It checks realpath containment per root, and the message names that root (D4).
  - The observed content map is keyed by root, then by path (D3).
- `integrations/lens/commands/resolve.ts` and `verify-closures.ts` pass both roots and the entry's evidence through (D7).
- `.claude/skills/dev-lens-connector/subroutines/connectors/resolve.md` and `verify-closures.md`:
  - Both declare the optional input `content_dir` and pass `--content-dir` when it is set.
  - Both state the D8 remedy for `LENS_CLOSURE_PROOF_REQUIRED`.
  - The UNREADABLE remedy now names `content_dir`.
  - Both declare `content_dir` in their own frontmatter, per lesson LESSONS.md:64.
- `.claude/skills/dev-lens-connector/data/lens-connector-handoff.schema.json`: adds an optional `inputs.content_dir` (a string with `minLength: 1`).
- `integrations/lens/README.md`: the resolve and verify-closures usage lines gain `[--content-dir <path>]`, and the write-command paragraph explains when the writer file is checked under it.
- The four blueprints' mockup-refine checkpoint sentences now list `content_dir` (the folder refine received as `content_path`) on the `route: resolve` handoff. Each blueprint changes one line.

## Proof

| Criterion | Command | Commit | Result |
|---|---|---|---|
| 1 | `akrogon run-check --name criterion-1 -- bun test ./integrations/tests/lens-closure-proof.test.ts ./integrations/tests/lens-verify-closures.test.ts` | `80507d9dd` | `check criterion-1: 0 .../implementation/check-criterion-1-1795064385105-3903043.log`, 76 pass, 0 fail |
| 2 | Read by the reviewing seat: the U2 and U3 diffs (`8cb3596b6`, `80507d9dd`) and plan.md "Known limits" | `80507d9dd` | The diffs hold every line plan.md lists for criterion 2 |
| checks | `akrogon verify` | `80507d9dd` | `verify leaf 80507d9dd48bd7e32918dc85648e6413f9d73787: green`, 38 s wall |

The criterion-1 case-to-test table and the red evidence from planning are in plan.md. Red on base: `check-red-criterion-1-1795064010357-3818129.log`, 28 failing. The eight violation runs are also listed there.

The criterion-1 tests passed after each cherry-pick:
- `check pick-u1-criterion-1: 0 .../check-pick-u1-criterion-1-1795064365954-3891584.log`
- `check pick-u2-criterion-1: 0 .../check-pick-u2-criterion-1-1795064367707-3892105.log`
- `check pick-u3-criterion-1: 0 .../check-pick-u3-criterion-1-1795064370212-3894601.log`

No test changed after the test commit: `git diff 6024c25c7..HEAD -- integrations/tests` is empty.

## Worker returns

- U1: `check u1-criterion-1: 0 .../check-u1-criterion-1-1795064325400-3882175.log` (76 pass), `check u1-lint: 0 .../check-u1-lint-1795064325825-3882319.log`. The patch adds two `noNonNullAssertion` lint warnings at `closure-proof-input.ts` lines 192 and 194. They are warnings only, which the configured lint allows. Each one holds because `locateEvidencePaths` sends a path to the `content` root only when that root is supplied.
- U2: `check u2-schema-json: 0 .../check-u2-schema-json-1795064338159-3884646.log`, `check u2-lens-connector: 0 .../check-u2-lens-connector-1795064342054-3884754.log` (49 pass). The `--content-dir` instruction is a sentence after each bash block, the same way `--served-url` is documented.
- U3: The brief-3 targeted command had no `./` path prefix, so bun treated the path as a name filter and ran no test: `check u3-blueprint-split: 1 .../check-u3-blueprint-split-1795064328687-3882997.log`. The worker reran it with the `./` prefix, and 8 tests passed: `check u3-blueprint-split: 0 .../check-u3-blueprint-split-1795064335230-3884155.log`. The error was in A's worker check, not in any done-criterion proof.

## Records

- Grants: none, and nothing paid or live ran. There are no count lines.
- Credentials: the design names none, and `akrogon status` shows no `Missing:` lines.
- Test removals: none.
- Implementation notes: none were needed, because plan.md D1 to D8 covered every constraint.

## Known limitations

These are the four limits stated in plan.md "Known limits":

1. A multi-string annotation closes with only one literal pair checked, until `mockup-content-syncs-every-string` lands.
2. The refine text still says "deliverable-relative", and a run that writes the writer path another way fails loud.
3. A `present` literal that holds inline markup cannot match the markdown writer file.
4. A built-site content edit to a static `.html` source would halt and ask for `--content-dir`. Today `apply-site-annotations.md` forbids that edit.

## Unverified criteria

None. Criterion 2 is assigned to the reviewing seat by the brief.

## check.fix 2026-11-19

- Prior reviewed base and head: `0b944b0f8` and `80507d9dd`. B's check.repair head: `08747b023`. Handed-off base and head: `0b944b0f8b919e3156e2674ba6f729a9bd53ef6d` and `afde27f9b797410e3d0225d405e0d9d2619b5c81`.
- Refreshes: origin/main did not move at either refresh (before reading the findings, and after the repair), so the branch did not move.
- Input: the `Handed to A` list in `review-B.md`, which holds F1 only. B repaired F2 and F3 itself.
- **F1** is fixed by test commit `afde27f9b`, which adds the case "refuses a rendered mockup that lacks the applied text even when the writer file carries it, and issues no PATCH" in `integrations/tests/lens-closure-proof.test.ts`. The case uses the existing Bun runner and the `writeSiblingRoots` helper. It carries a `Test-Change:` trailer citing brief criterion 1 and design decision 5. No existing expectation changed.
  - Red under a deliberate break: the break skipped the deliverable-side present check when an entry spans two roots. Resolve then did not throw (`Received: null`): `check a-fix-f1-break: 1 .../implementation/check-a-fix-f1-break-1795064935843-273794.log`. The break was a temporary edit to `integrations/lens/closure-proof.ts` and was reverted before the commit.
  - Green after the revert: `check a-fix-f1-green: 0 .../implementation/check-a-fix-f1-green-1795064936102-273966.log`.
- No product code changed in this pass.

| Proof | Command | Commit | Result |
|---|---|---|---|
| criterion 1 | `akrogon run-check --name criterion-1 -- bun test ./integrations/tests/lens-closure-proof.test.ts ./integrations/tests/lens-verify-closures.test.ts` | `afde27f9b` | `check criterion-1: 0 .../implementation/check-criterion-1-1795064948167-286603.log`, 78 pass, 0 fail |
| checks | `akrogon verify` | `afde27f9b` | `verify leaf afde27f9b797410e3d0225d405e0d9d2619b5c81: green`, 35 s wall |

- Docs: none affected by this pass. B's F2 repair already updated the connector docs and the README.
- Grants and operator actions: none.
