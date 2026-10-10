# Outside inputs rebuttal, slot B, 2026-10-10

Disagreements only. Evidence checked 2026-10-10. T3 denotes inspected primary code or official documentation. T4 denotes the consequence inferred from that evidence. No secret values were read or printed. No check, installation, service call or lifecycle mutation was run.

## F1. The `env -i` merge note removes inherited variables, not later file loading

**Target:** Where slots differ 1, A's merge note: declared non-secret assignments plus secrets loaded by Bun from the leaf `.env` make guard assertions unnecessary for the environment channel.

This is incomplete. An empty initial environment does not prevent Bun from adding variables from dotenv files, or an integration from parsing a declared profile's env file afterward. Keeping today's link would still load the root file. Replacing it with a filtered leaf file removes that link, but does not by itself control other automatic dotenv variants or explicit profile files. An undeclared resolver option can therefore re-enter after `env -i` if the consumer reads it from an allowed file. Do not call the resolver assertions unnecessary until those later reads are controlled.

**Correction:** Capture declared keys privately at check launch. Make setup, check and children consume that capture, and prevent supported consumers from reopening live or undeclared dotenv sources. Prove a positive captured run, rejection or exclusion of a planted resolver setting, and a child started after an outside-file change. The mechanism may use a shell wrapper, but the prefix alone is not the mechanism.

**Evidence:** T3, [akrogon next.ts](/home/ivan/Work/infra/akrogon/src/next.ts:311), lines 311-333, creates or accepts the absolute root `.env` link and refuses an ordinary leaf file. T3, [profiles.ts](/home/ivan/Work/infra/tamdoma/framework/integrations/_internal/profiles.ts:24), lines 24-28 and 56-59, reads the configured env file and combines it with ambient values. T3, [Bun environment documentation](https://bun.com/docs/runtime/environment-variables), documents automatic dotenv variants, disabling automatic loading, explicit env-file loading despite that setting, and BUN_OPTIONS argument injection. T4: clearing the inherited environment does not constrain those later readers.

## F2. Prefixing the printed text must cover the complete wrapper and configurations without setup

**Target:** Where slots differ 1, A's claim that prefixing withSetup's printed command covers setup, check and every child without new spawn code.

The existing text is a compound command: `flock ... sh -c <setup> && sh -c <check>`. A literal `env -i ...` prefix applies to `flock` and setup, while the second `sh` is still launched by the original shell. Its `$(git rev-parse ...)` substitution is also evaluated by that original shell. Further, withSetup returns unchanged when setup is absent. Putting isolation only in its current wrapping branch would leave those checks unwrapped.

**Correction:** Place the whole compound command, including lock-path lookup, inside one constructed-environment execution boundary. Wrap checks even when no setup is configured. Include advisory commands if they remain within the promised check boundary. This is a required command shape, not a claim that a shell implementation cannot work. Secrets loaded only when Bun starts also do not supply credentials to a setup command using Git or another non-Bun tool. Declare and privately deliver inputs to each actual consumer.

**Evidence:** T3, [akrogon config.ts](/home/ivan/Work/infra/akrogon/src/config.ts:256), lines 256-267, contains the early return, compound shell string, lock lookup and the checks/merge_checks/advisory mapping. T3, [shell.ts](/home/ivan/Work/infra/akrogon/src/shell.ts:23), lines 23-28, leaves subprocess env unspecified. T4: shell command structure determines which process receives the cleared environment. No proposed wrapper was executed in this read-only round.

## F3. Rewriting one leaf `.env` at dispatch does not provide a stable capture for a run

**Target:** Where slots differ 2, C's per-leaf file refreshed on every dispatch, and the stale-key pitfall's proposed remedy.

Refresh and stability are different requirements. If run A starts a child after another dispatch rewrites the same file, that child can see run B's values. A file mode of 0600 controls access, not which generation a reader receives. Even without simultaneous dispatches, capture at dispatch leaves a gap before the check launch. The merge names concurrent runs as a pitfall but supplies no mechanism that removes it.

**Correction:** Define the capture unit, such as one setup-plus-check invocation or one aggregate verification attempt. Allocate a private holder for that unit, retain it for its children, and retire it with the run. Refresh creates a new holder instead of replacing an active run's file. If the design instead relies on exclusive access to one leaf file, name and prove that exclusivity rather than assuming it from dispatch.

**Evidence:** T3, [next.ts](/home/ivan/Work/infra/akrogon/src/next.ts:405), lines 405-416, places the seat and supplies runner variables, rather than capturing each check's inputs. T3, [profiles.ts](/home/ivan/Work/infra/tamdoma/framework/integrations/_internal/profiles.ts:24), reads file contents on invocation. T3, [finished-site-review.test.ts](/home/ivan/Work/infra/tamdoma/framework/.claude/hooks/tests/finished-site-review.test.ts:311), lines 311-314, starts a later Bun process. T4: a later file read observes the current shared file, not the generation seen by an earlier process. This is a concurrency scenario, not an observation that two dispatches currently run together.

## F4. Recording absolute tool paths is insufficient unless actual invocations use the declared resolution

**Target:** Where slots differ 3, C's tools resolved at dispatch and path/version recorded in the attempt.

The inspected consumers invoke `bun` and `blepsis` by bare name, and browser discovery searches several names using `which`. Recording an absolute path elsewhere does not redirect those calls. A search path containing broad directories can admit undeclared tools, and an absolute path can still point at changing bytes. Path/version evidence and enforced selection are separate properties.

**Correction:** Build and enforce the check's tool search path, or route consumers through declared executable identities. Preserve required project-local executables and fixture cwd behavior deliberately. Record effective identity at the chosen run boundary. Decide explicitly whether changing tool bytes is an allowed named input or requires a pinned version. Do not claim a dispatch record alone removes later resolution or drift.

**Evidence:** T3, [page-measure.mjs](/home/ivan/Work/infra/tamdoma/framework/.claude/skills/_shared/libraries/page-measure.mjs:235), lines 235-256, uses `which`, browser name search and bare `blepsis`. T3, [writer-proof.test.ts](/home/ivan/Work/infra/tamdoma/framework/.claude/hooks/tests/writer-proof.test.ts:278), lines 278-283, uses both process.execPath and bare `bun` with a temporary build cwd. T4: a recorded selection does not change executable lookup by these consumers.

## F5. Public secret hashes should not be the input-evidence mechanism

**Target:** Where slots differ 4, C's name plus value hash in attempt evidence.

A deterministic secret digest exposes a reusable comparison value and, for guessable configuration values, permits candidate testing. It also records a value without binding every reader to it. A hash of the leaf file cannot establish which generation a later child or explicit profile reader consumed. A withdrew the file-hash proposal, but C's per-value proposal has the same unresolved exposure and applicability problems.

**Correction:** Record declared names, a public capture generation, capture time and effective non-secret tool/config identity. Bind check evidence to that generation. Keep any credential revision identifier non-secret and provider-defined where available. Do not publish hashes derived from credential values. A generation identifies the runner's capture, not unchanged external service state.

**Evidence:** T3, [inputs-C.md](/home/ivan/Work/infra/tamdoma/framework/issues/chart/worktree-isolation/slots/inputs-C.md), P2 explicitly proposes value hashes; [inputs-merged.md](/home/ivan/Work/infra/tamdoma/framework/issues/chart/worktree-isolation/slots/inputs-merged.md), point 4 retains that option. T3, profiles.ts:24-28 shows a separate file reader whose observation is not established by an attempt digest. T4: the exposure and evidence limitations follow from deterministic hashing and independent reads. No real value or hash was obtained in this review.

## F6. The cited validator cannot supply the check input declaration

**Target:** Open questions, derive `env:` from the validator table, attributed to B Q3 and C Q-a.

The cited verifier has no table of production input names or per-check consumers. It exercises one synthetic `SECRET_ENV_FIXTURE` variable. B Q3 asks which keys each check requires and explicitly says names alone cannot provide the allowlist. It does not endorse deriving that list from this verifier. This source cannot settle which of the root names are required, unused, or read through a profile file.

**Correction:** Keep the consumer inventory as unresolved work. Derive declarations from the actual check/setup commands and their consumers, including configured profile credential names and referenced-file routes. Fix the attribution to B Q3.

**Evidence:** T3, [verify-secret-env.ts](/home/ivan/Work/infra/tamdoma/framework/.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env.ts:23), lines 23-54, tests one fixture key and redaction behavior. T3, [profiles.ts](/home/ivan/Work/infra/tamdoma/framework/integrations/_internal/profiles.ts:61), selects the credential name from profile configuration. T3, [inputs-B.md](/home/ivan/Work/infra/tamdoma/framework/issues/chart/worktree-isolation/slots/inputs-B.md), Q3 and E4, limit the names-only observation. T4: neither a synthetic verifier nor the root-name inventory establishes each command's dependencies.

## F7. An explicit HOME and cache path do not remove implicit package-manager configuration

**Target:** The merged choice to construct what checks receive, with A's declared HOME/PATH base and the `env -i` merge note presented as the complete inflow mechanism.

Preserving the real HOME permits package-manager reads of global bunfig. An explicit shared cache selects storage but does not select every registry or installation setting. Clearing inherited variables can therefore leave an undeclared file-driven setting effective. The inventory lists global config, but the proposed mechanism does not yet state how its influence is declared or prevented.

**Correction:** Specify the effective package-manager configuration consumed by setup and child installers. Declare any required global credential/config interface and prevent undeclared settings from changing installation behavior. Preserve the settled shared-cache and copyfile choices. This does not require a separate cache or a whole-home snapshot.

**Evidence:** T3, [Bun bunfig documentation](https://bun.com/docs/runtime/bunfig), Global vs. local, documents global HOME/XDG config loading for package-manager commands and local/CLI precedence. T3, [Bun cache documentation](https://bun.com/docs/pm/global-cache), documents cache identity separately from package-manager configuration. T3, [config.ts](/home/ivan/Work/infra/akrogon/src/config.ts:256), runs setup before each wrapped command. T4: selecting environment variables and cache storage does not constrain the remaining file-based settings.
