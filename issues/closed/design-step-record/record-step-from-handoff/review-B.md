# Slot B review

Base `01b06a57e2e2637d84465fdfa3e1c21bffc66176`. Reviewed head `b5bd9ddcc7cdf76ea794fddecdec7c373ee3a2a8`. Verdict `fix`.

## Fixes

- **F1. Valid JSON `null` crashes the CLI before it names the missing field.** The documented step 4 invocation opens the file supplied by the caller directly. A file containing `null` parses successfully and lacks `inputs.network_id`, a scenario covered by brief C3. `readHandoff` asserts the parsed value is a `HandoffDoc`, then `doc.inputs` throws at `.claude/skills/design-satellite-homepage/scripts/record-design-step.ts:77`. The caller gets a runtime stack trace and loses the required field diagnostic. Validate the parsed value before reading its fields and add a CLI regression case for the JSON `null` file.
- **F2. The malformed-handoff proof misses validation before evidence lookup.** Plan D6 and K3.1 require an invalid handoff to name its missing field even when no effort-evidence record exists. The C3 test seeds matching evidence for every missing-field case at `.claude/skills/design-satellite-homepage/test/design-step-log.test.ts:328`. The absent-file case covers a read failure. The no-evidence case at line 370 uses a valid handoff. Moving field validation after the evidence lookup left the malformed-handoff test green in `implementation/check-dsl-break-b3-1796120366416-2791895.log`. Under that break, a handoff missing `inputs.network_id` without matching evidence would get an evidence error. Add that case alongside the existing evidence-seeded cases and confirm it fails with the ordering break.

## Verification

- F1 reproduced in a temporary Git repository with the documented command and a relative handoff path. The CLI exited 1 with `TypeError: null is not an object` and wrote no log row. The field-diagnostic check failed. `implementation/check-review-b-null-handoff-1796121744260-3479521.log`.
- The final leaf-scope `cheap` check passed in `implementation/check-cheap-1796120852727-2978465.log`. The retained runs on the same head show 5 CLI cases and 4 timing cases passing, plus green `hooks:typecheck` and the C5/C6 searches. The plan's test invocations and core suite wiring remain intact.
- The plan's C5 search corrections remove unrelated flags from the search scope. The recorded base searches still catch the old recorder invocations. For C6, the search excludes the test's environment unset. The committed tree has exactly one `DESIGN_LOG_PATH` reference, that unset.
- Planning recorded the original CLI and caller failures. The B1 Bun assertion failed even though the shell pipeline saved exit 0. B2 exited 1 when reading the cycle as the revision. The B3 result is covered by F2.
- The owning SKILL.md now prints the full command. The workflow reference index, area page and fixture README still describe the callers and capture command accurately. No AREA.md changed. The paid chain caller was checked by diff and typecheck per C5.

## Test-Change trailers

| Commit | Trailer | Judgment |
|---|---|---|
| `b0c4a2f7b4` | `design-step-log.test.ts` moves the CLI proof to the locked handoff-only interface. | The brief removes the old flags and changes the destination. Both intentional prior outcomes, a spend and timing row and refusal without evidence, still have assertions. |
| `b0c4a2f7b4` | `record-design-step-timing.test.ts` adds network and revision to the fixtures and uses the artifact-root log path. | C1/C2/C5 and `design-prep.ts` support the new inputs. The elapsed assertions are preserved. |
| `e2f70bce09` | `record-design-step-timing.test.ts` aligns the seam's DONE logs and dispatch records with the handoff's skill. | `design-prep.ts` emits `design-satellite-homepage`; the log-facts skill check requires the fixture sources to agree. Existing timing and advance assertions are preserved. |
| `b5bd9ddcc7` | `validate-handoff-schema.test.ts` catalogues the inline `design-satellite-homepage:repair` manifest object. | `design-prep.ts` already emits this object. D4 requires the recorder to read it, and the wiring check explicitly allows a catalogue entry for an inline object. |

## 2026-12-01 check.repair

- **B F2 / A F1 repaired in `1117485ea61622e78c48aca23bc7eb9accfd0895`.** The previous CLI cases covered malformed handoffs with matching evidence and a valid handoff without evidence. The new Bun CLI test adds a malformed handoff missing `inputs.network_id` in a fresh fixture with no effort evidence. It requires a nonzero exit, the field diagnostic and no row, as required by brief C3 and plan D6. The existing cases and their assertions all run.
- **Ordering proof.** The original B3 run passed with field validation after evidence lookup (`implementation/check-dsl-break-b3-1796120366416-2791895.log`). Repeating that break with the added case ran the full CLI suite. Only the new case failed, receiving `no effort-evidence record` for the malformed file (`check dsl-break-b3-repair: 1`, `implementation/check-dsl-break-b3-repair-1796122382512-3923260.log`). With the recorder restored, the planned command passed all six cases on the repair commit (`check dsl-cli: 0`, `implementation/check-dsl-cli-1796122395765-3925140.log`). This supersedes plan note N4's conclusion about B3.
- **C6.** The planned environment search passed on the repair commit (`check dsl-env: 0`, `implementation/check-dsl-env-1796122395721-3925142.log`). C5 uses separate tests and the caller sources, so its retained proof still applies.

### Handed to A

- **B F1.** A JSON `null` handoff needs a product repair and a CLI regression test that fails on the current recorder. The unchanged suite has no case that exercises this input. The reproduced C3 failure is in `implementation/check-review-b-null-handoff-1796121744260-3479521.log`. This is the code-and-proof handoff under the check-issue repair split.

## 2026-12-01 re-check after check.fix

Base `96538b7d29894834c5ad8096ce2191eb6dca6dce`. Reviewed head `42aea2b104a83735512a3cfd48e8a3261785cd84`. Verdict `ready`.

- Range-diff from `01b06a57e2..b5bd9ddcc7` to `96538b7d29..42aea2b104` matched all five original commits. The repair adds the rebased validation-order test `28c06854b0`, the `null` regression case `f91595bcf1`, and the CLI fix `42aea2b104`. `implementation/check-review-b-repair-range-1796123067939-18204.log`.
- **B F1 resolved.** The recorder sends parsed `null` through the existing missing-`inputs.network_id` diagnostic before evidence lookup or a log write. The added CLI case failed on the test-only commit with the reported TypeError and passed after the repair. Its `Test-Change:` trailer cites the reproduced failure and the original assertions still run. Red log `implementation/check-dsl-null-red-1796122729650-3956693.log`. Green log `implementation/check-dsl-cli-final-1796122903929-3986336.log`. The updated behavior matches the script's documented malformed-handoff contract.
- **B F2 / A F1 confirmed.** The rebased validation-order test matches the earlier repair and still passes on the final head. Its `Test-Change:` trailer cites brief C3 and plan D6. The retained deliberate-break log proves this case detects evidence lookup running first.
- The final-head proofs show six CLI tests and four timing tests passing. Caller searches, the environment search, hook typecheck and the leaf `cheap` check all exited 0. I used the retained runs from the repaired head. `implementation/check-rdst-timing-final-1796122905285-3986681.log`, `implementation/check-cheap-1796123021595-4040551.log`.
