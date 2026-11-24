# Brief 2: U2 — prose deletions and the metadata-boundary registry entry

## 1. Goal

Land plan D3 + D4 (brief criteria 3–6): `post-build-gate.md`, `whole-skill-default.md` and `build-verify.md` lose every hand-run command of a registry gate script and every manual grep block; all specimen prose leaves `post-build-gate.md`, `whole-skill-default.md` and `fidelity-gate.md`; `verify-metadata-boundary.js` joins `verification-gates.json` as a blocking gate on the three post-build routes. `pre-page-gate.md`, the variant parity step, and the CSP freshness step stay verbatim.

## 2. Acceptance criteria

1. `bun test ./.claude/hooks/tests/one-gate-path.test.ts` passes: 8 pass, 0 fail — the committed spec is the contract; it reads the live registry basenames so any `scripts/verify-*.js` line left in the three files fails it.
2. `bun test ./.claude/hooks/tests/gate-route-binding-replay.test.ts` passes: 5 pass, 0 fail (the committed deferred-set edit is already at your HEAD).
3. `bun test ./.claude/hooks/tests/gate-route-binding-live-list.test.ts` passes: 20 pass, 0 fail — your registry entry is picked up by its stub generator on `default`, `build-verify`, `page-assembly-finalize`.
4. `bun run hooks:typecheck` exits 0.
5. `pre-page-gate.md` is byte-identical to HEAD (no edit); `verify-variant-parity.ts` and `verify-csp-freshness.ts` commands remain in `post-build-gate.md`.

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/one-gate-path/one-gate-path/plan.md` — D3 (exact deletions), D4 (entry shape).
- `.claude/hooks/tests/one-gate-path.test.ts` — the committed spec; read it first, it defines green.
- The four files to edit: `.claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md`, `whole-skill-default.md`, `build-verify.md`, `fidelity-gate.md`.
- `.claude/skills/dev-build-astro/verification-gates.json` — copy the last entry's shape (`id`/`routes`/`blocking`/`script`/`args`/`timeout_ms`/`artifacts`) for the new gate.
- `~/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

`post-build-gate.md` — delete:
- The "Content Specimen present in component library (when applicable)" checklist line inside "**Content Completeness (Prohibition 6):**".
- The `**Gate list**` numbered block (heading line through the `- A non-zero gate exit BLOCKS completion...` bullet).
- The `**Manual checklist commands**` heading plus its whole fenced bash block (4 grep lines).
- The `**Subroutine checks**` heading plus its whole fenced bash block (metadata-boundary + content-specimen lines).
- The `## Hook-Enforced Gates` section through its last bullet (`**TypeScript composition binding (composition-coverage gate):**` paragraph and the `**Gate registry:**`/`**Enforcement rule:**` lines) — everything under that heading.
- The `- [ ] Content Specimen present in component library: [PASS/FAIL]` line in the report template.
- In `## Validation`, rewrite `- [ ] Blocking behavior implemented (both manual checklist AND hook-enforced)` to name the runner registry path only, e.g. `- [ ] Blocking behavior enforced by the gate runner (run-verification-gates.ts)`.
- Keep: the `**Commands**` astro check/build block, the `**CSP evidence pre-check**` paragraph + command, the variant parity bullet, the `**Checks:**` numbered list, the report template, `## Failure Recovery`, frontmatter.

`whole-skill-default.md` — delete:
- Phase 15's `Run the verification script:` bash block with `verify-astro-data-granularity.js .` and the `Or manually check largest JSON files (Windows PowerShell):` line + powershell block (keep the prose instruction to list largest JSON and split when too large).
- Phase 18's `**Run verification:**` architecture bash block, `**Also run data granularity check:**` block, `**Metadata boundary check:**` block, `**Content specimen check**` block, and the `**Content safety checks:**` block (markdown-leak command + the two greps).
- The `- [ ] Content Specimen present in component library: [PASS/FAIL]` line in the report template.
- Keep the Phase 18 heading/prose and any non-command checklist content.

`build-verify.md` — delete in Step 3 the `verify-astro-data-granularity.js` bash command and the `Or manually (Windows PowerShell):` line + powershell block; keep the Step 3 heading and "REQUIRED when site has public JSON..." prose.

`fidelity-gate.md` — delete the `**Content Specimen structural check** (when `component_library_path` provided):` heading, its two `- [ ]` lines, and its fenced `verify-content-specimen.js` bash block.

`verification-gates.json` — append one gate after `lighthouse-floor`, same indent and key style:
```json
{
  "id": "metadata-boundary",
  "routes": ["default", "build-verify", "page-assembly-finalize"],
  "blocking": true,
  "script": "scripts/verify-metadata-boundary.js",
  "args": ["${project_path}"],
  "timeout_ms": 15000,
  "artifacts": []
}
```

`.claude/hooks/tests/gate-route-binding-replay.test.ts` — no edit needed (committed at HEAD). Creation commit: `7b7c1223f8` (lane HEAD after wave-1 picks).

## 5. Do-not, reasons and exceptions

- Do not write or edit any test: a red planned test is a mismatch returned to A.
- Do not delete the `verify-csp-freshness.ts` command, the `verify-variant-parity.ts` bullet, the `**Commands**` astro build block, or `pre-page-gate.md` — they are explicitly out of scope; touching them fails criteria 5–6.
- Do not delete the inline `Validation command:` grep lines at whole-skill-default ~653/734 — they are not gate-form commands; the spec's grep assertion only checks lines starting `grep`.
- Do not touch `verify-content-specimen.js`, `verify-astro-architecture.js`, or `run-internal-gate-function-proof.ts` — U3 owns them (they are already deleted on your base; that is expected).
- Do not touch `run-verification-gates.ts`, `verification-gates.ts`, or `AREA.md` — U1 owns them.
- Never run `git stash` (shared across all worktrees); to set work aside, commit it and `git reset --soft <creation commit>` before your final single commit.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A.

## 6. Ordered steps

1. Edit `verification-gates.json` (criterion: C4 entry).
2. Edit `post-build-gate.md` per section 4 (criteria 1, 5).
3. Edit `whole-skill-default.md` per section 4.
4. Edit `build-verify.md` and `fidelity-gate.md` per section 4.
5. Run `bun install --frozen-lockfile --backend=copyfile` once, then section-7 commands (criteria 1–4).
6. Commit once; return the report.

Advisory size: ~5 files, under 20 turns.

## 7. Commands

Run each through `akrogon run-check --leaf /home/ivan/Work/infra/tamdoma/framework/issues/open/one-gate-path/one-gate-path --name <label> -- <cmd>` from your worktree root, citing the printed `check <label>: <exit> <path>` line:

- `akrogon run-check --leaf <leaf> --name u2-criterion -- bun test ./.claude/hooks/tests/one-gate-path.test.ts`
- `akrogon run-check --leaf <leaf> --name u2-replay -- bun test ./.claude/hooks/tests/gate-route-binding-replay.test.ts`
- `akrogon run-check --leaf <leaf> --name u2-live-list -- bun test ./.claude/hooks/tests/gate-route-binding-live-list.test.ts`
- `akrogon run-check --leaf <leaf> --name u2-typecheck -- bun run hooks:typecheck`

## 8. Done-when, evidence and report

Criteria 1–5 with pasted check lines and the commit id. Fill in below and return the report.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
