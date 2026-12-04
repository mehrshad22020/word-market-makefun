// render.js — everything the player sees. It rebuilds the page from the
// state after every move and every tick, so what is on screen is always
// what the rules just did. No rules live here: game.js decides, this draws.
import { BASE_PRICE, LETTERS } from './market.js';
import { WORDS } from './words.js';
import { DAY_BONUS, DAY_TARGETS, SCREEN_DAY, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, currentValue, currentWord, dayTarget, isDoubleTime } from './game.js';

const $ = (id) => document.getElementById(id);

function coin(n) {
  return `¢${n.toLocaleString('en-US')}`;
}

function clock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function marketTile(state, letter) {
  const price = state.market.prices[letter];
  const base = BASE_PRICE[letter];
  const trend = state.market.trend[letter];
  const arrow = trend === 'up' ? '▲' : trend === 'down' ? '▼' : '·';
  const hot = price >= base * 1.4 ? ' hot' : price <= base * 0.7 ? ' cold' : '';
  const afford = state.coins >= price ? '' : ' poor';
  return `<button class="mkt${hot}${afford}" data-action="buy" data-letter="${letter}" title="Buy ${letter} for ${coin(price)}">
    <span class="mkt-letter">${letter}</span>
    <span class="mkt-price">${coin(price)}</span>
    <span class="mkt-arrow ${trend || ''}">${arrow}</span>
  </button>`;
}

function handTile(state, letter, index) {
  const picked = state.picked.includes(index);
  const price = state.market.prices[letter];
  return `<button class="tile${picked ? ' picked' : ''}" data-action="pick" data-index="${index}" title="${letter} — worth ${coin(price)} right now">
    <span class="tile-letter">${letter}</span>
    <span class="tile-price">${coin(price)}</span>
  </button>`;
}

function playBoard(state) {
  const word = currentWord(state);
  const value = currentValue(state);
  const target = dayTarget(state);
  const progress = Math.min(100, Math.round((state.daySales / target) * 100));
  const timeLeft = Math.max(0, state.secondsLeft);
  const timeClass = timeLeft <= 15 ? ' danger' : timeLeft <= 30 ? ' warn' : '';
  const slots = [];
  for (let i = 0; i < 7; i += 1) {
    slots.push(`<span class="slot${word[i] ? ' filled' : ''}">${word[i] || ''}</span>`);
  }
  const log = state.log.map((entry) => `<li class="${entry.kind}">${entry.text}</li>`).join('');
  return `
  <section class="board">
    <div class="ticker${state.market.news ? ' live' : ''}">${state.market.news ? state.market.news.headline : 'MARKET OPEN — prices move every few seconds. Rare letters pay best.'}</div>
    <div class="meters">
      <div class="meter">
        <div class="meter-label"><span>DAY ${state.day} TARGET</span><span>${coin(state.daySales)} / ${coin(target)}</span></div>
        <div class="meter-track"><div class="meter-fill target" style="width:${progress}%"></div></div>
      </div>
      <div class="meter">
        <div class="meter-label"><span>TIME LEFT</span><span class="${timeClass}">${clock(timeLeft)}</span></div>
        <div class="meter-track"><div class="meter-fill time${timeClass}" style="width:${Math.round((timeLeft / 90) * 100)}%"></div></div>
      </div>
    </div>
    <h2>THE MARKET — click a letter to buy it</h2>
    <div class="market">${LETTERS.map((l) => marketTile(state, l)).join('')}</div>
    <div class="wordrow">
      <div class="slots" aria-label="Word being built">${slots.join('')}</div>
      <div class="wordvalue">${word.length >= 3 ? `worth <b>${coin(value)}</b>${isDoubleTime(state) ? ' <span class="dbl">DOUBLE TIME x2</span>' : ''}` : word.length > 0 ? 'keep going — 3 letters at least' : 'spell a word from your hand'}</div>
    </div>
    <div class="hand">${state.hand.map((l, i) => handTile(state, l, i)).join('')}</div>
    <div class="actions">
      <button class="btn sell" data-action="sell" ${word.length < 3 ? 'disabled' : ''}>SELL WORD ${word.length >= 3 ? coin(value) : ''}</button>
      <button class="btn" data-action="redraw" title="Throw away unpicked tiles and draw fresh ones">REDRAW ¢10</button>
      <button class="btn" data-action="shuffle" title="Shuffle the hand">SHUFFLE</button>
      <button class="btn" data-action="clear" title="Take all letters back out of the word">CLEAR</button>
    </div>
    <p class="toast ${state.toastKind}">${state.toast || 'Buy low, spell high.'}</p>
    <ul class="log">${log}</ul>
  </section>`;
}

function titleScreen(state) {
  return `
  <section class="overlay">
    <div class="panel">
      <p class="kicker">A WORD GAME ABOUT MONEY</p>
      <h1>WORD<br>MARKET</h1>
      <p class="tagline">Buy low. Spell high.</p>
      <div class="howto">
        <h2>THE TWIST</h2>
        <p>Every letter is a stock. Prices tick up and down all day — rare letters
        like <b>Q</b> and <b>Z</b> cost a fortune, plain <b>E</b>s are cheap. Spell a
        word from your hand and sell it for the <b>live price of its letters</b>.
        Sell too much of one letter and you flood the market: its price crashes.
        Buy the letters you need before they spike. Hit the day's sales target
        before the bell — five days, and the targets keep climbing.</p>
        <h2>HOW TO PLAY</h2>
        <ol>
          <li><b>Buy</b> letters off the market board, or take the free tiles in your hand.</li>
          <li><b>Spell</b> a real word (3–7 letters) by clicking tiles or typing.</li>
          <li><b>Sell</b> it — longer words and hot streaks pay multipliers.</li>
          <li><b>Beat the target</b> before the 90-second bell, five days running.</li>
        </ol>
        <h2>CONTROLS</h2>
        <p class="controls">Click tiles or type letters to spell &nbsp;·&nbsp; <b>Enter</b> sell &nbsp;·&nbsp;
        <b>Backspace</b> undo a letter &nbsp;·&nbsp; <b>Space</b> shuffle &nbsp;·&nbsp; <b>R</b> redraw ¢10</p>
      </div>
      <button class="btn big" data-action="start">OPEN THE MARKET ▶</button>
      <p class="best">${state.best > 0 ? `Best run so far: ${coin(state.best)} in total sales` : 'No run yet — the market is waiting.'}</p>
      <p class="fine">${WORDS.length.toLocaleString('en-US')} words in the book · plays offline · nothing to install</p>
    </div>
  </section>`;
}

function dayScreen(state) {
  return `
  <section class="overlay">
    <div class="panel">
      <p class="kicker">DAY ${state.day} COMPLETE</p>
      <h1>TARGET<br>SMASHED</h1>
      <p class="tagline">You sold ${coin(state.daySales)} against a ${coin(dayTarget(state))} target.</p>
      <div class="stats">
        <div><span>COINS</span><b>${coin(state.coins)}</b></div>
        <div><span>TOTAL SALES</span><b>${coin(state.totalSales)}</b></div>
        <div><span>WORDS SOLD</span><b>${state.wordsSold}</b></div>
        <div><span>BEST STREAK</span><b>x${state.bestStreak}</b></div>
      </div>
      <p class="howto">Day ${state.day + 1} opens with a fresh market and a ${coin(DAY_BONUS)} bonus. The target climbs to ${coin(DAY_TARGETS[state.day])}.</p>
      <button class="btn big" data-action="next-day">START DAY ${state.day + 1} ▶</button>
    </div>
  </section>`;
}

function overScreen(state) {
  const won = state.dayResult === 'won';
  return `
  <section class="overlay">
    <div class="panel">
      <p class="kicker">${won ? 'FIVE DAYS · MARKET MASTER' : `THE BELL RANG ON DAY ${state.day}`}</p>
      <h1>${won ? 'YOU OWN<br>THE MARKET' : 'MARKET<br>CLOSED'}</h1>
      <p class="tagline">${won
        ? `Five targets, five bells, ${coin(state.totalSales)} in total sales. The floor is yours.`
        : `You needed ${coin(dayTarget(state))} in sales and made ${coin(state.daySales)}. The market waits for no one.`}</p>
      <div class="stats">
        <div><span>TOTAL SALES</span><b>${coin(state.totalSales)}</b></div>
        <div><span>WORDS SOLD</span><b>${state.wordsSold}</b></div>
        <div><span>BEST WORD</span><b>${state.bestWord || '—'}${state.bestWord ? ` (+${coin(state.bestPayout)})` : ''}</b></div>
        <div><span>BEST STREAK</span><b>x${state.bestStreak}</b></div>
      </div>
      <p class="best">Best run ever: ${coin(state.best)}</p>
      <button class="btn big" data-action="start">PLAY AGAIN ▶</button>
      <p class="fine">Tip from the floor: sell rare letters before the flood crashes them, and buy vowels when they slump.</p>
    </div>
  </section>`;
}

/** Draw the whole page from `state`. Called after every move and every tick. */
export function render(state) {
  const app = $('app');
  const streak = state.streak > 1
    ? `<span class="streak">STREAK x${state.streak} · pays x${state.streak >= 6 ? '2' : state.streak >= 4 ? '1.5' : '1.25'}</span>` : '';
  app.innerHTML = `
  <header>
    <div class="brand"><span class="logo">WORD MARKET</span><span class="motto">buy low · spell high</span></div>
    <div class="hud">
      <span class="pill">DAY ${state.day}/5</span>
      <span class="pill coins">COINS ${coin(state.coins)}</span>
      ${streak}
      <span class="pill dim">BEST ${coin(state.best)}</span>
      <button class="pill btn-quiet" data-action="mute" title="Sound on/off">${state.muted ? 'SOUND OFF' : 'SOUND ON'}</button>
    </div>
  </header>
  ${state.screen === SCREEN_TITLE ? titleScreen(state) : ''}
  ${state.screen === SCREEN_PLAY ? playBoard(state) : ''}
  ${state.screen === SCREEN_DAY ? playBoard(state) + dayScreen(state) : ''}
  ${state.screen === SCREEN_OVER ? playBoard(state) + overScreen(state) : ''}
  <footer>WORD MARKET — a word game where letters are stocks · ${WORDS.length.toLocaleString('en-US')} words · no network, no install</footer>`;
}
