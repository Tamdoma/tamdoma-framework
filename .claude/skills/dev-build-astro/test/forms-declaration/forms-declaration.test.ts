// CHECK FORMS DECLARATION — finalize/forms-declaration runs
// scripts/declare-forms.ts, which builds forms.yaml from prep's form-keys.yaml
// and the provision receipt, one entry per (form key, route):
//   every route of a key gets its own entry, never a shortened list;
//   a rerun replaces its owner's entries, so a removed or renamed form leaves
//   nothing, and entries another offer owns parse equal after the run;
//   duplicate routes ('/x', '/x/') give one entry;
//   forms: [] in form-keys.yaml on a fresh site writes forms: [];
//   a missing form-keys.yaml, an unready receipt entry or an unreserved offer fails and writes nothing;
//   a refused run leaves forms.yaml and offers.yaml byte-identical;
//   an offer run stamps key_env and thank_you_path, replaces that offer's
//   stale entries, and sets only that offer's form_entries in offers.yaml.
// The gate cases live in form-declarations-gate:
//   one fixture case per finding code exercises the gate CLI (the guard in
//   no-test-respawn.test.ts bans --self-test inside test-file spawns);
//   a YAML syntax error and a null row each report FORMS_YAML_INVALID,
//   exiting non-zero with no thrown stack;
//   a rendered form's _redirect/_error target whose path is not a built route
//   on the build's own origin reports FORM_TARGET_NOT_BUILT; correct absolute
//   URLs with a query pass and a foreign-origin target is not compared
//   (status-page-obligations);
//   a reserved-variant offer declaration (seeded by reserveOffer) passes the
//   gate against the built project and its shortened forms.yaml fails
//   FORM_UNDECLARED per missing route.

import { expect, test } from 'bun:test';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import yaml from 'js-yaml';
import { declareForms, type FormEntry } from '../../scripts/declare-forms';
import { reserveOffer } from '../../scripts/reserve-offer';

const SKILL_ROOT = path.join(import.meta.dir, '..', '..');
const DECL_DOC = 'subroutines/finalize/forms-declaration.md';
const RESERVE_DOC = 'subroutines/prep/offer-reservation.md';

const DOC_CONTRACTS: Record<string, string[]> = {
  [DECL_DOC]: ['scripts/declare-forms.ts', 'form-keys.yaml', 'forms: []', 'offers.yaml', 'form_key', 'key_env', '--offer-slug'],
  [RESERVE_DOC]: ['offers.yaml'],
};

function docText(rel: string): string {
  return fs.readFileSync(path.join(SKILL_ROOT, rel), 'utf8');
}

test('the declaration doc names the script and its contract literals', () => {
  for (const [doc, required] of Object.entries(DOC_CONTRACTS)) {
    const body = docText(doc);
    for (const lit of required) {
      expect(body.includes(lit), `${doc} missing literal ${JSON.stringify(lit)}`).toBe(true);
    }
  }
});

test('the declaration doc takes no form_entries_log input', () => {
  expect(docText(DECL_DOC).includes('form_entries_log')).toBe(false);
});

test('only forms.yaml is a declared output of forms-declaration; offers.yaml is not', () => {
  const frontmatter = (doc: string): { outputs_written?: Array<{ path?: string }> } =>
    yaml.load(/^---\n([\s\S]*?)\n---/.exec(docText(doc))![1]) as { outputs_written?: Array<{ path?: string }> };
  const declared = (frontmatter(DECL_DOC).outputs_written ?? []).map((entry) => String(entry.path ?? ''));
  expect(declared.some((p) => p.includes('forms/forms.yaml')), JSON.stringify(declared)).toBe(true);
  expect(declared.some((p) => p.includes('offers.yaml')), JSON.stringify(declared)).toBe(false);
  expect(
    (frontmatter(RESERVE_DOC).outputs_written ?? []).some((entry) => String(entry.path).includes('offers.yaml')),
    'prep/offer-reservation no longer declares offers.yaml',
  ).toBe(true);
});

interface Row { key: string; owner: string; form_id: string; routes: string[] }

interface Scratch { repo: string; workspace: string; formKeys: string }

function scratch(rows: Row[], receipt: Array<{ key: string; owner: string; form_id: string; protection: string; workspace_id: string }>): Scratch {
  const repo = fs.mkdtempSync(path.join(os.tmpdir(), 'forms-declaration-'));
  const receiptPath = path.join(repo, '.spec', 'shared', 'business', 'integrations', 'formspark.yaml');
  fs.mkdirSync(path.dirname(receiptPath), { recursive: true });
  fs.writeFileSync(receiptPath, yaml.dump({
    schema: 'formspark-receipt-v1',
    entries: receipt.map((entry) => ({ ...entry, name: `Form ${entry.key}` })),
  }));
  const workspace = path.join(repo, '.spec', 'workspaces', 'w');
  const formKeys = path.join(workspace, 'context', 'form-keys.yaml');
  fs.mkdirSync(path.dirname(formKeys), { recursive: true });
  fs.writeFileSync(formKeys, yaml.dump({
    $schema: 'form-keys-v1',
    forms: rows.map((row) => ({ ...row, botpoison_public_key: 'pk_test' })),
  }));
  return { repo, workspace, formKeys };
}

const formsPath = (s: Scratch): string => path.join(s.workspace, 'deliverables', 'development', 'forms', 'forms.yaml');
const offersPath = (s: Scratch): string => path.join(s.workspace, 'deliverables', 'development', 'offers.yaml');
const formsAt = (s: Scratch): FormEntry[] =>
  (yaml.load(fs.readFileSync(formsPath(s), 'utf8')) as { forms: FormEntry[] }).forms;
const run = (s: Scratch, offerSlug: string | null = null): ReturnType<typeof declareForms> =>
  declareForms({ workspaceRoot: s.workspace, formKeysPath: s.formKeys, repoRoot: s.repo, offerSlug, generated: '2026-11-20' });
const cleanup = (s: Scratch): void => fs.rmSync(s.repo, { recursive: true, force: true });

const SITE: Row = { key: 'site/quote', owner: 'site', form_id: 'AbCd', routes: ['/', '/ants', '/ants/lockport-ny'] };
const READY = (row: Row): { key: string; owner: string; form_id: string; protection: string; workspace_id: string } =>
  ({ key: row.key, owner: row.owner, form_id: row.form_id, protection: 'ready', workspace_id: 'ws1' });

test('every route of a key gets its own entry', () => {
  const s = scratch([SITE], [READY(SITE)]);
  try {
    const result = run(s);
    expect(result.entries).toBe(3);
    const forms = formsAt(s);
    expect(forms.map((entry) => entry.source)).toEqual(SITE.routes);
    expect(forms[0]).toEqual({
      provider: 'formspark', form_id: 'AbCd', form_key: 'site/quote', name: 'Form site/quote', owner: 'site',
      action: 'https://submit-form.com/AbCd', source: '/', source_ref: '/.spec/shared/business/integrations/formspark.yaml',
      spam_protection: 'botpoison',
    });
  } finally {
    cleanup(s);
  }
});

test('a rerun replaces its owner\'s entries and keeps other owners', () => {
  const s = scratch([SITE], [READY(SITE)]);
  try {
    const removed = { provider: 'formspark', form_id: 'Zz', form_key: 'site/contact', owner: 'site', action: 'https://submit-form.com/Zz', source: '/contact' };
    const stale = { ...removed, form_id: 'AbCd', form_key: 'site/quote', action: 'https://submit-form.com/AbCd', source: '/removed' };
    const offer = { ...removed, form_id: 'Yy', form_key: 'offer/offer-a/lead', owner: 'offer/offer-a', action: 'https://submit-form.com/Yy', source: '/offer-a' };
    fs.mkdirSync(path.dirname(formsPath(s)), { recursive: true });
    fs.writeFileSync(formsPath(s), yaml.dump({ $schema: 'forms-config-v1', forms: [removed, stale, offer] }));
    run(s);
    const forms = formsAt(s);
    const sources = forms.map((entry) => `${entry.form_key} ${entry.source}`);
    expect(sources).toEqual(['offer/offer-a/lead /offer-a', 'site/quote /', 'site/quote /ants', 'site/quote /ants/lockport-ny']);
    expect(forms.find((entry) => entry.owner === 'offer/offer-a'), 'sibling offer entry must parse equal after reserialization').toEqual(offer);
  } finally {
    cleanup(s);
  }
});

test('duplicate routes give one entry each', () => {
  const row: Row = { ...SITE, routes: ['/ants', '/ants/', '/'] };
  const s = scratch([row], [READY(row)]);
  try {
    expect(run(s).entries).toBe(2);
    expect(formsAt(s).map((entry) => entry.source)).toEqual(['/ants', '/']);
  } finally {
    cleanup(s);
  }
});

test('forms: [] on a fresh site writes forms: []', () => {
  const s = scratch([], []);
  try {
    expect(run(s).entries).toBe(0);
    const doc = yaml.load(fs.readFileSync(formsPath(s), 'utf8')) as { $schema: string; forms: FormEntry[] };
    expect(doc.$schema).toBe('forms-config-v1');
    expect(doc.forms).toEqual([]);
  } finally {
    cleanup(s);
  }
});

test('a missing form-keys.yaml, an unready receipt entry or an unreserved offer fails and writes nothing', () => {
  const missing = scratch([SITE], [READY(SITE)]);
  const unready = scratch([SITE], [{ ...READY(SITE), protection: 'pending' }]);
  const unreserved = scratch([SITE], [READY(SITE)]);
  try {
    expect(() => run(unreserved, 'offer-x')).toThrow('OFFER_NOT_RESERVED');
    expect(fs.existsSync(formsPath(unreserved))).toBe(false);
    fs.rmSync(missing.formKeys);
    expect(() => run(missing)).toThrow();
    expect(fs.existsSync(formsPath(missing))).toBe(false);
    expect(() => run(unready)).toThrow('RECEIPT_ENTRY_NOT_READY');
    expect(fs.existsSync(formsPath(unready))).toBe(false);
  } finally {
    cleanup(missing);
    cleanup(unready);
    cleanup(unreserved);
  }
});

test('a receipt entry lacking the row\'s form_id, owner or workspace_id fails RECEIPT_ENTRY_NOT_READY', () => {
  const cases = [
    { ...READY(SITE), form_id: 'Wrong' },
    { ...READY(SITE), owner: 'offer/other' },
    { ...READY(SITE), workspace_id: '' },
  ];
  for (const receiptEntry of cases) {
    const s = scratch([SITE], [receiptEntry]);
    try {
      expect(() => run(s), `receipt ${JSON.stringify(receiptEntry)}`).toThrow('RECEIPT_ENTRY_NOT_READY');
      expect(fs.existsSync(formsPath(s))).toBe(false);
    } finally {
      cleanup(s);
    }
  }
});

test('a refused run leaves forms.yaml and offers.yaml byte-identical', () => {
  const offerRow: Row = { key: 'offer/offer-a/lead', owner: 'offer/offer-a', form_id: 'Yy', routes: ['/offer-a'] };
  const unready = scratch([offerRow], [{ ...READY(offerRow), protection: 'pending' }]);
  const unreserved = scratch([offerRow], [READY(offerRow)]);
  const offersText = yaml.dump({ $schema: 'offers-v1', offers: [{ slug: 'offer-b', form_entries: [] }] });
  try {
    for (const s of [unready, unreserved]) {
      fs.mkdirSync(path.dirname(formsPath(s)), { recursive: true });
      fs.writeFileSync(formsPath(s), 'FORMS-BEFORE\n');
      fs.writeFileSync(offersPath(s), offersText);
    }
    expect(() => run(unready)).toThrow('RECEIPT_ENTRY_NOT_READY');
    expect(() => run(unreserved, 'offer-a')).toThrow('OFFER_NOT_RESERVED');
    for (const s of [unready, unreserved]) {
      expect(fs.readFileSync(formsPath(s), 'utf8')).toBe('FORMS-BEFORE\n');
      expect(fs.readFileSync(offersPath(s), 'utf8')).toBe(offersText);
    }
  } finally {
    cleanup(unready);
    cleanup(unreserved);
  }
});

test('the documented CLI writes forms.yaml with the required generated date', () => {
  const s = scratch([SITE], [READY(SITE)]);
  try {
    const result = Bun.spawnSync([
      process.execPath, path.join(SKILL_ROOT, 'scripts', 'declare-forms.ts'),
      '--workspace-root', s.workspace, '--form-keys', s.formKeys, '--repo-root', s.repo,
    ], { cwd: s.repo, stdout: 'pipe', stderr: 'pipe' });

    expect({ success: result.success, stderr: result.stderr.toString() }).toEqual({ success: true, stderr: '' });
    const printed = JSON.parse(result.stdout.toString()) as { formsPath: string; entries: number };
    expect(printed).toEqual({ formsPath: formsPath(s), entries: SITE.routes.length });
    const doc = yaml.load(fs.readFileSync(formsPath(s), 'utf8')) as { $schema: string; generated: string; forms: FormEntry[] };
    expect(doc.$schema).toBe('forms-config-v1');
    expect(doc.generated).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(doc.forms.map((entry) => entry.source)).toEqual(SITE.routes);
  } finally {
    cleanup(s);
  }
});

test('the CLI refuses --offer-slug without a value before writing either manifest', () => {
  const offer: Row = { key: 'offer/offer-a/lead', owner: 'offer/offer-a', form_id: 'Yy', routes: ['/offer-a'] };
  const s = scratch([offer], [READY(offer)]);
  try {
    const formsBefore = yaml.dump({ $schema: 'forms-config-v1', generated: '2026-11-20', forms: [{
      provider: 'formspark', form_id: SITE.form_id, form_key: SITE.key, name: 'Quote', owner: SITE.owner,
      action: `https://submit-form.com/${SITE.form_id}`, source: '/', source_ref: '/.spec/shared/business/integrations/formspark.yaml',
    }] });
    const offersBefore = yaml.dump({ $schema: 'offers-v1', offers: [{ slug: 'offer-a', form_entries: [] }] });
    fs.mkdirSync(path.dirname(formsPath(s)), { recursive: true });
    fs.writeFileSync(formsPath(s), formsBefore);
    fs.writeFileSync(offersPath(s), offersBefore);

    const result = Bun.spawnSync([
      process.execPath, path.join(SKILL_ROOT, 'scripts', 'declare-forms.ts'),
      '--workspace-root', s.workspace, '--form-keys', s.formKeys, '--repo-root', s.repo, '--offer-slug',
    ], { cwd: s.repo, stdout: 'pipe', stderr: 'pipe' });

    expect({
      exitedSuccessfully: result.success,
      forms: fs.readFileSync(formsPath(s), 'utf8'),
      offers: fs.readFileSync(offersPath(s), 'utf8'),
    }).toEqual({ exitedSuccessfully: false, forms: formsBefore, offers: offersBefore });
  } finally {
    cleanup(s);
  }
});

// ---------------------------------------------------------------------------
// form-declarations gate (verify-form-declarations.js).
// ---------------------------------------------------------------------------

const GATE_SCRIPT = path.join(SKILL_ROOT, 'scripts', 'verify-form-declarations.js');

interface BuiltProject { project: string; dist: string }

// The gate's dist-root authority: --dist-root asserts a published build whose
// build_id matches dist/.build-origin.json. The record carries the build's own
// site origin so absolute _redirect/_error targets can be compared by path.
const BUILD_SITE = 'https://example.com';
function builtProject(root: string, files: Record<string, string>, origin: Record<string, unknown> = {}): BuiltProject {
  const project = path.join(root, 'project');
  const dist = path.join(project, 'dist');
  fs.mkdirSync(dist, { recursive: true });
  for (const [rel, text] of Object.entries(files)) {
    const file = path.join(dist, rel);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, text);
  }
  fs.writeFileSync(path.join(dist, '.build-origin.json'), JSON.stringify({ build_id: 'b1', site: BUILD_SITE, ...origin }));
  fs.writeFileSync(path.join(project, '.build-published.json'), JSON.stringify({ built_root: dist, build_id: 'b1' }));
  return { project, dist };
}

const runGate = (project: string, formsYaml: string, dist: string): ReturnType<typeof Bun.spawnSync> =>
  Bun.spawnSync(
    [process.execPath, GATE_SCRIPT, project, '--forms-path', formsYaml, '--dist-root', dist],
    { stdout: 'pipe', stderr: 'pipe' },
  );

const PAGE = (body: string): string => `<!doctype html><html><body>${body}</body></html>`;
const ACTION = 'https://submit-form.com/AbCd';
const POST_FORM = `<form method="POST" action="${ACTION}"><button>Send</button></form>`;
const CONTROL = (redirect: string, error: string | null): string =>
  `<input type="hidden" name="_redirect" value="${redirect}">` +
  (error === null ? '' : `<input type="hidden" name="_error" value="${error}">`);
const POST_FORM_CONTROL = (redirect: string, error: string | null): string =>
  `<form method="POST" action="${ACTION}">${CONTROL(redirect, error)}<button>Send</button></form>`;
const fixtureForms = (sources: readonly string[]): string => yaml.dump({ $schema: 'forms-config-v1', forms: [
  ...sources.map((source) => ({ provider: 'formspark', action: ACTION, source })),
  { provider: 'other', action: 'https://example.com/f', source: '/elsewhere' },
]});

// One fixture per finding code, mirroring the script's --self-test table:
// [name, dist files, declared sources (null = invalid manifest), expected
// finding prefixes]. The pass fixture also proves a non-formspark provider
// entry and a non-formspark rendered form are ignored.
const GATE_CASES: ReadonlyArray<readonly [string, Record<string, string>, readonly string[] | null, readonly string[]]> = [
  ['pass', { 'index.html': PAGE(POST_FORM), 'a/index.html': PAGE(POST_FORM), 'b.html': PAGE('<form role="search" action="/search"></form>') }, ['/', '/a/'], []],
  ['undeclared', { 'index.html': PAGE(POST_FORM), 'a/index.html': PAGE(POST_FORM) }, ['/'], ['FORM_UNDECLARED:/a']],
  ['not-rendered', { 'index.html': PAGE(POST_FORM), 'a/index.html': PAGE('<p>none</p>') }, ['/', '/a'], ['FORM_DECLARED_NOT_RENDERED:/a']],
  ['get-method', { 'index.html': PAGE(`<form method="get" action="${ACTION}"></form>`) }, ['/'], ['FORM_NOT_POST:/']],
  ['stale-route', { 'index.html': PAGE(POST_FORM) }, ['/', '/gone'], ['FORM_ROUTE_NOT_BUILT:/gone']],
  ['duplicate', { 'index.html': PAGE(POST_FORM) }, ['/', '/'], ['FORM_DUPLICATE_ENTRY:/']],
  ['invalid-doc', { 'index.html': PAGE('<p>none</p>') }, null, ['FORMS_YAML_INVALID']],
  ['unwired', { 'index.html': PAGE(POST_FORM), 'a.html': PAGE('<form method="post" action="formspark"></form>') }, ['/'], ['FORM_ACTION_UNWIRED:/a']],
  // status-page-obligations: a rendered form's _redirect/_error path must be
  // a built route on the build's own origin; query and foreign origin never
  // compare. Forms without control fields are out of scope (pass fixture).
  ['target-not-built', { 'index.html': PAGE(POST_FORM), 'a/index.html': PAGE(POST_FORM_CONTROL(`${BUILD_SITE}/nowhere/?form=site%2Fquote`, `${BUILD_SITE}/form-error/`)), 'form-error/index.html': PAGE('<p>err</p>') }, ['/', '/a/'], [`FORM_TARGET_NOT_BUILT:/a:${ACTION}:${BUILD_SITE}/nowhere/?form=site%2Fquote`]],
  ['target-error-not-built', { 'index.html': PAGE(POST_FORM_CONTROL(`${BUILD_SITE}/thank-you/?form=k`, `${BUILD_SITE}/oops/`)), 'thank-you/index.html': PAGE('<p>ty</p>') }, ['/'], [`FORM_TARGET_NOT_BUILT:/:${ACTION}:${BUILD_SITE}/oops/`]],
  ['target-ok', { 'index.html': PAGE(POST_FORM_CONTROL(`${BUILD_SITE}/thank-you/?form=site%2Fquote`, `${BUILD_SITE}/form-error/`)), 'thank-you/index.html': PAGE('<p>ty</p>'), 'form-error/index.html': PAGE('<p>err</p>') }, ['/'], []],
  ['target-foreign', { 'index.html': PAGE(POST_FORM_CONTROL('https://other.example/nowhere/?form=k', 'https://cdn.other.example/oops/')) }, ['/'], []],
  ['target-relative', { 'index.html': PAGE(POST_FORM_CONTROL('/gone/?form=k', null)) }, ['/'], [`FORM_TARGET_NOT_BUILT:/:${ACTION}:/gone/?form=k`]],
];

for (const [name, files, sources, expected] of GATE_CASES) {
  test(`gate fixture ${name} reports ${expected.length === 0 ? 'no findings' : expected.join(' + ')}`, () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'form-declarations-'));
    try {
      const { project, dist } = builtProject(root, files);
      const formsYaml = path.join(root, 'forms.yaml');
      fs.writeFileSync(formsYaml, sources === null ? 'forms: []\n' : fixtureForms(sources));
      const result = runGate(project, formsYaml, dist);
      const stderr = result.stderr.toString();
      if (expected.length === 0) {
        expect({ success: result.success, stderr }).toEqual({ success: true, stderr: '' });
      } else {
        const lines = stderr.trim().split('\n');
        expect(result.success, `gate fixture ${name} must fail: ${stderr}`).toBe(false);
        expect(lines.length, `gate fixture ${name} finding count: ${stderr}`).toBe(expected.length);
        for (const prefix of expected) {
          expect(lines.some((line) => line.startsWith(prefix)), `gate fixture ${name} missing ${prefix}: ${stderr}`).toBe(true);
        }
      }
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });
}

test('the gate reports a same-origin target outside the configured base', () => {
  const root: string = fs.mkdtempSync(path.join(os.tmpdir(), 'form-declarations-'));
  try {
    const redirect: string = `${BUILD_SITE}/thank-you/?form=site%2Fcontact`;
    const { project, dist }: BuiltProject = builtProject(root, {
      'index.html': PAGE(POST_FORM_CONTROL(redirect, `${BUILD_SITE}/docs/form-error/`)),
      'thank-you/index.html': PAGE('<p>Thanks</p>'),
      'form-error/index.html': PAGE('<p>Form error</p>'),
    }, { base: '/docs' });
    const formsYaml: string = path.join(root, 'forms.yaml');
    fs.writeFileSync(formsYaml, fixtureForms(['/']));
    const result: ReturnType<typeof runGate> = runGate(project, formsYaml, dist);

    expect({ success: result.success, finding: result.stderr.toString().trim() }).toEqual({
      success: false,
      finding: `FORM_TARGET_NOT_BUILT:/:${ACTION}:${redirect}`,
    });
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

for (const [name, yamlText] of [
  ['a forms.yaml with a YAML syntax error', 'forms: [\n'],
  ['a forms.yaml with a null row', '{ $schema: forms-config-v1, forms: [null] }\n'],
] as const) {
  test(name + ' fails FORMS_YAML_INVALID with no thrown stack', () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'form-declarations-'));
    try {
      const { project, dist } = builtProject(root, { 'index.html': '<p>ok</p>' });
      const formsYaml = path.join(root, 'forms.yaml');
      fs.writeFileSync(formsYaml, yamlText);
      const result = runGate(project, formsYaml, dist);
      const stderr = result.stderr.toString();
      expect(result.success, `gate must fail: ${stderr}`).toBe(false);
      expect(stderr, `gate must report FORMS_YAML_INVALID: ${stderr}`).toContain('FORMS_YAML_INVALID');
      expect(stderr, `gate must not print a thrown stack: ${stderr}`).not.toMatch(/\n\s+at /);
      expect(stderr, `gate must not print an uncaught exception: ${stderr}`).not.toMatch(/Uncaught|YAMLException/);
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });
}

test('a reserved-variant offer declaration passes the gate and its shortened forms.yaml fails per missing route', () => {
  const offer: Row = { key: 'offer/offer-a/lead', owner: 'offer/offer-a', form_id: 'Yy', routes: ['/offer-a', '/offer-a/v/b'] };
  const s = scratch([offer], [READY(offer)]);
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'form-declarations-'));
  try {
    const reserved = reserveOffer({
      workspaceRoot: s.workspace,
      slug: 'offer-a',
      variants: ['b'],
      formsSourceRef: 'context/form-keys.yaml',
      projectRoot: path.join(s.repo, 'project'),
      reservedAt: '2026-11-20T00:00:00.000Z',
    });
    expect(reserved.ok, `reserveOffer failed: ${JSON.stringify(reserved)}`).toBe(true);
    const declared = Bun.spawnSync([
      process.execPath, path.join(SKILL_ROOT, 'scripts', 'declare-forms.ts'),
      '--workspace-root', s.workspace, '--form-keys', s.formKeys, '--repo-root', s.repo, '--offer-slug', 'offer-a',
    ], { stdout: 'pipe', stderr: 'pipe' });
    expect({ success: declared.success, stderr: declared.stderr.toString() }).toEqual({ success: true, stderr: '' });
    const printed = JSON.parse(declared.stdout.toString()) as { formsPath: string };
    const sources = (yaml.load(fs.readFileSync(printed.formsPath, 'utf8')) as { forms: FormEntry[] }).forms
      .map((entry) => entry.source).sort();
    expect(sources, 'the declaration carries the reserved index and variant routes').toEqual(['/offer-a', '/offer-a/v/b']);

    const action = 'https://submit-form.com/Yy';
    const page = `<form method="POST" action="${action}"><button>Send</button></form>`;
    const { project, dist } = builtProject(root, {
      'offer-a/index.html': page,
      'offer-a/v/b/index.html': page,
    });

    const pass = runGate(project, printed.formsPath, dist);
    expect({ success: pass.success, stderr: pass.stderr.toString() }).toEqual({ success: true, stderr: '' });

    const shortened = path.join(root, 'shortened.yaml');
    const full = yaml.load(fs.readFileSync(printed.formsPath, 'utf8')) as { forms: FormEntry[] };
    fs.writeFileSync(shortened, yaml.dump({ ...full, forms: full.forms.filter((entry) => entry.source === '/offer-a') }));
    const fail = runGate(project, shortened, dist);
    const stderr = fail.stderr.toString();
    expect(fail.success, `gate must fail on a shortened forms.yaml: ${stderr}`).toBe(false);
    expect(stderr, `the missing variant route must report FORM_UNDECLARED: ${stderr}`).toContain('FORM_UNDECLARED:/offer-a/v/b');
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
    cleanup(s);
  }
});

test('an offer run stamps its entries and sets only its own offers.yaml form_entries', () => {
  const offer: Row = { key: 'offer/offer-a/lead', owner: 'offer/offer-a', form_id: 'Yy', routes: ['/offer-a', '/offer-a/v/b'] };
  const s = scratch([offer], [READY(offer)]);
  try {
    fs.mkdirSync(path.dirname(formsPath(s)), { recursive: true });
    fs.writeFileSync(formsPath(s), yaml.dump({ $schema: 'forms-config-v1', forms: [
      { form_key: 'offer/offer-a/old', owner: 'offer/offer-a', action: 'https://submit-form.com/Old', source: '/offer-a' },
    ] }));
    fs.writeFileSync(offersPath(s), yaml.dump({ $schema: 'offers-v1', offers: [
      { slug: 'offer-a', form_entries: ['offer/offer-a/old'] },
      { slug: 'offer-b', form_entries: ['offer/offer-b/lead'] },
    ] }));
    run(s, 'offer-a');
    const forms = formsAt(s);
    expect(forms.map((entry) => entry.source)).toEqual(['/offer-a', '/offer-a/v/b']);
    expect(forms.every((entry) => entry.key_env === 'FORM_ACCESS_KEY_OFFER_A' && entry.thank_you_path === '/offer-a/thank-you')).toBe(true);
    const offers = yaml.load(fs.readFileSync(offersPath(s), 'utf8')) as { $schema: string; offers: Array<{ slug: string; form_entries: string[] }> };
    expect(offers.$schema).toBe('offers-v1');
    expect(offers.offers).toEqual([
      { slug: 'offer-a', form_entries: ['offer/offer-a/lead'] },
      { slug: 'offer-b', form_entries: ['offer/offer-b/lead'] },
    ]);
  } finally {
    cleanup(s);
  }
});
