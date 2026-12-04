// market.js — the letter market itself: every letter has a live price that
// ticks up and down, rare letters cost more, and selling a word floods the
// market so those letters get cheaper. News events shake prices in bursts.
// Pure data + rules: no DOM here.
import { pick } from './random.js';

// Base value of each letter, like Scrabble's sense of rarity: common letters
// are cheap, rare ones are dear. The market opens near these values.
export const BASE_PRICE = {
  A: 4, B: 9, C: 7, D: 6, E: 3, F: 10, G: 7, H: 8, I: 4, J: 22, K: 14, L: 5,
  M: 8, N: 4, O: 4, P: 8, Q: 26, R: 4, S: 4, T: 4, U: 5, V: 13, W: 11, X: 24,
  Y: 9, Z: 28,
};

export const LETTERS = Object.keys(BASE_PRICE);

// How often each letter turns up when tiles are drawn: everyday letters
// far more often than rare ones.
const BAG_WEIGHTS = {
  A: 9, B: 2, C: 2, D: 4, E: 12, F: 2, G: 3, H: 2, I: 9, J: 1, K: 1, L: 4,
  M: 2, N: 6, O: 8, P: 2, Q: 1, R: 6, S: 4, T: 6, U: 4, V: 2, W: 2, X: 1,
  Y: 2, Z: 1,
};

export const PRICE_MIN = 2;
export const PRICE_MAX = 60;

/** A fresh market: every letter priced at its base value, no news. */
export function freshMarket() {
  const prices = {};
  for (const letter of LETTERS) prices[letter] = BASE_PRICE[letter];
  return { prices, trend: {}, news: null, newsEndsAt: 0 };
}

/** One price tick: each letter wanders a little; a few rally, a few slump. */
export function tickMarket(market, rand) {
  for (const letter of LETTERS) {
    const roll = rand();
    let change = 1;
    if (roll < 0.08) change = 1.18; // rally
    else if (roll < 0.16) change = 0.86; // slump
    else change = 1 + (rand() - 0.5) * 0.16; // ordinary wander
    market.prices[letter] = clampPrice(Math.round(market.prices[letter] * change));
    market.trend[letter] = change >= 1 ? 'up' : 'down';
  }
}

export function clampPrice(value) {
  return Math.max(PRICE_MIN, Math.min(PRICE_MAX, value));
}

/**
 * Selling floods the market: every letter in the sold word gets cheaper,
 * because the market just got a pile of them. Returns the letters' prices
 * before the drop, so the payout uses the pre-flood price.
 */
export function floodMarket(market, letters) {
  const before = {};
  for (const letter of letters) {
    before[letter] = market.prices[letter];
    market.prices[letter] = clampPrice(Math.round(market.prices[letter] * 0.85));
    market.trend[letter] = 'down';
  }
  return before;
}

// The news that can hit the market. Each one moves a set of prices at once
// and is announced on the ticker while it lasts.
export const NEWS_EVENTS = [
  {
    id: 'vowel-boom',
    headline: 'VOWEL BOOM — A E I O U prices surge!',
    apply(market) { for (const l of ['A', 'E', 'I', 'O', 'U']) market.prices[l] = clampPrice(Math.round(market.prices[l] * 1.5)); },
  },
  {
    id: 'q-crash',
    headline: 'Q CRASH — Q loses half its value!',
    apply(market) { market.prices.Q = clampPrice(Math.round(market.prices.Q * 0.5)); },
  },
  {
    id: 'rare-rally',
    headline: 'RARE RALLY — J Q X Z prices jump!',
    apply(market) { for (const l of ['J', 'Q', 'X', 'Z']) market.prices[l] = clampPrice(Math.round(market.prices[l] * 1.5)); },
  },
  {
    id: 'double-time',
    headline: 'DOUBLE TIME — all word payouts x2 for 12 seconds!',
    apply() {},
  },
  {
    id: 'common-slump',
    headline: 'COMMON SLUMP — E T A O I N dip. Cheap letters, cheap words.',
    apply(market) { for (const l of ['E', 'T', 'A', 'O', 'I', 'N']) market.prices[l] = clampPrice(Math.round(market.prices[l] * 0.7)); },
  },
];

/** Roll a news event (never the same one twice running). Returns the event. */
export function rollNews(market, rand, now) {
  const choices = NEWS_EVENTS.filter((e) => !market.news || e.id !== market.news.id);
  const event = pick(choices, rand);
  event.apply(market);
  market.news = event;
  market.newsEndsAt = now + 12000;
  return event;
}

/** Draw one random letter from the bag, weighted by everyday frequency. */
export function drawLetter(rand) {
  const bag = [];
  for (const letter of LETTERS) {
    for (let i = 0; i < BAG_WEIGHTS[letter]; i += 1) bag.push(letter);
  }
  return pick(bag, rand);
}

/** The payout multiplier for a word of `length` letters. Longer is richer. */
export function lengthBonus(length) {
  if (length <= 3) return 1;
  if (length === 4) return 1.2;
  if (length === 5) return 1.5;
  if (length === 6) return 1.8;
  return 2.2;
}

/** The streak multiplier: sell words back to back and the market pays more. */
export function streakBonus(streak) {
  if (streak >= 6) return 2;
  if (streak >= 4) return 1.5;
  if (streak >= 2) return 1.25;
  return 1;
}
