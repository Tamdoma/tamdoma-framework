# Brief 2 — docs stop telling the operator to push before bring-up (plan U2 = old U2+U3, D8–D9)

Worktree: /home/ivan/.akrogon/worktrees/framework/bring-up-source-proof-u2

## 1. Goal

Bring-up now pushes and proves the source itself, so no doc may instruct the operator to push the repository before bring-up, and the deployment-prep checkpoint gate becomes the operator's approval to publish the prepared outputs to the production branch — with no new prompt. Plan D8–D9 and the design's doc list.

## 2. Acceptance criteria

- AC1: `dev-cf-workers-deploy` SKILL.md and its named subroutines contain no "already pushed by the operator", "after the operator push", "the operator push", or equivalent first-push-by-operator instruction.
- AC2: `builds-wiring.md` still says bring-up does not create the repository, and no longer says bring-up does not push.
- AC3: `.claude/workspaces/website/blueprints/local-business-website.md` Phase 6-prep gate reads as approval to publish the prepared outputs to the production branch (must literally contain `publish the prepared outputs to the production branch`), Phase 6-bringup action 3 no longer says "connects the pushed GitHub repository", the overview line, checkpoint list entry 5, and deployment summary no longer name an operator push, and the seed note no longer claims `repo.id` is unknowable until the operator pushes (it is resolved by `dev-cf-workers-setup` provision-handoff).
- AC4: `deploy docs stop telling the operator to push before bring-up` test in `deploy-core.test.ts` goes green: no file under AC1 contains those phrases; blueprint contains the gate phrase and lacks `pushes the repository` / `Push the prepared repository`.

## 3. Read-first

- `subroutines/connectors/builds-wiring.md` — first sentence currently "Connect the already-pushed GitHub repository… Do not create the repository or perform the first push."
- `SKILL.md` — subroutine table rows: `prep/emit-deploy-config` ("The operator is about to push deploy config"), `connectors/worker-establish` ("Bring-up begins after the operator push"), `connectors/builds-wiring` ("Worker exists and repo was pushed"); input descriptions at :40/:43 ("already pushed by the operator"). Also the Purpose paragraph is fine as-is (it says the skill can push).
- `subroutines/prep/emit-deploy-config.md` :66-69 and `subroutines/prep/resolve-deploy-target.md` :61/:64 and `subroutines/validation/preflight.md` :61/:64 — same "already pushed by the operator" descriptions on `repo_owner`/`repo_name`.
- Blueprint `.claude/workspaces/website/blueprints/local-business-website.md` at :476, :1067, :1157-1177, :1667, :1740.
- The asserting test: `test/deploy-core.test.ts` `describe("bring-up source proof")` → `deploy docs stop telling…`.
- `ponytail.md` in the skill folder.

## 4. Change list

Owned paths (yours alone this wave):

- `.claude/skills/dev-cf-workers-deploy/SKILL.md`
- `.claude/skills/dev-cf-workers-deploy/subroutines/connectors/builds-wiring.md`
- `.claude/skills/dev-cf-workers-deploy/subroutines/prep/emit-deploy-config.md`
- `.claude/skills/dev-cf-workers-deploy/subroutines/prep/resolve-deploy-target.md`
- `.claude/skills/dev-cf-workers-deploy/subroutines/validation/preflight.md`
- `.claude/workspaces/website/blueprints/local-business-website.md`

Specific edits:

- Input descriptions `repo_owner`/`repo_name` in SKILL.md, emit-deploy-config.md, resolve-deploy-target.md, preflight.md: drop "already pushed by the operator" → e.g. `GitHub owner` / `GitHub repository name`.
- SKILL.md table: `prep/emit-deploy-config` use-when → emit config for a prepared publish, not "about to push"; `connectors/worker-establish` → "Bring-up begins" or similar without operator push; `connectors/builds-wiring` → "Worker exists and source is pushed by bring-up" or neutral equivalent.
- `builds-wiring.md` first sentence: "Connect the GitHub repository to Cloudflare Workers Builds, create production and preview triggers, and trigger the first production build. Do not create the repository." (drop "already-pushed" and "perform the first push").
- Blueprint:
  - :476 overview line → bring-up publishes and proves the source (no operator push pause).
  - :1157 purpose → "Emit preview-safe Cloudflare Workers deploy config, then pause for operator approval to publish the prepared outputs".
  - :1162 action 3 → "Operator reviews the generated config and approves publishing the prepared outputs to the production branch".
  - :1164 hard gate → "Operator approves publishing the prepared outputs to the production branch before deployment bring-up." (keeps the required phrase verbatim)
  - :1175 bring-up action 3 → "Skill connects the GitHub repository to Workers Builds" (drop "pushed").
  - :1067 seed note → `repo.id` is resolved by dev-cf-workers-setup's provision-handoff before deployment-prep; keep the rest of the schema-valid explanation.
  - :1667 checkpoint → "Approve publishing the prepared outputs to the production branch for Workers bring-up".
  - :1740 summary → replace `prep, operator push, bring-up` with `prep, operator approval, bring-up` (or equivalent; keep the audit phrase pattern).

## 5. Do-not, reasons and exceptions

- Do not add a new prompt or gate step: design forbids; the existing checkpoint becomes the approval.
- Do not remove "Do not create the repository" or weaken it: the criterion requires it stay.
- Do not touch code or tests, and do not touch docs outside the six owned paths.
- A test assertion that cannot be satisfied by doc edits → return a mismatch naming it, do not weaken.

Reasons and exceptions restated: scope is fixed; the exception is a revised brief from A.

## 6. Ordered steps

1. SKILL.md descriptions + table rows.
2. The three subroutine input descriptions and builds-wiring first sentence.
3. Blueprint six sites.
4. Run the targeted command; iterate.

Size: 6 files, ~25 turns.

## 7. Commands

- `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "docs stop"`

(That test is inside `bring-up source proof`; it only reads files, no install needed. If `bun test` needs deps: `bun install --frozen-lockfile --backend=copyfile`.)

Keep output you cite through `akrogon run-check --name <label> -- <cmd>`.

## 8. Done-when, evidence and report

The docs test green; commit on the worktree HEAD, message `docs(bring-up-source-proof): bring-up pushes and proves source itself` (close wording fine). Report the four lines below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
