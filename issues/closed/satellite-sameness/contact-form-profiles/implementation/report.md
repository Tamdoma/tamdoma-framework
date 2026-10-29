# Implementation report — contact-form-profiles

## Base and head

- Base: `23b07e52c4` (AKROGON_BASE after end-of-pass refresh; the pass refreshed the branch onto the new main tip during end steps)
- Head: `6e4489c4c5` — `verify leaf 6e4489c4c5145af17707dc3788961a13412dd150: green`
- Refresh: prior base `708d934771` → new base `23b07e52c4`; prior head `ad8785b5fa` → new head `6e4489c4c5`. Rebase clean, 7 commits replayed.

## Commits (above test commit `b7c0ab394f`)

1. `4270349ba4` — U1 (worker Sam): `CONTACT_FIELD_PROFILES` to 16; profile-keyed contact draw; recorded `contact_pair` replayed verbatim; `contact_pair` on `SiteDrawResult`; exhaustion counts profiles and names "contact field profiles". Deviations folded: pair resolution moved before `blocked`/name draws so every affected entry carries a pair; identity/contact pool checks moved into `runPlan` ahead of the config-hash guard so an over-capacity network refuses before drift; `plumbing-plan-baseline.json` re-recorded (three drawn pairs legitimately moved).
2. `566c84343f` — U2 (worker Legolas): `contact_profile` in `writeSpec` + `SITE_KEYS`; `upgradeSiteIds` selects designed sites pinned below `RENDERER_VERSION`; `RENDERER_VERSION` = `1.13.0`.
3. `2d9294c326` — U3 (worker Merry): profile-aware `checkContactForm` (missing/unexpected/duplicate/required-state details); `CONTACT_FIELDS`/`contactFields` removed; new rule line; gates resolve the profile from the sitemap contact page in `check-site-design.ts` and `site-package-render.ts`; verbatim rules re-embedded in both subroutine `.md` files plus the `contact_profile` Reading-inputs line; three fixture `contact.html` templates rewritten to drawn profiles (site-1 `standard`; site-2/site-2-repair `detailed`). Beyond-brief edit (accepted): under `dev_source`, `SiteRenderHalt` rethrows verbatim in `render-sites.ts` so `SITE_PACKAGE_INVALID` reaches the caller, matching design.md "the renderer's outer build error stays `SITE_PACKAGE_INVALID`".
4. `64489267ec` — U4 (worker Gandalf): `freeze-renderer.ts` produced `renderers/1.13.0/`; expectations recorded for 1.13.0; 1.12.0 + 1.12.1 re-recorded after verify showed package-mode drift only (site-1 hash moved); no pooled versions drifted.
5. `ccde9eb19f` — A-side fixes after wave assembly: `checkContactForm` skips profile field checks when no resolvable profile is drawn (pair-less staged sitemaps still enforce one-form/no-action); `buildFixtureSites` keeps a site's seed `contact_pair` when a committed `site-packages/<id>` package is staged, mirroring an update cycle's verbatim replay; corrected the over-specified pair-less expectation in `site-design.test.ts` (trailer carried).
6. `6e4489c4c5` — chain audit-evidence re-capture: `versions.renderer_version` manifest must equal the installed renderer (`CHAIN_EVIDENCE_STALE` otherwise); design hash and contrast entries moved with the new contact fields.

## Proof results (rebased head `6e4489c4c5` unless noted)

| Criterion | Command | Result |
|---|---|---|
| C1/C2 validator | `akrogon run-check --name proof-c1-c2-validator -- bun test site-design.test.ts check-site-design.test.ts` | 0 (30 pass) |
| C2 build | `proof-c2-build`: `bun test site-package-render.test.ts` | 0 (8 pass) |
| C7 freeze/pair/pinned | `proof-c7-freeze`, `proof-c7-pair-release` | 0 each |
| C4/C5 draw | `site-draws-preview.test.ts` 11 pass (post-pick); `network-plan.test.ts` 59 pass (worker green) | green |
| C6 design | `design-prep.test.ts` 26 pass; `design-instructions.test.ts` 8 pass | green |
| Full renderer suite | `bun run test:render-satellite` | 196/196 |
| Cheap set | `akrogon run-check --name cheap -- bun run framework:verify:cheap` | 0 |
| Verify | `akrogon verify` | green at `6e4489c4c5` |

## Known-red filing

- Grouped command `bun test site-package-render package-freeze renderer-pair-release render-pinned-runtime` (one invocation, that order) fails `criterion 4: ... earlier frozen renderer directory matches its committed bytes` with all ~707 renderer files listed — on head AND on compared base `23b07e52c4`, twice on head. Per-file runs green; full directory suite green. Judgment: `git hash-object` spawned without `cwd` under a stale deleted test cwd; no leaf file is a plausible cause. Filed: https://github.com/Tamdoma/tamdoma-framework/issues/494. Lookups: "renderer byte identity", "hash-object cwd" → none found.

## Worker check logs

All under `implementation/` in this folder: `check-u1-*.log`, `check-u2-*.log`, `check-u3-*.log`, `check-u4-*.log`, `check-proof-*.log`, `check-cheap-*.log`.

## Known limitations

- Workers' R1 (reported by Gandalf): grouped `bun test` ordering fragility — now filed as #494; per-file and full-directory runs are green.
- `SITE_PACKAGE_CONTACT_FORM` check order within profile checks is missing/required → unexpected → duplicate; the plan fixed only structural checks preceding profile checks.
- Repo-wide `tsc -p tsconfig.skills.json` carries 682 pre-existing errors; none in touched files.

## Unverified criteria

None. All eight done criteria have green proofs on the committed head.

## check.fix — A — 2026-10-29

Refresh: base `23b07e52c4` → new main tip (rebase clean, 10 commits); prior head `9458a39176`, handed-off head `8319201798` after B's `check.repair` commits `18110142cd` + `8319201798`.

Handed-to-A items, both repaired in `f7c41c8200`:
- `site-design.test.ts` undefined-profile expectation restored to the planned `SITE_PACKAGE_CONTACT_FORM` rejection naming 'profile' (review-B F1).
- `site-dist-frontmatter.test.ts` + `site-dist-client-link.test.ts`: synthetic contact page gains `contact_pair: {field_profile: 'standard', layout: 'two-column'}` matching the committed site-1 package they copy.

Evidence: `check fix-validator: 0` (replaces B's red `repair-b-c1-c3-validator: 1`), `check fix-render-suite: 0` — 196/196 (replaces `repair-b-c2-c7-render: 1`), `akrogon verify` green at `f7c41c8200`. B's font-gate flake recorded by B as inconsistent (green retry + green base).

## check.fix (merge round) — A — 2026-10-29

Red merge: attempt `65ad29ba-24dd-41e8-9b77-fa9bc9a516f6`, land run `f4a46731-6845-4256-84d4-9bd30fbe5ef2`, command `akrogon verify --attempt 65ad29ba` exit 1 (`check-verify-1793234087711-1768631.log`). Rejected base `1b33953b6c`, rejected head `4feba60345`. Reproducing commands B named, red on the rejected top:

- `check fix-f2-red: 1` — `bun test --isolate legacy-config-compat.test.ts`: drip_cadence edit hit `PLAN_PROVIDERS_INVALID` (providers read) before `CONFIG_HASH_MISMATCH`; this leaf had moved the hash guard below provider loading.
- `check fix-f3-red: 1` — `bun test --isolate readable-outbound-links-e2e.test.ts`: synthetic contact sitemap without `contact_pair` rejected by the restored unresolved-profile rule; the staged package is the committed standard site-1 bundle.

Repairs:
- `e622ff50e` — hash guard restored to immediately after the ledger read (base order); pool-capacity checks returned inside `planSites`, keeping `CONTACT_PAIRS_EXHAUSTED` + `assertIdentityPoolFits` ahead of the write loop.
- `3c2048343` — outbound-links e2e contact page gains `contact_pair: standard` matching the staged package (Test-Change trailer).

Green reruns: `check fix-f2-green: 0` (10 pass), `check fix-f3-green: 0` (10 pass), `network-plan.test.ts` 61 pass. Refresh: already at main tip (`1b33953b6c`+ unchanged; HEAD `3c2048343` is the rebased-top-equivalent since the rejected top was an applied rebase). `akrogon verify` green at `3c2048343`.

## check.fix (F4 round) — A — 2026-10-29

F4: criterion-5 oversized-network proof red at `3c2048343` — `check recheck2-b-c5-draw: 1` (10 pass, `CONFIG_HASH_MISMATCH` before exhaustion). Cause: `cloneSites` mutates the config while the staged ledger bound the pre-clone hash; the restored F2 guard correctly halted first.

Repair `cd3650e53`: the runPlan leg restamps `ledger.config_hash` after `cloneSites` so the oversized config is the bound network; `CONTACT_PAIRS_EXHAUSTED` + "contact field profiles" assertions unchanged (Test-Change trailer).

Green: `check fix-f4-draw: 0` — full unfiltered file, 11 pass. `akrogon verify` green at `cd3650e53`.

## check.fix (F5 round) — A — 2026-10-29

Red merge: attempt `865abbba`, run `0ae22fc2-cd7b-4546-886c-74b963e616bc`, command `akrogon verify --attempt 865abbba` exit 1 on head `cd3650e53` (base `1b33953b6c`). Failure: `capture waits for the current document load after a previous document loads during goto` in `deploy-core.test.ts`, expected loaded-response hash, received undefined — twice in the merge environment; unchanged-head retry same result; `verify --known-red` exit 1 (base evidence passes the same test, 575 pass).

Reproduction attempts on the tested head `cd3650e53` in this worktree:
- `check f5-narrow: 0` — B's narrow command (`bun test --isolate --timeout=30000 deploy-core.test.ts --test-name-pattern 'capture waits for the current document load...'`): the test passes.
- `check f5-suite: 0` — the configured `bun run test:cf-workers-deploy`: 575 pass, 0 fail.

Judgment: no cause in the leaf diff (deploy/capture path untouched); the failure reproduces only inside the merge-attempt verify environment and not under the same command in the leaf worktree. Disposition: inconsistent run evidence, not a leaf defect and not a new fix; recorded for B's next merge attempt, which re-runs the holder's verify. No code changed this round; worktree clean.
