# Sub-brief 5R: U5 remainder — run live proof, land capture (plan U5, D12; criteria 6-8)

## 1. Goal

Finish plan U5 from the retained worktree's state. The prior worker wrote
`fixtures/csp-spine/scripts/live-worker-proof.ts` (482 lines, uncommitted) but
stopped before running it. You verify the script, run it live once under grant
G2, land the live capture as spine stage 8's recording, and commit. Full
context lives in `brief-5.md` in this folder; this brief scopes only what is
still owed.

## 2. Acceptance criteria

1. Offline half green first: `bun .../live-worker-proof.ts` (no `--deploy`)
   builds the fixture site, emits via real `runPrep`, assembles the scratch
   package. Fix the script if this fails.
2. Stale-worker check: no `tamdoma-csp-proof-*` Worker is left from the prior
   attempt. List the account's Workers (method in brief-5.md section 4); if a
   stale proof Worker exists, delete it with
   `wrangler delete --name <name> --force` and record it, before deploying.
3. Live run executed once by you now (`--deploy`). Observed: `GET /` 200 with
   CSP byte-equal to the compiled policy, `GET /index.html` 307 with the same
   CSP, `GET /dyn` 200 with CSP equal to the compiled policy; none contain
   `lens.tamdoma.ai` or `workers.dev` origins.
4. Cleanup in the same run: Worker deleted; absence read back three ways
   (deployments-list not-found, account list lacks the name, public URL 404 on
   recheck after edge lag).
5. Evidence: leaf folder `implementation/live-worker-proof/` holds the run log,
   raw per-route captures (status line + headers verbatim), wrangler
   deploy/delete logs, and the three absence reads.
   `recordings/stage-8/capture.json` replaced with the real capture
   (provenance.source names worker name + URL, command = script invocation,
   date, revision_hint, wrangler version).
6. `stages.json` stage 8 provenance names the live run date + worker name;
   `recordings/README.md` stage-8 entry no longer says hand-written.
7. `bun test ./.claude/hooks/tests/csp-spine.test.ts` green with the live
   capture (stage 8 replay + red case; `/dyn` `expected_csp` is the compiled
   policy now). Fixture `site/` clean after the run (no dist/, public/_headers,
   csp-policy.json, node_modules, wrangler.jsonc in git status).

## 3. Read-first

- `brief-5.md` in this folder — full U5 context, grant G2 bounds, wrangler
  mechanics. Binding where this brief is silent.
- The retained script
  `.claude/hooks/tests/fixtures/csp-spine/scripts/live-worker-proof.ts` — read
  fully before running; fix bugs in place if the offline half fails.
- `.claude/hooks/tests/csp-spine.test.ts` stage 7-8 blocks — what the live
  capture must replay through.
- `recordings/stage-8/capture.json` (current hand-written shape you replace),
  `stages.json`, `recordings/README.md` stage-8 entry.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths (commit these only):
- `.claude/hooks/tests/fixtures/csp-spine/scripts/live-worker-proof.ts`
  (already written; edit only to fix)
- `.claude/hooks/tests/fixtures/csp-spine/recordings/stage-8/capture.json`
  (replace with live capture)
- `.claude/hooks/tests/fixtures/csp-spine/stages.json` (stage 8 provenance)
- `.claude/hooks/tests/fixtures/csp-spine/recordings/README.md` (stage-8 entry)

Plus evidence (not committed, written to the registered checkout):
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/csp-authority/csp-effective-policy-check/implementation/live-worker-proof/`

wrangler: `bunx wrangler@4.148.0`; auth = OAuth login at
`/home/ivan/.config/.wrangler/config/default.toml`, consumed in-process only.
Worker name: `tamdoma-csp-proof-<YYYYMMDD>-<4hex>`. Account
<TAMDOMA_CF_ACCOUNT_ID redacted>, workers.dev subdomain `withered-silence-050f` (both already in the
script). Deployed Worker name pattern and proof flow are implemented; verify,
do not redesign.

## 5. Do-not

- Never print, copy, or write the OAuth token or `default.toml` contents
  anywhere — consume inside a run process only, print presence/absence only.
- Do not touch custom domains, DNS, zones, routes, or any Worker without the
  `tamdoma-csp-proof-` prefix (grant stop line).
- Do not redesign the script's pipeline; fix only what the offline/live run
  proves broken.
- Do not commit anything under `.temp/` or the fixture site's generated
  outputs.
- Do not leave the Worker deployed: if the run fails mid-way, delete before
  returning, and record partial evidence.
- If deploy is refused (auth expired, name taken, quota), stop: record the
  blocker (operation attempted, identity reference = wrangler OAuth login,
  error, owner=operator, next action) in your report and return without retry
  loops beyond one warn-and-retry.
- Exceptions only via a revised brief from A. If any of these blocks
  correctness, return a mismatch with evidence instead of widening scope.

Reasons restated: the token is a live credential; the grant bounds are
operator-set and narrow; the script is already written so redesign wastes the
live budget; leftovers pollute the repo or the account.

## 6. Ordered steps (advisory: ~4 files + live run, under 80 turns)

1. Inspect the retained worktree state (`git status`, the script, `.temp/`
   leftovers if any). Check what is already done before repeating work. Keep
   what is correct.
2. Stale-worker check per AC2 (offline-safe account list read).
3. `bun install` in your worktree; run the script without `--deploy`; fix any
   offline failure (AC1).
4. Run the script live once with `--deploy` (AC3-4).
5. Copy evidence to the leaf `implementation/live-worker-proof/` dir (AC5);
   update `stages.json` + README (AC6); run the spine test (AC7); verify
   `site/` clean.
6. Commit (trailer rule in section 8); run the changed-test command.

## 7. Commands

```
export AKROGON_BASE=0b980618412a2ebfcf487598b5076bba53050d0c
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
bun test ./.claude/hooks/tests/csp-spine.test.ts
bun .claude/hooks/tests/fixtures/csp-spine/scripts/live-worker-proof.ts --deploy
```

## 8. Done-when, evidence and report

All ACs green incl. live evidence + three-way absence proof, spine green, ONE
commit with owned paths only. Commit trailer required in the final trailer
block:
`Test-Change: .claude/hooks/tests/fixtures/csp-spine/recordings/stage-8/capture.json replaced hand-written capture with the live wrangler-run capture; stages.json/README updated; no test assertion changed`
— adjust wording to what actually changed.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
