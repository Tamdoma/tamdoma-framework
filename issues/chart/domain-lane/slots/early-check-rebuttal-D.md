# Rebuttal, early-check, slot D

Disagreements, attribution fixes and two position changes. Read 2026-11-12.

- R1 (Q1, 1a is unsafe without a launch change). A's own Bun evidence settles my open question against 1a as written: `--env-file` overrides which `.env` files Bun loads, so init, started with `--env-file=<framework>/.env`, does not see a project `.env.local`. That is where both #602 projects put the account tokens. An in-process check inside init would then halt `MISSING_ENV` at phase 1 on a project whose tokens are in place, and the purchase command would find them later. Route plan is started with no `--env-file` (`.claude/skills/arch-plan-satellite-network/SKILL.md`, Route plan run line, read by me 2026-11-12), so B's check in init and in plan would read two different environments and can disagree about the same network. 1a holds only if the same leaf fixes the launch lines so init, plan and the purchase command load one named token source. If that is out of scope, the check has to be the separate command (1b).

- R2 (Q1, position change toward B). B's point about checking before publication is better than my new phase for the taken-name case. A halt before the ledger exists leaves nothing bound to the bad name, so "edit the config, rerun" is the whole way forward and my open question 2 disappears. I withdraw the new phase if R1 is solved. One thing I did not verify and B's reason depends on: that `hostingLedger.assign` for the same network key is safe to run twice after a halt (reader agent quote of `init.ts:277-286`, not opened by me). If a second assign can pick different accounts or fail, the rerun is not clean. The leaf should prove it with a test.

- R3 (Q1 plan re-entry, position change). I said no. The merged evidence that `entry_phases` includes `network-plan` changes that: an update walk that adds sites with new names starts at plan and never runs init, so those names would be checked only at purchase. A check at the start of a writing plan is needed for that entry. It should cover only the work set, so a replan of a live network makes no call when no site needs a domain.

- R4 (Q1, wrong tag). "Rejected by all: ... new phase (A,B,C)" contradicts 1b, where the new phase was my pick. It was rejected by A, B and C, not by all.

- R5 (Q2, mis-attributed and not possible as written). "Currency other than the approval's (C,D)": I did not write that. It also cannot be checked at this point, because no approval exists before the gate. What can be compared is the fixed currency the approval will carry: `PurchaseApproval.currency` is the literal `'USD'` (reader agent quote of `satellite-ledger.ts:26-53`, 2026-11-12). Say "a quoted currency other than USD".

- R6 (Q2 existing-mode zone read, position change). I drop it. It was report-only, so it stopped nothing, and it adds a second call type and a second reply shape to a check whose job is the two late halts in #602 and #606. Token presence for existing-mode sites stays.

- R7 (Q4 dry-run route). My "route goes whole" assumed the check was its own blueprint phase. Under 1a there is no other way to run the check by hand, and it is needed for networks already past phase 1 and for a rerun before the gate. In that case keep the route name as the thin entry (A, B, C), and it needs a script file that calls the shared function. Remove the route only if 1b is taken.
