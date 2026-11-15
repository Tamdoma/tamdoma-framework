# Final-shape check: slot C (round 1 reply)

Scope: items 5 [CORRECTION] and 10 [OPERATOR ACTION], checked 2026-11-14. One real defect (F2). The rest are wording corrections or verified fits.

## Item 5 [CORRECTION]: output inside `outputs.deliverable_dir`

**Matches the operator's words: yes.** The operator said save them where the framework says, probably inside `.spec/workspaces/website/`. The canonical `deliverable_dir` sits exactly there (schema example `/.spec/workspaces/[workspace]/deliverables/architecture/local-business-ia/`, .claude/workflow/orchestrator/handoff-schema.md:32 and :239). The live Buffalo example also checks out: `/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators/.spec/workspaces/website/deliverables/architecture/ia/` exists and holds IA deliverables.

**Fits an existing pattern: yes, no new mechanism.** Resolved handoffs must carry `deliverable_dir`, and it grants recursive write authority beneath it (handoff-schema.md, Outputs section). The integration keeps required `--out` with a must-exist check and does no workspace resolution. The calling skill already holds the path and already converts the leading-slash repo-relative form to a filesystem path (for example .claude/workflow/scripts/lib/blueprint-run.ts:368 joins the project root with the stripped path). The client-project claim also checks out: Buffalo carries `integrations/` and `"integration": "bun integrations/_runner.ts"` in its package.json, so the runner executes with that project as its root.

**F1 (wording, cited fact too broad).** "Every dispatched skill already receives `outputs.deliverable_dir`" overstates the schema. Skills whose manifest declares `output-type: log` are exempt (handoff-schema.md, Outputs section, first paragraph and field table). The schema also allows `deliverable_dir` anywhere under `/.spec/` or `/.temp/`, or under the active workspace artifact root (Outputs section, path paragraph). The workspaces/deliverables path is the canonical form, not the only legal one. Neither point breaks item 5 — both known consumers produce deliverables and the integration only receives `--out` — but the shape text should say "every deliverable-producing dispatched skill".

**F2 (real defect: item 5 conflicts with item 6 unless one line is added).** Item 6 says no `--force` and fresh data uses a new folder. Item 5 puts `--out` in a subfolder of the skill's `deliverable_dir` and leaves the subfolder name to each consumer chart. `deliverable_dir` is stable for a skill across dispatches (it is a fixed category/skill path), so a consumer chart that fixes one subfolder name makes fingerprint reuse span dispatches. A wireframing re-run months later would silently reuse the old SERP at $0, which defeats item 6's fresh-data rule and signpost S1 (judge the SERP as it is now). Both items can be implemented exactly as written and still produce this. Fix in the shape: the `--out` subfolder must be per run (named by the consumer per dispatch, for example by date or run id). Consumer charts then inherit the rule instead of each deciding blind. A related consequence, not a defect: reuse only hits within one `--out`, and each skill writes inside its own `deliverable_dir`, so the same query bought by IA is not reused by wireframing. The repeated cost is cents.

**No defect on the manifest interplay.** Item 5 (raw answers plus `manifest.json` in `--out`), item 3 (cost row written when the answer arrives) and item 9 (write the manifest, then raise) are consistent if the manifest is rewritten atomically per task. That matches the per-task durable record the rebuttals asked for.

**F3 (wording, recordings).** "The existing recording convention under the testing skill's `kit/fixtures/recordings` (two exist today)" is accurate on the count: `.claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/` and `.claude/skills/test-audit-technical-seo/kit/fixtures/recordings/` both exist. It is not the only recordings convention in the repo (for example `.claude/skills/dev-cf-pages-deploy/data/recordings/`). Since the shape defers the choice per leaf, this is a naming nit, not a conflict.

## Item 10 [OPERATOR ACTION]: $50 dashboard daily limit

**Matches the operator's words: yes.** The reply says "10 - $50" and the item records $50, owner operator, pending. No other item is changed by it.

**Cited facts.** Error 40203 is the daily cost limit, set in the account dashboard API Settings (docs.dataforseo.com/v3/appendix/errors/, checked 2026-11-14). The current account day total is 1000 and the balance was 42.804242 on my free `user_data` checks (2026-11-14), so the shape's note that $50 sits above today's balance and the balance binds first is correct. One cited fact I could not verify from a primary source in this check: "resets 00:00 UTC". The docs I reached confirm a daily limit and error 40203 but do not state the reset hour. Treat the reset time as unverified, not wrong. It changes nothing in items 1 to 9.

**Conflicts: none.** Item 9's per-invocation `--max-cost` and the N2 charting budget remain the binding per-run limits, as the shape itself notes. `doctor` reporting the configured limit (item 1) is supportable from `user_data` (`money.limits.day.total`), which my checks read. The $50 action also does not collide with item 5 or item 6: reused files cost $0 and daily spend only moves on fresh paid tasks.

## Verdict

Item 10: no defect. Item 5: direction and mechanism are right and operator-matching. Add the per-run subfolder rule (F2) before this becomes a leaf contract, and tighten the two wording points (F1, F3) and the unverified reset time.
