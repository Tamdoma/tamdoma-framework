# Implementation report: bash-guard-removal

Base: `09f8b8047c826a5cc98d1d02b925427b3afcc062` → HEAD `1500ae723ba2cc996681e4eeed0738decaa0fb99` (4 commits).

## What changed and why

| Commit | Files | Why |
|---|---|---|
| `48e01a3f4` Remove Bash PreToolUse enforcement surface, add lease-refresh observer | deleted `pretool/pretool-bash-astro-init.ts`, `validation/classify-spec-bash-mutation.ts`, `rules/variant-builder-no-browser.ts`, `rules/integration-write-non-canonical.ts`; created `pretool/pretool-bash-lease.ts`; edited `settings.json` (Bash matcher → observer, timeout 8), `engine.ts` (dropped rule IDs 15/17), `rules/browser-path-policy.ts` (Bash branch out, `tools: ['Skill','Agent']`), `infrastructure/browser-policy.ts` (command classifier + shell parser removed; kept Skill/MCP/static exports), `validation/business-write-gate.ts` (`bash-*` operations and helpers removed; Write/Edit + real-path logic kept) | D1-D5: all Bash blocks gone, non-blocking observer refreshes the session lease |
| `b70c7464b` docs(bash-guard-removal) | `orchestrator.md:36`, `architecture.md:80`, `validation.md:71-75`, `browser-default.md:109-131`, `hooks/README.md:39,186` | D11: drop claims describing removed Bash enforcement; dev-lens-connector already states the target mechanisms, no workaround text found (D12) |
| `553e06db7` test alignment | deleted 3 test files of removed code; trimmed `write-lane-reachability`, `browser-policy-hooks`, `browser-policy`, `browser-path-policy`, `business-write-process`, `batch-assignment-staging`, `rule-pipeline-order`, `hook-syntax`, `fixtures/browser-policy/{hook-cases,classifier-cases}.json`, `integrations/tests/lens-closure-proof.test.ts`; new `tests/pretool-bash-lease.test.ts` | D6-D10: every removed expectation cites the leaf's removal outcome; kept Write/Edit/Skill/Read cases still guard retained lanes; `Test-Change:` trailers on the commit |
| `1500ae723` checksums | `.claude/hooks/checksums.json` regenerated (267 entries) | D11 tail: integrity manifest reflects the new file set |

DC6 artifacts (leaf folder, not the branch): `proofs/dc6-headless-session.md`, `proofs/dc6-session-record.json`, `proofs/run-evidence-post/`.

## Done-criteria evidence

1. **Prescribed Bash payloads exit 0** — `bun run hooks:selftest` → 2136 pass / 0 fail / 144 files (100.10s). `pretool-bash-lease.test.ts` spawns the registered hook with `blepsis screenshot`/`html` positional forms, `bun run integration lens upload --dir …`, `sed -i`, `paste|grep`, and `bun -e` payloads — all exit 0. Live proof of the same forms inside a real session: DC6 report.
2. **Observer semantics** — same test file: owned `session_id` advances `last_seen` past `LEASE_REFRESH_THROTTLE_MS`, foreign `session_id` leaves the lease byte-identical, malformed stdin and absent `.spec` exit 0.
3. **No dangling refs** — `git grep` over `.claude/` + `package.json` + `integrations/` for the removed names: empty outside `learnings/` history (sweep exit 1). `checksums.json` regenerated; `bun run hooks:parity` 17/0; `bun run contracts:verify` ok (pre-existing `outputs_written` warnings in `test-audit-backlink-portfolio`, unchanged on base).
4. **Write/Edit/Skill/Read unchanged** — kept tests in selftest: spec-core Write blocks, business-write-process AC2/AC4 (real-path gate), Skill browser halt + pending-halt precedence, advisory/readers/protocol-shape cases. All green.
5. **No Bash adapter spawns / no raised timeouts** — selftest green; `git grep pretool-bash-astro-init .claude/hooks/tests` empty; no `timeout:` field raised. #133's slow case is deleted with the code it tested.
6. **One real headless session** — `proofs/dc6-headless-session-rerun.md` (authoritative on repair head `c1ce433ad`): session `f33393c1-2c71-4fb0-8268-c0f03693853c`, Claude Code 2.1.292, consumer rebuilt from `c1ce433ad` with leaf-fidelity asserted at launch and exit, `launchSkillSession` argv `claude -p --output-format json --model haiku --effort low <prompt> --allowedTools Skill` (child `claude-sonnet-5-5`/`low`, 15 entries), zero hook blocks, isolated blepsis runtime screenshot+html into `.spec/runs/`, `sed -i`, Lens round on the retained Lens Upload Verification project (partner id-match, empty pre-upload list, upload wrote `index.html`+`shot.png`, read-back byte-verified, staged set removed only), per-path DELETE cleanup → list empty + served 404s. Original run on `1500ae723` (session `9c9fd6f1`, `proofs/dc6-headless-session.md`) kept as history; superseded for acceptance.

## Commands run

- Workers: `bun run hooks:typecheck` (0), `bun run hooks:selftest` (2136/0), `AKROGON_BASE=… bun run hooks:parity` (17/0), `bun run contracts:verify` (ok), per-file `bun test` on every trimmed file, `bun .claude/hooks/scripts/generate-checksums.ts` (0).
- Lane after all picks: `hooks:parity` 17/0, `contracts:verify` ok, `hooks:selftest` 2136 pass / 0 fail / 100.10s.
- Live: `bun --env-file=<repo>/.env run integration lens partner`/`project` → ok; driver `bun --env-file=<repo>/.env scratchpad/bash-guard-removal/run.ts` → session exit 0 (evidence in `proofs/`).

## Grants used (readiness.yaml)

- Partner grant: `bun run integration lens partner`, `GET /v1/projects`, `GET /v1/partner` — read-only, no writes, no other project touched.
- Project grant: `GET/POST/DELETE` on the Lens Upload Verification project only — upload (pre-list empty), list, served-URL fetch, DELETE for exactly the two recorded paths; absence read back (list `[]`, served 404). No `ensure-project`, no `POST /v1/projects`.

## Known limitations

- L1: `.temp/proof-34b/consumer` is concurrently rebuilt by another worker (context-acceptance, main HEAD); two proof attempts were contaminated mid-run. The accepted run verified leaf fidelity at launch and exit; post-run evidence was copied out. The shared consumer path is a known contention point for future proofs.
- L2: The default blepsis runtime's pinned Chrome had a hung compositor; operator-approved kill + isolated-runtime pins (`/proc/self/cwd/rt`, pre-created per P1) were used for the accepted run. The default-runtime path is settled per the design but was not exercised in this run.
- L3: Served `.html` byte-equality encodes the documented Lens widget-script injection (strip one `<script src=… defer></script>`); same relaxation as the 2026-10-07 P2 record.
- L4: `ponytail.md` does not exist in the implement-issue skill folder or the repo — stale reference in all briefs; workers proceeded without it.

## Repair record

### 2026-10-07 check.fix — review-B F1 (author B, commit `c1ce433ad`)

B's check.repair added a spawned-observer test proving a real lease write failure (directory at `session-lease.json.tmp` → `EISDIR`) still exits 0 with no block decision and leaves lease bytes unchanged; malformed stdin now asserts empty stdout/stderr too. Deliberate-break verification: `process.exit(2)` in the write-error path made the test fail `Expected: 0 / Received: 2`; restored source → 6 pass / 0 fail. Logs under `proofs/check-repair-B/`. Checksums regenerated; repair commit carries the required Test-Change trailer.

Rerun handoff satisfied in this round: DC6 re-run on `c1ce433ad` accepted (`proofs/dc6-headless-session-rerun.md`, session `f33393c1`, leaf-fidelity at launch and exit). Attempts discarded before acceptance: one Write-hook block on `.spec/runs` (worker switched deliverable writes to Bash; Write enforcement is retained surface, not a defect), one transient `browser_launch_failed` (skill hardened, retry), two mid-setup consumer wipes from the concurrent `context-acceptance` worker. Post-repair checks at `c1ce433ad` (recorded by B): parity 17/0, contracts ok, selftest 2137/0, typecheck 0.

## Unverified criteria

None — all six done-criteria have passing evidence on head `c1ce433ad`.
