# Chart: ia-revamp

## Destination

Registered repo `framework`. `arch-create-ia` builds local sites from the client's GBP categories and business records (single or multi-location landing pages, keyword- and competitor-based service pages with upward parent links; trust facts stay records placed by wireframing; no support hub until the first article), hands each page's role, target query and locks to wireframing and SEO planning in a form every downstream reader extracts by framework rules, and every IA route runs on fewer, non-duplicated subroutine steps. URL structure stays on the landed URL Rule. Map: issues/chart/serp-wireframing/slots/map-merged.md (M3, I1-I8).

Route: pending

## Forks taken

- [Signposts](forks/signposts.md): copy; original in serp-wireframing
- [Page plan](forks/page-plan.md): 1a plan YAML beside the tree with a blocking match check; 2a IA names locks only; 3a lock H2 = GBP category word for word, up-link jumps to it
- [Business facts](forks/business-facts.md): business-info read confirmed by the operator, two YAML files (gbp-profiles, optional services exceptions + aliases), warn-only nonsense categories, lock = topic; final shape checked
- [Page selection](forks/page-selection.md): Haiku reads Google in the operator's Chrome (place-name uule, pws=0) inside new skill `arch-extract-competition-data`; page per service, merge by shared competitors (3+/0-1/model), one city set per office city, town pages only when distinct; final shape checked
- [Locations](forks/locations.md): homepage = GBP landing page for one-city clients; multi-city homepage targets the main service + a region picked by volume (bare term if none); same-city offices share one landing page; hidden-address office reads at an operator-confirmed `read_place`; keyword ideas from Google Ads `keywords_for_keywords`
- [Trust factors](forks/trust-factors.md): IA carries nothing for trust; records + wireframing (S13)
- [Support hub](forks/support-hub.md): no hub at build; first article via `targeted/apply-change`
- [IA speed](forks/ia-speed.md): `detection/competitors` first, one `mapping/local-pages`, scope/type detection dropped, kits keep checklists, unused outputs dropped

## Spine

Command: `bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts` (pattern of `test:csp-spine` in `package.json`; it also runs inside `hooks:selftest` under `hooks:verify`). Stages, each replaying committed recordings under `.claude/hooks/tests/fixtures/ia-spine/` with its own scripts and checks real:

| Stage | Owner | Consumes | Emits |
|---|---|---|---|
| records | business-facts-records (creates the spine) | `business-info` recordings, confirmation input | checked `facts/*.yaml` for Buffalo and both synthetic fixtures |
| phrases | keyword-research-skill | records, `keyword-ideas` / `search-volume` recordings, recorded model run | `phrases.yaml` |
| reads | competition-read-skill | `phrases.yaml`, committed reads | saved reads, run report |
| IA tree and plan | ia-skill-revamp | reads, `phrases.yaml`, records, recorded model run | tree, page plan, navigation |
| wireframing | serp-wireframing chart (later) | IA outputs, reads | not in this handoff |

Rule owners: the record check is `admin-add-business-records/scripts/check-business-facts.ts` (business-facts-records), read by keyword-research-skill and ia-skill-revamp. Merge bands and search limits live in the keyword skill's settings file (keyword-research-skill), read by competition-read-skill and ia-skill-revamp.

## Open forks


## Fog


## Off route

- URL structure: already settled by the URL Rule (website-url-rule, #620); operator 2026-11-14 "ignore the URL structure".

## Pending steps

none

## Lifecycle seats

- Operator 2026-11-15, verbatim: "Also, put a note, the lifecycle slot A will be Opus 5.5 high effort. Slot b stays Sol 6.1 for this whole epic." Applies to every leaf handed off from this chart: lifecycle slot A `claude-opus-5-5` at high effort; slot B "Sol 6.1" (operator's name, kept verbatim) for the whole epic.

## Consultants

- Restarted 2026-11-14 on entry to this chart before its first fork exchange: B t1wq (codex gpt-6.1-terra high), C t1wr (pi meta/muse-wonder-full-1.0-contributor high), D t1ws (claude claude-fable-5-2 high), `AKROGON_HOME=<scratchpad>/akrogon-home-fw2` (copied into this session's scratchpad from the previous A's).

## Mode record

- mode 2026-11-14T09:12:36Z t1tm /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/ffa05681-82c6-46f2-a5c4-d0d360b02322.jsonl: manual (session mode, set in serp-wireframing)
- mode 2026-11-14T21:09:18Z t1tm /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/ffa05681-82c6-46f2-a5c4-d0d360b02322.jsonl: handover 2026-11-14T21:09:18Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/ia-revamp/door-reset.log: attended next ia-revamp; consultants B codex gpt-6.1-terra high t1vp fx-slot-b, C pi meta/muse-wonder-full-1.0-contributor high t1vq fx-slot-c, D claude claude-fable-5-2 high t1vr fx-slot-d (door-created; restart on chart entry); signposts issues/chart/serp-wireframing/forks/signposts.md; instructions operator door pane t1tm 2026-11-14, verbatim, scope every chart this session: "Slot D is the most creative model, so put a little bit more weight into its decisions." and "I forgot to add that all of the technical aspects must fit the framework and not invent new mechanisms." and "When I say technical aspects, I mean subroutines, scripts, how the skills are built,  etc. Do it all according to the framework patterns." (serp-wireframing/INTAKE.md); URL Rule stands per operator mid-turn message 3 (ia-revamp/INTAKE.md); the operator repeatedly replied "elid" to rounds, so first prints are written that simple; cross-chart record: dataforseo-integration handed off 2026-11-14 (issues/open/dataforseo-integration/: dataforseo-commands, env-example-tidy), proofs P1-P7 in issues/chart/dataforseo-integration/forks/integration-shape.md (SERP organic urls need `resolve_goto_urls: true`, up to 260 s); side findings #636-#639 filed; never open any env file other than `.env.example`; write briefs with quoted heredocs.
- mode 2026-11-14T21:09:42Z t1tm /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/81978408-abaa-4506-9cc6-f8be44d76457.jsonl: continue attended (handover 2026-11-14T21:09:18Z)
- mode 2026-11-15T18:23:52Z t1tm /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/81978408-abaa-4506-9cc6-f8be44d76457.jsonl: autopilot (operator verbatim: "autopilot, but give me the signposts for both first, and then you do full autopilot. I want to steer in the right direction. The signposts can be detailed, so the steering is where I want it to go."); handed: ia-revamp, serp-wireframing; signposts round presented first, A answers nothing before it is answered; consultants B t1wq, C t1wr, D t1ws

## Autopilot

- switch-on: INTAKE.md, "Autopilot switch 2026-11-15 (operator, verbatim)"
- consultant: B t1wq codex gpt-6.1-terra high, C t1wr pi, D t1ws claude claude-fable-5-2 high, supplied seats restarted at this chart's entry; every exchange collected (tail forks, final-shape check, leaf review), none dropped
- signposts: operator — original in issues/chart/serp-wireframing/forks/signposts.md, copy in forks/signposts.md
- route: lifecycle
- friction: the forked-skill `agent_type` probe needed a fresh session (agents load at session start) and `--chrome` for headless claude-in-chrome; P36 records it
- wait: N11b pending (2 ia-skill-revamp runs beyond N11's 10), carried as ia-skill-revamp's `file` input `issues/chart/ia-revamp/approvals/n11b.md`, so `akrogon next` refuses that leaf until the operator answers; the other four leaves dispatch — next: on the operator's answer, write the file with the verbatim answer
- handed off: issues/open/ia-revamp/ business-facts-records, dataforseo-keyword-commands, keyword-research-skill (blocked-by both), competition-read-skill (blocked-by keyword-research-skill), ia-skill-revamp (blocked-by competition-read-skill, keyword-research-skill, business-facts-records); review slots/handoff-review.md, merge slots/leaf-review-merge.md; `akrogon status` valid 2026-11-15
- usage: chart ia-revamp - operator wait 0.0 min, operator turns 1; A=0, B=46752, C=138186, D=258881 output (outcome partial)
- wait cleared 2026-11-15T19:59:09Z: N11b supplied ("yes 12", typed in t6), file issues/chart/ia-revamp/approvals/n11b.md, ia-skill-revamp grant 5 runs

Handed off 2026-11-15
- re-chart 2026-11-16: forks/read-scope.md taken (F1-F13, operator rounds 1-6); plan and $5 keyword budget approved (approvals/read-scope-plan.md). Leaf writing exchange: drafts by A, reviews slots/leaf-review-{B,C,D}.md, decisions K1-K20 (slots/leaf-review-decisions.md; held ones are in each design). Handoff proofs HP1-HP5 in forks/read-scope.md (HP1 $0.18 paid; HP2, HP5 one Google load each, grants[1] now 183 of 1200).
- handed off: new issues/open/ia-revamp/keyword-intent-geo (no blockers); revised competition-read-skill (blocked-by + keyword-intent-geo), ia-skill-revamp (blocked-by + keyword-intent-geo), serp-wireframing ia-page-detail-drop, wireframe-evidence, wireframe-skill-revamp; `akrogon status` valid 2026-11-16. Watch t1xw and seat t1xv notified.
- flagged, no leaf: writer-time local fact finding (operator deferred it).
- usage: chart ia-revamp - operator wait 67.9 min, operator turns 25; A=112624, B=67952, C=247545, D=481438 output

Handed off 2026-11-16
- re-chart 2026-11-16 (later): forks/data-format.md taken (operator round 1 Q1-Q4, Q5 O1), read-scope round 7 (no geo volume lookups; area pages per office, F10a-F10e, J1-J8). Contracts amended in issues/open: keyword-intent-geo (brief, design, readiness), competition-read-skill, ia-skill-revamp, ia-page-detail-drop, wireframe-evidence, wireframe-skill-revamp, wireframe-readers-move. keyword-intent-geo was in check.review on the old contract at 2026-11-16T16:39Z; operator asked to run `akrogon phase keyword-intent-geo plan.synthesis`.

Handed off 2026-11-16
- re-chart 2026-11-16 (evening): forks/provider-marking.md (operator via t1xw, verified: "o2 ... chart it out on autopilot", "change the testing, and redo it", "only for local businesses"). New leaf provider-marking; competition-read-skill blocked-by provider-marking with a changed-query redo. Grants PENDING-OPERATOR (3 keyword runs, $1.00 DataForSEO).
- 2026-11-16: provider-marking grants approved ("yes", approvals/provider-marking.md); watch t1xw told to dispatch.
