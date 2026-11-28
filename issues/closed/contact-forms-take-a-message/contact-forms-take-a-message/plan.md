# Plan: contact-forms-take-a-message

Slot A, plan.synthesis, 2026-11-25. Worktree `/home/ivan/.akrogon/worktrees/framework/contact-forms-take-a-message`, `AKROGON_BASE` 32ce6d03d3e19726e3c4ad1733a4389f4db22cb8.

Log paths below are relative to this leaf folder (`implementation/`). Read any with `akrogon log <path>`.

## Read first

- `brief.md`, `design.md` in this leaf.
- `docs/reference-index.md`, then `.claude/workspaces/seo/satellite-network/test/fixture-network/README.md` (fixture spine).
- `.claude/workspaces/seo/satellite-network/lib/satellite-vocabulary.ts:36-184` (catalog, `CONTACT_LAYOUTS`, `contactPairs`).
- `.claude/skills/_shared/scripts/site-draws.ts:316-400` (`PeerDrawState`, `peerDrawState`, `drawContactPair`), `:739-741` (guard), `:925`, `:953`, `:1033`, `:1055-1062` (blacklist, reservations, replay, draw).
- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts:1092-1102` (identity guard, then contact guard) and `:1168-1210` (plan consumes `previewSiteDraws`).
- `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts:755` (`buildPages` fallback).
- Consumers that resolve by id and stay unchanged: `check-site-design.ts:187-191`, `design-prep.ts:852-856`, `site-package-render.ts:642-643`, `site-design.ts:529` (`checkContactForm`).
- `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts:142-145`, `:326-339`, `:395-409`, `:1682` (fresh plan, recorded `04-content`, D13 compare set).
- `.claude/skills/dev-render-satellite/test/fixture-ctx.ts:545-573` (pins homepage-chain seed pairs for built sites).
- Lessons: `learnings/LESSONS.md:50` (seed-fed blacklist: draw under the config-order exclusions, retry once with the widened set), `:106` and `:222` (multi-file `bun test` shares one process, use `--isolate`), `:242` (recorded plan values are drift-locked, so replay recorded pairs), `:250` (a deliberate break masked by an earlier assertion proves nothing about the later one).

Gap: none. Every grounding resource the config names exists.

## Decisions

- D1. `satellite-vocabulary.ts` gains one exported helper `drawableContactPairs(): ContactPair[]`. It returns `contactPairs()` filtered to profiles whose `fields` include id `message`, in `contactPairs()` order (catalog order x `CONTACT_LAYOUTS`). It holds no second list. `contactPairs()` and `CONTACT_FIELD_PROFILES` stay unchanged, all 16 profiles included. Today that gives 11 profiles and 22 pairs. The tests compute the same set independently from the catalog fields and rely on this order.
- D2. The uniqueness rule lives in `site-draws.ts` as one private function `openContactPairs(used: readonly ContactPair[]): ContactPair[]`. It returns the drawable pairs whose profile no used pair holds. If that is empty, it returns the drawable pairs whose `(field_profile, layout)` no used pair holds. Used no-message pairs (recorded on older sites) match no drawable pair and change nothing.
- D3. `drawContactPair(reserved: readonly ContactPair[], excluded: readonly ContactPair[], seed: string): ContactPair` keeps the lesson-50 shape. First pick = `openContactPairs(excluded)[hashIndex(len, seed, 'contact-pair')]`. If that pick is not in `openContactPairs([...excluded, ...reserved])`, it redraws once from that widened set with salt `'contact-pair:retry'`. Same salts as today. In the profile tier this retries exactly when a peer holds the pick's profile, as today.
- D4. `PeerDrawState.contactProfiles: string[]` becomes `contactPairs: ContactPair[]`, read verbatim from the peer's recorded sitemap. `reservedContactPairs` and `contactPairBlacklist` become `ContactPair[]`. Each peer's pairs and each affected site's drawn or replayed pair join the blacklist in config order, as whole pairs.
- D5. Both guards compare `config.sites.length > drawableContactPairs().length`: `site-draws.ts:739` (run failure) and `network-plan.ts:1100` (halt). The code stays `CONTACT_PAIRS_EXHAUSTED`. The detail names both numbers as drawable contact pairs. For any count up to 22, the widened open set is non-empty: it holds at most `sites - 1` distinct used drawable pairs. So a draw always exists exactly when the guard passes.
- D6. A recorded pair still replays verbatim (`recordedContactPair ?? drawContactPair(...)`), with no drawable filter. No migration (signpost 2a).
- D7. `generate-sitemap.ts:755` falls back to `drawableContactPairs()[0]` in place of `contactPairs()[0]`. Today both resolve to `minimal:stacked`. The change binds the fallback to the drawable pool for any future catalog order.
- D8. Design open question, answered: `run-fixture-network.ts` draws every fixture site's sitemap fresh through the real `runPlan` (`:326-339`). It copies `04-content` (contact briefs included) as recorded bytes (`execWeaveCopy`, `:395-409`). No site's recorded units include the contact page: site-1..4 `recording-meta.json` units are `home` plus one trust page. `page-brief.ts` puts `contact_pair` only on the contact brief. So the new draw changes no recording's model-facing input. No paid re-record runs, and the standing grant is not used. The committed contact briefs (`sites/site-*/04-content/briefs/contact.json`, where site-4 names `callback`) are recorded weave inputs. They are not drawn fresh and are outside the D13 compare set (`:1682`), so they stay unchanged. Observed: the fixture spine passed on a draft of D1-D7 (`check-plan-draft-fixture-network-1795565623444-2200670.log`, exit 0, determinism 353 files, 0 mismatches).
- D9. Existing tests the new rule makes false or duplicate are deleted in the test commit (signpost 2a):
  - `contact-form-profiles criterion 5: a network at the catalog ceiling draws every profile distinct` is false. 16 sites can no longer hold 16 distinct profiles. Replaced by the criterion-1 size cases.
  - `contact-form-profiles criterion 5: a network one site over the catalog refuses the draw and halts the plan` is false. 17 sites now fit. Replaced by the criterion-2 boundary case.
  - `contact-form-profiles criterion 5: an affected site replays its recorded pair and a fresh pick avoids peer profiles` is a duplicate. Its collision search models the retired all-profile draw, and the criterion-3 reservation case replaces it.
  - Kept: the 16-unique-field-sets catalog test (catalog unchanged, still true), the recorded-pair replay tests in both files, and `network-plan.test.ts:2378`.
- D10. Baseline re-record (criterion 6) uses the capture the `_note` names, as a throwaway script in the session scratchpad that is deleted after use. It does what `site-draws-preview.test.ts` `stageFitted()` does (stage snapshot, `seedPilotAboutTitles`, `writeBoundOwnership`, `writeAllEligible`), then `runPlan` once. It sha256-hashes every artifact file with the same ROOT normalization as `artifactHashes`, ledger excluded. The output replaces `hashes`, and one sentence is appended to `_note`: "Re-recorded on the contact-forms-take-a-message leaf: the draw takes only message profiles, so <site:pair moves read from the diff> moved; only the contact_pair fields drifted." If any non-sitemap key moves, the sentence names it. The commit carries `Test-Change: .claude/skills/arch-plan-satellite-network/test/fixtures/plumbing-plan-baseline.json <reason>`, because the path is under `test/fixtures`.
- D11. Execution is serial-solo. U1 is one coherent change: the helper and its three consumers are proven only together. U2 needs U1's draws, so each wave holds one unit. A implements with no workers.

Brief and design agree. No conflict note.

## Interfaces

- `drawableContactPairs(): ContactPair[]` (new export, `satellite-vocabulary.ts`).
- `drawContactPair(reserved: readonly ContactPair[], excluded: readonly ContactPair[], seed: string): ContactPair` (signature change, only caller `site-draws.ts:1061`).
- `ContactPair` stays `{ field_profile: string; layout: string }`. Sitemap, brief and consumers are unchanged.

## Waves

### Wave 1: U1 draw rule

- Owns: `.claude/workspaces/seo/satellite-network/lib/satellite-vocabulary.ts`, `.claude/skills/_shared/scripts/site-draws.ts`, `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts`, `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts`, `.claude/skills/arch-differentiate-satellite-anatomy/SKILL.md` (line 115: "the first vocabulary pair" becomes the first drawable pair, a profile with a message field).
- Shared test resource: none live. Tests stage their own temp roots.
- Prerequisite: none.
- Done when the criterion 1-5 commands below are green and `CONTACT_FIELD_PROFILES` and `contactPairs` imports are gone from `site-draws.ts`, `network-plan.ts` and `generate-sitemap.ts` where no longer used.

### Wave 2: U2 baseline re-record

- Owns: `.claude/skills/arch-plan-satellite-network/test/fixtures/plumbing-plan-baseline.json`.
- Shared test resource: the pilot-trials snapshot (read only).
- Prerequisite: U1 landed.
- Done when the criterion-6 command is green and `_note` carries the D10 sentence.

### Docs

- `.claude/skills/arch-differentiate-satellite-anatomy/SKILL.md:115`: fallback wording (U1).
- No other agent or human doc describes the contact draw rule or guard (`git grep` over `*.md` for `CONTACT_PAIRS_EXHAUSTED`, `contact_pair`, `field_profile`). `arch-plan-satellite-network/SKILL.md:96` names the contact pair draw owner only and stays. The `site-design*.md` subroutines describe rendering a resolved profile and stay.

## Criteria, observations and proofs

Test file `T` = `./.claude/skills/arch-plan-satellite-network/test/site-draws-preview.test.ts`. Test file `F` = `./.claude/skills/arch-differentiate-satellite-anatomy/test/contact-fallback.test.ts` (new). Every case title starts `contact-forms-take-a-message`. The oracle in `T` is `MESSAGE_PROFILES`/`MESSAGE_PAIRS`, computed from catalog fields, never a hand list.

Base red, all new cases: `check-plan-red-base-1795566141108-2341369.log` (8 fail, 3 pass at base: the two profile-tier criterion-3 cases and criterion 4, whose behavior base already has. Their reds are the violations below.) The kept tests in `T` pass at base: `check-plan-existing-base-1795566148977-2342443.log` (11/11). Lint on both files: `check-plan-lint-tests-1795566139126-2341245.log` (exit 0).

Draft green, D1-D7 applied temporarily then discarded: `check-plan-draft-green-1795565966057-2315134.log` (10/10 in `T`), `check-plan-draft-suites-1795565590150-2186341.log` (`T` + `network-plan.test.ts` + `F`: 139 pass, 1 fail = the plumbing baseline, which criterion 6 re-records), `check-plan-draft-consumers-1795565913118-2261772.log` (`--isolate` dev-render, page-records e2e, appended-page-records e2e, site-design: 395/395).

### C1. Every site gets a message profile. Profiles are unique at 11 sites or fewer, pairs are unique above.

- Boundary: `previewSiteDraws` on the staged pilot network cloned to 5, 10 and 15 sites (`package.size` enum), plus `runPlan` writes at 15 and 20.
- Before: base draws over all 16 profiles (`site-5 drew email_only:two-column` at 5 sites). After: every pair in `MESSAGE_PAIRS`, distinct pair keys = size, distinct profiles = `min(size, 11)`.
- Product failure caught: a contact page inviting a typed question over a form with no message box (#866).
- Cases: `criterion 1: a {5,10,15}-site draw gives every site a message pair, profiles unique until all are used, pairs unique`. The size-15 and size-20 plan cases also assert `expectMessagePairs` on written sitemaps.
- Command: `akrogon run-check --name c1 -- bun test $T -t "criterion 1: a"`. Seconds. Rerun when U1 files or the catalog change.
- Conditions checked:
  - Pool from fields (D1). Violation V1 (helper returns `contactPairs()`) reds 5/10/15 on no-message draws: `check-plan-violation-V1-1795565940146-2312037.log`.
  - Profile uniqueness while an unused profile remains (D2). V2 (open set pair-keyed always) reds 10 and 15 on shared profiles (5 passes by chance): `check-plan-violation-V2-1795565940875-2312174.log`.
  - Pair tier above 11 (D2). V3 (profile-keyed always) reds 15 (`site-12 should carry a contact pair`) and both plan sizes: `check-plan-violation-V3-1795565941772-2312397.log`.
  - Loop-carried exclusion: each drawn pair joins the blacklist for later sites in the same preview loop (D4). V7 (drawn pair not pushed) reds 5/10/15: `check-plan-violation-V7-1795565944874-2313789.log`.

### C2. `CONTACT_PAIRS_EXHAUSTED` fires exactly when sites exceed the drawable pair count. A 15-site network previews and plans without it.

- Boundary: preview `run_failures` at `MESSAGE_PAIRS.length` (22) and `+1` (23) cloned sites. Real `runPlan` at 15 sites and at `min(identity pool, 22)` = 20 sites, with every slug and neighborhood pool padded so the plan completes.
- Before: base guard compares with 16 profiles (`22 sites ... got ["identity_pool_exhausted","CONTACT_PAIRS_EXHAUSTED"]`, `HALT: CONTACT_PAIRS_EXHAUSTED: ... 20 sites > 16 contact field profiles`). After: 22 previews without it and draws 22 unique message pairs, 23 gets it, and 15 and 20 plan to completion.
- Product failure caught: a valid network refused, or an oversized one let through to an impossible draw.
- Cases: `criteria 1-2: CONTACT_PAIRS_EXHAUSTED fires exactly above the drawable pair count`, `criteria 1-2: a 15-site network plans ...`, `criteria 1-2: a 20-site network plans ...`.
- Command: `akrogon run-check --name c2 -- bun test $T -t "fires exactly|network plans without"`. Seconds. Rerun on U1 change.
- Conditions checked:
  - Preview guard counts drawable pairs (D5). V5 (`> 16`) reds the boundary case: `check-plan-violation-V5-1795565943197-2313333.log`.
  - Plan guard counts drawable pairs (D5). V6 (`> 16` in `network-plan.ts`) reds the 20-site plan only: `check-plan-violation-V6-1795565944425-2313561.log`.
- Open limitation, traced: `network-plan.ts` halts `identity_pool_exhausted` (`:1094`, pool 20) before its contact guard (`:1100`). So the plan guard's firing side (23+ sites) cannot be reached through `runPlan` while the identity pool is under 22. Its comparison is the same expression as the preview guard, whose both sides are proven. The 20-site plan proves the plan guard no longer fires at the old 16 limit.

### C3. A peer holding `(p, stacked)` blocks profile `p` while unused profiles remain, and only `(p, stacked)` after.

- Boundary: `previewSiteDraws` in an update cycle. Peers are read through `peerDrawState` from recorded sitemaps. The affected site draws through the reservation path (draws before its peers) or the blacklist path (draws after them).
- Cases:
  - `criterion 3: a trailing peer holding (p, layout) blocks profile p through the reservation path ...`: site-1 affected. site-2 holds site-1's first-pick profile under the other layout.
  - `criterion 3: a preceding peer holding (p, layout) blocks profile p through the blacklist path ...`: site-4 affected. Peers 1-3 are chosen so a pair-only exclusion would land on a peer profile.
  - `criterion 3: once peers hold every message profile, a peer blocks only its exact pair`: a 12-site network, 11 cloned peers each holding `(profile, stacked)`. Run once with site-1 affected (reservation) and once with site-12 affected (blacklist). The draw must avoid every held pair and still be a message pair.
- Before: base already blocks by profile (the first two pass at base), and base draws `callback:two-column` in the pair-tier case. After: all three green.
- Command: `akrogon run-check --name c3 -- bun test $T -t "criterion 3: (a trailing|a preceding|once peers)"`. Seconds. Rerun on U1 change.
- Conditions checked:
  - Profile tier on both paths (D2, D4). V2 reds both arms separately: `check-plan-violation-V2-1795565966886-2315303.log`.
  - Retry against reservations (D3). V4 (no retry) reds the reservation arm and the pair-tier case, and leaves the blacklist arm green as expected: `check-plan-violation-V4-1795565967714-2315432.log`, `check-plan-violation-V4-1795565942782-2312931.log`.
  - Pair tier (D2). V3 reds the pair-tier case: `check-plan-violation-V3-1795565941772-2312397.log`.
  - `peerDrawState` keeps the layout. Traced reason: D4 types it `ContactPair[]` read verbatim from the sitemap, so a dropped layout is a type error, not a reachable runtime state.

### C4. A recorded no-message pair replays unchanged, and consumers still resolve it by id.

- Boundary: preview in an update cycle with site-1's recorded sitemap naming `callback:stacked` (fixture site-4's real recorded pair), plus catalog resolution by id.
- Case: `criterion 4: a recorded no-message pair replays unchanged and still resolves by id`. Passes at base (base replays). V8 (replay only drawable pairs) reds it: `check-plan-violation-V8-1795565945542-2313921.log`.
- Consumers: `check-site-design.ts:190`, `design-prep.ts:856` and `site-package-render.ts:643` each do `CONTACT_FIELD_PROFILES.find(id)` over the full catalog. The leaf edits neither those files nor catalog membership, so resolution can break only if the catalog loses the id, which the case asserts. `site-design.test.ts` already validates a package against the no-message `split_basic` profile, and it stayed green on the draft (consumers log above).
- Command: `akrogon run-check --name c4 -- bun test $T -t "criterion 4: a recorded no-message"`. Seconds. Rerun on U1 change.

### C5. The `buildPages` fallback takes the drawable-pair helper's pair.

- Boundary: `generateSitemap` (partner_business, hvac fixture) with no `contact_pair` input.
- Case: `F` `criterion 5: the buildPages fallback takes the first drawable pair`. It asserts equality with `drawableContactPairs()[0]` and a message field. Base red: `SyntaxError: Export named 'drawableContactPairs' not found` (`check-plan-red-fallback-1795565432900-2149810.log`). V10 (fallback to `callback:stacked`) reds it: `check-plan-violation-V10-1795565945754-2314127.log`.
- Command: `akrogon run-check --name c5 -- bun test $F`. Seconds. Rerun on U1 change.

### C6. The plumbing baseline is re-recorded by its named capture, with one `_note` line naming the moved `contact_pair` fields.

- Boundary: existing `T` case `criterion 1: plumbing fixture outputs stay byte-identical to the recorded baseline` (fresh fitted `runPlan`, normalized sha256 per artifact file).
- Before: green at base. Red on the draft at `site-1/03-ia/sitemap.json` (`check-plan-draft-suites-1795565590150-2186341.log`). After U2: green, and the `_note` sentence names exactly the keys that moved.
- Command: `akrogon run-check --name c6 -- bun test $T -t "plumbing fixture outputs"`. Seconds. Rerun on any U1 change after re-record.
- No new test. The existing comparison is the brief's named proof.

### C7. The writer brief is unchanged.

- Command: `akrogon run-check --name c7 -- git diff --exit-code 32ce6d03d3e19726e3c4ad1733a4389f4db22cb8 -- .claude/skills/write-satellite-content/scripts/page-brief.ts .claude/skills/write-satellite-content/subroutines/targeted/page-kind-contact.md`. Exit 0 means unchanged. Seconds.

### Regression watch (not criterion proofs)

- `bun test $T ./.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts $F`: all green after U2.
- `bun test --isolate ./.claude/skills/dev-render-satellite/test/ ./.claude/skills/arch-differentiate-satellite-anatomy/test/page-records-e2e.test.ts ./.claude/skills/arch-plan-satellite-network/test/appended-page-records-e2e.test.ts ./.claude/skills/_shared/libraries/site-design.test.ts`: 395/395 on the draft, about 140 s. Use `--isolate`, because without it 14 cases fail on a removed cwd (lesson 106).
- `bun run test:satellite-fixture-network`: inside `cheap`, green on the draft.

## Paid runs and credentials

None. D8 shows no recording's model-facing input changes, so the standing grant is not used. The design names no credential, and `akrogon status` shows no `Missing:` lines.

## Commits

- Test commit (this pass): `T` edits (three D9 deletions plus new cases) and new `F`. `T` is a modified test file, so the commit carries `Test-Change: .claude/skills/arch-plan-satellite-network/test/site-draws-preview.test.ts <reason>`.
- U1 product commit, then the U2 baseline commit with its `Test-Change` trailer (D10).

## Implementation notes

- 2026-11-25, slot B repair. C4 requires recorded no-message pairs to resolve in design prep. Run the existing design-prep test file with a recorded `callback:stacked` case through its CLI fixture.
- 2026-11-25, slot B repair. C5 requires the sitemap fallback to use the drawable pool. Add a case to the existing fallback test file with a catalog profile without a message field first, and prove it catches the old full-catalog lookup.

### 2026-11-25 (check.fix, review-B F1)

- D5 refined: in `network-plan.ts` the contact guard now runs before the identity pool guard, so a network over the drawable pair count halts `CONTACT_PAIRS_EXHAUSTED` even while the identity pool (20) is smaller. Both still run before any write. This replaces the C2 "open limitation": the firing side is now observed by `criterion 2: a network one site over the drawable pairs halts the plan with CONTACT_PAIRS_EXHAUSTED` (C2 command filter extended with `|halts the plan with`).
