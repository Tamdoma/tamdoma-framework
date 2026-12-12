# A plan-named fixture case can land in a sibling fixture file

## Case

policy-segments plan D7 listed `node /opt/other/.claude/browser-core/scripts/browser-core.mjs list_tabs` among new `classifier-cases.json` blocked cases. The implementation added it to `hook-cases.json` `blockedBash` instead — a sibling fixture feeding the spawned-process test, not the classifier test the plan named.

## Evidence

Review A N1: `grep opt/other` finds the case only in `hook-cases.json:21`; `classifier-cases.json` carries the `~/.claude` and Windows foreign paths but not the `/opt/other` entry. Behavior stayed verified end-to-end via the spawned fixture, so it rated a Nit, not a Fix.

## Learning

When a plan enumerates fixture cases per file, grep each named case in its named file — coverage in a sibling fixture is not the deliverable the plan wrote down, even when the behavior is still proven.

2026-12-01: rewritten against /home/ivan/.akrogon/releases/6305f37da31b9527aed7220ba75420f5d424b98c/skills/check-issue/SKILL.md § check.review "Compare tests with acceptance criteria" at release 6305f37da31b9527aed7220ba75420f5d424b98c, approved by Ivan Juras: check-issue blocks a missing test only when no test catches the criterion's failure, which contradicts "sibling coverage is not the written deliverable"

Transferred 2026-12-12 to /home/ivan/.akrogon/releases/7959d93afcc4827774a0f64c76de12c897bef8d0/skills/check-issue/SKILL.md § check.review "Compare tests with acceptance criteria: a missing or" at release 7959d93afcc4827774a0f64c76de12c897bef8d0, approved by Ivan Juras
