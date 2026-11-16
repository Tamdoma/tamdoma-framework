// Waits until google_load_pause_seconds (keyword settings file) have passed since the newest saved page, or office_pause_seconds
// before the first load of a new office, then prints the next browser step like next-read.ts. save-page.ts prints this command after each saved page, so Google loads stay spaced.
// DONE and the CAPTCHA stop print at once.
//
// Usage: bun wait-next.ts --run <dir>
// Exit 2 on bad usage.
import { resolveRepoPathField } from '../../_shared/libraries/repo-paths';
import { readSettings } from '../../arch-research-keywords/scripts/keyword-research';
import { nextStep, pauseLeftMs, runReadsCli } from './competition-reads';

if (import.meta.main) {
  runReadsCli('wait-next', ['run'] as const, (args) => {
    const run = resolveRepoPathField(args.run);
    const step = nextStep(run);
    const settings = readSettings();
    if (step.startsWith('read ')) Bun.sleepSync(pauseLeftMs(run, { load: settings.google_load_pause_seconds.value, office: settings.office_pause_seconds.value }, Date.now()));
    return [step];
  });
}
