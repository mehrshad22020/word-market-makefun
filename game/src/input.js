// input.js — mouse and keyboard, both driving the same actions in game.js.
// Clicks arrive by delegation on #app (render.js rebuilds the page, so no
// button keeps its own listener); keys work anywhere on the page.
import { backspace, buyLetter, nextDay, pickTile, redrawHand, sellWord, shuffleHand, startRun, typeLetter } from './game.js';

/**
 * Wire up input for `getState`/`setState` (so main.js owns the state).
 * `onSound` plays a named blip; `onRender` redraws after every action.
 */
export function wireInput(getState, setState, onRender, onSound) {
  document.getElementById('app').addEventListener('click', (event) => {
    const el = event.target.closest('[data-action]');
    if (!el) return;
    const action = el.dataset.action;
    let state = getState();
    if (action === 'start') {
      state = startRun(state);
      onSound('start');
    } else if (action === 'next-day') {
      nextDay(state);
      onSound('start');
    } else if (action === 'buy') {
      const note = buyLetter(state, el.dataset.letter);
      if (note) { state.toast = note; state.toastKind = 'bad'; onSound('bad'); }
      else onSound('buy');
    } else if (action === 'pick') {
      pickTile(state, Number(el.dataset.index));
      onSound('pick');
    } else if (action === 'sell') {
      const result = sellWord(state);
      onSound(result === 'sold' ? 'sell' : 'bad');
    } else if (action === 'redraw') {
      const note = redrawHand(state);
      if (note) { state.toast = note; state.toastKind = 'bad'; onSound('bad'); }
      else onSound('buy');
    } else if (action === 'shuffle') {
      shuffleHand(state);
      onSound('pick');
    } else if (action === 'clear') {
      state.picked = [];
      onSound('pick');
    } else if (action === 'mute') {
      state.muted = !state.muted;
    }
    setState(state);
    onRender();
  });

  document.addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const state = getState();
    if (state.screen === 'title' && (event.key === 'Enter' || event.key === ' ')) {
      setState(startRun(state));
      onSound('start');
      onRender();
      return;
    }
    if (state.screen === 'day' && event.key === 'Enter') {
      nextDay(state);
      onSound('start');
      onRender();
      return;
    }
    if (state.screen === 'over' && event.key === 'Enter') {
      setState(startRun(state));
      onSound('start');
      onRender();
      return;
    }
    if (state.screen !== 'play') return;
    if (/^[a-zA-Z]$/.test(event.key)) {
      typeLetter(state, event.key.toUpperCase());
      onSound('pick');
    } else if (event.key === 'Enter') {
      const result = sellWord(state);
      onSound(result === 'sold' ? 'sell' : 'bad');
    } else if (event.key === 'Backspace') {
      backspace(state);
      onSound('pick');
    } else if (event.key === ' ') {
      event.preventDefault();
      shuffleHand(state);
      onSound('pick');
    } else if (event.key === 'r' || event.key === 'R') {
      const note = redrawHand(state);
      if (note) { state.toast = note; state.toastKind = 'bad'; onSound('bad'); }
      else onSound('buy');
    } else {
      return;
    }
    onRender();
  });
}
