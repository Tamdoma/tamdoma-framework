# Browser cleanup must select owned profiles

## Case
browser-socket-runtime F2: a failure proof scanned all /tmp/page-measure-* profiles, then used exact --user-data-dir matching to SIGKILL processes. Its list included browsers that existed before the proof started.

## Evidence
The registered checkout's real launcher produced /tmp/page-measure-CxkB0i, and its live browser's cmdline matched the new test's cleanup rule. The regression in 47028d00c kept a second real browser alive across the failing launch. It failed with ECONNREFUSED before repair and passed after 9e2a751f5 deleted the global cleanup. The unsafe red proof ran inside a private PID namespace and /tmp via bwrap, protecting host browsers. Logs: issues/open/test-scratch/browser-socket-runtime/implementation/check-repair-f2-*.

## Learning
Exact process-argument matching is safe only when the supplied profile list is owned by the current operation. Enumerating every profile in a shared temp directory loses that ownership. Prefer the existing launch cleanup and owner reaper to a second global kill sweep. Determining ownership requires tracing where the target list came from, so this is a judgment lesson.
