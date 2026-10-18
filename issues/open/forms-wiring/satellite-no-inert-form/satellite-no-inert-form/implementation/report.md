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

## Known limitations

- `check-satellite-live-replay.ts --receipt` has not run on a green run:
  the review gate halted on the chrome overflow now fixed in 1.8.1, and
  no further live run was permitted this session. One rerun at
  `722798de5`+ completes the receipt if B requires it.
- Renderer 1.8.1 truncates nav/strapline text rather than overflowing on
  extreme content; deliberate per the `header_fit` contract (rows ≤ 1,
  overflow ≤ 0).
