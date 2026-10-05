# Fork: audit mechanism leftovers (round 8 carries)

## Question
Inside a prep leaf, who is the second agent that checks the register? In the 5a auditor calibration, how are false findings limited, and how does a rerun after a method change avoid tuning to the known cases?

## Carries
Locks: register built by script plus the K4 scan agent and checked by a second agent (forks/protected-text.md 3a). Prep leaf then rewrite leaf per unit (forks/leaf-shape.md 3a). 5a: the full audit loop runs blind on `slots/proto-arch-create-ia/rewrite.patch`, a second agent matches findings by meaning against the confirmed losses, at least 90% found, below that the method changes and the test runs again (leaf-shape.md 5a). Final-shape restatements: one frozen deduplicated numbered case list mapped to the patch at `852bf22ef`, auditor in a checkout without `issues/chart/`, first blind pass scored, retries use fresh-context auditors, zero-loss acceptance rule separate. Sources: `issues/chart/skill-rewrite-tooling/slots/leaf-review-C.md:62-66` (S5, S7, S9), `leaf-review-B.md:71` (F16).

## Findings
Round 11, single slot (A), read 2026-10-05.
- better-than-training, `/home/ivan/.claude/skills/check-issue/SKILL.md:10`: initial check.review runs both slots blind on the same head. akrogon config: slot A is pi on devin/swe-2-max, slot B is codex on gpt-6.1-sol. Changed: an independent second checker on a different model already exists in every leaf's lifecycle.
- practitioner, Grace, Hadfield, Olivares, De Jonghe (Anthropic), "Demystifying evals for AI agents", anthropic.com/engineering, 2026-01-09, read 2026-10-05: "Test both the cases where a behavior should occur and where it shouldn't. One-sided evals create one-sided optimization." LLM judges "should be closely calibrated with human experts". Changed: supports scoring false findings, not only found losses.
- better-than-training, `slots/proto-arch-create-ia/rewrite.patch`: 69 hunks. Case sources 36 + 10 + 4 before dedupe (slots/ledger-audit-B.md, probe-repair-C.md, probe-reaudit-B.md). A hunk can hold several losses, so a finding must name the lost fact to be matched.
- model-knowledge (searches for held-out practice in LLM-judge calibration found nothing stronger than the general ML rule): a rerun on the same cases after changing the method measures fit to those cases. A held-back third of about 50 cases is about 16 cases, where 90% allows one miss.

## Round 11 (2026-10-05)
Single slot. Questions 1-3 presented, then restated in plain language on operator request ("elid").

## Answer (round 11)
Operator 2026-10-05: "1a | 2a | 3a"
- 1a: the register's second checker is the prep leaf's own check.review. Both slots check the register against the skill (rows, locators, expected counts or hashes, missed protected text) as part of their blind review. No extra agent.
- 2a: every auditor finding quotes the base text and names the lost or changed fact. A fresh agent marks each finding real or false. A real loss outside the case list counts as real. Pass needs at least 90% of the case list found and at least 80% of findings real.
- 3a: before the first blind run, one random third of the frozen case list is set aside and locked. The first run is scored on the full list, and its report shows misses only from the visible two thirds. A rerun after a method change is scored only on the held-back third.
