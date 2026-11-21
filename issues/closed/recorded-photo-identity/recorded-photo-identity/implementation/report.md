# Implementation report: recorded-photo-identity

Slot A, serial-solo (plan U1 owns the whole leaf surface; no workers, no
sub-briefs, no count lines — grants empty, no paid or live operations).

## Commits (base 008cc39638 → head 46f8dfbdcd)

- `d05d2d2da9` test(recorded-photo-identity) — five planned cases added at
  plan.synthesis, shown red on the pre-change code; `Test-Change:` trailer
  carried (existing test file, no expectation changed).
- `46f8dfbdcd` feat(recorded-photo-identity) — the product change and the doc
  sentence.

## Changed files and reasons

- `.claude/skills/dev-build-astro/scripts/site-media-publisher.ts`
  - `poolByOutput` index beside `poolBySource` (D1).
  - Reviewed branch, after the brand lookup and before the generic throw:
    photo-record lane — `identity.replace(/^\/+/, '')` resolved against
    `poolByOutput` then `poolBySource`; `output_path` kind pins `output_hash`,
    `source_path` kind pins `source_hash`, mismatch throws
    `SITE_MEDIA_DERIVATIVE_MISSING:<identity> recorded hash … but photo-map
    <kind>_hash <expected>` (D2). The bytes at `output_path` verify against
    `output_hash` for both kinds — missing bytes, drift (`output_hash … but
    bytes at …`) and escaping paths use the pool lane's refusal shapes (D3).
    The planned item is the pool item shape under the verbatim identity, with
    `revision` = the sharing pool pick's `pool_revision` when a non-reviewed
    assignment names the same stripped identity, else `poolMap.revision` — so
    `push` dedupe emits one canonical entry in either order (D4, D5).
    `containedIdentity` and the bundle closure are unchanged (D6); the
    existing `resolveDestinations` `.webp` guard stops the re-encode
    collision (criterion 3).
- `.claude/skills/dev-build-astro/subroutines/phases/site-media-map.md`
  — `entries` bullet names the photo-record case beside bundle and brand (D7).
- `.claude/hooks/tests/site-media-publisher.test.ts` — five cases committed
  at plan.synthesis (d05d2d2da9).

## Doc updates

- `site-media-map.md` `entries` bullet extended per the plan's doc checklist;
  `site-media-publish.md`'s error table stays accurate (`SITE_MEDIA_DERIVATIVE_MISSING`
  wording unchanged in kind). No `AREA.md` touched (change is inside one
  script's lane logic, no new file or command).

## Commands run

- `akrogon run-check --name plan-tests -- bun test --isolate ./.claude/hooks/tests/site-media-publisher.test.ts`
  — exit 1, 45 pass / 5 fail on `008cc39638` + test commit `d05d2d2da9`; all
  five new cases red for the missing lane, all existing cases green.
  `check plan-tests: 1 implementation/check-plan-tests-1795246865332-1482377.log`
- `akrogon run-check --name impl-tests -- bun test --isolate ./.claude/hooks/tests/site-media-publisher.test.ts`
  — exit 0, 50 pass / 0 fail on head `46f8dfbdcd`.
  `check impl-tests: 0 implementation/check-impl-tests-1795246985864-1514264.log`
- `akrogon verify` — `verify leaf 46f8dfbdcd: green` (covers `cheap`:
  install lock + `akrogon guard own-modules` + `bun run framework:verify:cheap`;
  full suite on a fresh checkout).
- `git fetch origin` + `git rebase origin/main` — branch already up to date
  at implement start and at implement end; base and head unchanged, no
  refresh moved.

## Criterion → proof

- C1: `a reviewed fill naming the photo-map output_path publishes the
  recorded derivative` and `… source_path …` — green on `46f8dfbdcd`
  (red on the planning run per plan.md's red record).
- C2: `photo-record fills fail SITE_MEDIA_DERIVATIVE_MISSING on hash
  mismatch, drift and unrecorded paths` — green; preserved verdicts covered
  by the existing cases named in plan.md.
- C3: `bundle copy and re-encoded managed path reaching one .webp
  destination halt SITE_MEDIA_NAME_COLLISION` — green.
- C4: `a repair fill and a pool pick sharing one source_path publish one
  canonical entry in both orders` — green.

## Known limitations

- A managed fill `/.spec/...` and a pool pick's no-slash `source_path` are
  distinct map keys by design (D4: verbatim keying); the canonical-entry
  guarantee of criterion 4 covers the shared string form only. If both forms
  co-occurred for one record, the map would hold two entries deduping onto
  one destination — the same shape the bundle alias already produces.
- A photo-record fill carries no recorded pool revision of its own; it
  publishes the current `output_path` bytes at `poolMap.revision` and does
  not warn like a stale pool pick (no revision to compare). Re-encode after
  mockup approval publishes the current recorded copy — the design's stated
  limit of 2a, now backstopped by `SITE_MEDIA_NAME_COLLISION` when the
  bundle copy shares the destination.
- `assign` hashes the bytes at `media_path` verbatim; a `/.spec/...` fill
  needs a `.spec`-bearing ancestor of `compositions_dir` to resolve — the
  same precondition the existing reviewed-fill tests rely on.
- No model-facing text changed; no re-record (design, B search). No
  credential use; `akrogon status` showed no `Missing:` lines.
</content>

## check.fix pass 1 — review-B F2 and F3 (2026-11-21)

Reviewed head `46f8dfbdcd`; repair head `f233b126aa`. B repaired F1 itself
(`d3540ef8c2` reproduction, `e5d3cf421c` fix) and handed the two test items
to A. Refresh at pass start: branch already up to date on `origin/main`
`008cc39638`.

- F3 (test expectation correction, C2): the three error assertions in the
  criterion-2 case now pin the exact assigned identity after
  `SITE_MEDIA_DERIVATIVE_MISSING`. Deliberate-break proof: substituting
  `wrong-identity` in the two photo-record throws made the case red —
  `check fix-f3-red: 1 implementation/check-fix-f3-red-1795247611609-1974741.log`.
  Break reverted, uncommitted.
- F2 (missing case, C4): the shared-key case now leaves the reviewed fill
  first and makes the ordinary pool pick's recorded hash stale, proving the
  pool assignment is refused even though its key was already planned.
  Deliberate-break proof: the review's early `seen.has(identity)` skip made
  the new assertion red — `check fix-f2-red: 1
  implementation/check-fix-f2-red-1795247605542-1974311.log`. Break reverted,
  uncommitted.
- Repair commit `f233b126aa` (test file only, `Test-Change:` trailer citing
  brief criteria 2 and 4 and review-B F3/F2).
- Proof after repair: `check fix-tests: 0
  implementation/check-fix-tests-1795247619460-1975475.log` — 51 pass / 0
  fail on `f233b126aa` content; `akrogon verify` — `verify leaf f233b126aa:
  green`.
