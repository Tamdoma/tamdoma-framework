const fs = require('fs');
const path = require('path');
const yaml = require('js-yaml');

const TEST_SPEC_ROOT_ENV = 'TAMDOMA_TEST_SPEC_ROOT';
const REPO_MARKER = path.join('.claude', 'workflow', 'orchestrator.md');
const REQUIRED_FIELDS = ['rule_id', 'scope', 'authority', 'justification', 'date'];

function invalid(detail) {
  const err = new Error('SANCTIONS_REGISTER_INVALID: ' + detail);
  err.code = 'SANCTIONS_REGISTER_INVALID';
  return err;
}

function walkUpFind(startDir) {
  let dir = path.resolve(startDir);
  const root = path.parse(dir).root;

  while (dir !== root) {
    if (fs.existsSync(path.join(dir, REPO_MARKER))) {
      return dir;
    }
    dir = path.dirname(dir);
  }
  return null;
}

function specRoot(specRootOverride) {
  if (specRootOverride) {
    return path.resolve(specRootOverride);
  }
  const testRoot = process.env[TEST_SPEC_ROOT_ENV];
  if (testRoot) {
    return path.resolve(testRoot);
  }
  const repoRoot = walkUpFind(process.cwd());
  return repoRoot ? path.join(repoRoot, '.spec') : null;
}

function activeWorkspaceName(specRootDir) {
  const statePath = path.join(specRootDir, 'orchestrator', 'state.md');
  if (!fs.existsSync(statePath)) {
    return null;
  }
  const content = fs.readFileSync(statePath, 'utf8');
  const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) {
    return null;
  }
  const workspace = match[1].match(/^workspace:\s*(.+)$/m);
  return workspace ? workspace[1].trim() : null;
}

function loadSanctions(specRootOverride) {
  const root = specRoot(specRootOverride);
  if (!root) {
    return { entries: [], path: null };
  }

  const workspace = activeWorkspaceName(root);
  const registerPath = workspace
    ? path.join(root, 'workspaces', workspace, 'sanctions.yaml')
    : path.join(root, 'sanctions.yaml');

  if (!fs.existsSync(registerPath)) {
    return { entries: [], path: null };
  }

  let doc;
  try {
    doc = yaml.load(fs.readFileSync(registerPath, 'utf8'), { schema: yaml.JSON_SCHEMA });
  } catch (err) {
    throw invalid(registerPath + ': YAML parse error: ' + err.message);
  }

  if (!doc || typeof doc !== 'object' || Array.isArray(doc)) {
    throw invalid(registerPath + ': top-level value must be a mapping');
  }
  if (doc.$schema !== 'sanctions-v1') {
    throw invalid(registerPath + ': $schema must be "sanctions-v1", got ' + JSON.stringify(doc.$schema));
  }
  if (!Array.isArray(doc.sanctions)) {
    throw invalid(registerPath + ': sanctions must be an array');
  }

  doc.sanctions.forEach((entry, index) => {
    const label = registerPath + ': sanctions[' + index + ']';
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
      throw invalid(label + ' must be a mapping');
    }
    for (const field of REQUIRED_FIELDS) {
      if (typeof entry[field] !== 'string' || entry[field].trim() === '') {
        throw invalid(label + '.' + field + ' must be a non-empty string');
      }
    }
  });

  return { entries: doc.sanctions, path: registerPath };
}

function matchSanction(register, ruleId, scope) {
  return register.entries.find(
    (entry) => entry.rule_id === ruleId && (entry.scope === scope || entry.scope === '*')
  ) || null;
}

function cli(argv) {
  if (argv[0] !== 'check') {
    process.stderr.write('usage: node index.js check --rule-id <id> --scope <s>\n');
    return 1;
  }

  const args = {};
  for (let i = 1; i < argv.length; i += 2) {
    args[argv[i]] = argv[i + 1];
  }
  const ruleId = args['--rule-id'];
  const scope = args['--scope'];
  if (!ruleId || !scope) {
    process.stderr.write('usage: node index.js check --rule-id <id> --scope <s>\n');
    return 1;
  }

  let register;
  try {
    register = loadSanctions();
  } catch (err) {
    if (err && err.code === 'SANCTIONS_REGISTER_INVALID') {
      process.stderr.write(err.message + '\n');
      return 2;
    }
    throw err;
  }

  const entry = matchSanction(register, ruleId, scope);
  process.stdout.write(JSON.stringify({ matched: entry !== null, entry }) + '\n');
  return 0;
}

if (require.main === module) {
  process.exitCode = cli(process.argv.slice(2));
}

module.exports = { loadSanctions, matchSanction, REQUIRED_FIELDS };
