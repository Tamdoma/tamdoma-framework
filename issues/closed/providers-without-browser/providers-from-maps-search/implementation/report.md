# Implementation report: providers-from-maps-search (slot A, implement pass 1)

Base: `dbd03702d529f3695fe52ff8f50af380232a2d02` (= `origin/main` and `AKROGON_BASE` at pass start and end; fetched, no rebase move needed). Head at pass start: `51c9a76ec3`. New head: `52e0f361f7` (implementation `d6a50cb962` + test-census reason `52e0f361f7`).

## Changed files

- `integrations/dataforseo/commands/maps.ts` (new): `maps` paid command on `serp/google/maps/live/advanced`, shape of `search-volume.ts`, fields `keyword, location_name, location_code, language_code, language_name, depth, tag`, `requireTaskLocation` included.
- `integrations/dataforseo/index.ts`, `config.yaml`: declare `maps`.
- `integrations/dataforseo/README.md`: one line for `maps`.
- `.claude/skills/arch-discover-providers/scripts/maps-search.ts` (new): city questions, by-name question, `--city/--depth` top-up; dated `<output-dir>/maps-answers/<UTC date>/` folders; one integration child run per question at `--max-cost 0.01`; prints per-question JSON (question, city, search link, answer date, per-result observation fields + address); `40102` prints a `no_result` entry and exits 0; rating-without-count and other failures halt `PROVIDER_MAPS_READ_FAILED`; non-US `geography.country` refuses before any call; both paths via `resolveRepoPathArg`.
- `.claude/skills/arch-discover-providers/SKILL.md`: worker contract drops the eight `blepsis` lines for one `maps-search.ts` line; env input rule; process step 3 and checklist rewritten around the script.
- `.claude/skills/arch-discover-providers/subroutines/discovery/search-providers.md`: worker steps rewritten (Maps questions first, choose providers, by-name for client/missing businesses, WebSearch for facts only, `maps_read` records, top-up `--depth 100`, halt text).
- `.claude/skills/arch-discover-providers/kit/quickref.md`: search flow and `PROVIDER_MAPS_READ_FAILED` halt row updated.
- `.claude/skills/_shared/subroutines/connectors/browser-automation.md`: `close_tab`/`quit` rows; typical flow and skill example open the agent's own tab and close it; headed `launch`/`quit` are the operator's (incl. `browser_already_running` row).
- `.claude/hooks/pretool/pretool-bash-lease.ts`: `<text>`/`<url>` slots and `urlSchemeOk` removed (no declaring skill left uses them).
- `.claude/test-growth/providers-from-maps-search.md` (new): census reason for the planning rise in `integrations`.

## Proof results

| Criterion | Result | Evidence |
|---|---|---|
| 1 | pass | Kept steps green: `check-maps-tests-1796929613331-1288295.log` (81 pass across both kept files, incl. maps replay/reuse/refusals). |
| 2 | BLOCKED (missing credentials, below) | Recorded run halts `missing credential env var DATAFORSEO_PASSWORD`; fingerprinted reuse files verified (`maps-47e1ef0a14e7cf6f`, `maps-823762a59a3b90d5`) so no paid call was at risk. |
| 3a | pass | `HALT: INPUT_PATH_REFUSED: --network-config: ... /tmp/outside-network.json`, exit 1 (`check-criterion3ab-1796929710097-1302663.log`). |
| 3b | pass | `HALT: PROVIDER_MAPS_READ_FAILED: geography.country CA is not United States...`, exit 1 (same log). |
| 3c | BLOCKED (same credentials) | Not run: seeded `40102` reuse needs credentials present in the run process. |
| 3d | BLOCKED (same credentials) | Not run: seeded rating-without-count reuse needs credentials present. |
| 3e | pass | Scratch tree (integrations + skill scripts + `shared/`, `node_modules` symlinked, no `.env`): `HALT: PROVIDER_MAPS_READ_FAILED: missing credential env var DATAFORSEO_PASSWORD...`, exit 1 (`check-criterion3e-1796929764816-1310264.log`). |
| 4 | pass | Kept worker-scope steps green (same 81-pass log) + deliberate breaks below. |
| 5 | pass | `grep -rn blepsis .claude/skills/arch-discover-providers --include="*.md"` → `NO HITS`; halt rows name missing key / integration or answer failure / ambiguous identity (`check-criteria56-1796929772111-1310651.log`). |
| 6 | pass | `close_tab`/`quit` rows, own-tab flows, operator launch/quit text present (same log). |

Other runs: discover-providers lane 219 pass (`check-discover-lane-1796929646812-1289801.log`, 23.4s test time); hooks+skills typecheck and biome lint on touched files green (`check-typecheck-1796929795430-1311297.log`).

Deliberate breaks for the never-red criterion 4 cases (each run through `akrogon run-check` with the kept worker-scope file, reverted before committing): brace metachar drop → 19 pass/1 fail (`check-break-brace-1796929718354-1303206.log`); `$` allowed in double quotes → dollar case red (`check-break-dollar-1796929729115-1304548.log`); raw newline allowed → newline + trailing-newline cases red (`check-break-newline-1796929738651-1305865.log`); newline refused inside quotes → carve-out case red (`check-break-carveout-1796929740337-1306781.log`); temporary `blepsis navigate/open_tab/launch` contract entries → undeclared-op, navigate-spelling, and formerly-documented cases red (`check-break-contract-1796929749518-1307972.log`); `maps-search.ts` entry removed → documented-invocations and extractor cases red (`check-break-extractor-1796929750814-1308867.log`).

`akrogon verify` on `d6a50cb962` was red only on `check:test-census` (planning rise +59 in `integrations`, no reason file); reason file added and verify rerun green on `52e0f361f7` (`check-cheap-1796929890081-1316529.log`).

Bug found and fixed during proof: the missing-key regex matched only the shared-layer message, not the runner's `Missing required credential env var:`; first criterion-2 run showed the generic detail (`check-criterion2-1796929667735-1297004.log`), regex widened to `credential env var:`, reruns name the var.

## Operator blocker (human-only)

Criterion 2 and criterion 3c/3d cannot run: the integration runner enforces `DATAFORSEO_PASSWORD` (and `DATAFORSEO_LOGIN`) before fingerprint reuse, and neither name is present in the worktree `.env`; neither is declared in the repo `env` list, so `akrogon status` shows no `Missing:` line for them.

- Action: `add DATAFORSEO_LOGIN and DATAFORSEO_PASSWORD to the worktree .env` at `/home/ivan/.akrogon/worktrees/framework/providers-from-maps-search/.env`.
- Values: the operator's DataForSEO API login and API password (not the sign-in password), from the DataForSEO account; see `integrations/dataforseo/README.md` Credentials. This seat never reads or writes `.env` values.
- Optional: declare both names in the repo `env` list so setup carries them into future worktrees.
- After adding: rerun the criterion 2 recorded run (seed the two recorded answers under their fingerprint names into `<output-dir>/maps-answers/<UTC date>/`, run city mode, assemble observations from the printed Zingerman's entry, run unchanged `build-providers.ts`), then 3c (seeded task-`40102` answer, by-name mode exits 0 with search link + date) and 3d (seeded rating-without-count answer halts `HALT: PROVIDER_MAPS_READ_FAILED: ...`, exit 1), then `akrogon verify` and `akrogon phase providers-from-maps-search check.review --slot A`.

## Known limitations

- A result with no `place_id` prints its sourced fields against the search link with `google_business_profile: null`; the skill text says such a result cannot enter as a `profile` read.
- Unverified criteria: 2, 3c, 3d (blocked above, not waived).

## Pass 2 (resume after operator added credentials)

Refresh: fetched `origin/main` at `0fabbbd257799077db55cc93d19709e21f49b99b`; rebased the branch (clean, no conflicts) from prior base `dbd03702d529f3695fe52ff8f50af380232a2d02` / prior head `52e0f361f7` to new base `0fabbbd257` / new head `1c3c2a2294`. `AKROGON_BASE` refreshed to `0fabbbd257`. No code edits in this pass.

| Criterion | Result | Evidence (this pass) |
|---|---|---|
| 2 | pass | Recorded run exit 0: Zingerman's printed with website `http://www.zingermansdeli.com/`, city `Ann Arbor`, rating `4.5`, count `7065`, profile link carrying `ChIJLXbltRWuPIgReEcGh1sAHlA`, date `2026-12-10`; assembled observations passed unchanged `build-providers.ts` (`PROVIDERS.JSON OK ... 4.5 7065`); seeded answers reused, no paid call (`check-criterion2-1796973975339-615253.log`). |
| 3c | pass | Seeded task-`40102` answer (fingerprint `maps-823762a59a3b90d5.json`), by-name mode exit 0, `outcome=no_result`, search link + date `2026-12-11` printed (`check-criterion34-1796973987717-615686.log`). |
| 3d | pass | Seeded rating-without-count answer, exit 1, `HALT: PROVIDER_MAPS_READ_FAILED: rating without a review count for Zingerman's Delicatessen...` (same log). |
| 1, 4 | pass (rerun) | 81 pass on rebased head (`check-maps-tests-r2-1796973993897-615914.log`). |
| 3a, 3b | pass (rerun) | Outside-path and non-US refusals exit 1 (`check-criterion3ab-r2-1796973994013-616879.log`). |
| 3e, 5, 6 | pass (pass-1 evidence stands) | Code and docs byte-identical after clean rebase; pass-1 logs above. |

`akrogon verify` green on `1c3c2a2294` (`check-cheap-1796974007294-617156.log`). No unverified criteria remain.

## Check.fix pass (after review B / check.repair)

Reviewed head: `1c3c2a2294`. B repaired F1 (path refusals escaping `PROVIDER_MAPS_READ_FAILED`) in `417f5e86017b984ca177cccfbcf949271a524a5a` and stopped on the undeclared `DATAFORSEO_LOGIN`/`DATAFORSEO_PASSWORD` env names; the operator then declared both in the repo `env` list. Refresh in this pass: `origin/main` unchanged at base `0fabbbd257`, no rebase move, tree clean. No code edits by A in this pass; head stays `417f5e8601`.

Reruns on `417f5e8601` (the script changed in the repair, so prior criterion 2/3 runs do not stand): criterion 2 recorded run exit 0 with printed values passing unchanged `build-providers.ts`; criterion 3a now prints `HALT: PROVIDER_MAPS_READ_FAILED: HALT: INPUT_PATH_REFUSED: --network-config: ...` exit 1; 3c seeded `40102` by-name exit 0 `no_result` with search link + date; 3d rating-without-count exit 1 with the required halt code (`check-criterion234-fix-1796974682773-651701.log`). Kept tests rerun: 81 pass (`check-maps-tests-fix-1796974689331-652131.log`). `akrogon verify` green on `417f5e8601` (`check-cheap-1796974702336-653335.log`).
