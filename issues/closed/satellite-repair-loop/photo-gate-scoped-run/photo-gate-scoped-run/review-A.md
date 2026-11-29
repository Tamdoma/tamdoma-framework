# Review A: photo-gate-scoped-run

Base: d49723a83f53bb7a3cbb2ab72c7bc13d62c876df. Reviewed head: 33616b48f077e0d6c0f5ce60756de3af29aaffdc (two commits: fa684764ed test commit, 33616b48f0 product).

## Verification evidence

- Suite: `bun test ./.claude/skills/dev-render-satellite/test/photo-gate.test.ts` — 29 pass 0 fail on head (`check impl-pg-suite: 0`, kept log beside this file).
- `akrogon verify` on the reviewed head — `verify cheap: 0`, leaf green (`check-cheap-1795896888449-2302645.log`). The earlier red cheap receipt (`check-cheap-1795896803238-2275645.log`) was caused inside the leaf's diff (version literal in the scanned bullet list), repaired in the same pass; the repair is recorded in plan.md Implementation notes.
- `skills:typecheck` and `lint` green (`check impl-typecheck: 0`, `check impl-lint: 0`).
- Red-first evidence recorded in plan.md: `pg-c1-red`, `pg-c1ask-red`, `pg-c2-red2`, teeth `pg-t1-teeth`, `pg-t2-teeth`, `pg-t3-teeth`, `pg-t3b-teeth` — all present in the implementation folder.

## What I checked

- Whole diff `d49723a83f...33616b48f0` read file by file (photo-gate.ts, photo-gate.test.ts, render-fixture-run.ts, photo-gate.md, quickref.md).
- Grep for leftover consumers of the removed outputs: no `requestPath` consumer anywhere after the diff; the only `requestPath` hit left is the optional dead interface field in `operator-photos-e2e.test.ts` (costless, plan D3 accepted it). No `photo-request.md` reader anywhere (there never was one — the point of the leaf).
- Behavioral trace: package-era sites fall through `!versionLt(version, PACKAGE_MIN_RENDERER) continue` — folders, stdout print, photos.json only; pooled lanes untouched textually (suite green confirms). `commitPackageFavicon`/`prepareSiteDist` exports intact for `render-sites.ts`/`render-bundle-entry.ts`.
- Deleted expectations: the package leg of package-era criterion 2 — deletion cites its reason inline and in D7, matching the brief's own instruction ("tests that asserted gate-written package preview or favicon are deleted as false expectations"). Batch judged as a batch: accepted.
- The rewind test models the criterion's state (package present, no build record — same shape F4 uses) and asserts absence after ask and after done, plus placement completing with `_content_hashes` — catches criterion 2's failure.
- The criterion-1 rewrite asserts stdout before files, the left-alone sentinel, and both folder presence and ineligible-page exclusion on stdout — catches criterion 1's failure.
- `render-fixture-run.ts` consumers (`favicon-e2e`, `operator-photos-e2e`, `fixture-once`, `run-render-sites`) do not read `requestPath`; the edit is behavior-preserving.
- Test-Change trailers: present on both commits touching test paths, citing the brief lines.

## Findings

### Fixes

**F1 — SKILL.md still documents gate behavior this leaf removed.**
`.claude/skills/dev-render-satellite/SKILL.md` (Site Design Package section) still says "Photo-gate previews use the package without photos." — false after this leaf: no gate run renders package previews anymore; prepare mode is now exercised only by the save check on copies. The same section's photo-gate line says the gate completes package-less sites "writing folders, the request and `photos.json` only" — the request is no longer written anywhere (it is stdout-printed). Realistic source: the leaf itself removed the behavior; any agent reading the skill contract (the doc a render/dispatch session reads first) learns a preview artifact exists for placement on designed sites and looks for files that are never written. Consequence today: wrong operating instructions for exactly the repair flow this leaf is about. Criterion/gap hit: brief criterion 4's class (docs describing the removed package preview) plus the implement rule "updates any doc the diff makes stale" — SKILL.md is such a doc and plan.md's doc checklist missed it.

**F2 — `photo-request.md` is still named in both docs criterion 4 covers.**
`photo-gate.md` step 2 ("No `photo-request.md` file is written") and `quickref.md` line 18 ("(no `photo-request.md` file)") name the file the criterion says the docs must not name. Criterion 4's text is absolute — "name no `photo-request.md`" — and a doc rule of this repository is to document current state, not modification history; a negative mention of a file that never exists is a dead artifact reference. Hit: brief done-criterion 4 by its plain reading. Repair is trivial rewording (drop the parenthetical negatives; the positive stdout-print statements already carry the meaning).

### Nits

None held.

### Model-choice readings

None in this leaf — no model-choice criteria.

### Doc behavior statement

Documented behavior changed in this leaf (the gate's outputs and the placement instructions); the two owned docs were updated, but SKILL.md was missed — see F1.

## Verdict

`fix` — F1 and F2 are small, mechanical and confined to documentation.
