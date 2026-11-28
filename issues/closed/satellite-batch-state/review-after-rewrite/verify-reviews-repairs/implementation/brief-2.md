# Sub-brief 2: U2 verify gate + repair briefs (wave 1)

Worktree: /home/ivan/.akrogon/worktrees/framework/verify-reviews-repairs-u2
Creation commit: 46d6aa0cbd6c3c93e75981c5d4eae33d55cf3b1f
Owned paths (edit nothing else): `.claude/skills/write-satellite-content/scripts/verify-network.ts`, `.claude/skills/write-satellite-content/data/page-brief.schema.json`, `.claude/skills/write-satellite-content/subroutines/phases/verify.md`
No prerequisite. No shared test resource.

## 1. Goal

Implement plan decisions D4, D5, D6 (verify.md half): the `VERIFY_COPY_REVIEW_DUE` halt in `verify-network.ts` and the `copy_findings` structured field in repair briefs. Done-criteria 2 and 4.

## 2. Numbered acceptance criteria

1. `bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts` passes fully, including the three red tests in the `copy cycle bound` describe:
   - R1: a stale entry halts `VERIFY_COPY_REVIEW_DUE` naming only the due page, printing `unit_ids: <list>`, before the verdict gate, writing no `repairs.json`, no copy state file; correcting the entry returns the run to `VERIFY_COPY_VERDICT_MISSING`, then a pass verdict passes; deleting the record is the silent no-record path.
   - R2: while buckets hold a script finding, no `VERIFY_COPY_REVIEW_DUE` appears and the run emits findings (exit 0).
   - R3: routed copy findings land in `briefs/repairs/<slug>.json` as `copy_findings` — one item per finding with `finding`, `direction`, `passage`, `colliding: [{site_id, slug, passage}]` (other members only); briefs validate against `page-brief.schema.json` (the gate itself halts `REPAIR_BRIEF_SCHEMA_INVALID` otherwise).
2. All 194 pre-existing tests in that file keep passing — the halt fires only when a record file exists, and the fixtures carry none.
3. `phases/verify.md` gains the review-due step per section 6 below.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` (reread before editing)
- `.claude/skills/write-satellite-content/scripts/verify-network.ts` — `main` (~line 2494): the copy block order `collectCopyEvidence` → evidence write → `networkTextFindings` → `copyCycleEntry`/`loadCopyCycle`; `addCopyRepairs` (~2251); `repairBrief` (~2369); the brief composition loop in main (`for (const bucket of buckets.values())`).
- `.claude/workspaces/seo/satellite-network/lib/copy-review.ts` — the reader: `copyReviewDue(networkId, siteIds)` returns `{kind:'no-record'}` or `{kind:'checked', due}` of `<site>/<slug>` keys; import path from verify-network is `'../../../workspaces/seo/satellite-network/lib/copy-review'` (check the exact relative depth against sibling imports in verify-network.ts).
- `.claude/skills/write-satellite-content/data/page-brief.schema.json` — `additionalProperties: false`; existing `direction` object for shape reference.
- The three red tests in `.claude/skills/write-satellite-content/test/verify-network.test.ts` inside `describe('copy cycle bound')` (R1/R2/R3, plus the `writeCopyReviewRecord`/`copyReviewPath` helpers). Read them — they pin the exact semantics.
- `.claude/skills/write-satellite-content/subroutines/phases/verify.md` — the phase subroutine to extend.

## 4. Change list and needed interfaces

- `.claude/skills/write-satellite-content/scripts/verify-network.ts`:
  - Import `copyReviewDue` from the workspace lib (match the import style of `networkArtifactRoot` and friends already imported there).
  - In `main`, inside the `if (sites.length > 0)` block, immediately after `networkTextFindings(buckets, fieldRepeats, sites, compared as CollectedNetworkText);` and before `const entry = copyCycleEntry(networkId);`: call `copyReviewDue(networkId, affected)`. When the read is `{kind:'checked', due}` with `due.length > 0` AND `buckets.size === 0`, throw `haltErr` with a line of form `VERIFY_COPY_REVIEW_DUE: <site>/<slug> <site>/<slug>…; unit_ids: <comma-separated due list>` (due entries space-separated in the first segment, comma-separated after `unit_ids: `). `{kind:'no-record'}` proceeds silently. No state write precedes the halt — the halt throws before `loadCopyCycle`/`persist`, which is already the case structurally since you insert before them.
  - `copy_findings` in repair briefs: in `addCopyRepairs`, alongside the existing `cross_site_copy_review` string item, record per-unit structured entries into a `Map<string, {finding: string, direction: string, passage: string, colliding: {site_id: string, slug: string, passage: string}[]}[]>` keyed by unit id `<site>/<slug>` — finding text verbatim, the member's own direction/passage, and `colliding` carrying every other member of `entry.pages` with its site_id/slug/passage. Pass the map into the brief composition: `repairBrief` gains a parameter (or main threads it into the brief after construction — pick the smaller diff consistent with the file's style) so a page-unit brief carries `copy_findings` exactly when the map has entries for its unit. The display/chrome early returns never carry it. Keep the existing string item untouched — the field is additive.
  - `affected` is already computed in main (`const affected = affectedSites(inputs.ledger, inputs.config)`); pass it, not all ledger sites.
- `.claude/skills/write-satellite-content/data/page-brief.schema.json`: declare `copy_findings` as an optional array property; item: object with required `finding` (string), `direction` (string), `passage` (string), `colliding` (array of objects with required `site_id`/`slug`/`passage` strings), `additionalProperties: false` on the item and on the colliding members. Do not add it to `required`. Do not bump `_schema_version`.
- `.claude/skills/write-satellite-content/subroutines/phases/verify.md`: add the review-due step: when collect or a rerun exits naming `VERIFY_COPY_REVIEW_DUE`, dispatch `write-review-copy` through the canonical Skill lane with a handoff naming phase `content-verify`, NO `route` key, `writer_brief_path`/`writer_brief_section` matching the `content-review` phase inputs (`/.claude/skills/write-satellite-content/kit/quickref.md`, section `Writing brief`), and `inputs.unit_ids` exactly the printed list; after the review's completion, rerun the same gate command as the next step (the review's pass advances nothing). Place it with the existing verdict/judgment steps and cross-reference the halt name.
- Interfaces consumed unchanged: `copyReviewDue` signature, the `Bucket`/`CopyFindingOutcome` shapes already in the file.

## 5. Do-not, reasons and exceptions

- Do not edit any test file. Red planned tests are the proof; a red that persists once your code is right is a mismatch returned to A. Exception: none.
- Do not reorder `networkTextFindings` above `collectCopyEvidence` — the design settles the evidence write as harmless (held dissent recorded). Exception: none.
- Do not make the halt fire when buckets are non-empty — repairs run first (design L3). Exception: none.
- Do not change the existing `cross_site_copy_review` string item format — other consumers read it. Exception: none.
- Do not bump the schema version or make `copy_findings` required. Exception: none.
- Do not touch `prepare-briefs.ts` or any harness script — other units own them. Exception: none.
- Never run any `git stash` subcommand (shared stash across worktrees). To set work aside, commit it as WIP and before returning `git reset --soft <creation commit>` and make the unit's one commit. No exceptions.
- Restated: return a mismatch with evidence instead of changing scope or an interface; the only exception is a revised brief from A.

## 6. Ordered steps

Advisory size: about 3 files, under 35 turns.

1. Read the three red tests and the copy block in main. Implement the review-due halt (criteria R1/R2). Run `akrogon run-check --name u2-verify -- bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts` — expect R1/R2 green; R3 still red.
2. Implement `copy_findings` in `addCopyRepairs`/`repairBrief` plus the schema declaration (criterion R3). Rerun the same command — expect the whole file green.
3. Edit `phases/verify.md` (step contract, no executable proof).
4. Make the unit's single commit on top of the creation commit and return.

## 7. Commands

Setup first (once): `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`
- `akrogon run-check --name u2-verify -- bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts`

Cite the `check <label>: <exit> <path>` line in your report. Never run `akrogon verify` or the full test suite. Note: other test files (client-voice-spine, prepare-briefs etc.) will go red after your halt lands — that is expected and belongs to a later unit; you run only the command above.

## 8. Done-when, evidence and report

verify-network.test.ts fully green with cited check lines. One commit. Report the commit id.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
