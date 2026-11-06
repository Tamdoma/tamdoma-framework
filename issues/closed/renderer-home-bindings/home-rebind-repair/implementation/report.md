# Implementation report: home-rebind-repair

Base: `4da0823d9c` (rebased from `c72ccbe0df` at pass start; one conflict in `design-instructions.test.ts`, adjacent insertions with the upstream `arrangements` test — both sides kept). Committed head: `183c37ff9b`.

## Changed files and reasons

- `.claude/skills/design-satellite-homepage/scripts/design-prep.ts` — rebind trigger before request routing and the allowance block (D2/D3): eligibility `readPackage !== null && build-record exists`; sidecar read on `/`-route sites (`INPUT_MISSING` naming `04-content/home-display.json`, `HOME_DISPLAY_INVALID` propagates via `parseHomeDisplay`); arms = absent/non-string/unreadable `templates.home`, missing `{{{display.lines}}}`, or a decoded TEXT_NODE equal to the trimmed sidecar headline or line. Rebind unit `repair = {kind:'rebind', reasons, revision: rev+1, repairs_used: verbatim}`, `cycle`/`repairsUsed` verbatim, allowance skip, request files unconsumed, operator-consume guarded to `repair === null` (D4/D2). `writeSpec` only when the handoff was (re)written (D5). `renderer-upgrade.json` admission = config-order state rule `package || emitted unit` + build record + `versionLt` (D6 + the note below); `RENDERER_UPGRADE_INVALID` halt unchanged. `readPackage` surfaces `templates.home` loosely; sitemap loaded once and reused for `contact_profile`.
- `.claude/skills/design-satellite-homepage/scripts/check-design-instructions.ts` — `REPAIR_KEYS` gains `'kind'` (D1).
- `.claude/skills/design-satellite-homepage/subroutines/units/site-design.md` — `repair` field list names optional `kind`; reading-inputs prose states the bound hero (`{{page.title}}` cover headline, `{{{display.lines}}}` beside it, never literal display copy) (D8).
- `.claude/skills/design-satellite-homepage/subroutines/repairs/site-design-repair.md` — `kind: rebind` scope paragraph (hero-only change; `check-site-design.ts` applies) (D8).
- `.claude/skills/design-satellite-homepage/test/design-prep.test.ts`, `test/design-instructions.test.ts` — committed at plan (`edc51b5bb2`, Test-Change trailers on that commit).

## Worker execution

- Wave 1, two units in parallel, each in a detached worktree at `edc51b5bb2`.
- U1 (prep behavior): commit `77277441d6`, targeted `check u1-design-prep: 0 check-u1-design-prep-1793810058907-3226573.log` (47 pass).
- U2 (instruction surface): commit `972b5d7197`, targeted `check u2-design-instructions: 0 check-u2-design-instructions-1793809593521-3209268.log` (19 pass).
- Both cherry-picked clean onto the lane; both worker worktrees removed.
- U1 returned admission as `package || emitted unit` rather than the plan's package-only rule. Removing the arm myself turned the two committed chrome-migration tests red (`check home-rebind-prep-final: 1 check-home-rebind-prep-final-1793810155081-3231538.log` — 45 pass / 2 fail): a redesign emitting on a built, package-less site must list so its new package renders on the current renderer. Arm restored and the plan's D6 refined in an Implementation note; lane commit `183c37ff9b`.

## Criterion proofs (committed head `183c37ff9b`)

- `check home-rebind-prep-head: 0 check-home-rebind-prep-head-1793810223583-3241625.log` — `bun test ./.claude/skills/design-satellite-homepage/test/design-prep.test.ts`: 47 pass / 0 fail. Covers C1 (state admission incl. pooled/at-version exclusions), C2 (one rebind past allowance with pending review kept pending, verbatim `cycle`/`repairs_used`, byte-identical rerun, request routed after save, compliant site gets none), C3 (re-dispatch of a still-failing rebind output, `INPUT_MISSING`/`HOME_DISPLAY_INVALID` halts).
- `check home-rebind-instructions-head: 0 check-home-rebind-instructions-head-1793810224752-3246062.log` — `bun test ./.claude/skills/design-satellite-homepage/test/design-instructions.test.ts`: 19 pass / 0 fail. Covers C4 (`repair.kind` spec gate + hero-shape/rebind-scope instruction tokens; fenced `SITE_PACKAGE_RULES` equality unchanged) and the C2 part of the spec gate.
- `akrogon verify` on `183c37ff9b`: `verify leaf 183c37ff9b5d27491597935857638ec1280dd096: green` (all `checks` commands on a fresh checkout).

## Refreshes

- Pass start: `c72ccbe0df` → `4da0823d9c`; one rebase conflict (adjacent test insertions), resolved keeping both sides. No test semantics changed.
- Post-implementation: fetch showed branch already at `origin/main` tip; no second rebase needed.

## Known limitations / unverified criteria

- Unparseable sidecar JSON reports `INPUT_MISSING` (mirrors render-side `readJsonFile`, one code for absent and unparseable); a schema-invalid sidecar surfaces `HOME_DISPLAY_INVALID` as designed.
- Criterion 3's "standard save check applies" is traced, not executed end-to-end: `site-design-repair.md` routes every repair through `check-site-design.ts` and the rebind is an ordinary repair handoff shape; no paid designer rebind runs in tests (hand-written fixtures only, per the design's no-recording note).
- No paid model launches; grants unused.
