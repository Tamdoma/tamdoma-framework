# Brief R2: stored-field correctness (hero ownership + canonical audit)

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/emdash-content-fixes-uR2
Plan: /home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-cms/emdash-build/emdash-content-fixes/plan.md (D5-D6, repair IN8, IN10)
Reviews: `../review-B.md` (F2, F4). This brief repairs both; both live in the library.

## 1. Goal

Stored page fields outside `blocks` (hero) must stay EmDash-owned (B-F2), and non-home canonicals pointing at home must be listed (B-F4). Unit owns the library and its proof test.

## 2. Numbered acceptance criteria

1. When `sectionId` matches no map block, plan resolves the field against the live entry data section object (`data[sectionId]`); when the field path exists there, the item is `owner: emdash` with `fieldPath` `<sectionId>.<field>`, `sectionId` set, `blockKey` unset, plus collection/entryId/rev/old/new/route/kind `data`. Genuinely absent sections stay `owner: code`.
2. Apply branches on absent `blockKey`: it sets the value under the live `data[sectionId]` object (same recorded-`_rev` PUT, publish, compare, and conflict/lock/pending_draft returns as block fixes). No `blocks`-only assumption remains on the apply path.
3. Real hero proof on the unpatched L7 fixture: plan `src/data/pages/home.json` section `hero` field `heading`, apply, publish, and show the new value on the served home page (or read-back when the route does not render it, with the reason asserted in-test). No L7 fixture or map change.
4. `listSeoOverrides`: home-URL equivalence (`base` vs `base + "/"`) applies only when the record route is `/`; other routes compare strictly against `base + route`. Real test: SEO-PUT `/about` canonical to `base + "/"`, read back, assert it is listed with `canonical_differs`.
5. All previously passing tests in `content-update.test.ts` still pass; frozen export signatures and the result union are unchanged.

## 3. Read-first list

- Landed `.../scripts/content-update.ts` (plan section/block lookup, apply blocks path, `listSeoOverrides` tail)
- L7 model: `.../scripts/build-seed.ts:421-460` (hero stored on entry data), `.../scripts/fill-local.ts:244-265` (hero excluded from map blocks)
- `../review-B.md` F2/F4 (live repro JSON, required repair)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- Must land first: none (lane HEAD has all units).
- Owns: `.claude/skills/dev-build-emdash/scripts/content-update.ts`, `.claude/skills/dev-build-emdash/test/content-update.test.ts`. Touch nothing else; R1 owns the receipt path.
- Inspect the live shape first: GET a home entry on a scratch fixture and confirm where hero fields live (`data.hero.*` expected) and their snake_case keys (L7 `toFieldSlug` converts camelCase; mirror the existing `parseFieldPath` conversion for the hero lookup).
- Plan order per data fix: map block hit → blocks path (unchanged); else live `data[sectionId]` record hit with resolvable field → hero-style emdash item (AC-1); else `owner: code` with the existing reasons. Pending-draft compare check applies to hero items identically.
- Apply: `blockKey === undefined` on an emdash data item selects the data-section path; reuse the same PUT/publish/compare flow and error mapping. Keep the `hasPendingDraft`/`status` guards untouched.
- Canonical: `expected = route === "/" ? [base, base + "/"] : [base + route]`; list when `canonStr` matches none (non-null) or noIndex is true.

## 5. Do-not, reasons and exceptions

- Do not change the L7 fixture, seed, entry map, or any L7-owned file; the fix resolves live data, and L7 changes would strand the merged leaf. Exception: none.
- Do not change frozen export signatures, the result union, or receipt/verifier shapes; R1 owns the receipt path. Exception: none.
- Do not touch CLIs, verifier, flow/lock/proof/spine tests, or docs. Exception: none.
- Do not handcraft map or entry JSON; all proof runs against the real fixture over REST. Exception: none.
- On any conflict with the live fixture shape or the plan, return a mismatch with the observed shape instead of changing scope; only a revised brief from A authorizes that change.
- Restated: no L7 changes, frozen signatures and receipt shapes, owned files only, real fixture only, mismatch back on conflict.

## 6. Ordered steps

0. `bun install` in the worktree, then read the section-3 files and probe one live home entry. Advisory size: 2 files, under 12 turns.
1. Write the AC-3 hero test and AC-4 canonical test first, red.
2. Implement AC-1/AC-2/AC-4 in the library to green; run the whole C1 file (AC-5).
3. Run the section-7 commands; paste results. Commit only the two owned paths.

## 7. Commands

```bash
bun test ./.claude/skills/dev-build-emdash/test/content-update.test.ts
export AKROGON_BASE=27827b928e2781cbdd8afd4a8c354464123a72a9
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Run only these; A runs the full suite. The C1 file takes minutes (two fixture setups).

## 8. Done-when, evidence and report

Done when AC 1-5 hold, the section-7 commands pass, and only the two owned paths are committed. Report the commit ID, paste command results with wall time, link each AC to its test, and fill these lines:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
