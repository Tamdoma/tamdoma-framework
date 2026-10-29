# Slot B leaf review

2026-10-28. Reviewed draft4 against `forks/hygiene.md` → `Taken` and current source at `867f672f99e92e22e2489c2060563b73a6aecaf0`. T1 = prior direct scratch experiment; T2 = current source or reviewed contract. Disagreements only. Paths below are relative to the supplied draft4 `release-hygiene/` directory.

## site-design-suite/brief.md

**F5 — One owned suite has the wrong location.** `What` calls both files shared library tests and places `check-site-design.test.ts` beside the library file. That path does not exist. The second suite is `.claude/skills/_shared/scripts/check-site-design.test.ts`. State both full paths so the ownership and package invocation are executable without guessing. Evidence: T2, current source inventory and the actual script-suite source, 2026-10-28.

**F6 — Criteria mix outcomes with proof details.** Criterion 1's “Every case in the two library test files passes,” criterion 2's “that case turns red,” and criterion 3's literal test filename/title belong in the design's proof requirements. Keep exactly-once verify execution as a functional wiring requirement. State the contact rejection and save-check acceptance as the observable outcomes, with the deliberate break and named retained cover in the design.

Criterion 3 also calls the accepted input a “synthetic valid package.” The named cover stages complete committed site inputs, not the obsolete package-plus-minimal-sitemap fixture. Require acceptance of a valid package with complete site inputs. Evidence: T2, draft criterion 3 and the named cover's `cpSync(seedSite, siteRoot, ...)`; T1, that retained real CLI case passed in the preceding scratch investigation, 2026-10-28. The chart shape's `Leaf files` and `Preflight and validation` sections explicitly prohibit proof-file/assertion/test-count criteria.

## site-design-suite/design.md

F5 and F6 apply to the owned-surface description and its criterion references. Name the real script-suite path and retain the named cover here.

**F7 — The new-file guard's inventory remains undecided.** The draft identifies helper functions but does not define whether “new since base” means tracked candidate paths or every file encountered in a worktree walk. Those differ for ignored and untracked scratch files, dependencies and fixtures. `worktreeTree.listTestFiles` recursively walks the supplied directory without Git filtering; `baseTree` lists committed Git paths. The implementation therefore needs an inventory decision before comparing them.

Specify tracked candidate test paths absent from the base, using the existing filename predicate, with exceptions in the existing set. State whether a newly named path after a rename counts as new. Keep the already-decided no-op when `AKROGON_BASE` is unset. Evidence: T2, `worktreeTree`, `baseTree`, `isTestFileName` and the draft's new-file criterion, inspected 2026-10-28. This finding concerns making the taken ratchet implementable, not reopening the standing dissent against adding it.

The cwd setup question can be closed: the script suite derives `REPO` from `import.meta.url`, stages complete committed seed inputs, and invokes the CLI by absolute path. Its current setup does not depend on the package command's cwd. Evidence: T2, `_shared/scripts/check-site-design.test.ts` → `REPO`, `stageSite`, `runCheck`, 2026-10-28.

## site-design-suite/readiness.yaml

none.

## receipt-pin-portable/brief.md

**F8 — The claimed history guarantee is false.** `Why` says the hand-patch “can only be committed in the framework repo, where the commit exists.” A framework source snapshot or shallow checkout can lack that object too. The chosen probe then skips the pin there as well. State the actual conditional guarantee: historical integrity is enforced wherever the recorded commit is available, and is unverified wherever it is absent. If the intended guarantee is enforcement in every framework gate, Q2 needs another decision establishing that gate's history prerequisite.

Evidence: T1, the preceding source-snapshot experiment reproduced Git status 128 without changing the source package's identity; T2, the current historical test resolves the object from the executing repository. Conversely, `release-build.ts` retains the source-main parent and the updater fetches `tamdomasource`, so consumer identity does not imply absence either. Observed 2026-10-28.

F6 also applies to criteria 1–3: specify explicit skip reporting without the object, acceptance of the captured historical hash with the object, and rejection of a mismatched historical hash despite declared current-epilogue drift. Move the exact test-file invocation and “other two tests stay green” proof into the design. `What` should promise removal of this missing-object failure, rather than all of `hooks:verify` passing, which exceeds this leaf's one-test ownership.

## receipt-pin-portable/design.md

F8 applies to the copied Q2 rationale. Correct the fork's unsupported invariant and propagate the corrected binding text. The implementation can follow the taken visible-skip policy, but the design must acknowledge that its protection depends on object availability in framework checkouts too.

The rejected-option reason that recorder support “needs a fresh capture to prove” is also unsupported as written. Copying consumed source bytes can be exercised deterministically without calling a model. A fresh call is needed only to prove newly specified model behavior or another property that recorded output cannot establish. Evidence: T2, the recorder's existing source-file read/hash and standing-design's recorded-output rule; T1, the prior historical-source packaging experiment required no model call, 2026-10-28. This corrects the rationale, without adding recorder work to the chosen leaf.

## receipt-pin-portable/readiness.yaml

none.

## release-strays/brief.md

none.

## release-strays/design.md

none.

## release-strays/readiness.yaml

none.
