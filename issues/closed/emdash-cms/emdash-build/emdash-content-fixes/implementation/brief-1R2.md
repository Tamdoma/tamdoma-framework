# Brief 1R2: genuine plan-time pending_draft via revisions-enabled seed (supersedes 1R)

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/emdash-content-fixes-u1 (retained, U1 commit is HEAD, 1R made no edits)
Plan: /home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-cms/emdash-build/emdash-content-fixes/plan.md (D5-D6; IN1-IN2)
Criterion: brief C1 bullet "An entry whose GET .../compare shows hasChanges: true at plan time is recorded as returned_for_review with reason pending_draft."

## 1. Goal

Supersedes brief-1R, whose restore mechanism is dead on these collections (verified: legacy restore resets the draft pointer; worker mismatch F1-F4 accepted). Proven ground truth from EmDash 1.0.1 source: the runtime stages PUT data into a draft revision only when the collection's `supports` includes `revisions`; L7's `build-seed` emits `supports: ["seo"]`, so no REST call can stage a draft on the verbatim L7 fixture. This remainder proves the guard on the L7 fixture with one additive, disclosed deviation: a private scratch fixture whose `seed/seed.json` adds `revisions` to one collection's `supports` before fill. All draft/compare/publish behavior on it is genuine EmDash.

## 2. Numbered acceptance criteria

1. `planContentFixes` records an entry with plan-time `compare.hasChanges === true` as `{owner:"emdash", status:"returned_for_review", reason:"pending_draft", collection, entryId, rev, fieldPath, oldValue, newValue, dataPath, field}` (both SEO and data paths), issuing no PUT/POST.
2. `applyContentFix` returns a plan-time returned item as-is with zero new requests; for a plannable item it re-checks `GET compare` first and returns `pending_draft` with only that GET logged when true.
3. `setupContentFixture` gains an optional seed patch applied to `<project>/seed/seed.json` after build-seed and before fill-local, e.g. `setupContentFixture(opts?: { seedPatch?: (seed: Record<string, unknown>) => void })`. Default behavior is byte-identical to now.
4. The pending-draft test builds its own patched fixture (add `revisions` to exactly one collection's `supports`), then genuinely: `PUT {data,_rev}` without publish → `GET .../compare` shows `hasChanges: true` → `planContentFixes` yields AC-1 → `applyContentFix` yields AC-2 with an empty log → `POST .../discard-draft` → compare `false`. A comment in the test discloses the one-flag deviation and why (L7 emits seo-only; EmDash stages drafts only on revisions collections). No fabricated flags anywhere.
5. The full `content-update.test.ts` passes; all other tests keep the unpatched fixture and prove the seo-only production behavior.

## 3. Read-first list

- U1's `.../scripts/content-update.ts`, `.../test/content-update.test.ts`, `.../test/helpers/content-fixture.ts`
- `.../scripts/build-seed.ts` (`seed/seed.json` setup seed with `collections[].supports`; dev-bypass applies it via `loadSeed`/`applySeed`)
- EmDash source `src/emdash-runtime.ts` (`handleContentUpdate` draft branch, gated on `supports.includes("revisions")`)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- Must land first: none (U1 commit is HEAD of this worktree).
- Owns: `.claude/skills/dev-build-emdash/scripts/content-update.ts`, `.claude/skills/dev-build-emdash/test/content-update.test.ts`, `.claude/skills/dev-build-emdash/test/helpers/content-fixture.ts`. Touch nothing else.
- Patch point: `<project>/seed/seed.json` `collections[]` entry for the test's collection: append `revisions` to its `supports` array. Patch after build-seed, before fill-local, inside `setupContentFixture` when `opts.seedPatch` is given. `fill-local` and the test server share localId `emdash-src`, so one patch covers both.
- With revisions on, PUT stages the draft (live untouched), returns a new `_rev`, and publish promotes; `validateSeed` must accept the flag (verify live; mismatch with the refusal if not).
- Note: admin GET overlays draft data onto `item.data`; in the draft case assert the return, not which value `oldValue` holds.
- Keep frozen export signatures and the `ContentFixResult` union unchanged; unit 2 reads the `PlannedContentFix` union from the landed tree.

## 5. Do-not, reasons and exceptions

- Do not fabricate draft state (no hand-set flags, no SQL, no hand-edited map); the draft must come from a real PUT on a revisions-enabled collection. Exception: none.
- Do not patch the committed fixture or the shared default path; only the private test fixture carries the flag. Exception: none.
- Do not move other tests to the patched fixture; they prove production (seo-only) behavior. Exception: none.
- Do not change frozen export signatures or the result union. Exception: none.
- On any conflict with the live fixture or plan, return a mismatch with evidence instead of changing scope; only a revised brief from A authorizes that change.
- Restated: genuine PUT-staged draft only, private patched fixture only, other tests untouched, frozen signatures, mismatch back on conflict.

## 6. Ordered steps

0. Read the section-3 files; dependencies are installed. Advisory size: 3 files, under 10 turns.
1. Add the `seedPatch` hook to the helper (AC 3).
2. Rewrite the pending-draft test first, red (AC 4).
3. Implement AC 1-2 in the library to green; run the whole file (AC 5).
4. Run the section-7 commands; paste results. Commit only the three owned paths.

## 7. Commands

```bash
bun test ./.claude/skills/dev-build-emdash/test/content-update.test.ts
export AKROGON_BASE=27827b928e2781cbdd8afd4a8c354464123a72a9
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Run only these; A runs the full suite. The test takes minutes (two fixture setups in one file).

## 8. Done-when, evidence and report

Done when AC 1-5 hold, the section-7 commands pass, and only the three owned paths are committed. Report the commit ID, paste command results with wall time, link each AC to its test, and fill these lines:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
