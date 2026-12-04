// The game's rules and state, with no drawing and no browser in it: the river, the word the
// player is building, the chain rule, the score and the clock. step() advances one fixed step
// and returns what happened as bit flags, so the caller can react without the world knowing
// about screens. Nothing here allocates after createWorld returns.

import { CHAIN_STEP, LENGTH_BONUS, MIN_WORD, ROUND_SECONDS, STEP } from './config.js';
import { createRiver } from './letters.js';
import { WORD_SET } from './words.js';

export const EVENT_BANKED = 1;
export const EVENT_INVALID = 2;
export const EVENT_OVER = 4;

export const INVALID_TOO_SHORT = 'too-short';
export const INVALID_NOT_A_WORD = 'not-a-word';
export const INVALID_CHAIN = 'chain';

/** Points for a word: letter points (hot tiles double) plus a length bonus. */
export function wordPoints(picked) {
  let sum = 0;
  for (const tile of picked) sum += tile.points * (tile.hot ? 2 : 1);
  sum += LENGTH_BONUS * Math.max(0, picked.length - MIN_WORD);
  return sum;
}

export function createWorld(random) {
  const river = createRiver(random);
  const picked = [];
  const state = {
    score: 0,
    chain: 0,
    words: 0,
    bestWord: '',
    bestWordPoints: 0,
    timeLeft: ROUND_SECONDS,
    elapsed: 0,
    over: false,
    /** The letter the next word must start with ('' while the first word is free). */
    chainLetter: '',
    /** The word being built, as letters, for the HUD. */
    current: '',
    /** The last feedback message and how long it has been shown. */
    message: '',
    messageKind: '',
    messageAge: 0,
    /** The last banked word and its points, for the pop-up. */
    lastBanked: '',
    lastBankedPoints: 0,
    lastBankedAge: 99,
  };

  function reset() {
    river.reset();
    picked.length = 0;
    state.score = 0;
    state.chain = 0;
    state.words = 0;
    state.bestWord = '';
    state.bestWordPoints = 0;
    state.timeLeft = ROUND_SECONDS;
    state.elapsed = 0;
    state.over = false;
    state.chainLetter = '';
    state.current = '';
    state.message = '';
    state.messageKind = '';
    state.messageAge = 0;
    state.lastBanked = '';
    state.lastBankedPoints = 0;
    state.lastBankedAge = 99;
  }

  function say(message, kind) {
    state.message = message;
    state.messageKind = kind;
    state.messageAge = 0;
  }

  function currentWord() {
    let word = '';
    for (const tile of picked) word += tile.letter;
    return word;
  }

  /** Toggle a tile into or out of the word being built. Only the last picked tile can leave. */
  function pickTile(tile) {
    if (state.over) return;
    if (tile.selected) {
      if (picked[picked.length - 1] === tile) {
        picked.pop();
        tile.selected = false;
        state.current = currentWord();
      }
      return;
    }
    tile.selected = true;
    picked.push(tile);
    state.current = currentWord();
  }

  /** Pick the leftmost matching tile for a typed letter, or null when none is on the river. */
  function pickLetter(letter) {
    if (state.over) return null;
    const tile = river.findLetter(letter);
    if (tile === null) return null;
    pickTile(tile);
    return tile;
  }

  function clearPicked() {
    for (const tile of picked) tile.selected = false;
    picked.length = 0;
    state.current = '';
  }

  function unpickLast() {
    const tile = picked.pop();
    if (tile) tile.selected = false;
    state.current = currentWord();
  }

  /**
   * Bank the word being built. A word counts when it is long enough, in the word list, and
   * starts with the chain letter (the first word of a round is free). Banking frees its tiles,
   * scores with the chain multiplier, and sets the next chain letter to its last letter.
   */
  function submit() {
    if (state.over) return { ok: false, reason: null };
    const word = currentWord();
    if (word.length < MIN_WORD) {
      say(`Too short — ${MIN_WORD} letters or more`, 'bad');
      return { ok: false, reason: INVALID_TOO_SHORT };
    }
    if (state.chainLetter !== '' && word[0] !== state.chainLetter) {
      say(`Chain broken — this word must start with ${state.chainLetter}`, 'bad');
      return { ok: false, reason: INVALID_CHAIN };
    }
    if (!WORD_SET.has(word.toLowerCase())) {
      say(`"${word}" is not in the word list`, 'bad');
      return { ok: false, reason: INVALID_NOT_A_WORD };
    }
    const base = wordPoints(picked);
    state.chain += 1;
    const points = Math.round(base * (1 + CHAIN_STEP * (state.chain - 1)));
    state.score += points;
    state.words += 1;
    if (points > state.bestWordPoints) {
      state.bestWord = word;
      state.bestWordPoints = points;
    }
    state.lastBanked = word;
    state.lastBankedPoints = points;
    state.lastBankedAge = 0;
    state.chainLetter = word[word.length - 1];
    for (const tile of picked) {
      tile.active = false;
      tile.selected = false;
    }
    picked.length = 0;
    state.current = '';
    say(
      state.chain > 1 ? `${word} banked — chain x${state.chain}!` : `${word} banked!`,
      'good',
    );
    return { ok: true, reason: null, word, points };
  }

  /**
   * One fixed step. With `harmless` set (the title screen's backdrop) the river drifts but the
   * clock never runs and nothing can be banked.
   */
  function step(dt, harmless) {
    state.elapsed += dt;
    if (state.messageAge < 99) state.messageAge += dt;
    if (state.lastBankedAge < 99) state.lastBankedAge += dt;
    river.step(dt, state.elapsed);
    if (harmless || state.over) return 0;
    state.timeLeft -= dt;
    if (state.timeLeft <= 0) {
      state.timeLeft = 0;
      state.over = true;
      clearPicked();
      return EVENT_OVER;
    }
    return 0;
  }

  reset();
  return {
    state, river, picked, reset, step, pickTile, pickLetter, clearPicked, unpickLast, submit,
  };
}
