import { evaluate, key, type Card, type Rules } from './rules';

/** Public-information estimate for one additional draw, without inspecting hidden cards. */
export function deckOdds(source: readonly Card[], exposed: ReadonlySet<string>, hand: readonly Card[], rules: Rules) {
  const candidates = source.filter(card => !exposed.has(key(card)));
  let safe = 0;
  for (const card of candidates) {
    if (evaluate([...hand, { ...card, owner: 'player' }], rules).kind !== 'bust') safe++;
  }
  return { total: candidates.length, safe, bust: candidates.length - safe };
}
