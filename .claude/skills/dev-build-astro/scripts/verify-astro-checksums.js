/**
 * Astro Development Checksum Verification
 *
 * Verifies integrity of critical Astro project files.
 * Part of L5 (Checksums) robustness layer.
 *
 * Usage:
 *   bun verify-astro-checksums.js <project-path>
 *   bun verify-astro-checksums.js <project-path> --update
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

// Critical files to track for Astro projects
const CRITICAL_FILES = [
  'astro.config.mjs',
  'tailwind.config.mjs',
  'src/layouts/BaseLayout.astro'
];

// Checksum registry path
const CHECKSUM_REGISTRY = '.spec/checksums.json';

/**
 * Compute SHA-256 hash of file content
 */
function hashFile(filePath) {
  if (!fs.existsSync(filePath)) {
    return null;
  }
  const content = fs.readFileSync(filePath, 'utf8');
  return crypto.createHash('sha256').update(content).digest('hex');
}

/**
 * Load checksum registry
 */
function loadRegistry(basePath) {
  const registryPath = path.join(basePath, CHECKSUM_REGISTRY);
  if (!fs.existsSync(registryPath)) {
    return { files: {}, updated: null };
  }
  return JSON.parse(fs.readFileSync(registryPath, 'utf8'));
}

/**
 * Save checksum registry
 */
function saveRegistry(basePath, registry) {
  const registryPath = path.join(basePath, CHECKSUM_REGISTRY);
  const dir = path.dirname(registryPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  registry.updated = new Date().toISOString();
  fs.writeFileSync(registryPath, JSON.stringify(registry, null, 2));
}

/**
 * Verify checksums for critical Astro files
 */
function verifyCriticalFiles(projectPath, basePath = process.cwd()) {
  const registry = loadRegistry(basePath);
  const results = [];

  for (const file of CRITICAL_FILES) {
    const fullPath = path.join(projectPath, file);
    const registryKey = `${projectPath}/${file}`;
    const currentHash = hashFile(fullPath);
    const storedEntry = registry.files[registryKey];

    let status, reason;

    if (!currentHash) {
      status = 'MISSING';
      reason = 'File does not exist';
    } else if (!storedEntry) {
      status = 'UNTRACKED';
      reason = 'No checksum recorded';
    } else if (currentHash === storedEntry.hash) {
      status = 'MATCH';
      reason = 'Checksum verified';
    } else {
      status = 'MODIFIED';
      reason = 'File has been changed since checksum was recorded';
    }

    results.push({
      file,
      path: fullPath,
      status,
      reason,
      currentHash: currentHash ? currentHash.substring(0, 16) + '...' : null,
      storedHash: storedEntry ? storedEntry.hash.substring(0, 16) + '...' : null
    });
  }

  return results;
}

/**
 * Update checksums for critical Astro files
 */
function updateChecksums(projectPath, basePath = process.cwd()) {
  const registry = loadRegistry(basePath);
  const results = [];

  for (const file of CRITICAL_FILES) {
    const fullPath = path.join(projectPath, file);
    const registryKey = `${projectPath}/${file}`;
    const hash = hashFile(fullPath);

    if (hash) {
      registry.files[registryKey] = {
        hash,
        updated: new Date().toISOString(),
        size: fs.statSync(fullPath).size
      };
      results.push({ file, status: 'UPDATED', hash: hash.substring(0, 16) + '...' });
    } else {
      results.push({ file, status: 'SKIPPED', reason: 'File not found' });
    }
  }

  saveRegistry(basePath, registry);
  return results;
}

/**
 * Print verification report
 */
function printReport(results, mode = 'verify') {
  console.log('\n========================================');
  console.log(`Astro Checksum ${mode === 'update' ? 'Update' : 'Verification'} Report`);
  console.log('========================================\n');

  const statusSymbols = {
    MATCH: '✓',
    MODIFIED: '✗',
    MISSING: '?',
    UNTRACKED: '○',
    UPDATED: '↑',
    SKIPPED: '-'
  };

  let hasIssues = false;

  for (const result of results) {
    const symbol = statusSymbols[result.status] || '?';
    console.log(`${symbol} ${result.file}`);
    console.log(`  Status: ${result.status}`);
    if (result.reason) console.log(`  Reason: ${result.reason}`);
    if (result.currentHash) console.log(`  Current: ${result.currentHash}`);
    if (result.storedHash) console.log(`  Stored:  ${result.storedHash}`);
    if (result.hash) console.log(`  Hash: ${result.hash}`);
    console.log('');

    if (result.status === 'MODIFIED' || result.status === 'MISSING') {
      hasIssues = true;
    }
  }

  console.log('----------------------------------------');
  if (mode === 'update') {
    console.log('Checksums updated successfully.');
  } else if (hasIssues) {
    console.log('⚠ ISSUES DETECTED - Review modified/missing files');
  } else {
    console.log('✓ All checksums verified');
  }
  console.log('========================================\n');

  return !hasIssues;
}

// CLI execution
if (require.main === module) {
  const args = process.argv.slice(2);
  const projectPath = args[0] || '.';
  const updateMode = args.includes('--update');

  if (updateMode) {
    const results = updateChecksums(projectPath);
    printReport(results, 'update');
  } else {
    const results = verifyCriticalFiles(projectPath);
    const success = printReport(results, 'verify');
    process.exit(success ? 0 : 1);
  }
}

module.exports = {
  CRITICAL_FILES,
  verifyCriticalFiles,
  updateChecksums,
  hashFile
};
