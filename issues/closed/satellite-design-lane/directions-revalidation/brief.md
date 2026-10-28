# Brief: directions-revalidation

## What

The homepage directions contract has one validator, used by the network-plan gate and by design-prep. design-prep validates an existing `homepage-directions.json` before any site spec reads it. A file that fails is handled like a missing one: only the network-plan unit is emitted, carrying the violations and the old file as inputs. The `kinds ?? {}` default is deleted.

## Why

design-prep checked only that the file exists, so a directions file written under the older contract (no per-kind ideas) flowed into every site spec as `kinds: {}` and designers ran with no page-kind steering, silently (#432).

## Done-criteria

1. With an existing directions file missing per-kind ideas, design-prep emits the network-plan handoff whose inputs carry the violation list and the old file path, and emits no site-design handoffs.
2. With a valid existing directions file, design-prep emits site specs whose `kinds` equal the file's ideas, unchanged from today.
3. The network-plan gate (`check-homepage-directions.ts` CLI) and design-prep report the same violations for the same file.
4. No site spec is ever written with empty `kinds` when the sitemap has page kinds.
