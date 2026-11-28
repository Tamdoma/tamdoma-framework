# Review A: design-log-outputs

Base: `6b79477e560d3ef254b143337c86b00dd302e840` — Reviewed head: `99f10a6cd3107cc6c4d2136d305e7fd90b1d7565`

## Verification evidence

- `verify leaf 99f10a6cd3107cc6c4d2136d305e7fd90b1d7565: green` — `check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/outcome-dir-output/design-log-outputs/implementation/check-cheap-1795581112117-3788449.log`
- Criterion proofs (criteria 1–3): `check green-log-outputs-final: 0 .../implementation/check-green-log-outputs-final-1795581087849-3788202.log` — 3 pass, 31 expect() calls, run on the committed head after the last edit of any file it exercises.
- Targeted prose/script surface: `check targeted-design-instructions: 0 .../implementation/check-targeted-design-instructions-1795581077407-3779844.log` — 158 pass across all 10 files of the skill's test directory, including every subroutine-reading pin (`design-instructions`, `vendored-skill`, `site-package-rules-context`, `repair-regressions`).
- Independent smoke on the reviewing pass: the script run live against the committed `seed-pins/site-1` fixture prints the manifest line first, then the declared entries in the written argument's form, exit 0.
- Red-at-planning evidence in plan.md: natural red (script missing) plus two mutation reds, each cited to kept run-check logs; the mutations were discarded before the test commit, which the diff confirms (no `log-outputs.ts` in the test commit `d1b827dfcd`).

Proof-currency check: the final green run of `log-outputs.test.ts` postdates the expectation correction commit `2763156f9c` and the implementation commit `99f10a6cd3`; no edit followed it. `akrogon verify` ran on the committed head. No planned test is skipped, filtered or disabled.

## Judgment against plan, design and brief

Every plan decision landed as written:

- D1/D2: `log-outputs.ts` is exactly the pure printer — reads `<site_root>/05-design-system/site-design/manifest.json`, prints it first, then each `declaredFiles(pkg)` entry joined the same way, no filtering, no rebasing; missing prints `SITE_PACKAGE_MANIFEST: <path>: missing`, parse violations print `<rule>: <path>: <detail>`, both on stdout exit 1; wrong argument count exits 2 on stderr. The refusal line carries the manifest path in both modes, which `parseSitePackage`'s own messages omit — the criterion-2 reason this composition exists.
- D3: the output form is the written argument joined forward. The criterion-3 proof runs the production form end to end (bare repo-relative `site_root` through a repo-root symlink, production manifest shape with leading-slash `output_dir` and output_dir-relative unit path) and the store records `complete` — the form claim is proven, not just read.
- D4/D5: `vendored-skill.test.ts` indeed pins only the vendored-skill reference, confirmed live in the diff review; `package-log.test.ts` is deleted in the plan-time commit with its reason, and criterion 3's proof covers the same result it proved (a DONE log completing with every package file fingerprinted), so no proof of that result is lost.
- The implementation note's corrected expectation: `unitPathOf` slices the repo root keeping the `output_dir`'s leading slash, so the store keys the manifest file under both spellings (`/seo-test-...` for the unit path, bare `seo-test-...` for the output line). I verified this is the pre-existing consumer union semantics, not a leaf-introduced behavior: `resolveDeclaredPath` collapses both spellings to the same bytes, so both keys hash identical content and neither can read missing while the other reads present — the double key costs one repeated hash and changes no verdict. The `Test-Change:` trailer on `2763156f9c` cites the recorded red output, satisfying the correction rule.
- Criterion 4 (prose read, my own read): both `## Log` sections name the script command as the source of `outputs` ("run … copy every line it prints as the unit's `outputs`, verbatim and in order"), and neither asks the worker to list declared files by hand — the hand-listing sentence and the `<design dir path>/<declared file path>` expansion are gone from both. Criterion met.
- Docs: no `AREA.md` in the diff. I greped the live tree for the old hand-listing wording and `log-outputs` references: only the two subroutine files match, both rewritten. The final-gate sections and output-contract sections carry no conflicting claims. One line, per the review rule: no documented behavior changed beyond the two sections the leaf rewrote.

Trace checks I ran beyond the tests:

1. **Refusal output channel**: violations print on stdout (repo check-script convention, matching `check-site-design.ts`'s violation lines) while usage errors print on stderr — the two channels are consistent with the scripts this one mirrors.
2. **Symlink cleanup**: T3's repo-root symlink is removed with `rmSync(link, { force: true })` — no recursive flag, so it can never follow into the fixture tree; verified in the diff.
3. **cwd dependency**: the script resolves bare `site_root` against the process cwd, exactly as `check-site-design.ts` does — a worker running it elsewhere reads nothing, which is the pre-existing form contract of the gate it mirrors, not a new dependency.

## Findings

### Nits

- N1 — T3's fixture mechanism symlinks the temp network into the worktree's repo root for the duration of the test (needed because bare repo-relative resolution cannot otherwise be exercised in-process: `detectRepoRoot` refuses a `CLAUDE_PROJECT_DIR` that does not resolve to the cwd's checkout, verified in `repo-paths/index.ts`). Concern: if the test process is killed inside the ~40ms window, the symlink persists as untracked worktree pollution and any leaf lifecycle command on this worktree refuses on `git status` dirt until manually removed. Deferred because the window is milliseconds, the pollution is self-evident (one untracked entry naming the test), the remedy is one `rm`, and the alternative (a temp-git-repo harness) is a much larger fixture for the same proof. Promotion evidence: a crash actually leaving one behind, or a leaf transition blocked by it.
- N2 — A comment in `log-outputs.test.ts` (the block above the `lines[0]` assertion) still says "the manifest output line and the manifest unit's resolved path are the same string, as in production", which the corrected revision assertion three statements later contradicts (the unit-path key carries the leading slash, the printed line does not). Concern: stale wording surviving its own correction in the same file. Deferred because it misleads no check — the executable assertions are right and the accurate version is written out in the revision comment below. Promotion evidence: anyone relying on the sentence to reason about `unitPathOf`.

No Fixes.

## Verdict: nits
