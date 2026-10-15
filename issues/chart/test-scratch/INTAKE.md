# Intake: test-scratch

## Operator notes (verbatim)
2026-10-13: "don't put any caps, it must not be the solution. The solution is killing idle processes, and figuring out how to make the tests better."
2026-10-14: "Yes, but we need a garbage collector that's very active and removes those files from the disk. We've had this issue a long time ago (about 1 month ago, and we changed to RAM because of that). Consult with both slots to find the most elegant solution for this."
2026-10-14: O1 taken (akrogon chart idle-processes, /home/ivan/Work/infra/akrogon/issues/chart/idle-processes/slots/temp-gc-merged.md "Taken"): framework producers fixed at source, alongside the akrogon disk move (795e769) and the 2 h tmp-sweep.

## Agent findings (sources, not scope)
- G5 producers list: /home/ivan/Work/infra/akrogon/issues/chart/idle-processes/slots/temp-gc-merged.md:8, with B's build-reuse rebuttal /home/ivan/Work/infra/akrogon/issues/chart/idle-processes/slots/temp-gc-rebuttal-B.md (R4) and slot files temp-gc-{B,C,D}.md.
- page-measure socket path: under a run root it's 113 bytes > 107, so it falls back to /tmp on every run-check (/home/ivan/Work/infra/akrogon/issues/chart/idle-processes/slots/o1-review-D.md bullets 1 and 3).
- Leftover classes at 07:30: csp-spine-* scratch repos, site-*/cfm-* build trees, bunx-* installs with workerd, 86 page-measure-* profiles, about 7.6 GiB (/home/ivan/Work/infra/akrogon/issues/chart/idle-processes/slots/overnight-C.md:9).
