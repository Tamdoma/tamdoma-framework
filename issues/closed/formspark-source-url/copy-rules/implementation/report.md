# Implementation report: copy-rules

## Changed files and reasons

- `.claude/skills/write-draft-landing-copy/SKILL.md` — Step 7 Privacy Policy bullets gained the submission-source disclosure line (done-criterion 1, locked Q1: 1a); Step 8 field mapping table gained seven hidden auto-filled rows `page_url`, `landing_url`, `utm_source`, `utm_medium`, `utm_campaign`, `utm_term`, `utm_content`, each mapped to a same-named GHL custom field (done-criterion 2, locked Q3: 3a + capture decision). Commit `24375747c` on the lane (worker commit `f2e85788`, cherry-picked).

## Verification

Base `9a3e8312d`, committed head `24375747c`. Worktree `copy-rules` at `origin/main` tip + the one leaf commit; branch refresh was a no-op (no drift). Worker worktree `copy-rules-u1` removed.

No planned tests: locked standing design marks instruction-text-only edits test-free; proof is the changed rule text plus blocking checks.

| Criterion | Proof | Result |
|---|---|---|
| 1. Disclosure line required | Diff shows Step 7 bullet verbatim to locked wording | pass |
| 2. Seven hidden fields mapped | Diff shows seven rows, verbatim names, same-name GHL mapping, `Hidden, auto-filled` | pass |

Checks run on head `24375747c` (all `akrogon run-check`, exit 0):

- `test_changed` — parity suite 23 pass / 0 fail; contracts verify ok (pre-existing warnings on `test-audit-backlink-portfolio` subroutines). Worker-side run (as `test_changed` on the worker worktree, `--leaf` pointed at the leaf dir because the worktree name does not auto-match) also exit 0. Wall time ~1–2 min each.
- `parity` — exit 0.
- `contracts` — exit 0.
- `test` — exit 0.
- `selftest` — exit 0: 3667 pass / 0 fail, 248 files, ~371 s (~7 min). Ran longer than the 120 s shell cap; completed in background, log at the run-check log path under `implementation/`/scratch.
- `cheap` — exit 0 (`framework:verify:cheap`: pin, parity, contracts, typechecks, lint — lint findings only, no errors — schema-bump and secret-env validators).

`merge_checks` (`verify`) not run: reserved for merge per protocol.

## Known limitations

None known. Scope held: no form markup/validation (leaf source-fields), no client privacy pages, no GHL built-in attribution fields.

## Unverified criteria

None.
