import { useEffect, useRef, useState } from 'react';

const storageKey = 'hen-ho-swipe-session';
const sessionIdPattern = /^[a-f\d]{8}-[a-f\d]{4}-4[a-f\d]{3}-[89ab][a-f\d]{3}-[a-f\d]{12}$/i;

function getSessionId() {
  const stored = localStorage.getItem(storageKey);
  if (stored && sessionIdPattern.test(stored)) return stored;
  const id = crypto.randomUUID();
  localStorage.setItem(storageKey, id);
  return id;
}

async function requestSession(id, signal, action, revision) {
  const base = `/api/sessions/${id}`;
  const options = action
    ? {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, revision }),
      }
    : { method: 'PUT' };
  const response = await fetch(action ? `${base}/actions` : base, { ...options, signal });
  const type = response.headers.get('content-type');
  if (!type?.includes('application/json')) throw new Error('The server is unavailable.');
  const payload = await response.json();
  if (!response.ok) throw new Error(payload.error || 'The deck could not be loaded.');
  return payload;
}

export function useSession() {
  const [state, setState] = useState({ phase: 'loading', snapshot: null });
  const lifecycle = useRef(null);
  const pending = useRef(false);

  useEffect(() => {
    const controller = new AbortController();
    lifecycle.current = controller;
    pending.current = true;

    async function load() {
      try {
        const snapshot = await requestSession(getSessionId(), controller.signal);
        if (!controller.signal.aborted) setState({ phase: 'ready', snapshot });
      } catch (error) {
        if (!controller.signal.aborted) setState({ phase: 'error', snapshot: null, message: error instanceof TypeError ? 'Could not connect to the server.' : error.message });
      } finally {
        if (!controller.signal.aborted) pending.current = false;
      }
    }

    void load();
    return () => controller.abort();
  }, []);

  async function update(action) {
    if (pending.current || !lifecycle.current || (action && state.phase !== 'ready')) return;
    const { signal } = lifecycle.current;
    pending.current = true;
    setState({ ...state, phase: action ? 'saving' : 'loading' });

    try {
      const snapshot = await requestSession(getSessionId(), signal, action, state.snapshot?.revision);
      if (!signal.aborted) setState({ phase: 'ready', snapshot });
    } catch (error) {
      if (!signal.aborted) {
        setState({
          phase: 'error',
          snapshot: state.snapshot,
          message: error instanceof TypeError ? 'Could not connect to the server.' : error.message,
        });
      }
    } finally {
      if (!signal.aborted) pending.current = false;
    }
  }

  return { ...state, update };
}
