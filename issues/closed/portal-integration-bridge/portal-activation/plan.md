# Plan: portal-activation

## Decisions

- **D1 — Evidence artifacts under the runner's artifact dir.** Capture doctor's stdout JSON to `.temp/integrations/portal/doctor-active.json` and list-modules' stdout JSON to `.temp/integrations/portal/list-modules.json` (`tee` from the worktree root; the runner already creates `.temp/integrations/portal/`). Record both paths in the implementation report. Note for review: the brief says the JSON output is "committed as the leaf's evidence artifact path" — `.temp/` is gitignored, so what is committed is the recorded path, matching the skeleton leaf's precedent (`Artifact: .temp/integrations/portal/doctor-no-creds.json` in its report).
- **D2 — Credential gate before anything else.** `env_file: .env` resolves against `repoRoot`, which is this worktree; the worktree has no `.env` and the main checkout's `.env` currently lacks both portal names. Step order: run `bun run integration portal doctor`; if the `env` step names missing vars, copy `/home/ivan/Work/infra/tamdoma/framework/.env` into the worktree root (gitignored, operator-sanctioned per the standing design line) and rerun once; if either var is still absent or a session step fails, end the attempt naming the failing step — no fixture substitute, per the design's own termination rule.
- **D3 — `config.yaml`: one-word flip.** `status: planned` → `status: active`. No other field changes; the collectors already include `planned` configs, so the index rows and `.env.example` stay untouched.
- **D4 — `README.md` status note.** Replace the `Status is planned…` paragraph with an `active` statement pointing at the doctor evidence artifact path. No other README edits.
- **D5 — Live read is `list-modules` bare.** `bun run integration portal list-modules` with no `--expected-refs` (brief criterion 4): partner-key exchange asserting `kind: partner`, then `GET /v1/modules`; output saved per D1.
- **D6 — Order proves the flip, not just the commands.** Doctor must pass and its artifact exist before the status flip; the three verify commands run after the flip so they certify the `active` state, then list-modules runs last as the second artifact.

## Read-first

- `issues/open/portal-integration-bridge/portal-activation/brief.md`, `design.md` (authoritative; worktree does not contain them)
- `integrations/portal/config.yaml` (the one-word change), `integrations/portal/README.md` (status note)
- `integrations/portal/commands/doctor.ts`, `integrations/portal/commands/list-modules.ts` (what the two live runs assert)
- `integrations/portal/shared.ts` (`exchangePortalSession`, `exchangePartnerSession`, `assertKeyKind`)
- `integrations/_runner.ts`, `integrations/_internal/profiles.ts` (`env_file` resolution, credential tolerance, artifact dir)
- `integrations/verify.ts`, `.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index-shared.ts` (post-flip gates)
- `learnings/LESSONS.md`

## Interfaces

None. This leaf changes one config field and one README paragraph; it invokes existing commands only.

## Ordered checklist

1. Credential gate per D2: `bun run integration portal doctor`; on missing-env failure copy the main `.env` into the worktree and rerun once; persistent failure ends the attempt naming the failing step. (criterion 1 gate)
2. Passing doctor: rerun with output tee'd to `.temp/integrations/portal/doctor-active.json`; confirm exit 0, every step `ok: true`, client-session detail reports a `clientId`, partner-session a `partnerId`. (criterion 1)
3. Flip `integrations/portal/config.yaml` to `status: active` (D3); update the README status paragraph (D4). (criterion 2)
4. Run `bun run integrations:verify`, `bun run validators:verify-secret-env-index`, `bun run test:integrations` — all exit 0 with the active status in place. (criterion 3)
5. Run `bun run integration portal list-modules` tee'd to `.temp/integrations/portal/list-modules.json`; confirm exit 0 and a `modules` array in the output. (criterion 4)
6. Record both artifact paths verbatim in the implementation report (lesson: named items must appear verbatim, not summarized).

## Verification

- `bun run integration portal doctor` exits 0; JSON shows `config`, `env`, `schema`, `client-session`, `partner-session` all `ok: true`; artifact at `.temp/integrations/portal/doctor-active.json`.
- `integrations/portal/config.yaml` contains `status: active`.
- `bun run integrations:verify` exits 0 (`integrations: ok`).
- `bun run validators:verify-secret-env-index` exits 0 with the active status.
- `bun run test:integrations` exits 0 (the skeleton leaf's report flags one pre-existing `lens-closure-proof` failure on base — if it recurs, reproduce on base before claiming it).
- `bun run integration portal list-modules` exits 0 with a real `modules` payload; artifact at `.temp/integrations/portal/list-modules.json`.
- Configured checks: `bun run hooks:parity && bun run contracts:verify` exit 0.

## Open limitation

`active` certifies the live auth exchange for both key kinds, the schema probe, and one real catalog read. The four write commands and the two vault/info-request pull commands are never executed against the live portal — their live behavior stays unproven by design (no fixture substitute accepted, and no safe live write exists for this leaf). Also, `status: active` changes no runtime behavior: the runner rejects only `disabled`; the flag is a signal consumed by docs and the env-index collectors.

## Dependencies

`portal-skeleton-doctor`, `portal-push-commands`, `portal-pull-and-catalog` — all three are merged in this worktree's history (verified: `5ca6ba203` push bodies, `1ca983c0d` pull/catalog bodies).
