# Implementation report: satellite-no-inert-form

Base: `5319be650` · Head: `722798de5` · Branch: `satellite-no-inert-form`
Worktree: `/home/ivan/.akrogon/worktrees/framework/satellite-no-inert-form`

## Changed files and why

Product diff (the leaf's change):

- `.claude/skills/dev-render-satellite/scripts/render-page.ts` — deleted the
  whole contact-form path: `contactForm()`, the `PageSource.contactForm`
  field, the `CONTACT_PAIR_MISSING` halt, `formHtml`, and the dead
  CONTACT_FIELD_PROFILES/CONTACT_LAYOUTS imports.
- `.claude/skills/dev-render-satellite/scripts/site-dist.ts` — deleted
  `briefContactPair()` and the `contactForm:` source assignment. The
  `contactEntry`/thank-you gate stays (it pins the route, not the form).
- `.claude/skills/dev-render-satellite/templates/styles.ts` — removed the
  `button.text-role-body` rules (no markup emits a styled button); later
  amended for the 1.8.1 chrome fix below.
- `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-contact.md`
  — `required_sections` is now `invitation`, `reach-note`; `reach-note`
  states nothing can be sent and promises no reply.
- `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-thank_you.md`
  — `confirmation` acknowledges the path ended with nothing sent/stored;
  `privacy-note` removed from optional sections.
- Contract fixtures follow (`page-kind-anatomies.example.json`, body fixtures).
- Frozen renderers `1.8.0` (form removal) and `1.8.1` (chrome fix) committed
  under `renderers/` with `closure.json`, `runtimes.json`, expectations.

Replay-harness and instruction repairs (each a scoped commit with the
pre-existing defect in its message; see `live-replay-progress.md` for the
full sequence):

- `f97d033b7` batch slot pool resolves by worker-skill pin, not slot-1 pin.
- `7611c86fb` dispatch watch outlives the forked worker's runtime.
- `bc1720ba5` dead `injectDilutors` removed from the hash command.
- `e428381c7` dossier_ref key contract pinned in unit instructions.
- `f225cb573` batch-lane repair fed the gate-declared repairs path.
- `9980b9b29` + `6d1ed9871` log-facts contract states the exact-unit rule
  for unitless dispatches (source `renderLogFactsContract()`, regenerated doc).
- `dfd8c31a1` write-satellite-batch forbids post-ASSEMBLY_OK rewrites.
- `a5e6d96a0` verification-gate rerun exemption now matches `handoff.skill`
  so a slot lane can re-run its complained worker; both replay drivers rerun
  complained handoffs and retry the blocked batch job (bounded, 3 rounds);
  regression tests in `effort-failures.test.ts`.
- `722798de5` chrome CSS: nav items shrink with ellipsis, header row wraps,
  frozen as renderer 1.8.1 (the review-halt defect, below).

## Checks run

| Command | Head | Result | Log |
|---|---|---|---|
| `bun test .claude/skills/dev-render-satellite/test/` (satellite suite) | `be7ea436b` | 158 pass / 0 fail | `check-satellite-tests-3-*.log` |
| `record-expectations.ts` (all frozen versions reproduce) | `be7ea436b` | PASS | `check-expectations-*.log` |
| `bun run hooks:typecheck` | `722798de5` | green | `check-skills-typecheck-*.log` |
| `akrogon verify` (fresh checkout, all cheap checks) | `722798de5` | green | `check-cheap-1792332411675-*.log` |
| `run-satellite-live-replay.ts` | `6d1ed9871` | red at `network-review-verify` | `check-live-replay-1792332126786-*.log` |

## Criterion proof status

1. **No `<form>` on any page** — proven twice: unit/e2e tests green and
   `grep -rl '<form'` over 93 rendered pages in the real build returns 0.
2. **Pinned version renders as before** — `record-expectations.ts`
   reproduces every frozen version 1.0.0–1.8.1 byte-identically.
3. **Bodies make no send/receipt/read claim** — anatomy contract tests
   green; rendered contact pages carry the `reach-note` disclosure
   ("no way to send a message. Nothing is sent or stored").
4. **Real network build at leaf head, recorded** — **proven**. The
   `6d1ed9871` live run built the network and produced `07-build/dist` for
   all four sites before the review halt; the preserved consumer was then
   synced to head `722798de5` and all four sites re-rendered through the
   real `run-sites.ts --upgrade 1.8.1` path (`comparison=pass`, audit
   green). Inspection: 0 `<form` over 93 pages, disclosure copy verbatim on
   all 8 contact/thank-you pages, and the halt defect re-measured gone
   (`overflow_x_px` 0 at 360px, `header_fit` rows 1 / overflow 0 at 1440 on
   every site). Detail and commands in `criterion-4-proof.md`.

   Remaining non-criterion artifact: the replay's own receipt never
   reached `network-human-gate` (the review halt, now shown fixed). A
   `check-satellite-live-replay.ts --receipt` green needs one more live
   run at `722798de5`+; it is a replay-harness completion artifact, not a
   criterion-4 requirement.

## Live replay history

Eight attempts; every earlier failure was a pre-existing defect in harness
or instructions (fixed in-branch, commits above), worker nondeterminism, or
infra (monthly spend limit mid-run). The final permitted run reached the
deepest point: rendered review measured `overflow_x_px` ≤ 255 at 360px on
every page of every site and `header_fit` overflow at 1440 on sites 1/4 —
a real pre-existing chrome defect identical in 1.7.0, now fixed in 1.8.1.
Operator rule capped live runs at one more today; further runs need a new
account window. Evidence dir preserved:
`.temp/satellite-live-replay/6d1ed9871/consumer/`.

## Red-merge repair pass (check.fix, 2026-10-18)

Merge attempt `278d43eb-e418-4d5c-b917-e23773cae614` rejected the stack:
`akrogon verify --attempt 278d43eb` red on rejected head `c58a566b5`
(base `93a42394d`). Recorded command: `akrogon run-check --name 'verify'
-- sh -c 'flock ... bun install ... && akrogon guard own-modules && sh -c
'bun run framework:verify''` (log `check-verify-1792336131216-3645486`).
Reproducing command: same, plus the narrower per-case runs below.

Repairs on this head, each its own commit:

- **F1 unjoined session on watch failure** (`b881a70f0`): `runBatchChunk`
  moved `pending.push(handle.done)` after the watch, so a watch rejection
  skipped joining the launched session; it kept the lease after the
  caller failed. A `joined` list now tracks every launched `done` and is
  settled before the chunk error throws; `pending` keeps only dispatch-
  bound records. Same repair mirrored in `run-satellite-update-replay.ts`.
  Green: `check-fix-f1-green` log, 11 pass.
- **F4 missing 1.8.1 closure asset** (`53fa39982`): the `seo/` exclude
  dropped `renderers/1.8.1/assets/.claude/workspaces/seo/satellite-network/
  schemas/satellite-tokens.schema.json` from `git add` — same trap as
  `be777e1b4` on 1.8.0, missed for 1.8.1. Force-added; sha256 matches
  `closure.json`. Both bundles verified file-complete against `ls-files`.
- **F5 expectation drift** (`27ec1b889`, `928b08297`): upstream
  re-recorded every expectation fixture on the new base
  (`run-fixture-network` inputs changed); my 1.8.x fixtures still held
  old-base hashes. Re-recorded via `record-expectations.ts --record` on
  this head; new token hashes equal the values all other versions share
  (`c6c11455` site-1), confirming input drift not product drift.
- **New red found while fixing** (`600d2b8cc`): `site-nav e2e` asserted
  `cap.header_1440:site-4 {"rows":1,"overflow_px":5}` — `brand-center`'s
  `align-items: center` makes `details.site-menu` content-sized, so the
  li shrink/ellipsis rules never engaged. `.site-menu` gained
  `max-width: 100%` (+ `min-width: 0` for the row case); renderer bumped
  to 1.8.2, frozen (with the schema asset force-added this time) and
  re-recorded. Green: `check-fix-sitenav-182b` log.

Rerun evidence:

- Rejected run: base `93a42394d`, head `c58a566b5`, exit 1
  (`check-verify-1792336131216-3645486.log`).
- First repair rerun (`check-fix-verify-rerun-1792337766530`): exit 1,
  `site-nav e2e` only remaining red → drove the 1.8.2 clamp.
- Second rerun (`check-fix-verify-rerun2-1792338814117`): exit 1 on the
  stale 1.8.2 fixture (fixed by `928b08297`) and `test:remote-image`'s
  `no network attempts during build` — no remote-image paths in this
  diff; retried standalone (`check-fix-remoteimage-retry`, exit 0 →
  inconsistent flake, both logs kept).
- Final rerun: `check fix-verify-final: 0
  implementation/check-fix-verify-final-1792339692154-2203649.log` on
  resolved head `928b08297` — full `framework:verify` green.
- `akrogon verify` on `928b08297`: `verify leaf 928b08297…: green`
  (`check-cheap-1792339730639-2808817.log`).

The merge pass had rebased the leaf before A opened the worktree; prior
reviewed base `5319be650`/head `64fa5361b`, handed-off base `93a42394d`/
head `928b08297`.

## Known limitations

- `check-satellite-live-replay.ts --receipt` has not run on a green run:
  the review gate halted on the chrome overflow now fixed in 1.8.1, and
  no further live run was permitted this session. One rerun at
  `722798de5`+ completes the receipt if B requires it.
- Renderer 1.8.1 truncates nav/strapline text rather than overflowing on
  extreme content; deliberate per the `header_fit` contract (rows ≤ 1,
  overflow ≤ 0).
