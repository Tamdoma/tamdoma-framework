// Waits toward google_load_pause_seconds (keyword settings file) after the newest saved page, or office_pause_seconds before the
// first load of a new office, sleeping at most 100 s per call. While pause is left it prints `wait <seconds>` and this same command;
// once the pause has passed it prints the next browser step like next-read.ts. save-page.ts prints this command after each saved page,
// so Google loads stay spaced. DONE and the CAPTCHA stop print at once.
//
// Usage: bun wait-next.ts --run <dir>
// Exit 2 on bad usage.
import { resolveRepoPathField } from '../../_shared/libraries/repo-paths';
import { readSettings } from '../../arch-research-keywords/scripts/keyword-research';
import { runReadsCli, waitStep } from './competition-reads';

if (import.meta.main) {
  runReadsCli('wait-next', ['run'] as const, (args) => {
    const settings = readSettings();
    const wait = waitStep(resolveRepoPathField(args.run), { load: settings.google_load_pause_seconds.value, office: settings.office_pause_seconds.value }, Date.now());
    Bun.sleepSync(wait.sleepMs);
    return wait.lines;
  });
}
