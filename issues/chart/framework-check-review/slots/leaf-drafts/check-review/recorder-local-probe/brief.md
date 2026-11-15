# Brief: recorder-local-probe

## What

The recording listener in `.claude/skills/dev-build-astro/test/remote-image/run.js` stops counting a path-only request whose Host is the listener's own address in exactly two forms, `127.0.0.1:<listener port>` and `localhost:<listener port>`, from any sender, and prints each such request with method, URL, Host, User-Agent and remote port. Every full-URL request, every `CONNECT`, every path-only request with another Host or another port, and an HTTP/1.0 request with no Host still count and fail the test.

## Why

A local tool on this machine sometimes probes the listener's port, and the test then fails about 1 run in 40 though the build fetched nothing (unnamed-verify-reds forks/repairs.md Taken Q1, probes P1 to P3). The operator chose this rule (forks/named-removals.md Taken 7a).

## Done-criteria

1. A path-only request with Host `127.0.0.1:<listener port>` and one with Host `localhost:<listener port>` are not counted as network attempts, and each prints one line holding method, URL, Host, User-Agent and remote port.
2. A path-only request with another host, one with the listener's host and another port, an HTTP/1.0 request with no Host, a full-URL request and a `CONNECT` are each counted and fail the test. (C,D)
3. An intentional remote fetch during the build is still counted and fails the no-network check, and a build that makes no network attempt passes it. (B)
