import { cards } from './cards.js';

export function createDeck() {
  return { queue: cards.map(card => card.id), history: [] };
}

export function applyAction({ queue, history }, action) {
  if (action === 'reset') return createDeck();

  if (action === 'undo') {
    const entry = history.at(-1);
    if (!entry) return null;
    return { queue: [entry.cardId, ...queue], history: history.slice(0, -1) };
  }

  if ((action !== 'left' && action !== 'right') || queue.length === 0) {
    return null;
  }

  return {
    queue: queue.slice(1),
    history: [...history, { cardId: queue[0], direction: action }],
  };
}

export function getScore(history) {
  return history.reduce((total, entry) => total + (entry.direction === 'right' ? 2 : -1), 0);
}
