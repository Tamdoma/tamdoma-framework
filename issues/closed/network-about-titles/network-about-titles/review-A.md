# Review A: network-about-titles (check.review)

Base c488ed3bf (AKROGON_BASE). Reviewed head 8da182840. Diff: 51 files, `git diff c488ed3bf...HEAD`.

Verdict: **nits**

## Verification evidence

No code changed since the implement proofs, so nothing was rerun. 8da182840 is a trailer-only empty commit on 543f36862.

| Criterion | Evidence (all on 543f36862, same tree as 8da182840) |
|---|---|
| C1 | `check-c1-c2-plan-1795122221535-1528932.log`: 2 pass. Persona and about `display_title` equal the file title through `runPlan` and `previewSiteDraws`. Red at base recorded in plan.md. |
| C2 | Same log, plus `check-c2-c3-pools-1795122222857-1529036.log`: 52 pass. That covers the verdict ahead of eligibility, INVALID, live no-fresh unchanged, and the unseeded recorded-network citation builds. |
| C3 | Same pools log. Deliberate breaks V1, V2, V4 and V5 turned red (`check-c3-v*-*.log`). The brief's named break (drop peers, V1) is red. |
| C4 | `akrogon verify` green (receipt reused for tree d221b247). `check-c4-hash-1795122225123-1529190.log`: `BASE_PREVIEW_SHA256` holds. The plumbing baseline only gains `pools/about-titles.json`. `git diff --stat c488ed3bf...HEAD -- '**/recording/**' '**/ledger.json' '.claude/workflow/scripts/fixtures/pilot-trials/snapshot/**'` is empty (rerun by this seat). |
| C5 | Read below. |
| Regression | `check-regression-2-1795122507641-1530158.log`: all 81 files exit 0. `check-typecheck-1795122237992-1529447.log`: 0. |

There are no paid or live launches and no grant, so there are no count lines to audit.

## Diff against the plan

- D1, D2: `lib/about-titles.ts` and the closed schema match. The worker notes accepted in report.md (`loadAboutTitles` takes networkDir, `assertAboutTitlesValid` exported, own-site holder exclusion) refine D2 and D8 without changing a locked decision.
- D3: `aboutTitleRefusal` checks held entries only against file entries, never against each other. `loadIdentityPool` and the preview no longer run the catalog check.
- D4, D5: `drawScope` is shared, and the pure `aboutTitleSets` feeds both the preview and `aboutTitleScope`. Titles resolve after the kept scan and before the ownership read. The kept-site lookup `identity = identityPoolRecords.find(...)` was removed. Now the kept result's `about_title` comes from the kept doc, and its sitemap input is unchanged (`keptDoc?.editorial_identity`). The only readers of a draw's `about_title` are `network-plan.ts:1359`, which is fresh only, and `:1442`, which stores `aboutTitle` that nothing reads. So kept sites keep their recorded title, as the brief requires.
- D6: `network-plan.ts` passes the title on every fresh `generatePersona` handoff. A blank title is refused in `validateHandoff`.
- D7: `parityGate` maps `AboutTitlesStop` to exit 4 in check mode, before the ownership, eligibility and facts verdicts. `runRecordedCheck` goes through the same gate, so a live network with a fresh site gets the same verdict.
- D8: the freeze merges `{ ...research, ...frozen }`, so frozen titles win byte-identical. It runs no preview. Exit 2 when combined with check, observations or ownership. Atomic write.
- D9: `scratchGate` copies the titles file.
- D10: the catalog is stripped, and persona.schema is unchanged.
- D11-D13: the helper, research files and seeding match the plan, with the U3 split recorded in Implementation notes. Deviations recorded in report.md: no bookstore research file, because it never previews fresh sites and its suite is green, and no `CATALOG_ABOUT_TITLES` switch at `network-plan.test.ts:2908/2982` or bookstore `:62`, because they read only `identity_id`. Both are fine.
- D12 drivers: all four freeze before their first fresh draw. `record-topic-ownership.ts` adds `about_titles_exit` to `Replay`. Committed recordings are unchanged.
- D14 and C5: see below.

## C5 routing (reviewing seat's reading)

- `SKILL.md` routes `default` and `finalize` list `discovery/about-titles` right before `discovery/topic-ownership`. The subroutine catalog row, the step 2 exit-4 table, the artifacts list and the checklist line all name the title verdict and its resume.
- `topic-ownership.md` step 1 runs `discovery/about-titles` after the stock freeze and before the judgment and owned build. So the title step comes after the stock freeze and before the owned build, `finalize/dilutor-fit` and `finalize/topic-facts`.
- On initial discovery the route entry reaches `discovery/about-titles` before any pools exist. Its step 1 check then exits 3 with no title verdict, the step ends at step 4, and it runs again from topic-ownership step 1. That is harmless.
- `build-pools-file.md` lists the title verdict first in the exit-4 list, adds both halt codes, and documents the freeze command. `kit/quickref.md` has the preflight line and the Topic ownership lines. `arch-define-entity` SKILL.md and quickref state the optional input and that the catalog no longer carries titles.
- Model-choice reading: plan.md Implementation notes record it. No case holds a wording value. `about-titles.md` leaves wording to the model, grounded in the config fields the design names. The committed research files are test inputs that hold main's drawn titles, not model output. The wording stays unproven, as the brief says.
- Stale-doc grep (plan checklist): the only other hits are `arch-differentiate-satellite-anatomy` SKILL.md:115 and quickref.md:25, "about takes persona.editorial_identity.about_title when present". That is still true. No documented behavior outside the listed docs changed.
- No `AREA.md` is in the diff.

## Fixes

None.

## Nits

- **N1. C3 V3 stays green.** Counting fresh sites' on-disk persona titles as held does not turn any case red, because the own-site exclusion in `assertAboutTitlesValid` hides it (`check-c3-v3-disk-held-1795121837346-1334425.log`). The traced reason: frozen titles carry over byte-identical, so a fresh site's on-disk title always equals its own entry. The one exception is when `pools/about-titles.json` is removed and new research swaps titles between sites. Removing that file is a hand edit the docs forbid. Deferred because no realistic source reaches it. It becomes a Fix with a real run where a frozen titles file is regenerated without its prior entries and a re-plan freeze refuses.
- **N2. The citation-refresh path does not route the title verdict.** `SKILL.md` and quickref say a recorded-network refresh treats exit 0 or 4 as "continue". On a live network whose update cycle adds a fresh site, a `MISSING about-titles.json` verdict is passed over, and the later preview or plan halts `ABOUT_TITLES_MISSING`, naming `discovery/about-titles`. Deferred because the halt is loud, comes before any write, and names the remedy. It becomes a Fix with a recorded refresh run that writes state before that halt.
- **N3. about-titles.md "Script checks" says the freeze checks "every site that draws fresh has a title".** The freeze does not check presence. The `--check` verdict and the plan's preview do, and step 4 reruns the check, so nothing slips through. Deferred because it is wording only, with no wrong outcome. It becomes a Fix if a caller is found that runs the freeze without the step 4 check.
- **N4. `aboutTitleScope` copies the preview's kept-persona scan.** The pure set function is shared, but the scan is not. One divergence: when `currentSnapshot` throws, the scope throws, while the preview records `SNAPSHOT_READ_FAILED` and treats the site as fresh. Deferred because that path already fails loudly on both sides. It becomes a Fix if a kept-scan rule changes in one copy only and the freeze and plan then disagree on fresh sites.
- **N5. A freeze INVALID halt names the research path even when the clash is between two frozen entries.** Deferred because the detail names both sites. It becomes a Fix if an operator acts on the wrong file.
- **N6. `run-satellite-update-replay.ts` freezes the pilot research file for the fixture-network config.** The two files hold the same four titles today. Deferred because the result is the same. It becomes a Fix if either file changes alone.

## Operator actions

None.
