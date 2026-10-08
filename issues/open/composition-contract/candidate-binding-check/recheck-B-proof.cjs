const fs = require('fs');
const path = require('path');
const os = require('os');
const cp = require('child_process');
const { buildInventory, checkBinding, loadComponentProps } = require(path.resolve('.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js'));
const page = { slug: 'proof', routes: ['/contact/'] };
function probe(name, binding, inventory, source) {
  console.log(JSON.stringify({ name, findings: checkBinding(binding, inventory, loadComponentProps(source), page) }));
}
probe('B-F1 shown link CTA label missing optional target', { consumer_id: 'cta', sources: [], component: 'Cta', props: { ctaText: { literal: 'Book' } }, shown: ['ctaText'] }, buildInventory([]), 'interface Props { ctaText?: string; ctaHref?: string; }');
probe('B-F2 original reversed first/second refs', { consumer_id: 'steps', sources: ['steps'], component: 'Steps', props: { first: { ref: 'steps#ordered-step-2' }, second: { ref: 'steps#ordered-step-1' } }, shown: ['first', 'second'] }, buildInventory([{ id: 'steps', markdown: '1. Isolate power\n2. Replace fuse' }]), 'interface Props { first: string; second: string; }');
const prices = buildInventory([{ id: 'prices', markdown: '| Service | Price |\n| --- | --- |\n| Repair | $50 |\n| Replace | $100 |' }]);
probe('B-F2 original crossed full row refs', { consumer_id: 'prices', sources: ['prices'], component: 'Prices', props: { header: { ref: 'prices#table-row-1' }, service1: { ref: 'prices#table-row-2' }, price1: { ref: 'prices#table-row-3' }, service2: { ref: 'prices#table-row-3' }, price2: { ref: 'prices#table-row-2' } }, shown: ['service1', 'price1', 'service2', 'price2'] }, prices, 'interface Props { header:string; service1:string; price1:string; service2:string; price2:string; }');
probe('B-F5 incompatible primitive literals', { consumer_id: 'scalar', sources: [], component: 'Scalar', props: { heading: { literal: 123 }, count: { literal: '42' }, enabled: { literal: 'false' } }, shown: ['heading', 'count', 'enabled'] }, buildInventory([]), 'interface Props { heading:string; count:number; enabled:boolean; }');
const root = '.claude/hooks/tests/fixtures/composition-spine';
const composition = JSON.parse(fs.readFileSync(root + '/recordings/stage-2/output/templates/service.json', 'utf8'));
const stats = composition.contentArea.sections.find(section => section.consumer === 'trust-stats');
stats.binding.props.heading = { literal: 99 };
stats.binding.shown.push('heading');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'binding-recheck-'));
try {
  const compositionPath = path.join(dir, 'service.json');
  fs.writeFileSync(compositionPath, JSON.stringify(composition));
  const result = cp.spawnSync('bun', ['.claude/skills/design-create-compositions/scripts/check-candidate-bindings.js', compositionPath, root + '/family/content/writer', root + '/family/component-library/_component-map.json', root + '/family', root + '/family/ia/architecture.md'], { encoding: 'utf8' });
  console.log(JSON.stringify({ name: 'B-F5 live fixture heading:string accepts literal number', status: result.status, stdout: result.stdout, stderr: result.stderr }));
} finally {
  fs.rmSync(dir, { recursive: true });
}
