# Brief 2 (unit U3): launch-rule docs and the operator token doc

Worktree: `/home/ivan/.akrogon/worktrees/framework/early-check-u3`
Read the brief before editing, follow sections 5 and 6, reread section 8 and fill its report before returning.

## 1. Goal

Plan decisions D6 and D8 for the files this unit owns: every documented
`bun` launch line of the six token-reading scripts carries
`bun --env-file=<framework>/.env --env-file=.env --env-file=.env.local <script> ...`
(later file wins; a missing file is skipped), and
`.claude/docs/secret-env-operator-setup.md` gains the `CF_<acct8>_API_TOKEN`
section the operator needs.

## 2. Acceptance criteria

1. `.claude/skills/arch-plan-satellite-network/SKILL.md`: the `init.ts`
   launch line (currently
   `bun --env-file=<framework>/.env .claude/skills/arch-plan-satellite-network/scripts/init.ts ...`)
   gains `--env-file=.env --env-file=.env.local` between the existing flag
   and the script; the env paragraph after the run block gains one sentence
   that project `.env` / `.env.local` supply the per-account
   `CF_<acct8>_API_TOKEN` Registrar tokens the early check and the purchase
   command read, with later files winning over earlier and absent files
   skipped. Do not touch the `network-plan.ts` launch line (not a token
   reader).
2. `.claude/skills/dev-cf-pages-deploy/SKILL.md`: the three launch lines
   for `scripts/run-per-site.ts`, `scripts/run-network.ts`,
   `scripts/run-per-pitch.ts` (around lines 176/184/192) each gain all
   three flags. Do not touch any other line.
3. `.claude/skills/dev-cf-pages-deploy/subroutines/phases/per-network.md`
   (line ~45), `per-site.md` (line ~48), `per-pitch.md` (line ~81): each
   launch line for `run-network.ts`, `run-per-site.ts`, `run-per-pitch.ts`
   gains all three flags. Do NOT touch
   `subroutines/phases/shutdown.md` — it names `run-per-site.ts` but is
   recorded out of scope (its real start is the teardown's spawn).
4. `.claude/docs/secret-env-operator-setup.md` gains one section:
   - names `CF_<acct8>_API_TOKEN` (the token env-var convention the labeled
     config's `infrastructure.cf_hosting_pool[].api_token_env` carries);
   - names the three files the launch line loads in order —
     `<framework>/.env`, then `.env`, then `.env.local` — with later files
     winning on a shared name and a missing file skipped;
   - names the Registrar permission the token needs (a read of
     `/accounts/<id>/registrar/domain-check`, shared with the purchase
     command's token contract; copy the permission wording the doc already
     uses for the purchase lane).
   Place the section where the doc already documents account token envs;
   keep it to one section.

## 3. Read-first list

- The four edited files at the line numbers above.
- `.claude/skills/dev-cf-pages-deploy/subroutines/phases/shutdown.md` (read
  only to confirm you do not touch it).
- `.claude/docs/secret-env-operator-setup.md` whole file (placement +
  permission wording).
- `ponytail.md` in this skill folder.

## 4. Change list

Owned paths (edit only these):
- `.claude/skills/arch-plan-satellite-network/SKILL.md`
- `.claude/skills/dev-cf-pages-deploy/SKILL.md`
- `.claude/skills/dev-cf-pages-deploy/subroutines/phases/per-network.md`
- `.claude/skills/dev-cf-pages-deploy/subroutines/phases/per-site.md`
- `.claude/skills/dev-cf-pages-deploy/subroutines/phases/per-pitch.md`
- `.claude/docs/secret-env-operator-setup.md`

One commit for the unit.

## 5. Do-not, reasons and exceptions

- Do not touch `shutdown.md`, `network-plan.ts` lines, `satellite-ledger-cli.ts`
  lines, `test-audit-satellite-network` launch lines (`run-per-site.ts`
  there is that skill's own script, a different path) — only the six
  scripts named, and only lines whose script segment is one of
  `arch-plan-satellite-network/scripts/init.ts`,
  `dev-cf-domain-purchase/scripts/{check-domains,purchase-domains}.ts`,
  `dev-cf-pages-deploy/scripts/{run-network,run-per-site,run-per-pitch}.ts`.
- Do not add files, flags, or a fourth env file; the rule is exactly three
  `--env-file=` flags in this order.
- Do not edit anything under `test/` or any `.ts` file — this unit is docs
  only.
- A doc line you think should change but is excluded: return it as a
  mismatch note, do not edit.
- Reasons restated: the design names the six scripts and records shutdown
  and non-token readers out of scope; corrections come back to A.

## 6. Ordered steps

1. `arch-plan-satellite-network/SKILL.md` (criterion 1).
2. `dev-cf-pages-deploy/SKILL.md` three lines (criterion 2).
3. The three route texts (criterion 3).
4. `secret-env-operator-setup.md` section (criterion 4).
5. Run section 7 greps; commit.

Advisory size: 6 files, ~20 turns.

## 7. Commands

Install first only if you need `bun`: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`

Verify with greps run through `akrogon run-check --name u3-<label> -- sh -c '<cmd>'`:

- `grep -rn "init.ts" .claude/skills/arch-plan-satellite-network/SKILL.md | grep "env-file=<framework>/.env --env-file=.env --env-file=.env.local"` — ≥1 hit.
- `grep -rn "run-per-site.ts\|run-network.ts\|run-per-pitch.ts" .claude/skills/dev-cf-pages-deploy/SKILL.md .claude/skills/dev-cf-pages-deploy/subroutines/phases/per-network.md .claude/skills/dev-cf-pages-deploy/subroutines/phases/per-site.md .claude/skills/dev-cf-pages-deploy/subroutines/phases/per-pitch.md | grep bun | grep -v "env-file=<framework>/.env --env-file=.env --env-file=.env.local"` — zero hits.
- `grep -n "CF_<acct8>_API_TOKEN\|.env.local\|Registrar" .claude/docs/secret-env-operator-setup.md` — all three present.
- `grep -rn "run-per-site.ts" .claude/skills/dev-cf-pages-deploy/subroutines/phases/shutdown.md` — confirms the file exists and you left it alone.

## 8. Done-when, evidence and report

Done when all four criteria hold and the greps show the expected results.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
