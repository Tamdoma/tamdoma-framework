# CSP repair proof — 2026-12-06

Product input: `f8357ed05adf181fed4d0874c65de03cf7ad2e8e`. Complete original test input: `09b679cc26e648110fda0503995cb91ac23f58e4:.claude/hooks/tests/csp-headers-region.test.ts`. This restores the five deleted candidates only inside scratch, alongside all 21 unchanged surviving cases. No title filter, skip, changed assertion, stub, or permanent test is used. Both real CLIs run from this test against temporary projects.

Two fresh scratch repositories were created under `$TMPDIR/b-repair-csp-muohnsta/{bytes,conflict}`. Each contains only tracked CSP library files, the freshness CLI and the full original test, with a worktree-owned node_modules link. Each was git-initialized and committed before the plant. `inputs.sha256` records all intact inputs. No environment file was copied or accessed by the seat. Dependencies were prepared by the configured frozen setup under its install lock (`check repair-setup: 0`, `implementation/check-repair-setup-1796549668223-3476904.log`).

`bytes.patch` introduces an accidental indentation normalization at the shared merge boundary. Parsing still accepts the headers, but client-owned header bytes change from two to four spaces. Its eight failures include all four assigned deleted candidates and all three named surviving catchers below. The extra failure is the existing interleaved-comment preservation case. A preliminary trailing-space plant (`check repair-csp-bytes-red: 1`, `implementation/check-repair-csp-bytes-red-1796549714704-3504307.log`, 20 pass / 6 fail) left the legacy-adoption catcher and disjoint candidate green and is not accepted as their proof. It was replaced, not combined, with the captured indentation patch.

`conflict.patch` removes the shared global-region-header conflict refusal. The deleted detach case and the named set-header catcher both fail with actual CLI exit 0 where refusal exit 1 is required. The separate single-CLI set-header case also fails. The paired cases fail at their first writer refusal assertion, so this run proves that those named cases detect this shared defect. It does not claim that their later verifier assertions execute after that failure.

## Exact assignments, read from the complete failure output

| Deleted candidate | Existing named survivor | Plant |
|---|---|---|
| write-policy unmarked adoption (criterion 2) a foreign-only file gets the region inserted at its head with every byte kept | an unmarked legacy file is adopted: signature blocks become the region, foreign rules and comments stay byte-exact | `bytes.patch` |
| write-policy unmarked adoption (criterion 2) repeated foreign image rules survive unmarked adoption byte-exact | an unmarked legacy file is adopted: signature blocks become the region, foreign rules and comments stay byte-exact | `bytes.patch` |
| write-policy refusals (criterion 3) a disjoint foreign Cache-Control rule is kept | a noncolliding foreign global security rule survives unmarked adoption | `bytes.patch` |
| marked-file foreign-rule collisions (criterion 3) a foreign /* rule detaching a region header is refused by both CLIs, outputs preserved | a foreign /* rule setting a region header is refused by both CLIs, outputs preserved | `conflict.patch` |
| marked-file foreign-rule collisions (criterion 3) noncolliding foreign rules in a marked file are kept and verified | a second write keeps foreign lines byte-exact and replaces only the region | `bytes.patch` |

Every row's candidate and its named survivor are `(fail)` under the same plant and `(pass)` in both corresponding controls. All six captures below ran the entire same 26-case file. The two source patches are confined to scratch product code and were reverted before the after-controls.

## Kept receipts

Each row is the `check <label>: <exit> <path>` result. All logs were read back with `akrogon log`.

| Label | Exit | Complete-file outcome | Kept log |
|---|---|---|---|
| `repair-csp-bytes-before` | 0 | 26 pass / 0 fail | `implementation/check-repair-csp-bytes-before-1796549693161-3482332.log` |
| `repair-csp-bytes-red-final` | 1 | 18 pass / 8 fail | `implementation/check-repair-csp-bytes-red-final-1796549734306-3516607.log` |
| `repair-csp-bytes-after` | 0 | 26 pass / 0 fail | `implementation/check-repair-csp-bytes-after-1796549742354-3519630.log` |
| `repair-csp-conflict-before` | 0 | 26 pass / 0 fail | `implementation/check-repair-csp-conflict-before-1796549743160-3520277.log` |
| `repair-csp-conflict-red` | 1 | 23 pass / 3 fail | `implementation/check-repair-csp-conflict-red-1796549770643-3528617.log` |
| `repair-csp-conflict-after` | 0 | 26 pass / 0 fail | `implementation/check-repair-csp-conflict-after-1796549785186-3536883.log` |

## Replay

Run from the unchanged leaf worktree at the product head above after the configured frozen setup. This rebuilds one fresh repository for one plant. Set `plant` to `bytes` or `conflict`. The copy set excludes environment files and is exactly the tracked CSP library plus the one verifier script and historical complete test. Run the entire file each time.

```sh
export plant=bytes
export proof_dir=/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-trim/hook-cli-trim-area/implementation/plant-repair
export scratch_dir="$(mktemp -d "$TMPDIR/csp-replay-XXXXXXXX")"
python3 - <<'REPLAY'
import os, subprocess
from pathlib import Path
repo=Path.cwd(); scratch=Path(os.environ['scratch_dir'])
paths=subprocess.check_output(['git','ls-files','.claude/skills/_shared/libraries/csp/','.claude/skills/dev-build-astro/scripts/verify-csp-freshness.ts'],text=True).splitlines()
for name in paths:
    assert not any(p == '.env' or p.startswith('.env.') for p in Path(name).parts)
    target=scratch/name; target.parent.mkdir(parents=True,exist_ok=True)
    target.write_bytes((repo/name).read_bytes())
target=scratch/'.claude/hooks/tests/csp-headers-region.test.ts'; target.parent.mkdir(parents=True)
target.write_bytes(subprocess.check_output(['git','show','09b679cc26e648110fda0503995cb91ac23f58e4:.claude/hooks/tests/csp-headers-region.test.ts']))
(scratch/'node_modules').symlink_to(repo/'node_modules',target_is_directory=True)
subprocess.run(['git','init','-q',str(scratch)],check=True)
subprocess.run(['git','-C',str(scratch),'add','.claude'],check=True)
subprocess.run(['git','-C',str(scratch),'-c','user.name=Scratch','-c','user.email=scratch@local','commit','-qm','intact baseline'],check=True)
REPLAY
akrogon run-check --name "replay-$plant-before" -- sh -c 'cd "$1" && bun test ./.claude/hooks/tests/csp-headers-region.test.ts' sh "$scratch_dir"
git -C "$scratch_dir" apply "$proof_dir/$plant.patch"
akrogon run-check --name "replay-$plant-red" -- sh -c 'cd "$1" && bun test ./.claude/hooks/tests/csp-headers-region.test.ts' sh "$scratch_dir"
# Expected red exit 1. Continue with the revert and green control.
git -C "$scratch_dir" restore .claude/skills/_shared/libraries/csp/scripts/write-policy.ts
akrogon run-check --name "replay-$plant-after" -- sh -c 'cd "$1" && bun test ./.claude/hooks/tests/csp-headers-region.test.ts' sh "$scratch_dir"
rm -rf -- "$scratch_dir"
test ! -e "$scratch_dir"
```

The actual original commands used the absolute scratch paths above in place of `scratch_dir` and the receipt labels shown in the table. Scratch repository/input identity and restored-clean checks are captured in the final repair audit. No branch source file changed.
