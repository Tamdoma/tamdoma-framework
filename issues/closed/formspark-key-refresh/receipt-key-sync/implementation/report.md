# Report: receipt-key-sync

Serial-solo implement run (one wave, one unit); slot A implemented the plan directly, no workers.

## Base and head

- Prior base (plan.synthesis): `97750ad18f1a242540600d5b1dd567bf77677dfa`
- Refresh at implement start: fetched `origin`, rebased `receipt-key-sync` onto `origin/main` `da7b10fd55d7bda680e2c254bc726812ae964cf3` cleanly; `AKROGON_BASE` refreshed to `da7b10fd5`.
- Committed head: `ff06a1a791f505d392d4d25e978418f5702339a6`

## Changed files

- `integrations/formspark/provision-run.ts` — added the key-refresh block inside the `problems.length === 0` branch between the create loop and the protection loop (plan D1/D2): every receipt entry named in `parsed.input.forms` whose `botpoison_public_key` differs from the env `botpoisonKey` is updated, then one `saveReceipt` when any changed. No new problem/action/outcome/result field; schema untouched (D4).
- `integrations/tests/formspark-provision.test.ts` — 8 new `key sync` cases added at plan.synthesis, committed first (`5895e2f3f`, `Test-Change` trailer); no existing expectation changed.

## Commands run

- `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` — setup for the worktree, 619 packages.
- Plan.synthesis red runs (on base `97750ad18`, before product code): `check key-sync-c1: 1`, `check key-sync-c2: 1`, `check key-sync-c4: 1` each red at `botpoison_public_key` (`pk-new` expected, `pk-old` recorded); `check key-sync-c3: 0`, `check key-sync-c5: 0` green on base as invariants that only engage after the refresh exists. Logs under `implementation/check-key-sync-*.log`.
- Post-fix full file: `akrogon run-check --name key-sync-post -- bun test ./integrations/tests/formspark-provision.test.ts` → `check key-sync-post: 0`, 37 pass / 0 fail on `ff06a1a79`. Log `implementation/check-key-sync-post-1792449380333-2869913.log`.
- `akrogon verify` → `verify leaf ff06a1a791f505d392d4d25e978418f5702339a6: green`; `check-cheap` log `implementation/check-cheap-1792449416513-2874397.log`.

## Done-criteria → proof

All proofs run at the real provision boundary (real `provision`, stubbed Formspark fetch, real receipt YAML on disk), head `ff06a1a79`:

1. Ready key A → rerun env B: `key sync > ready entry with old key records env key with no POST/PATCH` — pass; receipt holds `pk-new`, `ok: true`, `status: ready`, 0 POST/0 PATCH, a third run stays ready.
2. Pending key A: `pending entry refreshed before PATCH 400 paste action` (pending + action + `pk-new`), `pending entry becomes ready with env key` (ready + `pk-new`), `ready non-BOTPOISON demotion keeps env key` (demote/PATCH flow, `pk-new`) — all pass.
3. Gate blocks refresh: `problem gate blocks key refresh on input problems` (invalid-key problem, no write, no POST/PATCH) and `problem gate blocks key refresh on recorded-entry drift` (settings-drift, key stays `pk-old`) — pass.
4. Scope of refresh: `unnamed entries keep key; named entry fields preserved` — `site/other` keeps `pk-keep` with zero reads of `form-9`; the refreshed entry's owner, name, form_id, workspace_id, intent_at, applied and recipients_confirmation unchanged — pass.
5. No key in stdout: `result carries neither old nor env key` — `pk-old` and `pk-new` absent from the JSON result — pass.

## Limitations

- `ready` still means provider reports BOTPOISON on; it does not certify the public/secret pair (locked design Q2). The operator owns pasting the secret.
- No live Formspark call was made; proofs use the repo's stubbed-fetch fixture per standing design.
- No doc changes: `prep/forms-provision.md` and `forms/formspark.md` read `botpoison_public_key` as authoritative and need no edit; no AREA.md affected.
