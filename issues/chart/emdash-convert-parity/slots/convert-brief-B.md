# Brief: convert fork notes, slot B

You are consultant slot B for the chart-issues door (slot A) on chart emdash-convert-parity, running on autopilot. Write blind notes per question: your own position, not a review of A.

Reading rule: read process text by named section for the step you answer. Locate the section before reading it, batch independent reads with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Name sections, never line ranges. You choose your own evidence in the repository.

Note shape: follow section "Blind peer exchange" in /home/ivan/.claude/skills/chart-issues/assets/questions.md (the five parts of a returned peer file). Research tiers: section "Research" in the same file.

Intake: /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-convert-parity/INTAKE.md (sections Source: Tamdoma/tamdoma-framework#443 and Source: operator 2026-10-27T19:03Z). Repo root /home/ivan/Work/infra/tamdoma/framework, main at ab3d72c20. Do not read /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-convert-parity/forks/ or other files under /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-convert-parity/slots/.

## Questions

Q1 (#443 convert). When `dev-build-emdash` converts a pre-kit live site whose layout and routes carry behavior the kit replacement cannot represent (per-page JSON-LD, ClientRouter with navigation analytics, two hero designs, section props), what is the contract: keep the project's own layout and routes and wire CMS data into them, extend the kit surface to carry each behavior, or keep wholesale replacement and have the fit check block naming each loss? Name what each option deletes or adds, and how a leaf proves converted parity without a live client site.

Q2 (#443 setup zones). How does the `dev-cf-workers-setup` doctor's `zone_discovery` see every zone in an account with more zones than one page returns? Name the Cloudflare API pagination contract you rely on, with source and date.

Q3 (#443 setup probe). How does `github_app_installation` report a probe that returned a non-2xx status such as HTTP 403?

Q4 (#443 setup paths). How do the `dev-cf-workers-setup` runners read handoff paths written as `/.spec/...` (repo-root paths), so they run on the real repo instead of scratch copies?

Q5 (split). Which of these are independent leaves of one standalone issue, and is any an actual prerequisite of another?

### Carries

- Shared opening map: /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-design-lane/slots/map-merged.md and your own earlier items I15, I15a, I15b, I15c, S8 and D6 in /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-design-lane/slots/map-B.md (re-verify against current main, do not assume).
- No cross-chart implementation dependency (A,B at the map).
- Operator values (INTAKE.md, 2026-10-27T19:03Z): lean toward removing code and bloated subsystems, faster, cheaper, better quality.
- No operator corrections and no locks on this chart yet.

Return your notes to exactly: /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-convert-parity/slots/convert-B.md
