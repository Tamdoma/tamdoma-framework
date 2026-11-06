# Worker brief — unit U3: doc corrections for deploy-time purchase-account binding

Worktree: `/home/ivan/.akrogon/worktrees/framework/purchase-account-deploy-u3` (detached at the leaf's committed HEAD).

## 1. Goal

Implement plan decision D5/D6 (brief criterion 6): every deploy-skill doc that still describes a deploy-time account pick, rotation requirement, or account-mismatch-as-`DOMAIN_NOT_READY` is corrected to describe deploy prep binding the purchase log's `cf_assigned_hosting_account_id`, `POOL_ACCOUNT_DRIFT` for identity conflicts, and `pickHostingAccount` as pre-purchase allocation only.

## 2. Numbered acceptance criteria

1. `.claude/skills/dev-cf-pages-deploy/SKILL.md`:
   - Frontmatter `description:` — drop "keeps sticky account assignment for satellite mode" (false); replace with deploy-time purchase-log account binding.
   - `## Purpose` — "picks a Cloudflare account from `infrastructure.cf_hosting_pool[]`" becomes "binds the account id recorded in the site's `08-domain/purchase_log.json` against `infrastructure.cf_hosting_pool[]` (identity conflicts halt `POOL_ACCOUNT_DRIFT`)".
   - `## Subroutines` — the `prep/pick-hosting-account` row's purpose/use-when cells describe pre-purchase allocation ("Assign a Cloudflare hosting account before purchase. Not a deploy step: deploy prep binds the purchase log account."); the `prep/pick-hosting-account` token itself stays exactly as-is (a skill-contract test asserts the literal token).
   - `## Validation Checklist` — "Leaf 12 `08-domain/purchase_log.json` is present, propagated, and account-matched." becomes binding wording ("present, propagated, and its `cf_assigned_hosting_account_id` selects the pool entry; conflicts halt `POOL_ACCOUNT_DRIFT`"). Also fix the "Wrangler account fingerprint matches the selected account" line to name the resolved/bound account.
2. `.claude/skills/dev-cf-pages-deploy/kit/quickref.md` — the required-config paragraph: `cf_deploy_rotation_strategy` is not a deploy requirement; replace the rotation claims with "Satellite deploy prep binds the hosting-pool entry whose `account_id` equals the purchase log's `cf_assigned_hosting_account_id`. Rotation and sticky-label rules belong to pre-purchase allocation." (Keep the list of genuinely required infrastructure fields.)
3. `.claude/skills/dev-cf-pages-deploy/subroutines/prep/pick-hosting-account.md` — the "Pick Hosting Account" paragraph: state it is pre-purchase allocation used by purchase approval and init; keep the existing mechanical description (sticky label reuse, rotation over the pool, `POOL_ACCOUNT_DRIFT` on stale label); end with "Satellite deploy does not run this subroutine: deploy prep binds the account recorded in the site's purchase log."
4. `.claude/skills/dev-cf-pages-deploy/subroutines/prep/pick-pitch-hosting-account.md` — closing line "Satellite deployments continue to use `prep/pick-hosting-account`." → "Satellite deployments bind the account recorded in the site's purchase log during deploy prep."
5. `.claude/skills/dev-cf-pages-deploy/subroutines/validation/preflight.md` — the first paragraph's "Leaf 12 `08-domain/purchase_log.json` readiness" clause: expand to name the account binding — the purchase log's `cf_assigned_hosting_account_id` selects the pool entry and identity conflicts halt `POOL_ACCOUNT_DRIFT` (missing/invalid log or incomplete propagation stays `DOMAIN_NOT_READY`).
6. `.claude/skills/dev-cf-pages-deploy/subroutines/phases/per-site.md` — "This path owns account selection" → "This path binds the site's purchase-log account" (or equivalent binding wording), keeping the rest of the sentence.
7. `bun run skills:scan --json` exits 0 on the worktree (skill-doc shape gate; run it because SKILL.md frontmatter changed).
8. `git grep -nE "sticky|rotation|round_robin|pick" -- .claude/skills/dev-cf-pages-deploy/SKILL.md .claude/skills/dev-cf-pages-deploy/kit .claude/skills/dev-cf-pages-deploy/subroutines` reviewed: no remaining claim that deploy picks, rotates, or needs labels/strategy at deploy time (pre-purchase claims and picker subroutine content stay).

## 3. Read-first list

- The six doc files above (they are small; read each fully before editing).
- `.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts` `skill contract preserves deploy-mode implementation fields` — pins literal tokens that must survive (`prep/pick-hosting-account`, `validation/preflight`, `deploying`, `domain_ready` etc.).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned paths: the six files listed in criteria 1-6. Edit no other file. No prerequisites (wave 1). Shared resource: SKILL.md also feeds `skills:scan` — keep YAML frontmatter valid (`description:` is a block scalar; keep indentation) and keep asserted tokens verbatim.

## 5. Do-not, reasons and exceptions

- Do NOT edit code, tests, fixtures, frontmatter keys other than `description`, or files outside the six named paths.
- Do NOT remove the `prep/pick-hosting-account` subroutine token, its files, or its mechanical description — it stays for pre-purchase callers; only the claim that deploy uses it is corrected.
- Do NOT rewrite the halt-code list in quickref (it already contains `POOL_ACCOUNT_DRIFT` and the schema test pins it).
- If a doc claims something outside this unit's corrections but is also wrong, note it in the report as a limitation, do not fix it. Return a mismatch if a criterion contradicts the file's actual content. Exception: only a revised brief from A authorizes scope change.

## 6. Ordered steps

1. SKILL.md (criterion 1, four spots).
2. quickref.md (criterion 2).
3. pick-hosting-account.md, pick-pitch-hosting-account.md (criteria 3-4).
4. preflight.md, per-site.md (criteria 5-6).
5. Run `bun run skills:scan --json` and the criterion-8 grep; iterate until clean.

Advisory size: 6 files, under ~20 turns.

## 7. Commands

```bash
akrogon run-check --name u3-skills-scan -- bun run skills:scan --json
```

(Setup if needed: `bun install --frozen-lockfile --backend=copyfile`.)

## 8. Done-when, evidence and report

Done when criteria 1-8 hold; commit on the detached HEAD with a message naming the unit; cite the `check u3-skills-scan: 0` line and the criterion-8 grep output excerpt in the report.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
