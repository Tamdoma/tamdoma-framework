// replan-kill-child.ts <config> <controlRoot> <artifactRoot> <now> <killPoint>
//
// Runs the same network-plan runPlan the criterion test runs in-process,
// self-SIGKILLs the first time the named kill probe fires, and exits 0 when
// it never does. The parent test treats a real signal death as the
// interrupted writer and a clean exit as the probe never reaching its
// boundary.
import { runPlan, setPlanKillProbe } from '../scripts/network-plan';

const [config, controlRoot, artifactRoot, now, killPoint] = process.argv.slice(2);
setPlanKillProbe((point) => {
  if (point === killPoint) process.kill(process.pid, 'SIGKILL');
});
await runPlan({ config, controlRoot, artifactRoot, now });
