const fs = require('fs');
const os = require('os');
const path = require('path');
const cp = require('child_process');
const { buildInventory, checkBinding, loadComponentProps } = require(path.resolve('.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js'));
const page = { slug: 'proof', routes: ['/contact/'] };
function probe(name, binding, inventory, props) {
  console.log(JSON.stringify({ name, findings: checkBinding(binding, inventory, props, page) }));
}
probe('F1 form missing submit label and action', { consumer_id: 'form', sources: [], component: 'Form', props: { heading: { literal: 'Book' } }, shown: ['heading'] }, buildInventory([]), loadComponentProps('interface Props { heading: string; submitLabel: string; action: string; }'));
probe('F1 non-route CTA target', { consumer_id: 'cta', sources: [], component: 'Cta', props: { ctaHref: { literal: 'book-now' }, ctaText: { literal: 'Book' } }, shown: ['ctaHref', 'ctaText'] }, buildInventory([]), loadComponentProps('interface Props { ctaHref: string; ctaText: string; }'));
probe('F1 source prose used as href', { consumer_id: 'cta', sources: ['cta'], component: 'Cta', props: { ctaHref: { ref: 'cta' }, ctaText: { ref: 'cta' } }, shown: ['ctaHref', 'ctaText'] }, buildInventory([{ id: 'cta', markdown: '## Book\n[Book now](/contact/)' }]), loadComponentProps('interface Props { ctaHref: string; ctaText: string; }'));
probe('F2 reversed steps', { consumer_id: 'steps', sources: ['steps'], component: 'Steps', props: { first: { ref: 'steps#ordered-step-2' }, second: { ref: 'steps#ordered-step-1' } }, shown: ['first', 'second'] }, buildInventory([{ id: 'steps', markdown: '1. Isolate power\n2. Replace fuse' }]), { first: { shape: 'scalar' }, second: { shape: 'scalar' } });
const prices = buildInventory([{ id: 'prices', markdown: '| Service | Price |\n| --- | --- |\n| Repair | $50 |\n| Replace | $100 |' }]);
console.log(JSON.stringify({ name: 'F2 price inventory', relations: prices.relations }));
probe('F2 crossed price rows', { consumer_id: 'prices', sources: ['prices'], component: 'Prices', props: { header: { ref: 'prices#table-row-1' }, service1: { ref: 'prices#table-row-2' }, price1: { ref: 'prices#table-row-3' }, service2: { ref: 'prices#table-row-3' }, price2: { ref: 'prices#table-row-2' } }, shown: ['service1', 'price1', 'service2', 'price2'] }, prices, {});
probe('F5 wrong scalar types', { consumer_id: 'stats', sources: [], component: 'Stat', props: { count: { literal: 'many' }, label: { literal: { garbage: true } } }, shown: ['count', 'label'] }, buildInventory([]), loadComponentProps('interface Props { count: number; label: string; }'));
probe('F6 missing media', { consumer_id: 'photo', sources: [], component: 'Photo', props: { src: { literal: '/public/no-such-image.png' } }, shown: ['src'] }, buildInventory([]), { src: { shape: 'scalar' } });
const root = '.claude/hooks/tests/fixtures/composition-spine';
const original = JSON.parse(fs.readFileSync(root + '/recordings/stage-2/output/templates/service.json', 'utf8'));
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'binding-review-'));
function cliProbe(name, composition) {
  const file = path.join(dir, 'composition.json');
  fs.writeFileSync(file, JSON.stringify(composition));
  const result = cp.spawnSync('bun', ['.claude/skills/design-create-compositions/scripts/check-candidate-bindings.js', file, root + '/family/content/writer', root + '/family/component-library/_component-map.json', root + '/family/ia/architecture.md'], { encoding: 'utf8' });
  console.log(JSON.stringify({ name, status: result.status, stdout: result.stdout, stderr: result.stderr }));
}
try {
  const shared = structuredClone(original);
  const sibling = structuredClone(shared.contentArea.sections[0]);
  sibling.order = 5;
  sibling.consumer = 'duplicate-body';
  sibling.binding.consumer_id = 'duplicate-body';
  shared.contentArea.sections.push(sibling);
  cliProbe('F3 duplicate source consumers without shared_with', shared);
  const stale = structuredClone(original);
  stale.contentArea.sections[0].binding.consumer_id = 'wrong';
  stale.contentArea.sections[0].binding.sources = [];
  stale.contentArea.sections[0].binding.component = 'not-the-component';
  delete stale.contentArea.sections[0].binding.props.detail;
  cliProbe('F4 stale identity conceals detail orphan', stale);
  const fit = structuredClone(original);
  fit.contentArea.sections[1].binding.props.stats.literal = 'not-an-array';
  cliProbe('F5 CLI wrong stats type', fit);
} finally {
  fs.rmSync(dir, { recursive: true });
}
