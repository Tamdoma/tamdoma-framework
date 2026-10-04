import * as fs from 'fs';
import * as path from 'path';
import { test, expect } from 'bun:test';

interface HookMatcher {
  matcher?: string;
}

interface HookSettings {
  hooks: {
    PreToolUse: HookMatcher[];
    PostToolUse: HookMatcher[];
    PostToolUseFailure: HookMatcher[];
  };
}

const settings: HookSettings = JSON.parse(fs.readFileSync(path.join(process.cwd(), '.claude', 'settings.json'), 'utf8')) as HookSettings;
const toolNames: string[] = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'browser-policy', 'native-browser-tools.json'), 'utf8')) as string[];

test('harness-default browser tools match no framework tool hooks', () => {
  const events: Array<keyof HookSettings['hooks']> = ['PreToolUse', 'PostToolUse', 'PostToolUseFailure'];
  for (const event of events) {
    for (const toolName of toolNames) {
      const matches: HookMatcher[] = settings.hooks[event].filter(entry => {
        const matcher: string = entry.matcher ?? '';
        return matcher === '' || matcher === '*' || new RegExp(matcher).test(toolName);
      });
      expect(matches, `${event}:${toolName}`).toEqual([]);
    }
  }
});
