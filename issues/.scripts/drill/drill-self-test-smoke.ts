import { mutateSource } from './drill-mutations';
import { DRILL_RESULT_PROTOCOL } from './drill-model';

function assert(condition: boolean, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

export function runDrillSelfTest(): void {
  assert(mutateSource('if (count < limit) return;\n', 'inverted conditional').includes('!('), 'inverted conditional');
  assert(mutateSource('throw error;\n', 'dropped error propagation').includes('console.error'), 'error propagation');
  assert(mutateSource('if (index < length) return;\n', 'off-by-one boundary').includes('<='), 'boundary');
  assert(mutateSource('if (bad) return value;\n', 'deleted guard clause') === '', 'guard');
  assert(
    mutateSource('pair( left, right );\n', 'swapped arguments').includes('pair( right, left )'),
    'whitespace-preserving arguments'
  );
  assert(DRILL_RESULT_PROTOCOL === 'drill-results/v1', 'result protocol');
}
