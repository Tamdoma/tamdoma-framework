# Brief U8: Landing blueprint join docs

## 1. Goal

Document join behavior in the advertising landing blueprint. Covers plan D14.

## 2. Numbered acceptance criteria

1. `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` Pages Required lists offer routes `/<slug>`, `/<slug>/v/<variant>`, disclaimer, thank-you, plus conditional per-offer privacy.
2. Development phases note offer-scoped outputs under `src/offers/<slug>/` and `public/offers/<slug>/`.
3. `deployment-prep` notes join mode: hub check, gate, intake-artifact check, no wrangler or hub-field writes, push checkpoint kept.
4. `deployment-bringup` notes join mode: no local deploy or trigger calls, head-equality gate, deployments poll after prep_at, full route checks.
5. `deployment-go-live` notes join mode: no DNS/cert/domain/redirect calls, new plus running route checks, `completed_at` only on full pass.
6. Prep checkpoint step (around l.816) names the offer form intake artifact `/.spec/shared/business/integrations/offers/<slug>/form-access-key.txt` in place of the `FORM_ACCESS_KEY` env confirm.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` (deployment sections l.152-180, checkpoint l.816, Pages Required l.1297)
- Design Leaf architecture blueprint bullet and Interfaces offers.yaml (copied facts in section 4)

## 4. Change list and needed interfaces

Prerequisites: none. Doc-only; lands in wave 2.
Owns: `advertising-landing-page.md` only. No other file.
Consumes: design join rules. Produces: human doc for join flow.

Facts to state: one deploy.yaml; prep keeps push checkpoint; bring_up waits for Builds on existing Worker; go-live checks new paths without cutover; per-offer intake artifact path; per-offer privacy when vendors or purposes differ.

## 5. Do-not, reasons and exceptions

- Do not change standalone project flow or claim mass moves; landing-multi-offer 3a forbids it. Reason: locked. Exception: none.
- Do not add analytics or EmDash steps; sibling leaves own them. Reason: scope. Exception: none.
- Do not touch skill docs; other units own them. Reason: independent picks. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Restated: stay in the one owned file for the reasons above; any scope change needs a revised brief from A.

## 6. Ordered steps

1. Pages Required plus development phases for criteria 1-2.
2. Deployment phases for criteria 3-5.
3. Checkpoint intake artifact for criterion 6.
4. Grep the file for stale `FORM_ACCESS_KEY` env-confirm claims in the join path and fix only those lines.
5. Run section 7 command.

Advisory size: about 1 file and under 8 turns.

## 7. Commands

```bash
AKROGON_BASE=37ca7c8d231cb6d030451097d692de0b79b553c5 bun run hooks:parity && bun run contracts:verify
```

Run from worker worktree root after `bun install` if needed. Only gate command.

## 8. Done-when, evidence and report

Done when criteria 1-6 hold, section 7 passes, one commit holds only the blueprint.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
