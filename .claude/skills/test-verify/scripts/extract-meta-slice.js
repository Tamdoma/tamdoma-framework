#!/usr/bin/env node
const { extractMetaSlice } = require('../../_shared/libraries/meta-slice');

const inputs = process.argv.slice(2);
if (require.main === module) {
  if (inputs.length !== 1) {
    throw new Error('Missing built HTML directory input');
  }

  for (const record of extractMetaSlice(inputs[0])) {
    console.log(JSON.stringify(record));
  }
}
