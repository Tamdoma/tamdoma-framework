# Slot B disagreement-only rebuttal

2026-10-28. Read only `map-merged.md` for this round. Evidence below comes from the preceding Slot B investigation. T1 = direct scratch experiment; T2 = source or Git history.

## #447 site-design tests

**R1 — “B no census or guard” omits the existing protection B relies on.** My position is no *new* census or guard. The current `verify-aliases.test.ts` preservation check protects a suite against later removal once it is reached in the base verify closure. Wiring the suite activates that existing sensor. It does not detect every never-wired test. Evidence: T2, `coreCoverage` and `framework:verify closure preserves fast steps, base verify files and base verify names`, inspected 2026-10-28.

E2 supplies a reason to include the sibling `check-site-design.test.ts` in the wiring decision. It does not establish a need for another alias or a different verify stage. My revised wiring pick is both files through the existing `test:homepage-design` invocation. Keep the already-wired real save-check case as the named cover for deleting red 2. Evidence for that cover: T1, `design-instructions.test.ts`, `published generic, list and chrome bindings pass the real save check`, passed in scratch on 2026-10-28. The proposed two-file wiring has not been measured by B.

Other #447 mechanisms and the contact expectation fix: none.

## #460 receipt pin

**R2 — Presence-based skipping does not provide the same regression protection.** Without the object, a visible skip permits precisely the changed historical hash that test 3 was added to reject. “Active in the framework repo” depends on that checkout retaining the object. The repository's identity does not guarantee its available history.

Evidence: T2, `4bd80c00c` explains the historical-hash regression being guarded. The current checker accepts the declared drift sidecar, so the sibling replay test cannot replace this check. T1, 2026-10-28: the original historical check failed with Git status 128 in a snapshot repository. Reading bundled historical epilogue bytes instead passed; changing those bytes made the check fail. With the declared YAML dependency available, all three receipt tests passed without the source object.

Ship the captured source and update its existing recorder. This costs one source fixture and a copy operation in the existing capture path. It preserves the check in every installed snapshot. It does not authenticate historical attribution independently of the trusted capture process, so the map should not imply that stronger guarantee.

Other #460 mechanisms: none.

## #461 release strays

**R3 — “Consumers heal” needs its state boundary, and the evidence attribution needs narrowing.** Unchanged installed copies and committed consumer deletions heal when the incoming release retires the path. Modified copies still deserve local-edit protection; an uncommitted deletion can still meet dirty-worktree protection.

Evidence: T1, real `planUpdate` invocation on 2026-10-28 confirmed the unchanged-installed and committed-deletion transitions. T2, the existing `installed-copy-removed` and `hand-deleted-copy` fixtures cover those transitions for a retired workflow file. B inspected those fixtures but did not execute them in this investigation. Describe them as existing coverage, not a new end-to-end result from B.

**R4 — A blanket UUID-directory refusal exceeds the demonstrated failure class.** The evidence identifies a root session scratchpad, not every UUID-named directory as invalid release content. The proposed scratchpad and Python-cache ignore rules plus removal of the tracked artifacts address the observed inputs. Evidence: T2, additions in `ec649c713`, 2026-10-18; T1, both proposed ignore rules matched the reported paths in scratch on 2026-10-28. No demonstrated failure requires another release policy check.

Other #461 mechanisms: none.

## Split

none.

Final position: **D-a:** no new guard; use existing preservation after wiring. **D-b:** both suites through existing `test:homepage-design`, delete red 2 with its already-wired cover named. **D-c:** ship captured source and maintain it through the recorder. **D-d:** delete tracked strays and add narrow ignores, with no release-build refusal.
