# Slot B: blind map, team hosting ledger (satellite-hosting-assignment Q1)

Map independently. Do not read `ledger-map-A.md` until A merges.

The operator answered the held question 2026-10-18, verbatim: "the entire team needs to know this. We need a simple db or ledger on D1 to keep track of it and a simple command to fetch it on demand. Discuss this with slot b. Simplest, most elegant solution that works. You can challenge my idea". Same message on another chart: "I'm always in for refactoring and cutting extra pointless bloat code, instead of adding something new for the sake of it".

Context: `issues/chart/satellite-hosting-assignment/` (CHART.md, INTAKE.md, forks/hosting-assignment.md, slots/forks-merged.md, slots/forks-rebuttal-B.md). The local leaf frozen-assignment is at merge: `issues/open/satellite-hosting-assignment/frozen-assignment/frozen-assignment/brief.md`. `~/.config/pbn` does not exist on this machine.

Questions:
1. Is D1 the right authority for a team? Challenge it against a shared Git file, the team's Google sheet, or a Worker in front of D1. Name what each breaks.
2. Smallest schema that enforces "no two sites in one network share an account" at write time, and supports least-used balancing across networks plus non-PBN sites from the sheet.
3. Access path: D1 REST query endpoint with a token, or wrangler, or a Worker. Which existing framework code does it reuse (`.claude/skills/_shared/libraries/cf-transport/`, `dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`)? Is a D1 multi-statement query one transaction (cite Cloudflare docs)?
4. Commands: the smallest set (import accounts, assign, list on demand, release). Where does assign sit relative to frozen-assignment's init freeze and the config hash?
5. Concurrency: what races matter, and which are harmless?
6. Release and backfill of existing networks without rebalancing them (`issues/chart/satellite-plan-fit/forks/replan.md:11-12`).
7. What existing code can be cut once this lands (picker round-robin, purchase-approval simulation), and what must stay for existing networks.
8. Needs from the operator (account holding the D1, token, sheet export) and the live proofs before handoff.

Cite path:line or URL for every claim. Read-only. Write to `issues/chart/satellite-hosting-assignment/slots/ledger-map-B.md`. Do not edit any other file. No `.env*` (use `--exclude='.env*'`), skip `.spec/orchestrator`.
