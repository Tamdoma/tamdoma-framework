# Review B: bash-output-allowlist

Base: `819b4bc6f29fd3080161a20baa854c0e7fc02811`
Reviewed head: `45c83b845` (`Bash guard: allow-list for skill output trees`)

## Verification evidence

- `bun test --isolate ./.claude/hooks/tests/write-lane-reachability.test.ts` — 39 pass / 0 fail (run by B during implement; re-verified by reading the landed diff).
- `bun run hooks:selftest` — 1502 pass / 0 fail.
- `bun run hooks:parity` — 17 pass / 0 fail; `bun run contracts:verify` — ok.
- Live probes against the built classifier (`bun /tmp/probe.ts`, `/tmp/probe2.ts`) — outputs quoted per finding below.
- AREA.md check: no `AREA.md` in the diff; `.claude/hooks/AREA.md` names only paths untouched by this leaf — no missing paths.

## Findings

### F1 — Fix: `cd` segments skip the redirection-target checks

`decideGuardedCommand` `continue`s on `cd` segments before `hasMissingRedirectionTarget` and the guarded-redirection loop. A `cd` segment carrying an output redirection into a guarded tree is allowed:

```
cd /tmp > .spec/workspaces/website/deliverables/writing/pages/proj/p.md   → {"allowed":true}
cd /tmp 2> .spec/workspaces/website/deliverables/writing/pages/proj/p.md  → {"allowed":true}
cd /tmp >> .spec/workspaces/website/deliverables/writing/pages/proj/p.md  → {"allowed":true}
```

Each creates a file inside a guarded tree — the exact write class this leaf exists to block (brief: "no output redirection to a guarded path"; criterion 2's "`>` and `>>` to a guarded path" blocked class). `decideTarget` does not catch it: `decideSpecPath` allows the well-formed deliverables path and no schema applies. Repair: run the redirection checks on `cd` segments too (move the `continue` after them, or hoist the checks above the command-word branch).

### F2 — Fix: trusted-runner check is substring matching, not path resolution

`isTrustedRunner` accepts `cleaned.startsWith('.claude/') || cleaned.includes('/.claude/')` on the raw argument text. Scripts outside `.claude/` pass:

```
bun .claude/../x.ts <guarded-arg>      → {"allowed":true}   (resolves to repo-root x.ts)
bun sub/.claude/x.ts <guarded-arg>     → {"allowed":true}   (script under sub/, not .claude/)
bun /tmp/evil/.claude/s.ts <guarded>   → {"allowed":true}   (script outside the repo)
```

The locked interface is "`bun` or `node` invoking a script under `.claude/` resolved by path" (design Interface; R11). Repair: resolve the first argument against the effective cwd/repo root (`path.resolve` + `normalizePath`-style repo-relative check) and require the resolved path to sit under the repo's `.claude/` directory.

### N1 — Nit: dead `const lower` in `isGuardedPath`

`const lower = normalized.toLowerCase();` is assigned and never read (the regexes carry `i`). Delete it.

### N2 — Nit: `escapeRegExp` duplicates `escapeRegex`

`validate-spec-path.ts:67` already exports `escapeRegex`; the classifier defines a private copy. Import the existing one.

## Verdict

`fix` — F1 and F2 are reproducible write-path bypasses of the leaf's core guarantee and its locked runner interface.
