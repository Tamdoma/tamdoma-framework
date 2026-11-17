# Fix shape

## Question

How do we stop these three failures from failing landings, without hiding a real regression?

O1 Fix the three tests. Request-counting asserts count only the paths under test, and the network-plan unit gets a per-test timeout like its peers.
O2 Change akrogon's known-red rule to accept a test that passed in another complete run on the same head.
O3 Run framework verify serially.

## Findings

- F1 to F4 in INTAKE.md.
- O2 changes the gate for every repo and is an akrogon lifecycle change, outside this door's handed work. Under autopilot, raising or loosening a skill bound waits for the operator. Recorded for the operator only.
- O3 makes every landing slower and does not remove the stray-traffic mechanism.

## Taken

A's pick (autopilot, 2026-11-17): O1. Reason: it removes the mechanism in each test (stray traffic and a missing time limit) and keeps every guarantee. A liveness request or WebSocket contact still hits the path under test and still fails. Rejected: O2 (a lifecycle-wide gate change and operator-only bound), O3 (cost, mechanism kept). Signpost: operator values, removing over adding, speed. No consultant dissent was collected.
