# Final-shape check: slot B

## 5. Output correction

**Operator fit and pattern.** No defect in the choice to put skill evidence inside the calling skill's deliverable directory. It follows the operator's instruction to use the framework and likely website workspace. The existing handoff grants recursive write authority under that directory: `.claude/workflow/orchestrator/handoff-schema.md:234`. The Buffalo project has `.spec/workspaces/website/deliverables/architecture/ia/`, an integrations directory, and the runner script in its `package.json:17`.

**F1: Overstated handoff rule.** Not every dispatched skill receives `deliverable_dir`: log-only skills are exempt. Nor must every deliverable directory be under the stated workspace path. The rule also accepts `/.spec/`, `/.temp/`, and the active named workspace artifact root. See `.claude/workflow/orchestrator/handoff-schema.md:222` and `:230`. State this as the rule for the intended IA and wireframing consumers and confirm their manifests and resolved handoffs.

**F2: Path conversion needs to be explicit.** A handoff's `/.spec/...` is repository-relative notation, not a filesystem absolute path. Running from the client root alone does not turn a literal leading-slash path into a client path. The existing resolver strips leading slashes at `.claude/hooks/infrastructure/handoff-resolver.ts:204`. The calling script must use the framework's repository-path resolution before passing `--out`, and create that directory before invoking a paid command. This fits the existing pattern without a new workspace resolver.

**F3: Recording destination needs authority.** A testing skill cannot write to `kit/fixtures/recordings` merely because that convention exists. The normal handoff only grants recursive authority inside its declared `deliverable_dir` (`.claude/workflow/orchestrator/handoff-schema.md:234`). Resolve the recording destination through the existing authorized testing workflow before running a leaf; do not assume the deliverable-dir rule authorizes it.

## 10. Operator action

**Operator fit.** The proposed $50 daily limit matches the operator's answer. It is correctly marked pending. The provider documents the dashboard daily limit, UTC-day reset and 40203 response: [DataForSEO daily limits](https://dataforseo.com/help-center/limit-my-payments), accessed 2026-11-14.

**F4: The stated run bound is not assured.** Item 10 calls item 9's code cap a per-run bound. Item 9 prices the first request from a highest observed cost that does not yet exist, and later calls can cost more than prior ones. Item 3 also allows concurrent calls. Item 8 retries uncertain paid attempts. Therefore the actual spend can exceed that cap; N2 remains the separate charting budget. Describe item 9 as the chosen best-effort stop, not a guaranteed bound, and record the exposure. Items 3, 8 and 9 are the operator's chosen behavior, so this correction does not substitute another design.

**F5: Balance claim is conditional.** The $42.80 balance is a dated observation (`issues/chart/dataforseo-integration/forks/signposts.md:36`), and auto-recharge is unconfirmed. It cannot establish that balance will bind before $50. State that it would bind if unchanged and no recharge occurs. The provider describes auto-recharge in its [dashboard guide](https://dataforseo.com/help-center/dfs-dashboard-how-to-find-everything), accessed 2026-11-14.
