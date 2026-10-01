import { describe, expect, test, afterAll } from 'bun:test';
import * as path from 'path';
import * as fs from 'fs';
import { spawnSync } from 'child_process';
import { classifySpecBashMutation } from '../validation/classify-spec-bash-mutation';
import { createTempProjectRoot } from './harness/temp-project-root';
import { resetWorkspaceCache } from './harness/state-fixtures';

describe('classifySpecBashMutation scan spans', () => {
  test('substitutions with inner separators and guarded paths classify without throwing', () => {
    for (const command of [
      'comm <(ls | sort) && ls .spec/x',
      'diff <(cat .spec/workspaces/website/deliverables/a.md; echo x) <(echo y)',
      'echo $(cat .spec/workspaces/website/deliverables/a.md; echo x)'
    ]) {
      const result = classifySpecBashMutation(command, 'website', null);
      expect(typeof result.allowed, `Expected a result object for: ${command}`).toBe('boolean');
    }
  });

  test('nested substitution does not bypass a guarded write', () => {
    const result = classifySpecBashMutation(
      'comm <(ls | sort) && echo x > .spec/workspaces/website/deliverables/x.md',
      'website',
      null
    );
    expect(result.allowed, 'Expected guarded deliverables write to be blocked').toBe(false);
  });

  test('nested-interpreter block verdict is unchanged', () => {
    const result = classifySpecBashMutation(
      'cat .spec/x | python3 -c "import sys"',
      'website',
      null
    );
    expect(!result.allowed && result.code === 'spec-bash-write-unresolved', 'Expected spec-bash-write-unresolved').toBe(true);
  });
});

const NL: string = String.fromCharCode(10);
const BT: string = String.fromCharCode(96);
const DOL: string = String.fromCharCode(36);

const sourceRoot: string = path.resolve(__dirname, '../../..');
const project = createTempProjectRoot('classify-bash-business-');
const tempRoot: string = project.root;
for (const subtree of [
  ['workspaces', 'website'],
  ['workspaces', 'landing-pages'],
  ['extensions'],
  ['schemas']
]) {
  fs.cpSync(
    path.join(sourceRoot, '.claude', ...subtree),
    path.join(tempRoot, '.claude', ...subtree),
    { recursive: true }
  );
}

const phaseActorMod = require('../infrastructure/phase-actor') as typeof import('../infrastructure/phase-actor');
const ROOT_STATE_PATH: string = path.join(tempRoot, '.spec', 'orchestrator', 'state.md');
const WORKSPACE_STATE_PATH: string = path.join(tempRoot, '.spec', 'workspaces', 'website', 'orchestrator', 'state.md');

function getResolvedPhase(): string | null {
  const r = phaseActorMod.getCurrentPhaseActor();
  if (r.status !== 'resolved') {
    return null;
  }
  if (r.value === null) {
    return null;
  }
  return r.value.phase;
}

function activateWebsiteWorkspace(): void {
  fs.mkdirSync(path.dirname(ROOT_STATE_PATH), { recursive: true });
  fs.writeFileSync(path.join(tempRoot, '.spec', 'config.md'), '---' + NL + 'mode: blueprint' + NL + '---' + NL, 'utf8');
  fs.writeFileSync(ROOT_STATE_PATH, '---' + NL + 'workspace: website' + NL + '---' + NL, 'utf8');
  resetWorkspaceCache();
}

function writeWorkspaceState(content: string): void {
  fs.mkdirSync(path.dirname(WORKSPACE_STATE_PATH), { recursive: true });
  fs.writeFileSync(WORKSPACE_STATE_PATH, content, 'utf8');
  resetWorkspaceCache();
}

function setPhase(blueprint: string, index: number, phase: string, extra: string = ''): void {
  writeWorkspaceState('---' + NL + 'mode: blueprint' + NL + 'blueprint: ' + blueprint + NL + 'current_phase_index: ' + index + NL + 'phase: ' + phase + NL + extra + '---' + NL);
}

function businessRootDir(): string {
  return path.join(tempRoot, '.spec', 'shared', 'business');
}

function ensureBusinessFile(rel: string, content: string | Buffer): string {
  const abs: string = path.join(businessRootDir(), rel);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, content);
  return abs;
}

function ensureBusinessDir(rel: string): string {
  const abs: string = path.join(businessRootDir(), rel);
  fs.mkdirSync(abs, { recursive: true });
  return abs;
}

function expectBusinessDeny(result: { allowed: boolean; code?: string; message?: string }, phaseOrReason: string, label: string): void {
  expect(result.allowed, label + ' denies').toBe(false);
  expect(result.code, label + ' code').toBe('user-phase-write');
  const msg: string = result.message === undefined ? '' : result.message;
  expect(msg.includes('[tamdoma][BLOCK][user-phase-write]'), label + ' keeps block code').toBe(true);
  expect(msg.includes(phaseOrReason), label + ' names ' + phaseOrReason).toBe(true);
  expect(msg.toLowerCase().includes('open only during info-gathering'), label + ' states window').toBe(true);
}

function expectInvalidSelection(result: { allowed: boolean; code?: string }, label: string): void {
  expect(result.allowed, label + ' denies').toBe(false);
  expect(result.code, label + ' code').toBe('extension-selection-invalid');
}

function expectAllow(result: { allowed: boolean }, label: string): void {
  expect(result.allowed, label + ' allows').toBe(true);
}

activateWebsiteWorkspace();

describe('classifySpecBashMutation business gating', () => {
  test('AC1 literal cp from-client to media photos allows and stays byte-identical', () => {
    setPhase('local-business-website', 1, 'info-gathering');
    expect(getResolvedPhase(), 'resolved info-gathering').toBe('info-gathering');
    const orig: Buffer = Buffer.from([0, 1, 2, 3, 250, 251, 255, 10, 13, 65, 66, 67]);
    const srcAbs: string = ensureBusinessFile('from-client/logo.png', orig);
    ensureBusinessDir('media/photos');
    const cmd: string = 'cp .spec/shared/business/from-client/logo.png .spec/shared/business/media/photos/logo.png';
    const res = classifySpecBashMutation(cmd, 'website', null);
    expectAllow(res, 'AC1 cp');
    const destAbs: string = path.join(businessRootDir(), 'media', 'photos', 'logo.png');
    try { fs.unlinkSync(destAbs); } catch {}
    fs.copyFileSync(srcAbs, destAbs);
    const afterSrc: Buffer = fs.readFileSync(srcAbs);
    const afterDest: Buffer = fs.readFileSync(destAbs);
    expect(afterSrc.equals(orig), 'original unchanged').toBe(true);
    expect(afterDest.equals(orig), 'dest byte-identical').toBe(true);
  });

  test('AC2 mkdir minus p allows in info and init, denies from-client and other phases', () => {
    ensureBusinessDir('media/photos');
    setPhase('local-business-website', 1, 'info-gathering');
    expect(getResolvedPhase(), 'resolved info-gathering').toBe('info-gathering');
    expectAllow(classifySpecBashMutation('mkdir -p .spec/shared/business/media/photos/newdir1', 'website', null), 'mkdir info');
    expectBusinessDeny(classifySpecBashMutation('mkdir -p .spec/shared/business/from-client/newdir', 'website', null), 'info-gathering', 'mkdir from-client info');
    expectAllow(classifySpecBashMutation('mkdir --parents .spec/shared/business/media/photos/newdir2', 'website', null), 'mkdir parents info');
    setPhase('local-business-website', 0, 'project-init');
    expect(getResolvedPhase(), 'resolved project-init').toBe('project-init');
    expectAllow(classifySpecBashMutation('mkdir -p .spec/shared/business/media/photos/newdir3', 'website', null), 'mkdir project-init');
    expectBusinessDeny(classifySpecBashMutation('mkdir -p .spec/shared/business/from-client/newdir2', 'website', null), 'project-init', 'mkdir from-client init');
    setPhase('local-business-website', 2, 'information-architecture');
    expect(getResolvedPhase(), 'resolved ia').toBe('information-architecture');
    expectBusinessDeny(classifySpecBashMutation('mkdir -p .spec/shared/business/media/photos/newdir4', 'website', null), 'information-architecture', 'mkdir other phase');
    setPhase('local-business-website', 26, 'deployment-intake');
    expect(getResolvedPhase(), 'resolved intake').toBe('deployment-intake');
    expectBusinessDeny(classifySpecBashMutation('mkdir -p .spec/shared/business/media/photos/newdir5', 'website', null), 'deployment-intake', 'mkdir user-other');
  });

  test('AC2 bare mkdir and non-p flags deny fail closed', () => {
    setPhase('local-business-website', 1, 'info-gathering');
    expectBusinessDeny(classifySpecBashMutation('mkdir .spec/shared/business/media/photos/bare1', 'website', null), 'info-gathering', 'bare mkdir info');
    setPhase('local-business-website', 0, 'project-init');
    expectBusinessDeny(classifySpecBashMutation('mkdir .spec/shared/business/media/photos/bare2', 'website', null), 'project-init', 'bare mkdir init');
    setPhase('local-business-website', 1, 'info-gathering');
    const badFlags: string[] = [
      'mkdir -v .spec/shared/business/media/photos/a',
      'mkdir -m 755 .spec/shared/business/media/photos/b',
      'mkdir -pv .spec/shared/business/media/photos/c',
      'mkdir --verbose .spec/shared/business/media/photos/d',
      'mkdir --mode=755 .spec/shared/business/media/photos/e'
    ];
    for (const c of badFlags) {
      expectBusinessDeny(classifySpecBashMutation(c, 'website', null), 'info-gathering', 'bad mkdir flag ' + c);
    }
    expectBusinessDeny(classifySpecBashMutation('mkdir -p .spec/shared/business/media/photos/good .spec/shared/business/from-client/bad', 'website', null), 'info-gathering', 'mkdir one bad');
  });

  test('AC3 recursive cp denies in every phase', () => {
    setPhase('local-business-website', 1, 'info-gathering');
    ensureBusinessFile('from-client/a.txt', 'a' + NL);
    ensureBusinessDir('media/photos');
    const cmds: string[] = [
      'cp -r .spec/shared/business/from-client/a.txt .spec/shared/business/media/photos/a.txt',
      'cp -R .spec/shared/business/from-client/a.txt .spec/shared/business/media/photos/a.txt',
      'cp -a .spec/shared/business/from-client/a.txt .spec/shared/business/media/photos/a.txt',
      'cp -rf .spec/shared/business/from-client/a.txt .spec/shared/business/media/photos/a.txt',
      'cp --recursive .spec/shared/business/from-client/a.txt .spec/shared/business/media/photos/a.txt',
      'cp --archive .spec/shared/business/from-client/a.txt .spec/shared/business/media/photos/a.txt'
    ];
    for (const c of cmds) {
      expectBusinessDeny(classifySpecBashMutation(c, 'website', null), 'info-gathering', 'recursive ' + c);
    }
    setPhase('local-business-website', 0, 'project-init');
    expectBusinessDeny(classifySpecBashMutation('cp -r .spec/shared/business/from-client/a.txt .spec/shared/business/media/photos/a.txt', 'website', null), 'project-init', 'recursive init');
  });

  test('AC3 globs deny when touching business root', () => {
    setPhase('local-business-website', 1, 'info-gathering');
    const cmds: string[] = [
      'cp .spec/shared/business/from-client/*.png .spec/shared/business/media/photos/',
      'cp *.png .spec/shared/business/media/photos/out.png',
      'cp .spec/shared/business/from-client/a?.txt .spec/shared/business/media/photos/a.txt',
      'mkdir -p .spec/shared/business/media/photos/dir-*',
      'mkdir -p .spec/shared/business/media/[a-z]dir'
    ];
    for (const c of cmds) {
      expectBusinessDeny(classifySpecBashMutation(c, 'website', null), 'info-gathering', 'glob ' + c);
    }
  });

  test('AC3 mv rm redirection tee deny in info-gathering', () => {
    setPhase('local-business-website', 1, 'info-gathering');
    ensureBusinessFile('brand/voice.md', '# voice' + NL);
    ensureBusinessFile('from-client/in.txt', 'in' + NL);
    expectBusinessDeny(classifySpecBashMutation('mv /tmp/file .spec/shared/business/brand/voice.md', 'website', null), 'info-gathering', 'mv dest');
    expectBusinessDeny(classifySpecBashMutation('mv .spec/shared/business/brand/voice.md /tmp/file', 'website', null), 'info-gathering', 'mv source');
    expectBusinessDeny(classifySpecBashMutation('mv .spec/shared/business/brand/a .spec/shared/business/brand/b', 'website', null), 'info-gathering', 'mv both');
    expectBusinessDeny(classifySpecBashMutation('rm .spec/shared/business/brand/voice.md', 'website', null), 'info-gathering', 'rm file');
    expectBusinessDeny(classifySpecBashMutation('rm -rf .spec/shared/business/brand', 'website', null), 'info-gathering', 'rm rf');
    expectBusinessDeny(classifySpecBashMutation('echo x > .spec/shared/business/brand/voice.md', 'website', null), 'info-gathering', 'redir out');
    expectBusinessDeny(classifySpecBashMutation('echo x >> .spec/shared/business/brand/voice.md', 'website', null), 'info-gathering', 'redir append');
    expectBusinessDeny(classifySpecBashMutation('tee .spec/shared/business/brand/voice.md', 'website', null), 'info-gathering', 'tee alone');
    expectBusinessDeny(classifySpecBashMutation('echo x | tee .spec/shared/business/brand/voice.md', 'website', null), 'info-gathering', 'tee pipe');
  });

  test('AC3 compound and substitution deny with business write', () => {
    setPhase('local-business-website', 1, 'info-gathering');
    ensureBusinessFile('from-client/c.txt', 'c' + NL);
    ensureBusinessDir('media/photos');
    const baseCp: string = 'cp .spec/shared/business/from-client/c.txt .spec/shared/business/media/photos/c.txt';
    expectBusinessDeny(classifySpecBashMutation(baseCp + '; echo done', 'website', null), 'info-gathering', 'compound semi');
    expectBusinessDeny(classifySpecBashMutation(baseCp + ' && echo done', 'website', null), 'info-gathering', 'compound and');
    expectBusinessDeny(classifySpecBashMutation('echo hi && ' + baseCp, 'website', null), 'info-gathering', 'compound prefix');
    expectBusinessDeny(classifySpecBashMutation(baseCp + ' | cat', 'website', null), 'info-gathering', 'compound pipe');
    expectBusinessDeny(classifySpecBashMutation('mkdir -p .spec/shared/business/media/photos/cd1 && echo done', 'website', null), 'info-gathering', 'compound mkdir');
    expectBusinessDeny(classifySpecBashMutation('cp $(echo hi) .spec/shared/business/media/photos/c.txt', 'website', null), 'info-gathering', 'subst dollar paren');
    expectBusinessDeny(classifySpecBashMutation('cp ' + BT + 'echo hi' + BT + ' .spec/shared/business/media/photos/c.txt', 'website', null), 'info-gathering', 'subst backtick');
    expectBusinessDeny(classifySpecBashMutation('cp ' + DOL + '{VAR} .spec/shared/business/media/photos/c.txt', 'website', null), 'info-gathering', 'subst dollar brace');
    expectBusinessDeny(classifySpecBashMutation('mkdir -p $(echo .spec/shared/business/media/photos/cd2)', 'website', null), 'info-gathering', 'subst mkdir');
  });

  test('AC3 every write denied outside info except mkdir init', () => {
    ensureBusinessFile('from-client/d.txt', 'd' + NL);
    ensureBusinessDir('media/photos');
    setPhase('local-business-website', 2, 'information-architecture');
    expectBusinessDeny(classifySpecBashMutation('cp .spec/shared/business/from-client/d.txt .spec/shared/business/media/photos/d.txt', 'website', null), 'information-architecture', 'cp other phase');
    expectBusinessDeny(classifySpecBashMutation('mkdir -p .spec/shared/business/media/photos/od1', 'website', null), 'information-architecture', 'mkdir other phase');
    setPhase('local-business-website', 26, 'deployment-intake');
    expectBusinessDeny(classifySpecBashMutation('cp .spec/shared/business/from-client/d.txt .spec/shared/business/media/photos/d.txt', 'website', null), 'deployment-intake', 'cp user-other');
    setPhase('local-business-website', 0, 'project-init');
    expectBusinessDeny(classifySpecBashMutation('cp .spec/shared/business/from-client/d.txt .spec/shared/business/media/photos/d.txt', 'website', null), 'project-init', 'cp init denies');
    expectAllow(classifySpecBashMutation('mkdir -p .spec/shared/business/media/photos/od2', 'website', null), 'mkdir init allows');
  });

  test('AC4 cp into directory per destination and target-directory form', () => {
    setPhase('local-business-website', 1, 'info-gathering');
    ensureBusinessFile('from-client/a1.txt', 'a1' + NL);
    ensureBusinessFile('from-client/b1.txt', 'b1' + NL);
    ensureBusinessDir('media/photos');
    ensureBusinessDir('from-client');
    expectAllow(classifySpecBashMutation('cp .spec/shared/business/from-client/a1.txt .spec/shared/business/from-client/b1.txt .spec/shared/business/media/photos', 'website', null), 'cp multi into dir allows');
    expectAllow(classifySpecBashMutation('cp .spec/shared/business/from-client/a1.txt .spec/shared/business/media/photos', 'website', null), 'cp single into dir allows');
    expectAllow(classifySpecBashMutation('cp --target-directory=.spec/shared/business/media/photos .spec/shared/business/from-client/a1.txt .spec/shared/business/from-client/b1.txt', 'website', null), 'cp target-dir allows');
    expectAllow(classifySpecBashMutation('cp --target-directory .spec/shared/business/media/photos .spec/shared/business/from-client/a1.txt', 'website', null), 'cp target-dir space allows');
    expectBusinessDeny(classifySpecBashMutation('cp --target-directory=.spec/shared/business/from-client .spec/shared/business/from-client/a1.txt', 'website', null), 'info-gathering', 'cp target-dir from-client');
  });

  test('AC4 one bad destination denies via symlink in dest dir', () => {
    setPhase('local-business-website', 1, 'info-gathering');
    ensureBusinessDir('media/photos');
    const outsideAbs: string = path.join(tempRoot, 'outside-onebad.txt');
    fs.writeFileSync(outsideAbs, 'outside' + NL, 'utf8');
    const goodAbs: string = path.join(tempRoot, 'good-onebad');
    const badAbs: string = path.join(tempRoot, 'bad-onebad');
    fs.writeFileSync(goodAbs, 'good' + NL, 'utf8');
    fs.writeFileSync(badAbs, 'bad' + NL, 'utf8');
    const linkAbs: string = path.join(businessRootDir(), 'media', 'photos', 'bad-onebad');
    try { fs.unlinkSync(linkAbs); } catch {}
    fs.symlinkSync(outsideAbs, linkAbs, 'file');
    const cmd: string = 'cp ' + goodAbs + ' ' + badAbs + ' .spec/shared/business/media/photos';
    expectBusinessDeny(classifySpecBashMutation(cmd, 'website', null), 'info-gathering', 'cp one bad dest');
    const cmd2: string = 'cp --target-directory=.spec/shared/business/media/photos ' + goodAbs + ' ' + badAbs;
    expectBusinessDeny(classifySpecBashMutation(cmd2, 'website', null), 'info-gathering', 'cp target-dir one bad');
  });

  test('AC5 cp denied during resolved project-init', () => {
    setPhase('local-business-website', 0, 'project-init');
    expect(getResolvedPhase(), 'resolved project-init').toBe('project-init');
    ensureBusinessFile('from-client/e.txt', 'e' + NL);
    ensureBusinessDir('media/photos');
    expectBusinessDeny(classifySpecBashMutation('cp .spec/shared/business/from-client/e.txt .spec/shared/business/media/photos/e.txt', 'website', null), 'project-init', 'AC5 cp init');
  });

  test('AC6 symlink aliases deny for cp sources and targets', () => {
    setPhase('local-business-website', 1, 'info-gathering');
    ensureBusinessFile('brand/voice.md', '# voice' + NL);
    ensureBusinessFile('from-client/secret.md', 'orig' + NL);
    ensureBusinessDir('media/photos');
    const outsideAbs: string = path.join(tempRoot, 'outside-ac6.txt');
    fs.writeFileSync(outsideAbs, 'outside' + NL, 'utf8');
    const linkInside: string = path.join(businessRootDir(), 'brand', 'alias-inside.md');
    try { fs.unlinkSync(linkInside); } catch {}
    fs.symlinkSync(path.join(businessRootDir(), 'brand', 'voice.md'), linkInside, 'file');
    expectBusinessDeny(classifySpecBashMutation('cp .spec/shared/business/from-client/secret.md .spec/shared/business/brand/alias-inside.md', 'website', null), 'info-gathering', 'alias inside dest');
    expectBusinessDeny(classifySpecBashMutation('cp .spec/shared/business/brand/alias-inside.md .spec/shared/business/media/photos/out.md', 'website', null), 'info-gathering', 'alias inside source');
    const linkFc: string = path.join(businessRootDir(), 'brand', 'evil-fc.md');
    try { fs.unlinkSync(linkFc); } catch {}
    fs.symlinkSync(path.join(businessRootDir(), 'from-client', 'secret.md'), linkFc, 'file');
    expectBusinessDeny(classifySpecBashMutation('cp .spec/shared/business/from-client/secret.md .spec/shared/business/brand/evil-fc.md', 'website', null), 'info-gathering', 'alias fc dest');
    expectBusinessDeny(classifySpecBashMutation('cp .spec/shared/business/brand/evil-fc.md .spec/shared/business/media/photos/out2.md', 'website', null), 'info-gathering', 'alias fc source');
    const linkOut: string = path.join(businessRootDir(), 'escape-ac6.md');
    try { fs.unlinkSync(linkOut); } catch {}
    fs.symlinkSync(outsideAbs, linkOut, 'file');
    expectBusinessDeny(classifySpecBashMutation('cp .spec/shared/business/from-client/secret.md .spec/shared/business/escape-ac6.md', 'website', null), 'info-gathering', 'alias outside dest');
    expectBusinessDeny(classifySpecBashMutation('cp .spec/shared/business/escape-ac6.md .spec/shared/business/media/photos/out3.md', 'website', null), 'info-gathering', 'alias outside source');
    const outsideLink: string = path.join(tempRoot, 'outside-link-ac6.md');
    try { fs.unlinkSync(outsideLink); } catch {}
    fs.symlinkSync(path.join(businessRootDir(), 'brand', 'voice.md'), outsideLink, 'file');
    expectBusinessDeny(classifySpecBashMutation('cp ' + outsideLink + ' .spec/shared/business/media/photos/out4.md', 'website', null), 'info-gathering', 'outside alias source');
    expectBusinessDeny(classifySpecBashMutation('cp .spec/shared/business/from-client/secret.md ' + outsideLink, 'website', null), 'info-gathering', 'outside alias dest');
  });

  test('AC6 relative spellings and lookalike deny for sources targets mkdir rm mv', () => {
    setPhase('local-business-website', 1, 'info-gathering');
    ensureBusinessFile('from-client/f.txt', 'f' + NL);
    ensureBusinessDir('media/photos');
    ensureBusinessDir('brand');
    expectBusinessDeny(classifySpecBashMutation('cp .spec/shared/business/from-client/f.txt .spec/shared/business/brand/../from-client/secret.md', 'website', null), 'info-gathering', 'relative dest fc');
    expectBusinessDeny(classifySpecBashMutation('cp .spec/shared/business/brand/../from-client/f.txt .spec/shared/business/media/photos/out.md', 'website', null), 'info-gathering', 'relative source');
    expectBusinessDeny(classifySpecBashMutation('cp .spec/shared/business/from-client/f.txt .spec/shared/business/../business/brand/voice.md', 'website', null), 'info-gathering', 'relative dotdot dest');
    expectBusinessDeny(classifySpecBashMutation('cp .spec/shared/business/from-client/f.txt .spec/shared/business-x/evil.md', 'website', null), 'info-gathering', 'lookalike dest');
    expectBusinessDeny(classifySpecBashMutation('cp .spec/shared/business-x/evil.md .spec/shared/business/media/photos/out.md', 'website', null), 'info-gathering', 'lookalike source');
    expectBusinessDeny(classifySpecBashMutation('mkdir -p .spec/shared/business-x/newdir', 'website', null), 'info-gathering', 'lookalike mkdir');
    expectBusinessDeny(classifySpecBashMutation('mkdir -p .spec/shared/business/brand/../from-client/newdir', 'website', null), 'info-gathering', 'relative mkdir');
    expectBusinessDeny(classifySpecBashMutation('rm .spec/shared/business-x/evil.md', 'website', null), 'info-gathering', 'lookalike rm');
    expectBusinessDeny(classifySpecBashMutation('mv .spec/shared/business-x/a .spec/shared/business/media/photos/b', 'website', null), 'info-gathering', 'lookalike mv source');
    expectBusinessDeny(classifySpecBashMutation('mv /tmp/a .spec/shared/business-x/b', 'website', null), 'info-gathering', 'lookalike mv dest');
  });

  test('Bash invalid-selection keeps extension-selection-invalid', () => {
    setPhase('local-business-website', 0, 'project-init', 'selected_extension_ids: [not-offered]' + NL);
    ensureBusinessFile('from-client/g.txt', 'g' + NL);
    ensureBusinessDir('media/photos');
    expectInvalidSelection(classifySpecBashMutation('cp .spec/shared/business/from-client/g.txt .spec/shared/business/media/photos/g.txt', 'website', null), 'invalid cp');
    expectInvalidSelection(classifySpecBashMutation('mkdir -p .spec/shared/business/media/photos/inv1', 'website', null), 'invalid mkdir');
    expectInvalidSelection(classifySpecBashMutation('rm .spec/shared/business/brand/voice.md', 'website', null), 'invalid rm');
  });

  test('Bash resolved-null denies with no-current-phase', () => {
    ensureBusinessFile('from-client/h.txt', 'h' + NL);
    ensureBusinessDir('media/photos');
    setPhase('local-business-website', 0, 'info-gathering');
    expect(getResolvedPhase(), 'mismatch resolves null').toBeNull();
    expectBusinessDeny(classifySpecBashMutation('cp .spec/shared/business/from-client/h.txt .spec/shared/business/media/photos/h.txt', 'website', null), 'no-current-phase', 'null cp');
    expectBusinessDeny(classifySpecBashMutation('mkdir -p .spec/shared/business/media/photos/null1', 'website', null), 'no-current-phase', 'null mkdir');
    writeWorkspaceState('---' + NL + 'mode: blueprint' + NL + 'blueprint: local-business-website' + NL + 'phase: info-gathering' + NL + '---' + NL);
    expect(getResolvedPhase(), 'missing index null').toBeNull();
    expectBusinessDeny(classifySpecBashMutation('cp .spec/shared/business/from-client/h.txt .spec/shared/business/media/photos/h.txt', 'website', null), 'no-current-phase', 'null cp2');
  });
  test('Bash reads allow in any phase including compound and globs', () => {
    ensureBusinessFile('brand/voice.md', '# voice' + NL);
    setPhase('local-business-website', 2, 'information-architecture');
    expectAllow(classifySpecBashMutation('cat .spec/shared/business/brand/voice.md', 'website', null), 'cat other phase');
    expectAllow(classifySpecBashMutation('ls .spec/shared/business/', 'website', null), 'ls other phase');
    const readOut: string = path.join(tempRoot, 'business-read-out.txt');
    expectAllow(classifySpecBashMutation('cp .spec/shared/business/brand/voice.md ' + readOut, 'website', null), 'cp read out other phase');
    setPhase('local-business-website', 1, 'info-gathering');
    expectAllow(classifySpecBashMutation('cat .spec/shared/business/brand/voice.md && echo done', 'website', null), 'compound read allows');
    expectAllow(classifySpecBashMutation('ls .spec/shared/business/*.md', 'website', null), 'ls glob read allows');
  });

  test('exec time command and env wrappers cannot bypass business gating', () => {
    setPhase('local-business-website', 2, 'information-architecture');
    ensureBusinessFile('from-client/w.txt', 'w' + NL);
    ensureBusinessDir('media/photos');
    expectBusinessDeny(classifySpecBashMutation('exec cp .spec/shared/business/from-client/w.txt .spec/shared/business/media/photos/w.txt', 'website', null), 'information-architecture', 'exec cp');
    expectBusinessDeny(classifySpecBashMutation('time cp .spec/shared/business/from-client/w.txt .spec/shared/business/media/photos/w.txt', 'website', null), 'information-architecture', 'time cp');
    expectBusinessDeny(classifySpecBashMutation('time -p rm .spec/shared/business/brand/voice.md', 'website', null), 'information-architecture', 'time rm');
    expectBusinessDeny(classifySpecBashMutation('exec mkdir -p .spec/shared/business/media/photos/ex1', 'website', null), 'information-architecture', 'exec mkdir');
    expectBusinessDeny(classifySpecBashMutation('command cp .spec/shared/business/from-client/w.txt .spec/shared/business/media/photos/w.txt', 'website', null), 'information-architecture', 'command cp');
    expectBusinessDeny(classifySpecBashMutation('env cp .spec/shared/business/from-client/w.txt .spec/shared/business/media/photos/w.txt', 'website', null), 'information-architecture', 'env cp');
    setPhase('local-business-website', 1, 'info-gathering');
    expectAllow(classifySpecBashMutation('time cp .spec/shared/business/from-client/w.txt .spec/shared/business/media/photos/w2.txt', 'website', null), 'time cp info allows');
  });

  test('recursive cp with non-business dests and business redirection denies without throwing', () => {
    setPhase('local-business-website', 1, 'info-gathering');
    ensureBusinessDir('brand');
    expectBusinessDeny(classifySpecBashMutation('cp -r /tmp/a /tmp/b > .spec/shared/business/brand/log.txt', 'website', null), 'info-gathering', 'recursive redir');
  });

  test('FIX1 F1 cwd and cd-relative rm deny, cat allows', () => {
    setPhase('local-business-website', 2, 'information-architecture');
    expect(getResolvedPhase(), 'resolved ia').toBe('information-architecture');
    ensureBusinessFile('from-client/cwd-original.txt', 'cwd' + NL);
    ensureBusinessFile('from-client/cd-original.txt', 'cd' + NL);
    const fromClientCwd: string = path.join(businessRootDir(), 'from-client');
    expectBusinessDeny(classifySpecBashMutation('rm cwd-original.txt', 'website', fromClientCwd), 'information-architecture', 'F1 rm cwd');
    expectAllow(classifySpecBashMutation('cat cwd-original.txt', 'website', fromClientCwd), 'F1 cat cwd allows');
    expectBusinessDeny(classifySpecBashMutation('cd .spec/shared/business/from-client && rm cd-original.txt', 'website', tempRoot), 'information-architecture', 'F1 cd rm');
  });

  test('FIX1 F2 ancestor rm mv deny every phase, non-ancestor unchanged', () => {
    setPhase('local-business-website', 1, 'info-gathering');
    expect(getResolvedPhase(), 'resolved info').toBe('info-gathering');
    expectBusinessDeny(classifySpecBashMutation('rm -rf .spec/shared', 'website', null), 'info-gathering', 'F2 rm shared info');
    expectBusinessDeny(classifySpecBashMutation('rm -rf .spec/shared/business', 'website', null), 'info-gathering', 'F2 rm business info');
    expectBusinessDeny(classifySpecBashMutation('mv .spec/shared /tmp/x', 'website', null), 'info-gathering', 'F2 mv shared info');
    setPhase('local-business-website', 2, 'information-architecture');
    expect(getResolvedPhase(), 'resolved ia').toBe('information-architecture');
    expectBusinessDeny(classifySpecBashMutation('rm -rf .spec/shared', 'website', null), 'information-architecture', 'F2 rm shared ia');
    expectBusinessDeny(classifySpecBashMutation('rm -rf .spec/shared/business', 'website', null), 'information-architecture', 'F2 rm business ia');
    expectBusinessDeny(classifySpecBashMutation('mv .spec/shared /tmp/x', 'website', null), 'information-architecture', 'F2 mv shared ia');
    expectAllow(classifySpecBashMutation('rm /tmp/fix1-f2-outside.txt', 'website', null), 'F2 rm outside allows');
    expectAllow(classifySpecBashMutation('mv /tmp/fix1-f2-a.txt /tmp/fix1-f2-b.txt', 'website', null), 'F2 mv outside allows');
  });

  test('FIX1 F3 cp link modes deny, plain copy inode differs', () => {
    setPhase('local-business-website', 1, 'info-gathering');
    expect(getResolvedPhase(), 'resolved info').toBe('info-gathering');
    const orig: Buffer = Buffer.from('fix1-f3-orig');
    ensureBusinessFile('from-client/hard-original.txt', orig);
    ensureBusinessDir('media/photos');
    const srcRel: string = '.spec/shared/business/from-client/hard-original.txt';
    expectBusinessDeny(classifySpecBashMutation('cp -l ' + srcRel + ' .spec/shared/business/media/photos/hard-copy.txt', 'website', null), 'info-gathering', 'F3 cp -l');
    expectBusinessDeny(classifySpecBashMutation('cp --link ' + srcRel + ' .spec/shared/business/media/photos/hard-copy2.txt', 'website', null), 'info-gathering', 'F3 cp --link');
    expectBusinessDeny(classifySpecBashMutation('cp -fl ' + srcRel + ' .spec/shared/business/media/photos/hard-copy3.txt', 'website', null), 'info-gathering', 'F3 cp -fl');
    expectBusinessDeny(classifySpecBashMutation('cp -s ' + srcRel + ' .spec/shared/business/media/photos/sym-copy.txt', 'website', null), 'info-gathering', 'F3 cp -s');
    const src2Abs: string = ensureBusinessFile('from-client/inode-src.txt', 'inode-src' + NL);
    const dest2Rel: string = '.spec/shared/business/media/photos/inode-dest.txt';
    const dest2Abs: string = path.join(businessRootDir(), 'media', 'photos', 'inode-dest.txt');
    try { fs.unlinkSync(dest2Abs); } catch {}
    expectAllow(classifySpecBashMutation('cp .spec/shared/business/from-client/inode-src.txt ' + dest2Rel, 'website', null), 'F3 plain cp allows');
    const cpRes = spawnSync('cp', [src2Abs, dest2Abs]);
    expect(cpRes.status, 'real cp succeeds').toBe(0);
    const srcIno: number = fs.statSync(src2Abs).ino;
    const destIno: number = fs.statSync(dest2Abs).ino;
    expect(srcIno !== destIno, 'inodes differ').toBe(true);
  });

  test('FIX1 F4 quoted recursive and target-dir plus ordinary-file sources', () => {
    setPhase('local-business-website', 1, 'info-gathering');
    expect(getResolvedPhase(), 'resolved info').toBe('info-gathering');
    ensureBusinessFile('from-client/a.txt', 'a' + NL);
    ensureBusinessDir('media/photos');
    ensureBusinessDir('from-client');
    expectBusinessDeny(classifySpecBashMutation('cp "-r" .spec/shared/business/from-client .spec/shared/business/media/photos', 'website', null), 'info-gathering', 'F4 quoted -r dir');
    const outsideF4: string = path.join(tempRoot, 'f4-outside.txt');
    fs.writeFileSync(outsideF4, 'outside' + NL, 'utf8');
    expectBusinessDeny(classifySpecBashMutation('cp "--target-directory=.spec/shared/business/from-client" ' + outsideF4, 'website', null), 'info-gathering', 'F4 quoted target-dir');
    expectBusinessDeny(classifySpecBashMutation('cp .spec/shared/business/from-client .spec/shared/business/media/photos/dir-copy', 'website', null), 'info-gathering', 'F4 dir source');
    expectBusinessDeny(classifySpecBashMutation('cp .spec/shared/business/from-client/missing-f4.txt .spec/shared/business/media/photos/missing-dest.txt', 'website', null), 'info-gathering', 'F4 missing source');
  });

  test('FIX1 F5 outside symlink source denies, cp out allows', () => {
    setPhase('local-business-website', 1, 'info-gathering');
    expect(getResolvedPhase(), 'resolved info').toBe('info-gathering');
    ensureBusinessDir('media/photos');
    const targetAbs: string = path.join(tempRoot, 'f5-target.txt');
    fs.writeFileSync(targetAbs, 'target' + NL, 'utf8');
    const linkRel: string = 'external-link-f5.txt';
    const linkAbs: string = path.join(tempRoot, linkRel);
    try { fs.unlinkSync(linkAbs); } catch {}
    fs.symlinkSync(targetAbs, linkAbs, 'file');
    expectBusinessDeny(classifySpecBashMutation('cp ' + linkRel + ' .spec/shared/business/media/photos/external-copy.txt', 'website', tempRoot), 'info-gathering', 'F5 relative symlink');
    expectBusinessDeny(classifySpecBashMutation('cp ' + linkAbs + ' .spec/shared/business/media/photos/external-copy2.txt', 'website', null), 'info-gathering', 'F5 abs symlink');
    ensureBusinessFile('brand/voice.md', '# voice' + NL);
    const outAbs: string = path.join(tempRoot, 'f5-out.txt');
    expectAllow(classifySpecBashMutation('cp .spec/shared/business/brand/voice.md ' + outAbs, 'website', null), 'F5 cp out allows');
  });

  test('FIX1 F6 mutators deny, dd read and git status allow', () => {
    setPhase('local-business-website', 1, 'info-gathering');
    expect(getResolvedPhase(), 'resolved info').toBe('info-gathering');
    ensureBusinessFile('from-client/truncate-original.txt', 'orig' + NL);
    ensureBusinessFile('brand/voice.md', '# voice' + NL);
    ensureBusinessDir('media/photos');
    const fromClientFile: string = '.spec/shared/business/from-client/truncate-original.txt';
    const brandFile: string = '.spec/shared/business/brand/voice.md';
    const mediaDest: string = '.spec/shared/business/media/photos/f6-dest.txt';
    expectBusinessDeny(classifySpecBashMutation('truncate -s 0 ' + fromClientFile, 'website', null), 'info-gathering', 'F6 truncate');
    expectBusinessDeny(classifySpecBashMutation('touch ' + brandFile, 'website', null), 'info-gathering', 'F6 touch');
    expectBusinessDeny(classifySpecBashMutation('ln ' + brandFile + ' ' + mediaDest, 'website', null), 'info-gathering', 'F6 ln');
    expectBusinessDeny(classifySpecBashMutation('install ' + brandFile + ' ' + mediaDest, 'website', null), 'info-gathering', 'F6 install');
    expectBusinessDeny(classifySpecBashMutation('shred ' + fromClientFile, 'website', null), 'info-gathering', 'F6 shred');
    expectBusinessDeny(classifySpecBashMutation('dd if=/dev/zero of=' + mediaDest + ' bs=1 count=1', 'website', null), 'info-gathering', 'F6 dd of');
    expectBusinessDeny(classifySpecBashMutation("sed -i 's/foo/bar/' " + brandFile, 'website', null), 'info-gathering', 'F6 sed');
    expectBusinessDeny(classifySpecBashMutation("perl -i -pe 's/foo/bar/' " + brandFile, 'website', null), 'info-gathering', 'F6 perl');
    setPhase('local-business-website', 2, 'information-architecture');
    expect(getResolvedPhase(), 'resolved ia').toBe('information-architecture');
    expectBusinessDeny(classifySpecBashMutation('truncate -s 0 ' + fromClientFile, 'website', null), 'information-architecture', 'F6 truncate ia');
    expectAllow(classifySpecBashMutation('dd if=' + brandFile + ' of=/tmp/f6-read.txt', 'website', null), 'F6 dd read allows');
    expectAllow(classifySpecBashMutation('cat ' + brandFile, 'website', null), 'F6 cat allows');
    expectAllow(classifySpecBashMutation('ls ' + brandFile, 'website', null), 'F6 ls allows');
    expectAllow(classifySpecBashMutation('grep foo ' + brandFile, 'website', null), 'F6 grep allows');
    expectAllow(classifySpecBashMutation('git status ' + brandFile, 'website', null), 'F6 git status allows');
  });

  test('FIX2 F7 install source-only read allows every phase', () => {
    ensureBusinessFile('from-client/original.txt', 'original' + NL);
    ensureBusinessDir('media/photos');
    setPhase('local-business-website', 1, 'info-gathering');
    expect(getResolvedPhase(), 'resolved info').toBe('info-gathering');
    expectAllow(classifySpecBashMutation('install -m 644 .spec/shared/business/from-client/original.txt website/public/original.txt', 'website', null), 'F7 install read-out info');
    setPhase('local-business-website', 2, 'information-architecture');
    expect(getResolvedPhase(), 'resolved ia').toBe('information-architecture');
    expectAllow(classifySpecBashMutation('install -m 644 .spec/shared/business/from-client/original.txt website/public/original.txt', 'website', null), 'F7 install read-out ia');
  });

  test('FIX2 F7 install business dests deny every phase', () => {
    ensureBusinessFile('from-client/a.txt', 'a' + NL);
    ensureBusinessDir('media/photos');
    const fcFile: string = '.spec/shared/business/from-client/a.txt';
    const mediaDir: string = '.spec/shared/business/media/photos';
    const mediaDest: string = '.spec/shared/business/media/photos/install-dest.txt';
    const phases: Array<[string, number, string]> = [
      ['local-business-website', 1, 'info-gathering'],
      ['local-business-website', 2, 'information-architecture'],
    ];
    for (const [bp, idx, ph] of phases) {
      setPhase(bp, idx, ph);
      expect(getResolvedPhase(), 'resolved ' + ph).toBe(ph);
      expectBusinessDeny(classifySpecBashMutation('install -m 644 /tmp/a ' + mediaDest, 'website', null), ph, 'F7 install plain ' + ph);
      expectBusinessDeny(classifySpecBashMutation('install ' + fcFile + ' ' + mediaDest, 'website', null), ph, 'F7 install fc-src ' + ph);
      expectBusinessDeny(classifySpecBashMutation('install /tmp/a /tmp/b ' + mediaDir, 'website', null), ph, 'F7 install multi ' + ph);
      expectBusinessDeny(classifySpecBashMutation('install --target-directory=' + mediaDir + ' /tmp/a /tmp/b', 'website', null), ph, 'F7 install tdir-long ' + ph);
      expectBusinessDeny(classifySpecBashMutation('install --target-directory ' + mediaDir + ' /tmp/a', 'website', null), ph, 'F7 install tdir-space ' + ph);
      expectBusinessDeny(classifySpecBashMutation('install -t ' + mediaDir + ' /tmp/a', 'website', null), ph, 'F7 install tdir-short ' + ph);
      expectBusinessDeny(classifySpecBashMutation('install -d ' + mediaDir + '/newdir-f7', 'website', null), ph, 'F7 install -d ' + ph);
      expectBusinessDeny(classifySpecBashMutation('install --directory ' + mediaDir + '/newdir-f7b', 'website', null), ph, 'F7 install --directory ' + ph);
      expectBusinessDeny(classifySpecBashMutation('install ' + mediaDest, 'website', null), ph, 'F7 install single ' + ph);
    }
  });

  test('FIX2 F7 ln dest-only gating', () => {
    ensureBusinessFile('from-client/ln-src.txt', 'ln' + NL);
    ensureBusinessFile('brand/voice.md', '# voice' + NL);
    ensureBusinessDir('media/photos');
    const fcFile: string = '.spec/shared/business/from-client/ln-src.txt';
    const brandFile2: string = '.spec/shared/business/brand/voice.md';
    const mediaDest2: string = '.spec/shared/business/media/photos/ln-dest.txt';
    const mediaDir2: string = '.spec/shared/business/media/photos';
    const phases2: Array<[string, number, string]> = [
      ['local-business-website', 1, 'info-gathering'],
      ['local-business-website', 2, 'information-architecture'],
    ];
    for (const [bp, idx, ph] of phases2) {
      setPhase(bp, idx, ph);
      expect(getResolvedPhase(), 'resolved ' + ph).toBe(ph);
      expectAllow(classifySpecBashMutation('ln -s ' + brandFile2 + ' /tmp/l-f7', 'website', null), 'F7 ln -s out ' + ph);
      expectBusinessDeny(classifySpecBashMutation('ln ' + brandFile2 + ' /tmp/l-f7b', 'website', null), ph, 'F8 ln hard out ' + ph);
      expectBusinessDeny(classifySpecBashMutation('ln ' + fcFile + ' /tmp/l-f8fc', 'website', null), ph, 'F8 ln hard out from-client ' + ph);
      expectBusinessDeny(classifySpecBashMutation('ln /tmp/a ' + mediaDest2, 'website', null), ph, 'F7 ln dest ' + ph);
      expectBusinessDeny(classifySpecBashMutation('ln -s /tmp/a ' + mediaDest2, 'website', null), ph, 'F7 ln -s dest ' + ph);
      expectBusinessDeny(classifySpecBashMutation('ln ' + fcFile + ' ' + mediaDest2, 'website', null), ph, 'F7 ln hard analog ' + ph);
      expectBusinessDeny(classifySpecBashMutation('ln -t ' + mediaDir2 + ' /tmp/a', 'website', null), ph, 'F7 ln -t dest ' + ph);
      expectBusinessDeny(classifySpecBashMutation('ln -t /tmp ' + brandFile2, 'website', null), ph, 'F8 ln -t hard out ' + ph);
      expectAllow(classifySpecBashMutation('ln -s -t /tmp ' + brandFile2, 'website', null), 'F8 ln -s -t out ' + ph);
    }
    setPhase('local-business-website', 1, 'info-gathering');
    const bizCwd: string = businessRootDir();
    expectBusinessDeny(classifySpecBashMutation('ln x-f7', 'website', bizCwd), 'info-gathering', 'F7 ln single cwd info');
    expectBusinessDeny(classifySpecBashMutation('ln ' + brandFile2, 'website', tempRoot), 'info-gathering', 'F8 ln single hard out info');
    expectAllow(classifySpecBashMutation('ln -s ' + brandFile2, 'website', tempRoot), 'F8 ln -s single out info');
    setPhase('local-business-website', 2, 'information-architecture');
    expectBusinessDeny(classifySpecBashMutation('ln x-f7', 'website', bizCwd), 'information-architecture', 'F7 ln single cwd ia');
  });
});

afterAll(() => {
  resetWorkspaceCache();
  project.cleanup();
});
