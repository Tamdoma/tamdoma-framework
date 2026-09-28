# Update loop

## Question

### Q1 · What shape does the update loop take: which step writes the page, does it reuse the batch lane or one writer session, and does every update pass the full human gate?

### Carries
- satellite-network-simplify Q1 (8-step shape), Q2 (renderer), Q7 (content batch), Q16 (version pin).
- Operator 2026-09-26 Q16 "16a".

## Findings
- Round 2026-09-26: blind A, B and Fable views, merge and B rebuttal in slots/update-loop-{A,B,fable,merged,rebuttal-B}.md. Gaps G1-G9 and rebuttal D1-D7 are recorded in the merged file.

## Taken
- Q40 A (operator 2026-09-26 "40a"): re-run satellite-network-v2 on the live network. The run derives the affected sites from ideas applied this cycle and only those are planned, written, built, reviewed and deployed. Peers are read-only comparison inputs. Handed-off sites are excluded before plan. Legacy 0.3.0 networks stay on their old path.
- Q41 A (operator "41a"): `--apply` applies every valid idea automatically, keyed by suggestion-run identity plus idea ID and bound to the source page hash. A dilutor idea resolves its source pages from current content and the judgment worker picks one pool replacement, or the idea is rejected. The operator reviews the finished pages at the gate.
- Q42 A (operator "42a"): every cycle passes `/admin-satellite-approve`, bound to that build's hashes. A changed candidate voids the approval.
- Q43 A (operator "43a"): every released renderer version ships frozen in the framework with its whole output-producing closure (templates, parser, token and image generators, assets). Rebuilds select by recorded version. Per-version fixture expectations are retained, and a test proves current-code changes leave an old pin's bytes unchanged. No checkout.
- Q44 A (operator "44a"): one scripted discard command restores the site's artifacts to the last deployed revision, reconciles only that site's ledger entry and voids candidate gate evidence. A failure after possible activation is left pending reconciliation, and retry checks the real deployment first.
