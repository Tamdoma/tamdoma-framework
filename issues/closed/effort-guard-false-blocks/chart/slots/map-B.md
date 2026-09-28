# Territory map B

Read 2026-09-27. Intake read in full. All code citations refer to `origin/main` at `d0e9191a4`, not the dirty checkout. Paths below start at `.claude/hooks/` unless stated otherwise.

## Causes and evidence

- **F1 — #67/#71: admission depends on unavailable evidence.** `pretool/pretool-skill.ts:240-246` resolves the running version from this call's transcript entry. `infrastructure/transcript-host.ts:58-60,71-77` requires its exact session/tool identity and polls for three seconds. `infrastructure/effort-guard.ts:129-136` blocks missing evidence. This turns transcript persistence timing into dispatch availability. Restart advice at `pretool/pretool-skill.ts:72-74` cannot repair that dependency.
- **F2 — #85 synchronous forks: missing terminal transcript data becomes a workflow failure.** `infrastructure/effort-evidence.ts:268-281` requires the last attributed assistant entry to have `stop_reason: end_turn`. Current main already waits up to five seconds (`:371,392-407`) before draining an early stop (`posttool/posttool-skill.ts:157-183`). It still records `unverified` after timeout. `posttool/skill-completion.ts:252-260` turns that into `effort_failures`, and `infrastructure/enforcement/rules/verification-gate-failure.ts:49-64` blocks unrelated dispatches. The structural cause survives the existing wait. Whether the reported child lacked a flushed final entry or never recorded the expected terminal shape remains unverified.
- **F3 — #85 reconciliation: historical evidence can recreate current obligations.** `scripts/effort-evidence-reconcile.ts:210-214` targets every latest unverified record, regardless of whether its dispatch still needs reconciliation. At `:235-240`, another incomplete read recreates the failure. A successful rerun clears matching failures (`posttool/skill-completion.ts:170-176`) without retiring the older evidence record. Thus a cleared, finished run can return as a blocker. Latest verified records are not selected, so this is not evidence of arbitrary verified-to-unverified downgrades.
- **F4 — #85 log path: a skill prefix is being used as a category.** `validation/validate-spec-path.ts:11-16,105-126` maps `dev` to `development`. Log patterns extract the category (`:171-173`), and `:615-622` rejects `dev`. The rejection follows the current contract. The intake does not identify the handoff producer, so its exact source of the wrong value is not established.

## What timing was verified

The [hooks reference](https://code.claude.com/docs/en/hooks#common-input-fields), read 2026-09-27, explicitly documents asynchronous transcript writes and potentially missing recent messages at hook time. PreToolUse runs before tool execution. It does **not** promise that the current entry is flushed before the hook, nor establish that every write waits until the hook returns.

The intake's entry/block pairs are 3.058 seconds and 3.176 seconds apart, consistent with the poll budget. Entry timestamps describe recorded events, not filesystem append time. They cannot prove write ordering.

Local metadata checked: `~/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/643bd58d-482d-47cb-9a5c-36971acb7f52.jsonl:1375` contains Skill call `toolu_01Q1wHtnt83Luioj9Yjxgr2D`, timestamp `2026-09-27T04:43:49.446Z`, version `2.1.280`. Adjacent result entries have timestamps `.550Z` and `.505Z`. No matching hook log was available in the searched framework `.spec` files, and `~/.claude/debug` is absent. The two named intake session files were absent under projects. Therefore no independent local tool-entry versus PreToolUse-log comparison was possible. No reproduction was run because it would write outside this map.

## What the version floor protects

The [model documentation](https://code.claude.com/docs/en/model-config#model-aliases), read 2026-09-27, still requires 2.1.280 for Opus 5.5. Earlier hosts also resolve `opus` to an older model. This is a real compatibility prerequisite, not a requirement for basic hooks. Exact failure behavior for a full `claude-opus-5-5` pin on an older binary was not reproduced. The original chart's claim that an older host necessarily ignores the pin and falls back is stronger than the current documentation establishes.

The [skills reference](https://code.claude.com/docs/en/skills#frontmatter-reference), read 2026-09-27, documents model substitution for excluded models. That is a separate restriction from host age. A sufficient version alone cannot prove the requested model ran.

The prerequisite remains useful. This per-dispatch transcript version gate does not. `scripts/effort-preflight.ts:27-34,55-66` already separates installed and running versions. `claude --version` cannot attest an already-running process, and old transcript entries can belong to a prior process after resume. Version is also enforced during evidence classification (`infrastructure/effort-guard.ts:161-165`), so removing only the admission check leaves another version-dependent failure path.

## Material forks

**Q1 — Should host version be a runtime dispatch gate?**

Options: remove the gate and report compatibility in preflight, or build a reliable process-bound version check refreshed on start/resume. **Recommend removal:** eliminate synchronous transcript dependence and retain direct pin/configuration checks. Pitfall: this gives up a framework guarantee that an unsupported host is rejected before spending tokens. Keep the supported-host requirement explicit. Longer polling and trusting the installed binary do not solve attribution.

**Q2 — Should missing effort evidence block work?**

Options: keep blocking all dispatches, block only acceptance of the affected result, or make missing evidence observational while retaining confirmed-mismatch enforcement. **Recommend observational missing evidence:** host telemetry availability should not decide whether completed work exists. Keep `unverified` distinct from `verified`, including in effort evaluations. Confirmed mismatches should affect their own result, not unrelated work. Pitfall: this intentionally relaxes the original brief's every-run proof requirement. It needs an explicit chart decision, not an implementation workaround.

**Q3 — Which records may reconciliation change operationally?**

Options: all historical unverified records, or only dispatches with a current unresolved obligation. **Recommend current obligations:** evidence history may be reread for reporting, but cannot reopen settled work. A rerun/clear must retire the original obligation durably. Pitfall: filtering by age or session loses valid recovery after restart. Never apply completion twice or equate a missing transcript with success.

**Q4 — Should `logs/dev/` become valid?**

Options: keep `development` canonical and correct the handoff source, or support `dev` as an alias throughout path handling. **Recommend the canonical category:** reuse the existing path decision at handoff admission so invalid paths fail before a worker runs. Pitfall: aliases introduce two spellings and can desynchronize declared-output authority from actual writes. Identify the producer before assigning the repair.

## Sources and limits

Primary URLs above were read on 2026-09-27. Original rationale checked at `issues/open/opus-effort-tiers/effort-dispatch-guard/brief.md:14-19`, `design.md:124-128,209-223`, and `issues/chart/opus-effort-tiers/slots/effort-enforcement-B.md:38-50` plus `slots/fable-review.md:28-33`.

Searches on 2026-09-27: `Claude Code PreToolUse transcript written after hook returns transcript asynchronous` found no primary proof of strict after-return ordering. `Claude Code 2.1.280 unsupported model older version Opus 5.5` found reports and release summaries, but no older-host reproduction used here. No practitioner claim overrides the documented asynchronous contract.

## Off route

The five anonymizer items, effort-tier reassignment, new host instrumentation, general settings-resolution work, and changes to the dirty checkout are off route. Acceptance should cover absent-at-hook transcripts, synchronous early stops, repeat reconciliation after settlement, and category-correct handoffs. Do not merely lengthen waits: remove transcript availability from decisions it cannot reliably support.
