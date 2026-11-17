// Finalize: pools every current unit's card into topic-map.yaml for count-topics.ts.
// Usage: bun pool-cards.ts --evidence <E> [--defaults <json>]
import * as path from 'path';
import { toYaml, writeAtomic } from '../../arch-research-keywords/scripts/keyword-research';
import { readDefaults } from './wireframe-evidence';
import { readCards, runWireframeCli } from './wireframe-scripts';

runWireframeCli('pool-cards', ['evidence'], ['defaults'], (args) => {
  readDefaults(args.defaults);
  const cards = [...readCards(args.evidence).values()];
  const topics = cards.flatMap((card) =>
    card.topics.map((topic) => ({ read: card.read, topic: topic.topic, ...(topic.service === undefined ? {} : { service: topic.service }), heading_ids: topic.heading_ids }))
  );
  const file = path.join(args.evidence, 'topic-map.yaml');
  writeAtomic(file, toYaml({ topics }));
  return [`TOPIC_MAP ${topics.length} topics from ${cards.length} cards: ${file}`];
});
