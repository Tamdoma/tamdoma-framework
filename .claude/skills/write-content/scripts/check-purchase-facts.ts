// Compares a unit spec's inputs.purchase_facts against a product record's purchase_facts frontmatter.
// The writer review and prep lanes share it so a fact that prep dropped, changed or invented fails by name.
//
// Usage: bun check-purchase-facts.ts <spec.yaml> <record.md>
// Exit 0 when both blocks deep-equal.
// Exit 1 printing one `<fact>: spec=<json|null> record=<json|null>` line per dropped, changed or extra fact key.
// Exit 2 printing the usage line on wrong argc, a missing file or unparseable YAML.
import { existsSync, readFileSync } from 'node:fs';
import { CORE_SCHEMA, YAMLException, load } from 'js-yaml';
import { splitFrontmatter } from '../../../hooks/infrastructure/frontmatter-utils';

type Yaml = ReturnType<typeof load>;
type YamlRecord = Record<string, Yaml>;
type Blocks = { spec: YamlRecord | null; record: YamlRecord | null };

const USAGE = 'check-purchase-facts: usage: check-purchase-facts.ts <spec.yaml> <record.md>';

class InputError extends Error {}

const isRecord = (value: Yaml): value is YamlRecord => typeof value === 'object' && value !== null && !Array.isArray(value);

const readText = (file: string): string => {
  if (!existsSync(file)) throw new InputError(`${file} does not exist`);
  return readFileSync(file, 'utf8');
};

const parseYaml = (text: string, file: string): Yaml => {
  try {
    return load(text, { schema: CORE_SCHEMA });
  } catch (error) {
    if (!(error instanceof YAMLException)) throw error;
    throw new InputError(`${file}: ${error.message}`);
  }
};

// A facts block is optional: an absent block means every key of the other side is a diff.
const factsOf = (value: Yaml, label: string): YamlRecord | null => {
  if (value === undefined || value === null) return null;
  if (!isRecord(value)) throw new InputError(`${label} is not a mapping`);
  return value;
};

const specFacts = (file: string): YamlRecord | null => {
  const spec = parseYaml(readText(file), file);
  if (!isRecord(spec) || !isRecord(spec.inputs)) throw new InputError(`${file} has no inputs mapping`);
  return factsOf(spec.inputs.purchase_facts, `${file} inputs.purchase_facts`);
};

const recordFacts = (file: string): YamlRecord | null => {
  const split = splitFrontmatter(readText(file));
  if (split === null) throw new InputError(`${file} has no frontmatter`);
  const frontmatter = parseYaml(split.frontmatter, file);
  if (!isRecord(frontmatter)) throw new InputError(`${file} frontmatter is not a mapping`);
  return factsOf(frontmatter.purchase_facts, `${file} frontmatter purchase_facts`);
};

const deepEqual = (a: Yaml, b: Yaml): boolean => {
  if (isRecord(a) && isRecord(b)) {
    const keys = Object.keys(a);
    return keys.length === Object.keys(b).length && keys.every((key) => deepEqual(a[key], b[key]));
  }
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((value, index) => deepEqual(value, b[index]));
  }
  return a === b;
};

const asJson = (value: Yaml): string => (value === undefined ? 'null' : JSON.stringify(value));

// One line per fact key present on one side only or holding a different entry.
const diffLines = ({ spec, record }: Blocks): string[] => {
  const keys: string[] = [...new Set([...Object.keys(spec ?? {}), ...Object.keys(record ?? {})])].sort();
  return keys
    .filter((key) => !deepEqual(spec?.[key], record?.[key]))
    .map((key) => `${key}: spec=${asJson(spec?.[key])} record=${asJson(record?.[key])}`);
};

const blocks = (specFile: string, recordFile: string): Blocks => ({
  spec: specFacts(specFile),
  record: recordFacts(recordFile)
});

function main(args: string[]): number {
  if (args.length !== 2) {
    console.error(USAGE);
    return 2;
  }
  try {
    const lines: string[] = diffLines(blocks(args[0], args[1]));
    if (lines.length === 0) return 0;
    console.log(lines.join('\n'));
    return 1;
  } catch (error) {
    if (!(error instanceof InputError)) throw error;
    console.error(`${USAGE}\ncheck-purchase-facts: ${error.message}`);
    return 2;
  }
}

if (import.meta.main) {
  const code: number = main(process.argv.slice(2));
  if (code !== 0) process.exit(code);
}
