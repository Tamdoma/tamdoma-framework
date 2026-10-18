# Slot B: review three live leaves (fresh-bringup, launch-recovery, cache-proof)

Operator 2026-10-18: G4/G1 widened (leaves run live work, throwaway only, deleted and absence-checked), Q5 yes (one private throwaway GitHub repo per run, G4c/G1c), Q6 test workers.dev first, Q7 ok (recovery deletes the production trigger before closing Access, rerun recreates it, which changes recovery.md Taken).

Drafts:
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-launch/slots/fresh-bringup-draft/
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-launch/slots/launch-recovery-draft/
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-speed/slots/cache-proof-draft/

Context: /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-launch/forks/launch-order.md and recovery.md (Taken, and the new Proof records in launch-order.md), /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-speed/forks/cache-lifetime.md (Taken and new Proof records: Workers cache needs the adapter-injected cache block, proven on workers.dev). Code at origin/main. Do not read .env files or .spec/orchestrator. Make no live calls.

Read as the implementer. Check: criteria match Taken (and Q7), each grant is complete and no wider than approved, cleanup and absence reads cover every created resource (connection absence is a second DELETE returning 404 code 12022), every external operation the briefs name has a recorded proof, and nothing forces a guess.

Write disagreements only, each with evidence and an exact fix, tagged by leaf, to /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-launch/slots/live-leaves-review-B.md. Write "agree" alone if none.
