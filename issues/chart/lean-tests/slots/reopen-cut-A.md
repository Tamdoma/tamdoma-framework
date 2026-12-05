# Re-open cut rule: slot A notes (written before reading B, C, D)

## Measurements

- M1: merged per-case audits: emdash 111/1,293 (8.6%, 8h06m in status), satellite-render 100/989 (10.1%, 10h42m), satellite-plan 73/802 (9.1%, 6h27m), satellite-chain 13/210 (6.2%, 5h24m). Total 297 of 3,294 cases, 9.0%, about 30 hours of leaf time. Sources: each leaf's `implementation/report.md`.
- M2: no merged audit deleted a whole file except orphans (render report: "all partial edits (no whole-file deletions)").
- M3: the keep reasons in the reports are mostly "sole coverage" (example: plan t1-u4 "pool-parity 30/30 KEEP — sole coverage of build-pools CLI behavior"). The rule asks "is another test catching this?", and behavior tests are rarely exact duplicates, so almost all stay.

## View

The rule asks the wrong question. Redundancy is rare by construction. The eleventh message asks for importance: "fewer key e2e headless tests ... than thousands of pointless tests". A test that is the only cover for a minor CLI branch is not redundant, yet under the eleventh message it is not needed either.

- Q1 (a) flip. A test stays only if it names one of: an objective check (lint, types, schemas, `contracts:verify`, secret validators), a protection negative (N3 pending, so all stay), crash or kill recovery, races, migrations, a kept headless e2e spine, or a recorded catch (red before a real fix, the 32 catcher files). Everything else goes. A wrong delete is caught by the spines and the agent's review in the next leaf that breaks the behavior. git keeps the file for a restore.
- Q2 no plant and no second agent. Risk areas (login and access, money and spend, data loss, outside contracts) get one reviewer read, no plant.
- Q3 catchers, spines, step-bench files, walk-control replays (lock 2a) stay protected. The renderer sweep is audited under the new rule.
- Q4 decide by file, not by case. A script nominates whole files that hold no case of the kept kinds in Q1. An agent only confirms the label on a sample.
- Q5 a time box per leaf (about 90 minutes) and a suite target: verify run time and file count, set from the B and C measurements.
- Q6 stop the 4 running audits at their next unit commit and re-brief them under the new rule. The 3 in plan are re-planned. The 5 merged areas get one script pass under the new file rule.
- Q7 wait for the consultants' counts.

## Research

None of my own yet. The consultants bring S1...
