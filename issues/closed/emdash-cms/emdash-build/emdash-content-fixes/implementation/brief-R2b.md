# Brief R2b: stored-field correctness, corrected hero model (supersedes R2)

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/emdash-content-fixes-uR2 (retained, clean, no edits; R2 mismatched with live evidence)
Plan: /home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-cms/emdash-build/emdash-content-fixes/plan.md (D5-D6, corrected IN8, IN10)
Reviews: `../review-B.md` (F2, F4). Supersedes brief-R2, whose nested `data[sectionId]` lookup is wrong.

## 1. Goal

Proven live shape (R2 probe, unpatched fixture, GET home entry): hero fields are TOP-LEVEL data keys (`title`, `kind`, `eyebrow`, `heading`, `subheadline`, `body`, `cta_text`, `cta_href`, `blocks`); `data.hero` is absent; `data.heading` is `"Home hero heading"`. Matches build-seed (hero rows become collection fields) and `adapters.ts heroFromEntry` (top-level reads). Repair B-F2 against this shape plus B-F4.

## 2. Numbered acceptance criteria

1. When `sectionId` is `hero` and matches no map block, plan resolves the snake_cased field at the live data top level; when an existing scalar value (string, number, or boolean; objects and arrays excluded) is there, the item is `owner: emdash` with `fieldPath` `hero.<field>`, `sectionId: "hero"`, `blockKey` unset, plus collection/entryId/rev/old/new/route/kind `data`. Other unmapped sections and non-scalar top-level values stay `owner: code` with the existing reasons.
2. Apply branches on absent `blockKey` for emdash data items: it sets the value at the live top-level key (same recorded-`_rev` PUT, publish, compare, and conflict/lock/pending_draft returns as block fixes). The blocks path is unchanged.
3. Real hero proof on the unpatched L7 fixture: plan `src/data/pages/home.json` section `hero` field `heading`, apply, publish, and show the new value on the served home page. No L7 fixture or map change.
4. `listSeoOverrides`: home-URL equivalence (`base` vs `base + "/"`) applies only when the record route is `/`; other routes compare strictly against `base + route`. Real test: SEO-PUT `/about` canonical to `base + "/"`, read back, assert it is listed with `canonical_differs`.
5. All previously passing tests in `content-update.test.ts` still pass; frozen export signatures and the result union are unchanged.

## 3. Read-first list

- Landed `.../scripts/content-update.ts` (plan section/block lookup, apply blocks path, `listSeoOverrides` tail)
- R2 mismatch evidence above (live DATA_KEYS; trust but re-verify with one GET before coding)
- `../review-B.md` F2/F4 (repro JSON, required repair)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- Must land first: none (R1 is picked on the lane but touches disjoint files; this worktree predates it, which is fine).
- Owns: `.claude/skills/dev-build-emdash/scripts/content-update.ts`, `.claude/skills/dev-build-emdash/test/content-update.test.ts`. Touch nothing else.
- Plan order per data fix: map block hit → blocks path (unchanged); else `sectionId === "hero"` with scalar top-level hit → hero emdash item (AC-1, pending-draft compare check identical); else `owner: code`. Only `hero` gets top-level resolution; nothing else changes ownership.
- Apply: `blockKey === undefined` on an emdash data item selects the top-level path (`setPath` on the cloned data root with the parsed field segments). Keep the `hasPendingDraft`/`status` guards untouched.
- Scalar guard: existing top-level value must be string/number/boolean (null/undefined/objects/arrays → code). This excludes `blocks` and any future object-valued key from top-level writes.
- Canonical: `expected = route === "/" ? [base, base + "/"] : [base + route]`; list when non-null `canonStr` matches none or noIndex is true.

## 5. Do-not, reasons and exceptions

- Do not change the L7 fixture, seed, entry map, or any L7-owned file; the fix resolves live data. Exception: none.
- Do not resolve top-level fields for any section except `hero`; no other L7-defined non-block section exists, and wider guessing risks false ownership. Exception: none.
- Do not write object/array top-level values; the scalar guard prevents structural corruption (e.g. `blocks`). Exception: none.
- Do not change frozen export signatures, the result union, or receipt/verifier shapes; R1 owns the receipt path. Exception: none.
- Do not touch CLIs, verifier, flow/lock/proof/spine tests, or docs. Exception: none.
- On any conflict with the live fixture shape or the plan, return a mismatch with the observed shape instead of changing scope; only a revised brief from A authorizes that change.
- Restated: no L7 changes, hero-only top-level, scalar guard, frozen signatures and receipt shapes, owned files only, mismatch back on conflict.

## 6. Ordered steps

0. `bun install` in the worktree, re-verify the live hero shape with one GET, read the section-3 files. Advisory size: 2 files, under 12 turns.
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
