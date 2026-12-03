import { useEffect, useRef, useState } from 'react';
import { cards } from '../shared/cards.js';
import { getScore } from '../shared/deck.js';
import { useSession } from './session.js';
import { getSwipeAction } from './swipe.js';

const cardById = new Map(cards.map(card => [card.id, card]));
const shortcuts = new Map([['ArrowLeft', 'left'], ['ArrowRight', 'right'], ['z', 'undo']]);

function SwipeCard({ card, ready, onSwipe }) {
  const origin = useRef(null);
  const [offset, setOffset] = useState(0);

  function start(event) {
    if (!ready || !event.isPrimary || event.button !== 0 || origin.current) return;
    origin.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function move(event) {
    const gesture = origin.current;
    if (event.pointerId !== gesture?.id) return;
    const dx = event.clientX - gesture.x;
    const dy = event.clientY - gesture.y;
    setOffset(Math.abs(dx) > Math.abs(dy) ? Math.max(-100, Math.min(100, dx)) : 0);
  }

  function finish(event) {
    const gesture = origin.current;
    if (event.pointerId !== gesture?.id) return;
    origin.current = null;
    setOffset(0);
    if (ready && event.type === 'pointerup') {
      const action = getSwipeAction(event.clientX - gesture.x, event.clientY - gesture.y);
      if (action) onSwipe(action);
    }
  }

  return (
    <article
      className={`swipe-card theme-${card.theme}`}
      aria-labelledby="card-title"
      style={{ '--drag': `${offset}px`, '--tilt': `${offset / 18}deg` }}
      onPointerDown={start}
      onPointerMove={move}
      onPointerUp={finish}
      onPointerCancel={finish}
      onLostPointerCapture={finish}
    >
      <section className="card-art" aria-hidden="true">
        <span className="card-mark">{card.mark}</span>
      </section>
      <section className="card-copy">
        <h2 id="card-title">{card.title}</h2>
        <p>{card.description}</p>
      </section>
    </article>
  );
}

export function App() {
  const { phase, snapshot, message, update } = useSession();
  const history = snapshot?.history ?? [];
  const card = cardById.get(snapshot?.queue[0]);
  const ready = phase === 'ready';
  const score = getScore(history);
  const canUndo = history.length > 0;
  const status = phase === 'loading' ? 'Loading the deck…'
    : phase === 'saving' ? 'Saving your choice…'
      : phase === 'ready' && card ? `Card ${history.length + 1} of ${cards.length}. ${card.title}. Score ${score}.`
        : phase === 'ready' ? `You reached the end. Score ${score}.` : '';

  useEffect(() => {
    function onKey(event) {
      if (!ready || event.repeat || event.isComposing || event.defaultPrevented ||
          event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      if (event.target instanceof HTMLElement &&
          (event.target.isContentEditable || event.target.matches('input, textarea, select'))) return;
      const action = shortcuts.get(event.key);
      if (!action || (action === 'undo' ? !canUndo : !card)) return;
      event.preventDefault();
      void update(action);
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [ready, canUndo, card, update]);

  return (
    <main className="layout">
      <header className="intro">
        <h1>Dating without<br /> falling in love.</h1>
        <p>Six dating scenarios. Which ones would you like or pass?</p>
      </header>

      <section className="deck-panel" aria-label="Dating deck">
        {snapshot && (
          <header className="progress">
            <label htmlFor="progress">{history.length} of {cards.length} cards seen</label>
            <progress id="progress" value={history.length} max={cards.length} />
          </header>
        )}

        {card ? (
          <div className={`card-stage${snapshot.queue.length > 1 ? ' stacked' : ''}`}>
            <SwipeCard key={card.id} card={card} ready={ready} onSwipe={update} />
          </div>
        ) : (
          <section className="placeholder">
            <h2>{snapshot ? 'You reached the end' : phase === 'error' ? 'The deck could not be loaded' : 'Opening the deck…'}</h2>
            {snapshot && <p>Undo your last choice or start over from the first card.</p>}
          </section>
        )}

        {phase === 'error' && (
          <section className="error">
            <p role="alert">{message}</p>
            <button type="button" onClick={() => update()}>Reload deck</button>
          </section>
        )}

        {snapshot && (
          <div className="actions" aria-label="Card actions">
            <button type="button" className="pass" disabled={!card} aria-disabled={!ready || !card} onClick={() => update('left')}>
              <span aria-hidden="true">←</span> Pass
            </button>
            <button type="button" className="undo" disabled={!canUndo} aria-disabled={!ready || !canUndo} onClick={() => update('undo')}>
              <span aria-hidden="true">↶</span> Undo
            </button>
            <button type="button" className="like" disabled={!card} aria-disabled={!ready || !card} onClick={() => update('right')}>
              Like <span aria-hidden="true">→</span>
            </button>
            {!card && (
              <button type="button" className="reset" aria-disabled={!ready} onClick={() => update('reset')}>
                Play again
              </button>
            )}
          </div>
        )}
        <p className="visually-hidden" role="status">{status}</p>
      </section>

      <aside className="game-notes" aria-label="Score and controls">
        <dl className="scores">
          <div>
            <dt>Dating score</dt>
            <dd data-testid="score">{score}</dd>
          </div>
          <div>
            <dt>Like</dt>
            <dd>+2 <small>points</small></dd>
          </div>
          <div>
            <dt>Pass</dt>
            <dd>−1 <small>points</small></dd>
          </div>
        </dl>
        <p className="controls">Swipe sideways or use <kbd>←</kbd> and <kbd>→</kbd>. Press <kbd>Z</kbd> to undo.</p>
      </aside>
    </main>
  );
}
