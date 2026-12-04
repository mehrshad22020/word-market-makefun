// game.js — the rules and the run: days, coins, the hand, the word being
// built, streaks, targets and the clock. It knows nothing about the DOM;
// render.js draws whatever this holds, input.js calls these actions.
import { drawLetter, floodMarket, freshMarket, lengthBonus, rollNews, streakBonus, tickMarket } from './market.js';
import { mulberry32, shuffle } from './random.js';
import { isWord } from './words.js';

export const DAY_SECONDS = 90;
export const HAND_SIZE = 7;
export const HAND_MAX = 10;
export const REDRAW_COST = 10;
export const DAY_BONUS = 50;
// Sales a trader must make each day before the bell, day 1 to day 5.
export const DAY_TARGETS = [120, 220, 340, 480, 650];
export const TOTAL_DAYS = 5;

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_DAY = 'day';
export const SCREEN_OVER = 'over';

/** A fresh run: day 1, 100 coins, a full hand, the market just opened. */
export function newRun(seed) {
  const rand = mulberry32(seed ?? (Date.now() % 2147483647));
  const state = {
    screen: SCREEN_TITLE,
    rand,
    market: freshMarket(),
    day: 1,
    coins: 100,
    daySales: 0,
    totalSales: 0,
    hand: [],
    picked: [],
    streak: 0,
    bestStreak: 0,
    wordsSold: 0,
    bestWord: null,
    bestPayout: 0,
    log: [],
    toast: '',
    toastKind: '',
    secondsLeft: DAY_SECONDS,
    dayResult: null,
    best: loadBest(),
    muted: false,
    lastTickAt: 0,
    nextNewsIn: 18,
    doubleUntil: 0,
    now: 0,
  };
  refillHand(state);
  return state;
}

/** The best total sales ever, kept in the browser between runs. */
export function loadBest() {
  try {
    return Number(localStorage.getItem('wordmarket.best') || 0);
  } catch {
    return 0;
  }
}

export function saveBest(value) {
  try {
    localStorage.setItem('wordmarket.best', String(value));
  } catch {
    // Private mode or no storage: the run still counts, it just is not kept.
  }
}

/** Draw free tiles until the hand holds HAND_SIZE again. */
export function refillHand(state) {
  while (state.hand.length < HAND_SIZE) state.hand.push(drawLetter(state.rand));
}

/** The sales target for the current day. */
export function dayTarget(state) {
  return DAY_TARGETS[state.day - 1];
}

/** Is the payout doubled right now (a DOUBLE TIME news event)? */
export function isDoubleTime(state) {
  return state.now < state.doubleUntil;
}

/** The word the player has built from the hand so far. */
export function currentWord(state) {
  return state.picked.map((index) => state.hand[index]).join('');
}

/** The live value of the word being built, at today's prices. */
export function currentValue(state) {
  const word = currentWord(state);
  if (word.length < 3) return 0;
  let sum = 0;
  for (const letter of word) sum += state.market.prices[letter];
  let payout = Math.round(sum * lengthBonus(word.length) * streakBonus(state.streak + 1));
  if (isDoubleTime(state)) payout *= 2;
  return payout;
}

/** Pick a hand tile into the word (or unpick it if it is already in). */
export function pickTile(state, handIndex) {
  if (state.screen !== SCREEN_PLAY) return;
  const at = state.picked.indexOf(handIndex);
  if (at >= 0) state.picked.splice(at, 1);
  else if (state.picked.length < 7) state.picked.push(handIndex);
}

/** Type a letter: pick the first matching hand tile not already picked. */
export function typeLetter(state, letter) {
  if (state.screen !== SCREEN_PLAY) return;
  for (let i = 0; i < state.hand.length; i += 1) {
    if (state.hand[i] === letter && !state.picked.includes(i)) {
      state.picked.push(i);
      return;
    }
  }
}

/** Drop the last letter of the word being built. */
export function backspace(state) {
  state.picked.pop();
}

/** Shuffle the hand (the picked letters stay picked). */
export function shuffleHand(state) {
  const pickedLetters = state.picked.map((i) => state.hand[i]);
  const rest = state.hand.filter((_, i) => !state.picked.includes(i));
  shuffle(rest, state.rand);
  state.hand = [...pickedLetters, ...rest];
  state.picked = pickedLetters.map((_, i) => i);
}

/** Buy a letter off the market board into the hand. */
export function buyLetter(state, letter) {
  if (state.screen !== SCREEN_PLAY) return 'Hold on — start a day first.';
  if (state.hand.length >= HAND_MAX) return 'Your hand is full (10 tiles). Sell a word first.';
  const price = state.market.prices[letter];
  if (state.coins < price) return `Not enough coins — ${letter} costs ¢${price}.`;
  state.coins -= price;
  state.hand.push(letter);
  say(state, `Bought ${letter} for ¢${price}`, 'good');
  return null;
}

/** Pay to throw away every unpicked tile and draw fresh ones. */
export function redrawHand(state) {
  if (state.screen !== SCREEN_PLAY) return 'Hold on — start a day first.';
  if (state.coins < REDRAW_COST) return `Redraw costs ¢${REDRAW_COST}.`;
  state.coins -= REDRAW_COST;
  const kept = state.picked.map((i) => state.hand[i]);
  state.hand = kept;
  refillHand(state);
  say(state, `Redrew the hand for ¢${REDRAW_COST}`, 'good');
  return null;
}

/**
 * Sell the word being built. A real word, spelled from the hand, pays the
 * sum of its letters' prices times the length and streak bonuses — then
 * those letters flood the market and get cheaper, and the hand refills free.
 */
export function sellWord(state) {
  if (state.screen !== SCREEN_PLAY) return 'not-playing';
  const word = currentWord(state);
  if (word.length < 3) {
    say(state, 'Words need at least 3 letters.', 'bad');
    return 'too-short';
  }
  if (!isWord(word.toLowerCase())) {
    state.streak = 0;
    say(state, `"${word}" is not in the book — streak lost.`, 'bad');
    state.picked = [];
    return 'not-a-word';
  }
  const letters = state.picked.map((i) => state.hand[i]);
  const before = floodMarket(state.market, letters);
  let sum = 0;
  for (const letter of letters) sum += before[letter];
  let payout = Math.round(sum * lengthBonus(word.length) * streakBonus(state.streak + 1));
  if (isDoubleTime(state)) payout *= 2;
  state.coins += payout;
  state.daySales += payout;
  state.totalSales += payout;
  state.wordsSold += 1;
  state.streak += 1;
  state.bestStreak = Math.max(state.bestStreak, state.streak);
  if (payout > state.bestPayout) {
    state.bestPayout = payout;
    state.bestWord = word;
  }
  // The sold tiles leave; fresh ones arrive free.
  state.hand = state.hand.filter((_, i) => !state.picked.includes(i));
  state.picked = [];
  refillHand(state);
  say(state, `SOLD ${word} +¢${payout}${state.streak > 1 ? ` — streak x${state.streak}!` : ''}`, 'good');
  return 'sold';
}

/** Start day 1 (or restart the whole run from the title screen). */
export function startRun(state) {
  const fresh = newRun((Date.now() % 2147483647) + state.day);
  fresh.screen = SCREEN_PLAY;
  fresh.best = state.best;
  return fresh;
}

/** Begin the next day after hitting the target: bonus coins, fresh clock. */
export function nextDay(state) {
  state.day += 1;
  state.daySales = 0;
  state.coins += DAY_BONUS;
  state.secondsLeft = DAY_SECONDS;
  state.picked = [];
  state.nextNewsIn = 18;
  state.market = freshMarket();
  refillHand(state);
  state.screen = SCREEN_PLAY;
  say(state, `Day ${state.day} — target ¢${dayTarget(state)}. Bonus +¢${DAY_BONUS}.`, 'good');
}

/** End the run: record the best total, decide win or bust. */
export function endRun(state, won) {
  state.dayResult = won ? 'won' : 'bust';
  state.screen = SCREEN_OVER;
  if (state.totalSales > state.best) {
    state.best = state.totalSales;
    saveBest(state.best);
  }
}

/** One clock step (called about 4 times a second): prices tick, news rolls. */
export function advanceClock(state, seconds) {
  if (state.screen !== SCREEN_PLAY) return;
  state.now += seconds * 1000;
  state.secondsLeft -= seconds;
  state.nextNewsIn -= seconds;
  if (state.nextNewsIn <= 0) {
    const event = rollNews(state.market, state.rand, state.now);
    if (event.id === 'double-time') state.doubleUntil = state.now + 12000;
    say(state, event.headline, 'news');
    state.nextNewsIn = 18 + Math.floor(state.rand() * 9);
  }
  if (state.market.news && state.now > state.market.newsEndsAt) state.market.news = null;
  if (state.secondsLeft <= 0) {
    state.secondsLeft = 0;
    if (state.daySales >= dayTarget(state)) {
      if (state.day === TOTAL_DAYS) endRun(state, true);
      else {
        state.screen = SCREEN_DAY;
        state.dayResult = 'passed';
      }
    } else {
      endRun(state, false);
    }
  }
}

/** The market ticks on its own beat, a little slower than the clock. */
export function advanceMarket(state) {
  if (state.screen !== SCREEN_PLAY) return;
  tickMarket(state.market, state.rand);
}

/** A short note in the trade log (newest first, kept to 6). */
export function say(state, text, kind) {
  state.log.unshift({ text, kind: kind || '' });
  if (state.log.length > 6) state.log.length = 6;
  state.toast = text;
  state.toastKind = kind || '';
}
