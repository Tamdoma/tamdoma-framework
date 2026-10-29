// contact-form-copy criterion: contact briefs prepared for the fixture
// network carry no no-reply part, and the writer context the batch lane
// injects for a contact unit asks for no no-reply note and checks none —
// while the rule against printing invented email, phone or address stays.
// Script-boundary proof over the real producers; no model run.

import { afterEach, describe, expect, test } from 'bun:test';
import * as fs from 'node:fs';
import * as path from 'node:path';
import {
  cleanupLiveRoots,
  livePrepRun,
  readJson,
} from './live-plan-run';

const WORKTREE = path.resolve(import.meta.dir, '..', '..', '..', '..');
const INJECT = path.join(WORKTREE, '.claude/skills/_shared/scripts/inject-context.ts');

const NO_INVENTED_LINE = 'No invented phone, street address, email, or map location';
// contact-vendor-line criterion: the contact writer's one copy of the rule.
const VENDOR_CLAUSE = 'form service or provider';
const PRIVACY_CLAUSE = 'data collection, storage or privacy handling';

// The rendered section for one subroutine: from its header to the next
// section boundary so clause assertions cannot pass on a sibling's text.
const subroutineSection = (stdout: string, name: string): string => {
  const header = '## Subroutine: ' + name;
  const start = stdout.indexOf(header);
  if (start === -1) return '';
  const boundary = stdout.indexOf('\n---\n', start + header.length);
  return boundary === -1 ? stdout.slice(start) : stdout.slice(start, boundary);
};

interface BriefDoc {
  page_kind: string;
  slug: string;
}

interface HandoffDoc {
  work: { items: { unit_id?: string; unit_type?: string }[] };
}

afterEach(() => {
  cleanupLiveRoots();
});

describe('contact units carry no no-reply part', () => {
  test('fixture-network contact briefs exist and the injected contact subroutine carries no no-reply note', async () => {
    const { ctx, siteIds } = await livePrepRun();

    // Contact briefs must exist for the fixture network or the criterion is
    // proven vacuously.
    const contactBriefs: { siteId: string; file: string; brief: BriefDoc }[] = [];
    for (const siteId of siteIds) {
      const briefsDir = path.join(ctx.artifactRoot, siteId, '04-content', 'briefs');
      for (const file of fs.readdirSync(briefsDir).filter((name) => name.endsWith('.json'))) {
        const brief = readJson<BriefDoc>(path.join(briefsDir, file));
        if (brief.page_kind === 'contact') contactBriefs.push({ siteId, file, brief });
      }
    }
    expect(contactBriefs.length, 'fixture network produced no contact briefs').toBeGreaterThan(0);
    for (const { siteId, file, brief } of contactBriefs) {
      expect(JSON.stringify(brief), siteId + '/' + file).not.toMatch(/no.?reply/i);
    }

    // A contact work item from the emitted round-1 handoffs renders the batch
    // lane's writer context; the contact subroutine inside it is the file
    // under test, spliced verbatim.
    const handoffDir = path.join(ctx.controlRoot, 'content-handoffs', 'round-1');
    const contactItem = fs
      .readdirSync(handoffDir)
      .filter((name) => name.endsWith('.json') && name !== 'objective.md')
      .flatMap((name) => (readJson<HandoffDoc>(path.join(handoffDir, name))).work.items)
      .find((item) => item.unit_type === 'contact');
    expect(contactItem, 'no contact unit in emitted handoffs').toBeDefined();

    const oneItemHandoffPath = path.join(ctx.controlRoot, 'contact-only-handoff.json');
    fs.writeFileSync(
      oneItemHandoffPath,
      JSON.stringify(
        {
          $schema: 'handoff-v1',
          id: 'contact-form-copy-context',
          mode: 'blueprint',
          skill: 'write-satellite-batch',
          blueprint: 'satellite-network-v2',
          phase: 'content-writing',
          work: { batchId: 'b1', parallel_max: 1, items: [contactItem] },
        },
        null,
        2
      ) + '\n'
    );

    const render = Bun.spawnSync({
      cmd: [process.execPath, INJECT, 'write-satellite-batch', oneItemHandoffPath],
      cwd: WORKTREE,
      env: {
        ...process.env,
        CLAUDE_PROJECT_DIR: WORKTREE,
        TAMDOMA_TEST_SPEC_ROOT: path.join(ctx.runRoot, '.spec'),
      },
      stdout: 'pipe',
      stderr: 'pipe',
    });
    const stdout = render.stdout.toString();
    expect(render.exitCode, 'inject-context exit: ' + render.stderr.toString()).toBe(0);
    expect(stdout).toContain('## Subroutine: targeted/page-kind-contact');
    const contactSection = stdout.slice(stdout.indexOf('## Subroutine: targeted/page-kind-contact'));
    expect(contactSection).not.toMatch(/no.?reply/i);
    expect(contactSection).not.toMatch(/reach.?note/i);
    expect(contactSection).not.toMatch(/no way to send/i);
    expect(contactSection).toContain(NO_INVENTED_LINE);
    const contactSub = subroutineSection(stdout, 'targeted/page-kind-contact');
    expect(contactSub).toContain(VENDOR_CLAUSE);
    expect(contactSub).toContain(PRIVACY_CLAUSE);
  }, 240000);

  // The same unit as a repair item (the shape batch-lane repair emits:
  // verify-network stamps unit_type, batch-lane adds repair.kind/items):
  // context-build still splices targeted/page-kind-contact, so the one copy
  // of the rule reaches the repair writer too.
  test('the injected contact subroutine carries the vendor/privacy rule in repair mode', async () => {
    const { ctx, siteIds } = await livePrepRun();

    const handoffDir = path.join(ctx.controlRoot, 'content-handoffs', 'round-1');
    const contactItem = fs
      .readdirSync(handoffDir)
      .filter((name) => name.endsWith('.json') && name !== 'objective.md')
      .flatMap((name) => (readJson<HandoffDoc>(path.join(handoffDir, name))).work.items)
      .find((item) => item.unit_type === 'contact');
    expect(contactItem, 'no contact unit in emitted handoffs for ' + siteIds.join(',')).toBeDefined();

    const repairItem = {
      ...contactItem,
      repair: { kind: 'paragraphs', items: ['cross_site_sentence_repeat: same opening sentence'] },
    };
    const repairHandoffPath = path.join(ctx.controlRoot, 'contact-repair-handoff.json');
    fs.writeFileSync(
      repairHandoffPath,
      JSON.stringify(
        {
          $schema: 'handoff-v1',
          id: 'contact-form-copy-repair-context',
          mode: 'blueprint',
          skill: 'write-satellite-batch',
          blueprint: 'satellite-network-v2',
          phase: 'content-writing',
          work: { batchId: 'b1', parallel_max: 1, items: [repairItem] },
        },
        null,
        2
      ) + '\n'
    );

    const render = Bun.spawnSync({
      cmd: [process.execPath, INJECT, 'write-satellite-batch', repairHandoffPath],
      cwd: WORKTREE,
      env: {
        ...process.env,
        CLAUDE_PROJECT_DIR: WORKTREE,
        TAMDOMA_TEST_SPEC_ROOT: path.join(ctx.runRoot, '.spec'),
      },
      stdout: 'pipe',
      stderr: 'pipe',
    });
    const stdout = render.stdout.toString();
    expect(render.exitCode, 'inject-context exit: ' + render.stderr.toString()).toBe(0);
    expect(stdout).toContain('## Subroutine: targeted/repair-paragraphs');
    const contactSub = subroutineSection(stdout, 'targeted/page-kind-contact');
    expect(contactSub, 'contact subroutine absent from repair-mode render').not.toBe('');
    expect(contactSub).toContain(VENDOR_CLAUSE);
    expect(contactSub).toContain(PRIVACY_CLAUSE);
  }, 240000);
});

// contact-form-fact criterion 2: the contact page-kind instruction names the
// brief field and states the rule against claiming no form, sending, storing,
// receipt or reply.
describe('contact page-kind instruction carries the form fact rule', () => {
  const file = path.join(
    WORKTREE,
    '.claude/skills/write-satellite-content/subroutines/targeted/page-kind-contact.md'
  );
  const text = fs.readFileSync(file, 'utf8');

  test('the file names contact_form_fact and forbids no-form, send, store, receipt and reply claims', () => {
    expect(text).toContain('contact_form_fact');
    expect(text).toMatch(/never claim|do not claim/i);
    for (const claim of [/no form/i, /sent/i, /stored/i, /received/i, /answer/i]) {
      expect(text, String(claim)).toMatch(claim);
    }
    // Criterion 2: the existing fact rule stays worded exactly as the brief states it.
    expect(text).toContain(
      'Never claim the page has no form, and never claim a submitted message is sent, stored, received or answered.'
    );
  });
});
