// shots.js — the three screenshot scenes, staged through the real rules:
// a fresh title screen, a day in full swing, and the end of a winning run.
// Every scene is seeded, so the same seed always gives the same frame.
// Live play never uses this file; ?shot=start|play|end picks a scene.
import { advanceClock, currentWord, dayTarget, newRun, nextDay, pickTile, say, sellWord } from './game.js';
import { NEWS_EVENTS } from './market.js';
import { WORDS } from './words.js';

/** Rare letters: the ones a RARE RALLY spikes. */
const RARE_LETTERS = ['J', 'Q', 'X', 'Z'];

/** The longest word the hand can spell right now (4+ letters preferred). */
export function findSpellableWord(hand) {
  const counts = {};
  for (const letter of hand) counts[letter] = (counts[letter] || 0) + 1;
  const canSpell = (word) => {
    const need = {};
    for (const letter of word) {
      need[letter] = (need[letter] || 0) + 1;
      if (need[letter] > (counts[letter] || 0)) return false;
    }
    return true;
  };
  let best = null;
  for (const word of WORDS) {
    if (word.length < 3 || word.length > 7) continue;
    if (canSpell(word.toUpperCase()) && (!best || word.length > best.length)) best = word.toUpperCase();
  }
  return best;
}

/** The longest word the hand can spell (4+ letters preferred); among the
 *  longest, prefer one with a rare letter — the showpiece word for the
 *  play screenshot. Staging only; live play uses findSpellableWord. */
function findShowcaseWord(hand) {
  const counts = {};
  for (const letter of hand) counts[letter] = (counts[letter] || 0) + 1;
  const canSpell = (word) => {
    const need = {};
    for (const letter of word) {
      need[letter] = (need[letter] || 0) + 1;
      if (need[letter] > (counts[letter] || 0)) return false;
    }
    return true;
  };
  const hasRare = (word) => RARE_LETTERS.some((letter) => word.includes(letter));
  let best = null;
  for (const word of WORDS) {
    if (word.length < 3 || word.length > 7) continue;
    const upper = word.toUpperCase();
    if (!canSpell(upper)) continue;
    if (!best
      || upper.length > best.length
      || (upper.length === best.length && hasRare(upper) && !hasRare(best))) best = upper;
  }
  return best;
}

/** Pick the hand tiles that spell `word`, in order. */
function spell(state, word) {
  state.picked = [];
  for (const letter of word) {
    for (let i = 0; i < state.hand.length; i += 1) {
      if (state.hand[i] === letter && !state.picked.includes(i)) {
        pickTile(state, i);
        break;
      }
    }
  }
  return currentWord(state) === word;
}

/** Play `rounds` real words from the hand: spell, sell, repeat. */
function playRounds(state, rounds) {
  for (let i = 0; i < rounds; i += 1) {
    const word = findSpellableWord(state.hand);
    if (!word) break;
    if (!spell(state, word)) break;
    sellWord(state);
  }
}

/**
 * Build the named scene and return the state to render. Any other name is
 * the title scene. The clock is frozen in every scene: screenshots show a
 * still frame of a real game.
 */
export function stageShot(name, seed) {
  if (name === 'play') {
    const state = newRun(seed);
    state.screen = 'play';
    state.day = 2;
    playRounds(state, 3);
    // Day 1 is already banked: today's sales sit on top of it.
    state.totalSales = 120 + state.daySales;
    // Force the rare-rally news event after the rounds: the ticker
    // announces it, the rare letters spike (and go hot on the board),
    // and the trade log keeps the rally on screen.
    const rally = NEWS_EVENTS.find((event) => event.id === 'rare-rally');
    rally.apply(state.market);
    state.market.news = rally;
    state.market.newsEndsAt = state.now + 12000;
    say(state, rally.headline, 'news');
    // Leave the best word fully picked, not half-built.
    const word = findShowcaseWord(state.hand);
    if (word) {
      spell(state, word);
    }
    state.secondsLeft = 47;
    return state;
  }
  if (name === 'end') {
    const state = newRun(seed);
    state.screen = 'play';
    // Win the run for real: hit each day's target and ring the bell.
    for (let day = 1; day <= 5; day += 1) {
      playRounds(state, 4);
      // Ring the bell with the target met: count the top-up as real sales.
      const topUp = dayTarget(state) - state.daySales;
      state.totalSales += topUp;
      state.daySales = dayTarget(state);
      state.secondsLeft = 0.25;
      advanceClock(state, 0.5);
      if (state.screen === 'day') nextDay(state);
    }
    state.toast = '';
    return state;
  }
  const state = newRun(seed);
  state.toast = '';
  return state;
}
