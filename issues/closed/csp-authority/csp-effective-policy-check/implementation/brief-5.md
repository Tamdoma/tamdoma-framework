# Sub-brief 5: live Worker proof script + run (plan U5, D12; criteria 6-8)

## 1. Goal

Write `live-worker-proof.ts` (committed fixture script), run it once live under grant G2 to deploy a throwaway Worker serving the built fixture site through the emitted deploy config, capture raw served headers, delete the Worker, read back absence three ways, and land the live capture as spine stage 8's recording.

## 2. Acceptance criteria

1. `fixtures/csp-spine/scripts/live-worker-proof.ts` exists and runs end-to-end: build fixture site (reuse spine's approach: `write-policy.ts` into site, `bun install --frozen-lockfile`, `bun run build`), emit deploy config via `runPrep` (same handoff shape as `csp-spine.test.ts` `runSpinePrep`, `dry_run: true` — the emit itself mutates nothing external), assemble a scratch deploy package, `wrangler deploy`, GET routes, assert CSP, delete, verify absence, write capture + evidence.
2. Live run executed once by you now. Deployed Worker name: `tamdoma-csp-proof-<YYYYMMDD>-<4hex>`. Proof observed: `GET /` returns page with CSP = compiled policy (from `csp-policy.json` header), `GET /index.html` 307 carries same CSP, `GET /dyn` Worker-generated response carries CSP **equal to the compiled policy** (the proof worker sets `Content-Security-Policy` from `csp-policy.json` on every response it generates) — none of the three contain `lens.tamdoma.ai` or `workers.dev` origins.
3. Raw capture saved with source, date (UTC ISO), exact commands, wrangler version: leaf folder `implementation/live-worker-proof/` (headers per route verbatim + run log), and `recordings/stage-8/capture.json` replaced with the real capture (provenance.source = "live wrangler deploy" naming worker name + URL, provenance.command = the script invocation, date, revision_hint = HEAD).
4. Cleanup in the same run: `wrangler delete --name <name> --force`; absence read back three ways — (a) `wrangler deployments list --name <name>` fails not-found, (b) account Worker list no longer shows the name (see Interfaces for how), (c) the public URL returns 404 on recheck after edge lag (poll up to ~3 min).
5. `bun test ./.claude/hooks/tests/csp-spine.test.ts` green with the live capture (stage 8 replay + red case must still pass — the live capture's `/dyn` `expected_csp` is the compiled policy, not `default-src 'none'`; update nothing else).
6. `stages.json` stage 8 provenance updated to name the live run date + worker name; `recordings/README.md` stage-8 entry updated (no longer hand-written).
7. The fixture `site/` must be clean after your run (dist/, public/_headers, csp-policy.json, node_modules are generated — ensure nothing lands in git status).

## 3. Read-first

- `plan.md` D8 (capture schema), D12 (live run) — binding.
- `.claude/hooks/tests/csp-spine.test.ts` — `runSpinePrep`, `runWritePolicy`, `ensureFixtureSiteInstalled`, `ensureBuiltSite` patterns to replicate in your script (import `runPrep` from deploy-core directly like the test does).
- `fixtures/csp-spine/recordings/stage-8/capture.json` — the committed hand-written shape you replace (same schema).
- `readiness.yaml` (leaf folder) `proofs[]` — the door proof record with exact wrangler commands and observed edge-lag behavior.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Interfaces / mechanics

- wrangler: `bunx wrangler@4.148.0` (pinned; door proof used 4.148.0). Auth = OAuth login at `/home/ivan/.config/.wrangler/config/default.toml` — wrangler reads it itself; you never open or print it.
- Deploy package assembly (scratch dir under `.temp/csp-live-proof/`): copy the emitted `wrangler.jsonc` (written into the fixture site project_root by runPrep), set `name` to the proof name, keep `compatibility_date` + `assets` (point `assets.directory` at the built `dist`, add `binding: "ASSETS"`), add `main: "worker.mjs"` and `assets.run_worker_first: ["/dyn"]`. Write `worker.mjs` = the emitted-config path's Worker-generated response handler: imports `csp-policy.json` (copy it into scratch; wrangler/esbuild bundles the import) and sets `Content-Security-Policy` + a `X-Proof-Marker` on responses it generates.
- GETs: `https://<name>.withered-silence-050f.workers.dev{/,/index.html,/dyn}`; record status line + all response headers verbatim per route (curl -si or fetch printing raw headers — capture must show the status line).
- Account Worker list (criterion 8b): wrangler has no plain list command; consume the OAuth file inside the run process — a `bun -e`/script function reads `default.toml`, parses `oauth_token`, calls `GET https://api.cloudflare.com/client/v4/accounts/d23d2c304cf37df5ba7c6c3bbff282d2/workers/scripts` (account from whoami output below) and prints only whether the proof name is present. Never print the token.
- OAuth confirmed working: `bunx wrangler@4.148.0 whoami` authenticated 2026-10-08 and listed the account set; the grant account is present.
- Grant G2 bounds (verbatim from readiness.yaml): one Worker at a time, only `tamdoma-csp-proof-*` names, deleted in the same run; operations = wrangler deploy of a static-assets Worker on workers.dev, GET of served pages and one Worker-generated response, wrangler delete; stop line = never touch a custom domain, DNS, routes, zones or any Worker without the prefix.

## 5. Do-not

- Never print, copy, or write the OAuth token or `default.toml` contents anywhere — consume inside a run process only.
- Do not touch custom domains, DNS, zones, routes, or any Worker without the `tamdoma-csp-proof-` prefix.
- Do not use `wrangler deploy` on the fixture site's emitted wrangler.jsonc in place (it has no `main`; the proof package is assembled in scratch).
- Do not commit anything under `.temp/` or the fixture site's generated outputs.
- Do not leave the Worker deployed: if the run fails mid-way, delete before returning, and record partial evidence.
- If deploy is refused (auth expired, name taken, quota), stop: record the blocker (operation attempted, identity reference = wrangler OAuth login, error, owner=operator, next action) in your report and return without retry loops beyond the external-API retry (warn, retry once, then fail).
- Exceptions only via a revised brief from A; on conflict return a mismatch with evidence.

## 6. Ordered steps (advisory: ~2 files + live run, under 80 turns)

1. Write `live-worker-proof.ts` implementing the whole pipeline with a `--deploy` flag (live) — keep it deterministic and self-contained; it may `spawnSync('bunx', ...)` wrangler.
2. Run `bun install` in your worktree; run the script live once.
3. Verify criteria 2-4 evidence, write capture + `implementation/live-worker-proof/` artifacts.
4. Update `stages.json` + `recordings/README.md`, run the spine test green.
5. Commit (see trailer rule below), run changed-test command.

## 7. Commands

```
export AKROGON_BASE=0b980618412a2ebfcf487598b5076bba53050d0c
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
bun test ./.claude/hooks/tests/csp-spine.test.ts
bun .claude/hooks/tests/fixtures/csp-spine/scripts/live-worker-proof.ts --deploy
```

## 8. Done-when, evidence and report

All ACs green incl. live evidence + three-way absence proof, spine green, ONE commit with owned paths (script + capture.json + stages.json + README only). Commit trailer required: `Test-Change: .claude/hooks/tests/fixtures/csp-spine/recordings/stage-8/capture.json replaced hand-written capture with the live wrangler-run capture; stages.json/README updated; no test assertion changed` — adjust wording to what actually changed.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
