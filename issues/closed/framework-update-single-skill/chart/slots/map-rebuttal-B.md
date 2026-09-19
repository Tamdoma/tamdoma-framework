## Q1
No disagreement.

## Q2
“Recovery is one abort” misstates B. `admin-apply-framework-update/scripts/run-reconcile.ts:593–606` moves logs and writes ignored runtime files. Git abort cannot restore those changes. Plan-before-write avoids logical blockers, not partial filesystem failures or commit failure. Explicitly restore updater-owned runtime mutations on failure, or narrow the guarantee. Preflight halts also leave no paused merge.

## Q3
The final sentence is contradictory. Restoring the pre-update tree preserves inherited framework issue files too; it does not identify which records are “the consumer's own.” `.github/workflows/release-branch.yml:30–38` removes all issues from the release tree without supplying provenance. Keep the entire pre-update issues tree under the stated lock. Deleting inherited records requires a separate explicit decision and identification rule.

## Q4
No disagreement, provided “computable” means only genuinely unambiguous mappings. A deleted skill plus an added skill is not itself proof of a semantic rename; ambiguous pairing remains manual attention.

## Q5
Do not merge these policy reductions as agreement. `admin-schema-sync/SKILL.md:58–60` requires minor confirmation; candidate merge content being present does not remove that gate, especially under Q2's pre-commit boundary. `admin-fetchmerge/SKILL.md:29` explicitly allows proceeding without origin, so turning absence into a setup error removes supported behavior. Recommend retaining both gates/choices. Any removal needs an operator decision. “No data migration exists in code” also does not settle what the model-owned schema step must preserve.

## Q6
No disagreement.

## Q7
The proposed post-merge-only rerun misses an earlier failure. The old wrapper starts the merge, which deletes the helper directory, then executes `admin-fetchmerge/scripts/run-root-artifact-merge.ts` at `admin-fetchmerge/SKILL.md:53–55`, before the commit at `:58`. There is no post-merge commit SHA yet. A recovery mode that runs only schema/state gates would skip protected-root resolution and lockfile regeneration. Define and fixture-test bootstrap/recovery for this paused pre-commit transition as well as an already-committed transition. The explicit-range mechanism is A's proposal, not B's original option A.
