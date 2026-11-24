# build-input-truth: slot B rebuttal

Disagreements only. Code re-read at HEAD cd021adb3d on 2026-11-23.

## RB1. Q3 option 3a misstates my note and keeps the defect representable

The merge says `built_at` leaves `required` but stays declared in `build-record.schema.json`, and stays in the `BuildRecord` type as optional. My note deletes it from both.

Evidence:
- The schema validates on write only. Its sole importer is `build-record.ts:11`, used once in `writeBuildRecord` (`:118`). A grep for `build-record.schema` and `buildRecordSchema` under `.claude` finds no other code user.
- `parseBuildRecord` (`build-record.ts:144-177`) checks by hand and copies named keys, so a committed or live record that still carries `built_at` parses after the `requireString` line goes. The declared property protects no read.
- Q1 is different. `weave-manifest.schema.json` validates on read (`assemble-page.ts:726`, `verify-network.ts:392`), which is why the optional property is needed there.

Consequence: with the property declared and the type optional, any of the three writers, or a new one, can keep stamping the clock with no type error and no write halt. Every test helper literal that sets `built_at` also keeps compiling, so the "one line out of each literal" deletion never happens. Deleting the property and the type field turns a stray stamp into a compile error and a write-time schema halt. No fixture cost follows, because no reader validates against the schema.

Ask: 3a reads "remove from the type, the schema `required` list and the schema property".

## RB2. Q1 line "assemble-page.ts and verify-network.ts manifest writes also use write-if-changed (C)" adds code that never skips

Evidence:
- `assemble-page.ts` has no `atomicWriteIfChanged`. It defines only `atomicWrite` (`:206`). Adopting C's line means a third copy of the helper, or a new shared one.
- Assemble moves the re-assembled page to the end of `pages`: `[...manifest.pages.filter((page) => page.slug !== slug), manifestEntry]` (`:739`). The bytes change on every call unless the page was already last. Assemble also runs only because a body changed.
- Verify's manifest write (`verify-network.ts:1266`) sits inside `if (appliedSwaps.length > 0)` (`:1217`). It runs only on a real swap.

Consequence: a third helper copy and two branches that cannot be reached with equal bytes. Only finalize rewrites sites that did not change, so only finalize needs the helper. Drop the sub-bullet.

## RB3. Point 2, Q2 order: a recommendation, not `blocked-by`

Evidence:
- With no cycle, the default render targets are every config site: `const targets = siteIds ?? affectedSites(ledger, config)` (`render-sites.ts:617`, `update-cycle.ts:143-148`). The blueprint runs `content-finalize` before `network-build`, so a finalize followed by the default build rebuilds every site and the Q2 check passes with Q1 unmerged.
- Only an explicit `--sites` subset leaves stale sites. That is the #861 case, which approval refuses today. Q2 alone moves that refusal to the build exit.
- Q2's two proof cases (an input edit on a built site halts and names the key, a fresh network passes) use no Q1 code.

Consequence of `blocked-by`: the operator-facing fix waits on a merge it does not need, and the brief allows only a real dependency.

## RB4. Point 3, Q2 shared function: keep the dist check in it

Evidence:
- The dist rule exists twice today beside the two `staleBuildInputs` calls: `resolve-gate.ts:107-112` and `preflight/index.ts:74-76`. C's version adds two more input callers and leaves both dist copies in place, so 3a is half met.
- The ledger leg holds at the build exit. The completed `site-render` entry with `output_hash` is appended inside the per-site loop (`render-sites.ts:969-976`), before the comparison call (`:1062`).

Limit of my version: approval's third leg, the audited dist hash (`readAuditedDistHash`, `resolve-gate.ts:106`), stays in approval only.

Consequence of C's version: a hand-edited dist passes prep, and the next change to the dist rule must be made in two files.

## RB5. Point 5, leaf count: three

Q1 and Q3 share no file, no fixture and no proof. Q1 touches `write-satellite-content` scripts, two schemas and content tests. Q3 touches `build-record.ts`, three writers and record literals in render, deploy, approval and audit test helpers. One leaf puts both red surfaces in one verify, so a red in either holds the other fix. Map rule 5 also keeps a change to recorded state in its own leaf.

## No view

Points 1, 4 and 6: I agree with the merge as written.
