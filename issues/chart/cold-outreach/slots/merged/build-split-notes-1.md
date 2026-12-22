# Merged notes: build-split-notes-1

Batch returns: build-split-notes-1-c2, -h8, -i8, -z0. Tags are provenance only.

## Repo facts raised

- Workspace = `.claude/workspaces/<ws>/manifest.yaml` (4 fields) + `blueprints/*.md`. Phases sit in blueprint frontmatter. Sibling `<ws>/<blueprint>/` or `<ws>/<ws>/` folder for code (c2, h8, i8).
- Outside services = `integrations/<slug>/` run by `bun run integration`. Writes need `--agent-acknowledged-write true`. Each key name needs an `.env.example` row (c2, h8, z0).
- `meta-create-blueprint/SKILL.md:293,306` says to omit `route:` for the default, and `contracts-verify.ts:803-815` fails that. The blueprint must write `route: default` (h8, i8, z0). This is the CHART Off route line. Two notes now confirm it.
- Cron Worker + `send_email` exists only as the fleet-watch pattern. No ManyReach reader, Discord sender or heartbeat exists. `wrangler` is not installed in the repo (h8, z0).
- No framework code calls `hc`. Batch slots are pinned to Claude (`batch-slot-pool.json`, `batch-lane.ts:218-234`) (c2, h8, i8, z0).
- `approval_skill` exists (`approve-checkpoint.ts`, `satellite-network-v2.md:78-82`). No approval that a file edit voids exists (h8, z0).
- `.spec/` is gitignored, so the stop list has no backup there. Rebuilding from the ManyReach block list is the recovery (h8, z0).
- Only the state template is seeded into `.spec/` today (`ensure-spec-exists.ts:231-241`) (z0).
- `issues/config.yaml:8` `env:` must list each key a leaf uses, or the leaf stops (`lifecycle-rules.md:36`). This is a step on main (h8, z0).
- ManyReach spec is now 2.27.0. The charting proofs ran on 2.26.0 (z0).
- A stopped checkpoint blocks every skill until RESUME (`checkpoint-gate.ts:82-85`), so a stop on this workspace also stops reply handling (z0).

## Options for the tree

- O1 coarse, about 11 leaves: 3 prerequisites (ManyReach connector, model call, reply watch) + 8 product leaves (c2). Cost: big leaves mixing paid and free proofs.
- O2 medium, 12 leaves in 4 issues, with a spine command and 7 named stages (h8). Each leaf owns many criteria. Anymail Finder is deferred to a later leaf that opens with its 7-day trial.
- O3 fine, 22 leaves in 7 issues (z0): ManyReach split into read, draft-write and stop-controls. Lead list split into permission check, import, finders, Hunter and build. Offers split into check kinds, cheap worker, group research and free item. Email split into draft, approval file and load. Replies split into stop list, watch job, triage, retention and scorecard. Then the blueprint last. Second handoff: sender setup, start, local.
- O4 staged, about 25 rows in 7 groups including transport (Winnr mailboxes via API, sender connect), a replay prerequisite, and a live-trial group (i8). Handed off in successive cuts as keys arrive.
- All four agree: the local blueprint waits for the first live national test (1a). Campaign start, warm-up on, reply send and test emails stay out of the first handoff (c2, h8, i8, z0).

## Cheap model route (3a)

- Direct HTTP integration `integrations/openrouter/`, with Herdr Core later as its own chart (c2).
- `hc run --bg`/`wait`/`kill` in an isolated `HC_SESSION` with an env allowlist passing only the paid key, plus a thinking cap and replay capture (h8).
- `hc exec -i -- bun <entry>` running `pi -p --mode json --model openrouter/meta/muse-ember-1.1 --thinking low --no-session --no-tools --no-extensions ...` with a clean env holding only `OPENROUTER_API_KEY` (i8).
- `hc run subagent --label pi.model=<setting>` in a scratch folder with no `.env` and a time cap. Thinking is a machine setting defaulting to high (`launch-subagent.ts:27`, pi-extensions repo), so a per-call cap is a change in another repo, or the cap is time only (z0).
- Leaning: through `hc` (the operator's 3a words name Herdr Core). The exact flags (i8 vs z0 on thinking) need a check.

## Finders vs N12

- Defer Anymail Finder to a later leaf opened on day 1 of its trial. Ship MillionVerifier, Hunter and Enrow on free tiers now (h8).
- Include `contact-finders` (Anymail + MillionVerifier) waiting on N12, and ask the operator about Anymail's first paid month, because 100 companies may need 200 credits against a trial of 100 (z0).
- Hand off a useful list first, then prove and add providers in a later cut (i8).
- Either open free tiers now, or cut finder calls to a later leaf (c2).

## Questions for the operator raised

- Q-a. Storing the ManyReach key as a Cloudflare Worker secret is an off-machine copy, and standing design says none exists. It needs a yes (h8, i8, z0).
- Q-b. A dead watch job can't pause sending. Options: accept that and catch a stale heartbeat at the next load or audit (h8, z0), or a second guard hosted elsewhere checks heartbeat freshness and pauses (i8).
- Q-c. Wider ManyReach test calls: follow-up steps on a draft, a second fake contact via bulk add, block-list domains (h8, i8, z0).
- Q-d. Spend caps for the model and finder proof calls, and whose address is looked up. The operator's own address keeps third parties out (h8, z0).
- Q-e. Second sending business: settle as one sending business per project, every record carrying a sender id (h8, i8, z0).
- Q-f. Hand off the proven part now, or wait until N12, N13 and N14 are proven (c2, i8).

## Fog handling

- Contacts per 100 and usable facts per site: measured by running the product after landing, as waiting steps or door measurements (c2, h8, i8, z0).
- Credit rollover: no guess. Move to Off route (h8, i8, z0).
- Pool size: a note, not fog (h8, i8, z0). i8 corrects the pace: 10 domains × 2 × 15 × 22 ÷ 3 = 2,200 a month (the chart's 220 per domain assumes 2 mailboxes, consistent).
- Second sender: settle per Q-e.

## Grants

- ManyReach leaves: N2+N3 and its update, fixtures on a reserved example domain, deleted then read 404. Never start, reply-send or test-email (c2, h8, i8, z0).
- Finder leaves: N12 keys, free calls first (h8, z0).
- Model leaves: N13 key within a cap (h8, i8, z0).
- Watch leaf: N14 + Cloudflare token + Worker secret, nothing retained unless agreed (h8, i8, z0).
- Every leaf: the standing entry for paid harness sessions (h8, z0). i8 limits the standing entry to logged-in harness launches only.

## Steps on main

- `issues/config.yaml` env names, Fog cleared, proofs recorded, `/seed-issue` for the `route:` mismatch, leaf files written, `akrogon preflight` and `status` (h8, z0, i8).

## A's leaning

O3's fine split, with O2's details folded in where they add a guard: the isolated `hc` run with an env allowlist, the hash-bound approval, the explicit `route: default`, and the deferred Anymail leaf. One first handoff once N13 and N14 are proven and the free finder tiers are open. Anymail Finder becomes a later leaf. Q-a to Q-e go to the operator.

## Not carried

- c2's direct HTTP model integration: the operator's 3a words name Herdr Core, and three notes route through `hc`.
- c2's coarse split: leaves mixing paid and free proofs can't be checked independently, and the other notes split finer.
- i8's Winnr API mailbox leaves in this handoff: N5 mailboxes don't exist yet, and they need paid, DNS and credential grants never asked. Second handoff.
- i8's separate replay prerequisite: standing design treats committed recordings as test input. Whether existing replay helpers suffice is a plan question. Carried only if the rebuttal shows no helper fits.
- i8's live-trial group in this tree: it needs N4 to N7.
- h8's per-leaf criteria counts as written: a leaf with 3 multi-part criteria spanning several skills is the coarse risk O3 avoids.

## Where positions differ

- Leaf count: 11 vs 12 vs 22 vs about 25.
- Model route: direct HTTP vs `hc run` vs `hc exec` + pi flags vs `hc run subagent` + label.
- Anymail Finder: deferred leaf vs in-tree waiting on N12 vs later cut.
- Dead-watch handling: accept + stale checks vs separately hosted guard.
- Standing grant scope: every leaf vs logged-in harness launches only.

## Rebuttal, build-split-rebuttal-1, 2026-12-18

Returns: build-split-rebuttal-1-a8, -f1, -f2. Each defence or outcome is listed with the label of the rebuttal that raised it.

- Model route (a8 D1-D3, f1 F2-F3, f2 1): accepted. `hc run` can't clear env or hard-stop, and the `subagent` template reads thinking from machine settings (`launch-subagent.ts:27,115-121`). Route: `hc exec -i --timeout <s> -- bun <entry>`. The entry starts `pi -p --mode json --model <setting> --thinking low --no-session --no-tools --no-extensions` with a clean env built by the entry and a fresh agent dir. `--thinking low` is not a spend cap, so the money cap sits on the provider key (a key with its own credit limit). The leaning's "isolated hc run with env allowlist" is withdrawn.
- `issues/config.yaml` env (a8 D4-D5, f2 2): accepted. A declared name missing from the registered `.env` makes `emitEnvFile` refuse for every leaf (`next.ts:626-633`). Each name is declared only after its value is saved. Every declared value is copied into every leaf worktree.
- `.env.example` rows (f1 F4): seats may not write `.env.*` (`lifecycle-rules.md:15`), and the index check rejects missing and extra rows. The door adds each row as a step on main together with the declaration, before the leaf that needs it. Open for checking whether a door edit to `.env.example` on main is the right owner.
- Standing grant scope (a8, f1 F4, f2 3): accepted. `by: standing` covers only paid logged-in harness launches through run-check (`lifecycle-rules.md:7`). OpenRouter, finder and Cloudflare calls need operator grants with spend bounds. The "every leaf" line is withdrawn.
- Spec 2.27.0 (a8 D6, f1 F6, f2 6): accepted as corrected. Only order quote and pay were added. The 2.26.0 proofs stay valid. New stop line for every ManyReach grant: no `/orders` path, and no orders command in the integration.
- Smaller key (a8 D6): carried. Spec: "Scope of the API key: organization, workspace, or clientspace". A clientspace has "its own users, campaigns, prospects, and API key with complete data isolation". Moving senders needs the main key (403 MAIN_ACCOUNT_REQUIRED otherwise). One ManyReach workspace or clientspace per project, with its own key, settles Q-e and shrinks Q-a. It is a new question.
- Reply triage full thread (a8 D7, f1 F7): accepted. `GET /messages` gives 500 characters, and the thread call is unproven until a real long reply exists. The triage criterion is narrowed to what is provable, and the long-thread proof moves to the second handoff.
- 2% rule (a8 D8): accepted. "Above 2% over the last 100" can't be computed from the API. Rewritten to sender stats `hardBounced`/`bounceRate` per UTC day, keeping 11a's meaning. "First hard bounce pauses" stays, using the `BounceHard` filter.
- wrangler (a8 D9, f2 9): carried. The watch leaf contract names `wrangler` as a pinned dev dependency (standing design allows it when the contract names it). The operator approves it with the contract at the handoff review.
- Per-campaign removal and campaign prospect read (a8 D10, f1 F6): added to the next ManyReach approval.
- Worker storage (a8 D11): added. Cursor and heartbeat need a KV or R2 binding, created and deleted under a grant.
- Cleanup order (a8 D12): carried into fixture cleanup. Delete each contact, then the list.
- Bulk merge keeps old fields (a8 D13, f1 F6): carried. The load sets every field it uses and refuses a contact with a pending step.
- Replay (a8 D14 vs f1 F5 vs f2 4): f2 shows no shared helper covers recorded HTTP and model output for a new workspace, f1 shows argv-only matching can't tell prompts apart, and a8 shows only per-integration seams exist. The not-carried line is reversed: a replay prerequisite leaf is carried, proven by one good case and one break.
- Anymail deferral (a8 D15, f1 F1, f2 9): accepted. Deferring it also defers step 8 (role lookup), the 100-company test and the first-business-type pick. The credit estimate corrects to about 40 to 80 credits for 100 companies at about 1 usable fact in 4, inside the trial's 100. The finder timing goes to the operator.
- Enrow (a8 D16): accepted. The taken email-finders answer runs Enrow and Hunter beside Anymail in the 100-company test, so Enrow is in the tree.
- Q-f (a8 D17, f1 F1): accepted. It goes to the operator.
- Approval phase owner (f2 5): accepted. The approval phase is skill-owned with `approval_skill`, so reply skills run while it waits (`user-phase-gate.ts:52-59`). The walk proves it.
- Facts corrected (f2 6): satellite approval already voids on hash change (`admin-satellite-approve`, `resolve-gate.ts`). Root `.spec/` seeds the full template. The `<ws>/<ws>/` folder has no precedent, so code goes in the sibling `cold-email/national-cold-email/` or a named shared folder decided at leaf writing.
- Stop rebuild (f1 F7, f2 7): partly accepted. The block list holds only the address and a date. With one sender per ManyReach workspace, a rebuild blocks the same people, so the legal core (never email a stopper again) survives. Scope, reason and 90-day repeat protection are lost. Where the private backup lives goes to the operator.
- Dead watch (f1 F7, z0 F6): 8a's "sending pauses if the job fails" can't be met by the job itself. It goes to the operator.
- Unowned surfaces (f2 8): carried. The spine leaf owns `validate-spec-path.ts`, `reserved-dev-paths.ts`, the test lane wiring, `domain-routing.md` and `generate:deps`. Integration leaves own their `.env.example` rows through the door step. The load leaf owns the hash recheck.
- Capacity (f1 F8): carried as an editable open-promise cap in settings that pauses new starts.
- Measurements (f1 F9): carried. Three separate runs: 50-company detection, 100-company sourcing, and the first 100 emails. Only the last unlocks local. The first blueprint ends at a verified inert draft.
- Operator-address proof limits (f2 9): carried as `limits` text.
