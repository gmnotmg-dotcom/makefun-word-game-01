// The screenshot scenes behind ?shot=start|play|end. Each one plays the real rules forward from
// a fresh world for a fixed number of steps, steered by a simple autopilot: it looks for the
// longest word in the list whose letters are all on the river (and, once a chain is going, that
// starts with the chain letter), picks its letters one step at a time, then banks it. So the
// frame is what a short game really looks like, and the same seed always gives the same frame.

import { STEP } from './config.js';
import { WORD_LIST } from './words.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 6;
const PLAY_SECONDS = 25;
const END_LIMIT_SECONDS = 600;
const SAMPLE = STEP;

/** The word list, longest first, so the autopilot prefers the most interesting word it can make. */
const BY_LENGTH = [...WORD_LIST].sort((a, b) => b.length - a.length);

/** How many of each letter are on the river right now, unselected. */
function availableLetters(world) {
  const counts = new Map();
  for (const tile of world.river.tiles) {
    if (!tile.active || tile.selected) continue;
    counts.set(tile.letter, (counts.get(tile.letter) ?? 0) + 1);
  }
  return counts;
}

/** The longest word the river can spell right now (obeying the chain letter), or null. */
function findWord(world) {
  const chainLetter = world.state.chainLetter;
  const counts = availableLetters(world);
  for (const word of BY_LENGTH) {
    const upper = word.toUpperCase();
    if (chainLetter !== '' && upper[0] !== chainLetter) continue;
    const need = new Map();
    let ok = true;
    for (const letter of upper) {
      need.set(letter, (need.get(letter) ?? 0) + 1);
      if ((counts.get(letter) ?? 0) < need.get(letter)) {
        ok = false;
        break;
      }
    }
    if (ok) return upper;
  }
  return null;
}

/**
 * One autopilot beat: start a new word when the river offers one. Picking the word's letters
 * and banking it happen in autopilotStep, one letter a step.
 */
function autopilotBeat(world) {
  const word = findWord(world);
  if (word === null) return;
  world._shotWord = word;
  world._shotIndex = 0;
}

/** Advance the world one step, with the autopilot steering between steps. */
function autopilotStep(world) {
  if (world._shotWord !== undefined && world._shotIndex < world._shotWord.length) {
    const letter = world._shotWord[world._shotIndex];
    const tile = world.river.findLetter(letter);
    if (tile === null) {
      // The letter drifted off the river mid-word: drop the word and start over.
      world._shotWord = undefined;
      world.clearPicked();
      return;
    }
    world.pickTile(tile);
    world._shotIndex += 1;
    if (world._shotIndex >= world._shotWord.length) {
      world.submit();
      world._shotWord = undefined;
    }
    return;
  }
  autopilotBeat(world);
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start) and return the
 * screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end') {
    for (let index = 0; index < START_SECONDS / SAMPLE; index += 1) world.step(SAMPLE, true);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  for (let index = 0; index < limit / SAMPLE; index += 1) {
    autopilotStep(world);
    if (world.step(SAMPLE, false) & EVENT_OVER) break;
    if (world.state.over) break;
  }
  if (name === 'play' && world.state.current === '') {
    // Keep playing a little longer until a word is half-built, so the play frame shows the
    // word tray mid-spell (a letter or two already caught, the rest still on the river).
    for (let index = 0; index < 600 && world.state.current.length < 2; index += 1) {
      autopilotStep(world);
      if (world.step(SAMPLE, false) & EVENT_OVER) break;
      if (world.state.over) break;
    }
  }
  const over = world.state.over;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}
