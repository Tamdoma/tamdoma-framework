// run-bootstrap.mjs: image bootstrap entry point. With inputs.svg_only ===
// true (the v2 renderer path) only the SVG outputs are written: logo.svg,
// background.svg, og-card-template.svg. No image-manifest.json, helper prompt,
// or pages/ folders, and loadModel skips reading 06-images/slot-plan.json.
import { writeBackground } from './generate-background.mjs';
import { writeLogo } from './generate-logo.mjs';
import { writeOgCardTemplate } from './generate-og-card-template.mjs';
import { writeHelperPrompt } from './emit-helper-prompt.mjs';
import { writeImageManifest } from './emit-image-manifest.mjs';
import { seedPageFolders } from './seed-page-folders.mjs';
import { imageBootstrapInputsFromArgs, loadHandoff, loadModel } from './load-model.mjs';

const knownSubroutines = ['targeted/regenerate-svg-only', 'targeted/regenerate-manifest-only'];

export async function runBootstrap(inputs) {
  const model = await loadModel(inputs);
  await writeSvgOutputs(model, inputs.output_path);
  if (inputs.svg_only === true) return;
  await writeManifestOutputs(model, inputs.output_path);
}

async function writeSvgOutputs(model, outputPath) {
  await writeLogo(model, outputPath);
  await writeBackground(model, outputPath);
  await writeOgCardTemplate(model, outputPath);
}

async function writeManifestOutputs(model, outputPath) {
  await writeImageManifest(model, outputPath);
  await writeHelperPrompt(model, outputPath);
  await seedPageFolders(model, outputPath);
}

export async function runBootstrapFromHandoff(handoffPath) {
  const handoff = await loadHandoff(handoffPath);
  const inputs = handoff.inputs;
  const model = await loadModel(inputs);

  if (handoff.subroutines.length === 0) {
    await writeSvgOutputs(model, inputs.output_path);
    if (inputs.svg_only !== true) {
      await writeManifestOutputs(model, inputs.output_path);
    }
    return;
  }

  assertKnownSubroutines(handoff.subroutines);
  for (const subroutine of handoff.subroutines) {
    if (subroutine === 'targeted/regenerate-svg-only') {
      await writeSvgOutputs(model, inputs.output_path);
    } else {
      await writeManifestOutputs(model, inputs.output_path);
    }
  }
}

function assertKnownSubroutines(subroutines) {
  const unknownSubroutines = subroutines.filter((subroutine) => !knownSubroutines.includes(subroutine));
  if (unknownSubroutines.length > 0) {
    throw new Error(`HALT: UNKNOWN_SUBROUTINE: [${unknownSubroutines.join(', ')}]`);
  }
}

if (import.meta.main) {
  const args = process.argv.slice(2);
  if (args.length === 1) {
    await runBootstrapFromHandoff(args[0]);
  } else {
    await runBootstrap(imageBootstrapInputsFromArgs(args));
  }
}
