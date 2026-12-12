# Walk handoffs

## Question

### 1 · How does the operator get the client's review link while an earlier step still waits?

The site is deployed, but the walk sits at `analytics-apply-preflight`, waiting for a tag container id. The operator asks for the Lens review link now. The draft tool refuses, because that job is also the later phase `site-client-review`.

### 2 · When a required list is empty on purpose, who decides that is fine?

The blueprint says to pass `affected_files: []` on the first review deploy. The draft tool calls it missing.

### 3 · Does a deploy prep have to name a Cloudflare zone id?

The skill's input list says optional, "null when the project deploys on workers.dev only". The skill's own schema says required, null allowed. So a draft passes and the skill then halts.

### 4 · Is the refused `inputs.workspace` key already fixed on main?

### Carries

- Signposts (forks/signposts.md `## Taken`): 1a make it right where it is made and remove guards, 2a close what no longer holds, 3a keep settled rules unless their reason no longer applies.
- Operator: use less code, remove redundant code that causes the problem first, look at loops, targets and signals. "you don't have to refix what's already been actually fixed".
- #816 (commit d419ba6407) is settled work: a walk review that matches an EARLIER repairs phase runs as that phase, so its findings become repair units.
- Map positions already on record: INTAKE.md `## Agent findings`.

## Findings

Full notes: slots/walk-handoffs-A.md, -B.md, -C.md, merged in slots/walk-handoffs-merged.md, rebuttals slots/walk-handoffs-rebuttal-B.md and -C.md.

A's runs, 2026-12-10, scratch clone of cd2ae6b0ab, no account used, clone only; state at `analytics-apply-preflight` (index 47):
- `handoff-resolver.ts draft dev-lens-connector --mode direct --workspace website --project p1 --overlay <site-review>`: exit 1 with the slot refusal. With the throw removed: RESOLVED, mode direct, no phase.
- `draft dev-cf-workers-deploy --mode direct` with `affected_files: []`: `affected_files` missing. `--phase deployment-prep` with `custom_domains: []`: `custom_domains` missing. With the array line removed from `hasValue`, neither is missing.
- `--phase deployment-prep` without `zone_id`: not flagged.
- `--phase deployment-bringup` and review deploy with `--workspace website`: no `inputs.workspace`; prep has it.
Limits: the draft step only. No dispatch, deploy or Lens call was made.

- better-than-training: #816's refusal was A's autopilot pick (issues/closed/walk-gates-carry-phase design, commit a46284de06). The operator's #816 words are "Fix this in the framework, not only on this site."
- better-than-training: `phase-sequence.ts` phaseRequest skips direct handoffs. `ensure-review-link.ts` reuses the active link for the same start address.
- better-than-training: `go_live` in deploy-core.ts is the only reader of `worker.zone_id`, before any DNS call (C).
- better-than-training: a moved phase breaks sites whose saved phase name no longer matches its index (`validate-phase-sequence.ts`, C).

## Taken

A's picks under Full autopilot, 2026-12-10, not operator words: 1a 2a 3a, and 4: fixed on main by c88cf1de3b, no code.

- 1a: a direct draft that matches a `repairs_with` phase at the current slot or later stays direct. The refusal goes: the `current-or-later` status, `walkSlotRefusal` and both callers' branches. The earlier-phase carry of #816 stays. Reason: signpost 1a, code that only guards goes, and the dispatch check already admits direct work. Rejected: 1b never carry (undoes #816), 1c client review before analytics (strands sites standing between those phases, fixes one wait), a defer lane (new state).
- 1a mechanisms: `open-site-round` keeps the rounds and active round of an existing session for the same host; Phase 6r says the link may open early by a direct draft while an earlier phase waits, and client fixes start when the phase is current.
- 2a: sources keep their order by filled values; when none is filled, an empty list that was given counts as given, whatever the skill. Reason: evidence; it keeps a stale empty list from hiding a filled one. Rejected: 2b (hides a filled list), 2c (leaves `custom_domains` broken, lets a forgotten list pass).
- 3a: the deploy schema no longer requires `zone_id` in prep; a missing one is written as null. `go_live`'s check stays. Reason: signpost 1a, writer and checker say the same thing, and 3b cannot work. Rejected: 3b.
- Standing dissent: B on 1a (a script should keep the rounds, not an instruction) and on 2a's cost (some skills never notice an empty list, such as test-audit-deliverable `deliverable_paths`).

Drawings kept:

```
1a  waiting step --> ask for link --> link now
                 +--> later, in order: same link again

              old list   new list   result
2a            []         [a, b]     [a, b]
              none       []         []
```

### Correction 2026-12-10 (A, before handoff)

3a is replaced by 3c. The operator answered "1a, 2a, 3a, 4a" on 2026-10-16 (issues/chart/workers-deploy-run/forks/prep-carryover.md Q1); that answer's binding text says "the key stays required and `null` means no zone yet". A's pick can't overturn it (signpost 3a).

- 3c: the `deployment-prep` phase of every blueprint that has one gives `zone_id: null`, so the draft always carries the key. An id the operator supplies wins. Both schemas and `go_live` stay as they are. Run in the scratch clone: without an id the draft holds `zone_id: null`, with one it holds that id. Cost: a prep drafted outside a blueprint still has to name the key; a repeated prep without the id saves null, and launch asks for it.

The early link: the review deploy runs as the earlier phase `deployment-bringup`, as written; only the Lens `site-review` step is drafted direct (C).

After the final check (B): 3c also covers the extension phase `emdash-add-offer-prep`.
