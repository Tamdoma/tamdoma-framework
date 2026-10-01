# Standalone browser tool

## Question
Q1: What is the browser tool's new name, how is the standalone repo created from `.claude/browser-core`, and who delivers that repo?

### Carries
- adapter-source Taken (operator 2026-10-01): leave the framework, standalone open-source repo, renamed in this chart, linked into Pi, Claude and Codex skills folders from one source. Reverses L1.
- Precedent: akrogon `install` links one checkout into `~/.claude/skills`, `~/.agents/skills`, `~/.codex/skills`, `~/.pi/agent/skills`, updated with `git pull` (/home/ivan/Work/infra/akrogon/README.md:59-86).
- Handoff needs a registered destination repo (akrogon config). A new repo is not registered yet.

## Findings
Round 1: slots/standalone-A.md, slots/standalone-B.md, slots/standalone-merged.md, slots/standalone-rebuttal-B.md, slots/reshape-check-B.md.
- better-than-training · npm view and gh search repos, 2026-10-01 · surfhand, webreins, steerweb (A) and tabroam, pagetread (B) free on npm and GitHub · name shortlist.
- better-than-training · platform.claude.com skill best practices and learn.chatgpt.com build-skills, 2026-10-01 · the description drives skill selection · the name can be a brand.
- practitioner · Browserbase Stagehand rebuild post (dev.browserbase.com/blog/evolving-computer-use-with-code, 2026-09-09) and vercel-labs/agent-browser README (B) · agent browser tools own their interface and skill text independent of one harness · supports the standalone direction.
- better-than-training · repo inspection · 29 commits since a 2026-04-20 compaction, framework coupling limited to the runtime dir name and two satellite specs · extraction is small.
- Rebuttal (B): who creates the GitHub repo stays a choice. The runtime dir (`~/.tamdoma/browser-core/runtime`, holds the dedicated profile) is not settled by the rename (moved to Fog).
