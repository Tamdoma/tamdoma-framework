import * as fs from 'fs';
import * as path from 'path';
import { test, expect } from 'bun:test';

interface HookEntry {
  type?: string;
  command?: string;
  timeout?: number;
  onFailure?: string;
}

interface HookMatcher {
  matcher?: string;
  hooks?: HookEntry[];
}

interface HookSettings {
  hooks: {
    PreToolUse: HookMatcher[];
  };
}

const settings: HookSettings = JSON.parse(fs.readFileSync(path.join(process.cwd(), '.claude', 'settings.json'), 'utf8')) as HookSettings;
const nativeBrowserTools: string[] = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'browser-policy', 'native-browser-tools.json'), 'utf8')) as string[];

// worker-browser-deny criterion 3 replaces the retired "harness-default
// browser tools match no framework tool hooks" expectation: exactly one
// PreToolUse entry selects every mcp__claude-in-chrome__* name and no other
// tool, and that entry declares onFailure "block" (criterion 2's tail).
const chromeToolNames: string[] = [...nativeBrowserTools, 'mcp__claude-in-chrome__future_op'];
const nonChromeToolNames: string[] = ['mcp__ide__getDiagnostics', 'Read', 'mcp__claude-in-chromex__a', 'mcp__claude-in-chrome'];

function matchingEntries(toolName: string): HookMatcher[] {
  return settings.hooks.PreToolUse.filter(entry => {
    const matcher: string = entry.matcher ?? '';
    return matcher === '' || matcher === '*' || new RegExp(matcher).test(toolName);
  });
}

test('every mcp__claude-in-chrome__* tool name matches exactly one PreToolUse entry', () => {
  for (const toolName of chromeToolNames) {
    const matches = matchingEntries(toolName);
    expect(matches.length, `${toolName} matches ${matches.length} entries`).toBe(1);
    const hook = matches[0].hooks?.[0];
    expect(hook !== undefined, `${toolName} entry carries a hook command`).toBe(true);
    expect(hook!.onFailure === 'block', `${toolName} entry declares onFailure block`).toBe(true);
  }
});

test('the personal-browser entry selects no non-Chrome tool name', () => {
  const chromeEntry = settings.hooks.PreToolUse.find(entry => {
    const matcher: string = entry.matcher ?? '';
    return matcher !== '' && matcher !== '*' && new RegExp(matcher).test('mcp__claude-in-chrome__x');
  });
  expect(chromeEntry !== undefined, 'a PreToolUse entry selects mcp__claude-in-chrome__x').toBe(true);
  const matcher: string = chromeEntry!.matcher ?? '';
  for (const toolName of nonChromeToolNames) {
    const selects: boolean = matcher === '' || matcher === '*' || new RegExp(matcher).test(toolName);
    expect(selects, `${toolName} must not match the Chrome matcher ${matcher}`).toBe(false);
  }
});
