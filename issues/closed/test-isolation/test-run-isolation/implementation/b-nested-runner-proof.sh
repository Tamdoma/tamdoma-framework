flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile' && python3 - <<'PY'
import json
import os
import pathlib
import re
import select
import shutil
import signal
import subprocess
import tempfile

root = pathlib.Path.cwd()
with tempfile.TemporaryDirectory(prefix="b-nested-runner-", dir=os.environ["TMPDIR"]) as scratch:
    folder = pathlib.Path(scratch)
    tmp = folder / "tmp"
    tmp.mkdir()
    slow = folder / "slow.test.ts"
    slow.write_text("""import { test } from 'bun:test';
test('nested runner remains active', async () => {
  console.log('B_NESTED_READY ' + process.pid);
  await Bun.sleep(30000);
}, 40000);
""")
    spec = folder / "nested.test.ts"
    spec.write_text("""import { test } from 'bun:test';
import { spawn } from 'node:child_process';
test('existing nested bun-test caller shape', async () => {
  const child = spawn(process.execPath, ['test', '--isolate', """ + json.dumps(str(slow)) + """], { stdio: 'inherit' });
  console.log('B_NESTED_RUNNER ' + child.pid);
  await new Promise(resolve => child.once('exit', resolve));
}, 40000);
""")
    env = dict(os.environ, TMPDIR=str(tmp))
    outer = subprocess.Popen(["bun", "test", str(spec)], cwd=root, env=env, stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
    held = {}
    try:
        buffer = b""
        ready = None
        while ready is None:
            readable, _, _ = select.select([outer.stdout], [], [], 20)
            if not readable:
                raise RuntimeError("nested runner never became ready")
            chunk = os.read(outer.stdout.fileno(), 65536)
            if not chunk:
                raise RuntimeError("outer exited before nested runner became ready: " + buffer.decode())
            buffer += chunk
            for match in re.finditer(rb"B_NESTED_(?:RUNNER|READY) (\d+)", buffer):
                pid = int(match.group(1))
                if pid not in held:
                    held[pid] = os.pidfd_open(pid)
            ready = re.search(rb"B_NESTED_READY (\d+)", buffer)
        print(buffer.decode(), end="", flush=True)
        for pid in held:
            print("nested_process", pid, pathlib.Path(f"/proc/{pid}/cmdline").read_bytes().replace(b"\0", b" ").decode(), flush=True)
        print("kill_outer", outer.pid, flush=True)
        outer.kill()
        outer.wait(timeout=10)
        exited, _, _ = select.select(list(held.values()), [], [], 2)
        survivors = [pid for pid, fd in held.items() if fd not in exited]
        print("nested_runners_alive_two_seconds_after_outer_exit", survivors, flush=True)
        assert not survivors, "criterion 2c violated: nested bun test runner survives killing the outer runner"
    finally:
        if outer.poll() is None:
            outer.kill()
            outer.wait(timeout=10)
        for pid, fd in held.items():
            readable, _, _ = select.select([fd], [], [], 0)
            if not readable:
                signal.pidfd_send_signal(fd, signal.SIGKILL)
                select.select([fd], [], [], 5)
            os.close(fd)
        print("cleanup: exact spawned nested process identities stopped; scratch removed on exit", flush=True)
PY

