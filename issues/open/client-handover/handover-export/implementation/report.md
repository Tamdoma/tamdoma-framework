# Implementation report: handover-export

Base: `90c634004ca5a566df3af2cce4735128f874cff7` (origin/main after refresh; prior base `94d8065ab3f9aa31fa654de67feabb5ded8bfb3f` from planning)
Head: `5ff3ab63c06d014de1af0f7e1681448f0d067bc5`

Refreshes: plan-era branch `847ed67fd4` rebased onto `origin/main` `90c634004c` (test commit became `4a605a5b4b`); post-implementation rebase — already up to date.

## Changed files and reasons

- `.claude/skills/admin-client-handover/scripts/` (10 files; U1, worker commit `1010b9134b` cherry-picked as `9f9db0c244`): `run-client-handover.ts` CLI (`preview|apply|write`) plus `libraries/` modules `util`, `archive`, `inventory`, `scan`, `media`, `csp-edit`, `compare`, `review`, `write`. Implements plan D1-D14: `git archive` into `.temp/client-handover/run/` state (`archive`, `base`, `work`, `build-original`, `build-clean`), closed allowlist/drops, inventory/media/scan at preview, answers-file apply with substitutions, CSP token edits + effective-policy findings compare (direct import of `_shared/libraries/csp/effective-policy.ts`), dist compare with hashed-basename pairing, final review, exclusive `write` packages.
- `.claude/skills/admin-client-handover/SKILL.md`, `kit/deploy-guide.md` (U2, worker `ec09c18c4d` → `a88dee963c`): script-lane skill doc (lane script, user-invocable, positional, workspace admin) and `DEPLOY.md` template with the 8 `{{…}}` placeholders.
- Registration (U3, worker `7b8a4a62f2` → `5ff3ab63c0`): `SCRIPT_LANE_SKILLS` entry; `skill-effort-pins.test.ts` unpinned list (`Test-Change` trailer on the commit); `client:handover` script + `skills:typecheck` file list in `package.json`; Commands rows in `.claude/docs/commands.md`, `.claude/workflow/orchestrator.md`; regenerated `.claude/hooks/tests/context-loading-coverage.md`; `skill-dependencies.yaml` regenerated (timestamp only).
- `.claude/hooks/tests/client-handover.test.ts` (planned at plan.synthesis, `4a605a5b4b`): five criterion tests over a synthetic consumer repo + in-process media server.

## Test corrections made by A (workers may not touch tests; both returned as mismatch with evidence)

- `c176444e99` `Test-Change`: `runScript` used `spawnSync`, which blocks the bun test event loop so the fixture's `Bun.serve` could never answer the child CLI — verified with a minimal reproduction (child fetch TimeoutError under `spawnSync`, completes under async `spawn`). Converted to async `spawn` with a 55s internal kill; cases/assertions unchanged.
- `16aae6b86e` `Test-Change`: (a) seeded `<video src>` for `/video/big.mp4` into fixture `index.html` — no committed fixture file carried the URL preview asserts, making the criterion unreachable by construction; (b) renamed `const write` → `const writeResult` (TDZ shadowing of the file-scope `write()` helper killed the test before apply ran).

## Commands and proof results

| Proof | Command | Commit | Result |
|---|---|---|---|
| criteria 1–7 | `bun test ./.claude/hooks/tests/client-handover.test.ts` | `5ff3ab63c0` | 5 pass, 0 fail — `check criteria-1to7: 0` (`implementation/check-criteria-1to7-1794517030944-1129464.log`) |
| wave landings | same, after each cherry-pick | `a88dee963c`, `9f9db0c244` | `check wave1-u2-landed: 1` (expected red pre-U1), `check wave1-u1-landed: 0` |
| U3 checks (worker run) | `contracts:verify`, `skills:scan`, `skills:typecheck && hooks:typecheck`, `skill-effort-pins.test.ts`, `scan-context-loading.ts --check` | `7b8a4a62f2` | all `check u3-*: 0` per worker report |
| criterion 8 | real run, see below | `5ff3ab63c0` | green |
| `akrogon verify` | configured `checks` (cheap) on fresh checkout | `5ff3ab63c0` | `verify leaf 5ff3ab63c06d014de1af0f7e1681448f0d067bc5: green` |

## Criterion 8 — real run record

- Scratch: `git clone -q /home/ivan/Work/personal/Stopsol /tmp/handover-c8-hrea/clone`, `checkout -q c9e1e3417`; consumer `git status` clean after.
- `preview ... --project website --commit c9e1e3417` → exit 0: 8 service rows from `public/_headers`, all `.spec` records absent at that commit (named), drop list printed, 12 scan hits (`page-map-writer.cjs`, `build-origin.cjs`, `.page-bindings.json`, `Reference: libraries/`, `lens.tamdoma.ai`, `dev-build-astro`, `.spec/`, `lens-review-worker.mjs`).
- Agent repairs in `run/work/` (what the flow expects the agent to do): removed `buildOrigin`/`writePageMap` requires and integration blocks plus `Reference:` comment from `astro.config.mjs`; `dev-build-astro` generator line from `Analytics.astro`; `.spec/` source comments from `schema-graph.ts`/`forms.ts`; form id → `REPLACE-WITH-YOUR-FORM-ID`; removed Botpoison loader script, `data-botpoison-public-key` and `botpoisonPublicKey`; `wrangler.jsonc` → pure assets config (`main`/`run_worker_first` removed).
- Answers: `site https://stopsol.rs`, media copy off (no outside media at this commit), lens/botpoison/unpkg rows `disconnect`, Google rows `keep`, `submit-form.com` `keep` (the placeholder form still submits there — first apply showed the disconnect-row residue and guard-kept CSP token working as designed), `extraTerms` for the form id and botpoison key.
- `apply` round 1: `residue: 4` + `unlisted: 1` — correctly caught remaining `botpoison`/`submit-form.com` literals and the unlisted `media-worker.mjs` addition; after the repair round (removed export/import, pure-assets wrangler) `apply` round 2 printed `residue: none`, `unlisted differences: none`, `new CSP findings: none`, `kept CSP source https://submit-form.com (still requested)`, agent edits as diff hunks.
- `write` → package `/tmp/handover-c8-hrea/clone/.temp/client-handover/c9e1e3417-2026-11-12-20-58-24Z/` (`source.zip` 5.9 MB, `export-report.md`).
- Extracted `source.zip` to `/tmp/handover-c8-hrea/extract` → `bun install --frozen-lockfile --backend=copyfile` (351 packages) → `SITE=https://stopsol.rs bun run build` → **34 pages built** — `check c8-package-build: 0` (`implementation/check-c8-package-build-1794517113639-1134822.log`).

Wall time for minutes-class commands: Stopsol `bun install` ~1 min (cache warm), astro build ~0.5 s, `akrogon verify` (fresh-checkout cheap suite) ~4 min.

## Grant count lines

No `grants[]` entries; no paid or live operations were launched. Media fetches in criterion tests hit a local fixture server; criterion 8's `bun install` reached the public npm registry unauthenticated (same class as the recorded charting curls). No count lines owed.

## Known limitations

- `.spec` records were absent at Stopsol c9e1e3417, so the real run exercised record-absent naming rather than record-driven rows; the record-driven path is covered by the fixture suite (criteria 1–7 green).
- `DEPLOY.md` renders from `kit/deploy-guide.md`; U1 also carries an identical embedded fallback for when the kit file is absent (test-passing path used the kit after U2 landed).
- The CSP proof sees requests written in built HTML/CSS only; runtime script-made requests are outside it (stated in SKILL.md).
- `bun install --frozen-lockfile` in the extracted package needs the registry or a warm bun cache — expected; it is the consumer's own lockfile.

## Unverified criteria

None. Criteria 1–7 green via the test file; criterion 8 green via the recorded real run; `akrogon verify` green.
