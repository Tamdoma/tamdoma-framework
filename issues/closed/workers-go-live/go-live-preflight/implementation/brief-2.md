# Sub-brief 2: deploy doc claims for the go-live preflight change (unit U2)

## 1. Goal

Update the human docs that describe `go_live` so they match plan decisions D1–D3: the config-sync smoke gate, the expected-CSP gate and the declared-id/Wrangler-version checks now run at `validation/preflight` in every mode (dry run, unconfirmed, confirmed), before any external call; for `worker.runtime: emdash` the expected CSP is the committed `src/emdash/csp-policy.json` `header`, not `.build-published.json` (which remains the static source).

Worktree: `/home/ivan/.akrogon/worktrees/framework/go-live-preflight-u2` (detached at the leaf's committed HEAD).

## 2. Numbered acceptance criteria

1. `.claude/skills/dev-cf-workers-deploy/SKILL.md` — the line now reading "- Non-dry-run `go_live` requires recorded config-sync smoke evidence, …" (around :281) says the requirement applies in every mode (dry run, unconfirmed, confirmed), before external mutation; keep the rest of the sentence (occupied-zone records, snapshot, exact-host deletes, restore) intact.
2. `.claude/skills/dev-cf-workers-deploy/kit/quickref.md` — :141 "Confirmed non-dry-run `go_live` requires `go_live.config_sync_smoke` evidence…" becomes every-mode wording; keep the rest of the paragraph (`api_preserved`/`config_declared`/emdash sentences) intact.
3. `.claude/skills/dev-cf-workers-deploy/subroutines/phases/go-live.md` — :38, which says the served `Content-Security-Policy` must equal the `csp.header` in `<project_root>/.build-published.json`, is rewritten so static keeps `.build-published.json` while `runtime: emdash` reads the committed `<project_root>/src/emdash/csp-policy.json` `header`; a missing/unusable policy halts `GO_LIVE_CSP_IDENTITY_MISSING` at preflight in every mode (the current text also implies this belongs in the go-live preflight story — mention the check now runs at `validation/preflight` in every mode alongside smoke). The preceding line "…remains blocked until the config-sync durability model is settled" should reflect every-mode smoke gating too.
4. Grep the same three files (plus `kit/` and `subroutines/` once) for any other claim contradicting the new behavior (e.g. "only confirmed", "after attach" for these checks, `.build-published.json` as the emdash source) and fix each stale claim you find; list every changed line in the report.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/dev-cf-workers-deploy/SKILL.md` (:273, :281 area)
- `.claude/skills/dev-cf-workers-deploy/kit/quickref.md` (:57, :133, :141 area)
- `.claude/skills/dev-cf-workers-deploy/subroutines/phases/go-live.md` (:36–38)
- `.claude/skills/dev-cf-workers-deploy/subroutines/validation/preflight.md` (:145–147)
- The leaf's plan is `plan.md` in `/home/ivan/Work/infra/tamdoma/framework/issues/open/workers-go-live/go-live-preflight/` (reference only — do not edit).

## 4. Change list and needed interfaces

Owned paths: the three markdown files above, plus any other doc file inside `.claude/skills/dev-cf-workers-deploy/` carrying a stale claim found by the grep. Shared test resource: none. Consumed output: none — U1 (product code) is independent.

## 5. Do-not, reasons and exceptions

- Do not edit code, tests, or files outside `.claude/skills/dev-cf-workers-deploy/`. Exception: none.
- Do not rewrite structure or rephrase unrelated sentences — minimal line edits only. Exception: none.
- Do not document unimplemented behavior: the new claims must match D1–D3 exactly (every mode, `validation/preflight`, committed policy for emdash only, static unchanged, no new halt codes). If a line implies behavior beyond that, return a mismatch. Exception: a revised brief from A.
- Restating: a mismatch with evidence to A is the only allowed deviation; a revised brief from A authorizes anything else.

## 6. Ordered steps

1. Grep the four targets (`SKILL.md`, `kit/quickref.md`, `subroutines/phases/go-live.md`, `subroutines/validation/preflight.md`) for `smoke`, `dry_run`/`dry-run`, `confirmed`, `build-published`, `CSP`, `preflight` and note every stale claim.
2. Make the edits for criteria 1–4.
3. Re-grep the same terms to confirm no contradicting claim remains; paste the grep output in the report.
4. Commit on the detached worktree (`docs:` prefix); return the commit id and report.

Advisory size: about 3 files and under 12 turns. Clearly beyond that returns a mismatch with evidence.

## 7. Commands

Inside `/home/ivan/.akrogon/worktrees/framework/go-live-preflight-u2`: no test runner needed (docs only). Verification command:

- `grep -n "smoke\|dry-run\|dry_run\|Confirmed\|confirmed\|build-published\|preflight" .claude/skills/dev-cf-workers-deploy/SKILL.md .claude/skills/dev-cf-workers-deploy/kit/quickref.md .claude/skills/dev-cf-workers-deploy/subroutines/phases/go-live.md .claude/skills/dev-cf-workers-deploy/subroutines/validation/preflight.md` — confirm no stale claim survives; cite its output.

## 8. Done-when, evidence and report

Every stale claim updated; the grep shows consistent every-mode wording; one commit on the detached HEAD; report below filled.

Changed files and reasons: <paths and why>
Tests run: <commands and results — grep output cited>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
