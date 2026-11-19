# Design: probe-html-accept

## Binding decisions, verbatim

From issues/chart/satellite-build-blockers/forks/probe-accept-header.md, Taken (A's pick under autopilot, 2026-11-18): **3a** without slot C's additions, by signpost 7a and the evidence. One definition removes the copy the identity test exists to hold equal. The Accept value is the one with recorded evidence (#695: 19 of 19 consumer tests).

1. One exported header constant in `.claude/workspaces/seo/satellite-network/lib/` with `Accept: text/html,application/xhtml+xml,*/*;q=0.8` and no User-Agent. `fetchDilutorOnce` (`audit-core.ts:1136-1146`, every redirect hop) and `probe-source.ts:25` import it.
2. No `application/xml` token. No pre-pass URL dedup.
3. The `dilutor-probe-identity.test.ts` assertions stay unchanged. Its runtime-default wording is corrected.
4. Done-criteria (signpost 4a; the test checks the response, not the string): a loopback server answering 500 unless Accept holds `text/html` reads live through `runNamedCheck('check-dilutor-liveness')`, and `probe-source.ts` reports `http_status: 200` instead of 500 (corr B, C: the sourcing probe makes one request and gives no live or dead verdict). An always-500 server still reads dead after 2 attempts.

Rejected: 3b (keeps two copies); a browser UA (#313 lock); 5xx to unverified and a second header-shape retry (liveness-agreement locks).

Held dissent: slot C wanted `application/xml;q=0.9` and pre-pass dedup. Dedup is recorded off route in the chart.

Locks: issues/chart/dilutor-liveness/forks/liveness-agreement.md (no UA spoof, identical header sets, 5xx to dead, no bypass).

Standing design: /home/ivan/.akrogon/releases/5efc625d9624a30c7ff09e5ad2073449690a3eca/skills/chart-issues/assets/standing-design.md. Interpretation: this is a bug fix. Criterion 1 shows red first on a loopback `Bun.serve` inside the test, which is temporary setup inside a test and not machinery. Charting proof P695-1 observed Bun 1.4.4 sending `accept: */*` and the HTML Accept reaching the server as written. Criterion 2 is the kept negative control. Criterion 3 is the existing identity test, unchanged in its assertions. No outside call: the client host is not named in #695, so the leaf proves the property on loopback only and claims nothing about that host.

## Leaf architecture

- Owned: a new file in `.claude/workspaces/seo/satellite-network/lib/` (name chosen by the plan) exporting the header constant; `audit-core.ts` `fetchDilutorOnce`; `probe-source.ts` probe fetch; `.claude/skills/test-audit-satellite-network/test/dilutor-probe-identity.test.ts` comment wording and the matching "runtime default request identity" comment in `audit-core.ts` (corr D); liveness and probe-source tests as the plan places criteria 1 and 2.
- Consumers: `dilutorRetryable` and `dilutorOutcome` in `audit-core.ts` keep their status mapping. `render-sites.ts` pre-pass calls the same check and gains the header with no change. `probe-source.ts` keeps redirect follow and title read, so only the headers are shared.
- Exclusions: no User-Agent, no retry change, no challenge handling (#706 recorded only), no pre-pass dedup, no evidence-row header field.
