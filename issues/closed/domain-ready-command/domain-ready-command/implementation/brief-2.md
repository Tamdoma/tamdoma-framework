# Brief 2: route docs name the domain-ready command (unit U2)

## 1. Goal

Rewrite the dev-cf-domain-purchase route text so it names the new finishing command `scripts/domain-ready.ts` and matches what that command records. Plan decisions D2, D10 and D12 in `/home/ivan/Work/infra/tamdoma/framework/issues/open/domain-ready-command/domain-ready-command/plan.md` apply. Read its `## Decisions`, especially D2, D4, D6, D7, D9, D10 and D12, and `## Units and waves` → "U2 content". Another worker writes the script at the same time. Describe it from the plan, not from code.

What the command does (from the plan, binding for the text):
- Same handoff as purchase-domains.ts: `inputs: {network_config_path, ledger_path, network_root}`, optional `site_id`, and `outputs: {log_path}`.
- Launch line: `bun --env-file=<framework>/.env --env-file=.env --env-file=.env.local .claude/skills/dev-cf-domain-purchase/scripts/domain-ready.ts <handoff.json>`.
- **D2:** the route runs purchase-domains.ts first, with its own handoff whose `outputs.log_path` is a separate file (`<route log stem>.purchase.md`). purchase-domains.ts's DONE means "purchased" only. Then the route runs domain-ready.ts with the dispatched handoff's `outputs.log_path`. The route is complete only when domain-ready.ts's log reads DONE.
- Per planned site not already in `DOMAIN_READY_STATES`:
  - **Transition check:** a state that cannot move to `domain_ready` halts that site `SATELLITE_ILLEGAL_SITE_TRANSITION` before its lookup.
  - **New mode, log `registered`/`zone_ready`:** one zone lookup (GET `/zones?account.id&name` on the log's account), the active check, and one OS-resolver NS read compared with the zone's nameservers. Then the terminal `domain_ready` log with `zone.branch: explicit`, keeping `approval` and `registration_response.attempts`. Then ledger `current_state: domain_ready`.
  - **New mode, log `domain_ready`:** only the ledger state write and validation, with no outside call.
  - **New mode, no log or a pre-registration log:** the site is reported unready (`PURCHASE_LOG_MISSING` / `CF_REGISTRATION_PENDING` / `CF_REGISTRATION_REJECTED`). Run purchase-domains.ts first.
  - **Existing mode:** adoption (`adoptExistingZone`, `buildAdoptionPurchaseLog`, `zone.branch: adopted`), then ledger `domain.status: configured` and `current_state: domain_ready`. No availability check, approval, spend or registration.
  - **Pending zone:** a missing, not active or not delegated zone halts that site with `CF_ZONE_NOT_FOUND_IN_ASSIGNED_ACCOUNT`, `CF_ZONE_NOT_ACTIVE` or `CF_ZONE_DELEGATION_MISMATCH`, with its log and state unchanged. The other sites finish and the run exits `NETWORK_INCOMPLETE` (log FAILED). The operator reruns later. A rerun makes no outside call for ready sites. There is no poll and no wait bound.
- After the loop: `09-network/purchase-index.json` is rebuilt from every site's live log. Post-purchase validation runs inside the command:
  - schema-valid `domain_ready` log,
  - ledger `current_state: domain_ready` with `domain.status` `purchased` (new) or `configured` (existing),
  - an index row.

  A failure gives `POST_PURCHASE_VALIDATION_FAILED`.
- The command holds `purchase-domains.lock` for its run. A held lock refuses `PURCHASE_LOCK_HELD`.
- It sends only GET requests to Cloudflare. It never creates a zone, never registers, never spends.
- Verification records `propagation_check` with one `system` resolver attempt and `min_ttl_seconds`/`max_ttl_seconds` `null`. DoH TTL collection is not done.
- **D10:** a looked-up zone is `explicit`, meaning lookup with no creation. `auto` keeps its meaning: consume the registration reply's zone when `auto_zone_branch.status == "enabled"`, currently `blocked_pending_smoke_test`. domain-ready.ts implements only the lookup, so `auto` has no implementation. State that limitation.

## 2. Acceptance criteria

The planned tests are committed. Make them pass without editing them:

1. `C6: route texts and blueprint name scripts/purchase-domains.ts then scripts/domain-ready.ts` in `test/purchase-domains.test.ts` is green:
   - per-network.md names `scripts/purchase-domains.ts` and later `scripts/domain-ready.ts`, plus `DONE` and `current_state`;
   - per-site.md, adopt-existing-zone.md, cf-zone-resolve.md, verify-activation.md, post-purchase.md and SKILL.md each contain `scripts/domain-ready.ts`;
   - cf-zone-resolve.md contains no word matching `/\bcreates?\b/i` ("creation" is fine);
   - post-purchase.md contains `configured`;
   - verify-activation.md contains `null`.
2. `every markdown launch line of the seven token readers carries the env-file launch rule` in `test/check-domains.test.ts` is green. Every markdown line under `.claude/` that contains `domain-ready.ts` together with `bun` must carry all three `--env-file` flags, and at least one such line must exist. Mentions without `bun` on the same line are free.
3. The text says each fact once, in plain words. A reviewer will read it for the rerun loop, one check per run, no zone creation, null TTLs, `configured` for existing mode, and "complete only when domain-ready.ts's log reads DONE".

## 3. Read first

Under `.claude/skills/dev-cf-domain-purchase/`:
- `subroutines/phases/per-network.md`: the pattern. Its "The purchase command" section shows launch-line style. Replace the "Route order per newly registered site" section.
- `subroutines/phases/per-site.md`, `prep/adopt-existing-zone.md`, `connectors/cf-zone-resolve.md`, `validation/verify-activation.md`, `validation/post-purchase.md`.
- `SKILL.md`: the description line 6 says "performs same-account zone resolution". The catalog rows are at ~82-90.
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`.

## 4. Changes and interfaces

Owned paths, all under `.claude/skills/dev-cf-domain-purchase/`: `subroutines/phases/per-network.md`, `subroutines/phases/per-site.md`, `subroutines/prep/adopt-existing-zone.md`, `subroutines/connectors/cf-zone-resolve.md`, `subroutines/validation/verify-activation.md`, `subroutines/validation/post-purchase.md`, `SKILL.md`. Nothing must land first. There is no shared test resource. The worktree was created at `0b5ee44b1`.

- **per-network.md:**
  - In "The purchase command", state purchase-domains.ts's separate log path.
  - Add a section for domain-ready.ts with its launch line, what it does per site (above), the rerun loop and the DONE completion rule.
  - Remove the old five manual steps.
  - Halts section: add the domain-ready halts in one sentence.
  - Keep the frontmatter unchanged.
- **per-site.md:** step 2 becomes "run domain-ready.ts scoped by `site_id`" with the launch line. Finish when its log reads DONE.
- **adopt-existing-zone.md:** adoption runs inside domain-ready.ts. Replace the hand `satellite-ledger-cli.ts` steps and `writeTerminalPurchaseState` with what the command records: the log, the rebuilt index, `configured`, `domain_ready`. Keep the "never creates a zone, never registers, never spends" meaning without the word "creates".
- **cf-zone-resolve.md:** `explicit` = domain-ready.ts looks up the zone on the assigned account (GET) with no zone creation and records `zone.branch: "explicit"`. Keep the `auto` line plus the D10 limitation. The "Use shared Cloudflare HTTP, semaphore, idempotency …" line may go if it no longer applies.
- **verify-activation.md:** one OS-resolver NS read per run inside domain-ready.ts, TTLs recorded `null`, a mismatch halts `CF_ZONE_DELEGATION_MISMATCH`, rerun later. No polling.
- **post-purchase.md:** runs inside domain-ready.ts. Ledger `domain.status` is `purchased` for new mode and `configured` for existing mode.
- **SKILL.md:**
  - Description: "verifies the same-account zone by lookup" instead of anything implying creation.
  - The catalog rows for `connectors/cf-zone-resolve` ("Resolve or create" → lookup), `validation/verify-activation` and `validation/post-purchase` name `scripts/domain-ready.ts`.
  - Do not change the frontmatter `routes:`.

## 5. Do-not, reasons and exceptions

- Do not edit any `.ts`, `package.json` or test. Unit U1 owns the code, and tests are locked.
- Do not touch other skills' docs. Other files are out of the leaf scope.
- Do not invent behavior beyond section 1, such as a poll, zone creation or TTL collection. These are design exclusions.
- Use no word "create"/"creates" in cf-zone-resolve.md. It is a literal pin.
- Never run any `git stash` subcommand, because the stash is shared across worktrees. Set work aside with a WIP commit. Before returning, run `git reset --soft 0b5ee44b1` and make one commit.
- Do not stop processes by pattern.

Reasons and exceptions: the scope is fixed by plan.md. The exception is a revised brief from A after a mismatch return with evidence.

## 6. Ordered steps

1. per-network.md, then per-site.md (criteria 1 and 2).
2. adopt-existing-zone.md, cf-zone-resolve.md, verify-activation.md, post-purchase.md (criterion 1).
3. SKILL.md (criterion 1).
4. Run the command below and confirm the two doc tests are green.
5. Commit once: `docs(domain-ready-command): route text names scripts/domain-ready.ts and what it records`. No co-author line.

Advisory size: 7 files, under 30 turns.

## 7. Commands

Install first with `bun install --frozen-lockfile --backend=copyfile`.

- `akrogon run-check --name u2-doc-pins -- bun test --isolate ./.claude/skills/dev-cf-domain-purchase/test/purchase-domains.test.ts ./.claude/skills/dev-cf-domain-purchase/test/check-domains.test.ts`

All tests in those two files must be green. They do not import domain-ready.ts.

## 8. Done-when, evidence and report

Done when criteria 1-3 hold and one commit is made. Cite the `check <label>: <exit> <path>` line. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
