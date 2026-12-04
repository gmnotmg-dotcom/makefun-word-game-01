// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical area;
// the renderer scales it to the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Seconds in one round; the timer only runs while the player is playing. */
export const ROUND_SECONDS = 90;

/** A word must be at least this many letters to bank. */
export const MIN_WORD = 3;

/** Five lanes down which letter tiles drift, left to right, like a river. */
export const LANES = [150, 250, 350, 450, 550];

export const TILE = { size: 56, gap: 0 };

export const LETTER = {
  /** Seconds between spawns at the start of a round; shrinks as the round goes on. */
  spawnInterval: 0.55,
  spawnIntervalLate: 0.34,
  /** Drift speed in pixels per second, slow lane to fast lane. */
  speedMin: 42,
  speedMax: 96,
  /** The river speeds up a little as the clock runs down. */
  speedPerSecond: 0.25,
  /** How many tiles can be on the river at once. */
  maxTiles: 34,
};

/** Scrabble-style point values, shown on every tile. */
export const LETTER_POINTS = {
  A: 1, B: 3, C: 3, D: 2, E: 1, F: 4, G: 2, H: 4, I: 1, J: 8, K: 5, L: 1, M: 3,
  N: 1, O: 1, P: 3, Q: 10, R: 1, S: 1, T: 1, U: 1, V: 4, W: 4, X: 8, Y: 4, Z: 10,
};

/** The spawn bag: a letter's share of the bag is its share of the river. */
export const SPAWN_BAG =
  'EEEEEEEEEEEE' + 'AAAAAAAAA' + 'IIIIIIIII' + 'OOOOOOOO' + 'NNNNNN' + 'RRRRRR' +
  'TTTTTT' + 'LLLL' + 'SSSS' + 'UUUU' + 'DDDD' + 'GGGG' + 'BB' + 'CC' + 'MM' + 'PP' +
  'FF' + 'HH' + 'VV' + 'WW' + 'YY' + 'K' + 'J' + 'X' + 'Q' + 'Z';

/** Chain multiplier: the nth word in a row scores x(1 + 0.25 * (n - 1)). */
export const CHAIN_STEP = 0.25;
/** Bonus points per letter beyond the third. */
export const LENGTH_BONUS = 5;

export const PALETTE = {
  backdrop: '#0d1b2a',
  river: '#12283d',
  riverLine: '#1d3a54',
  bank: '#0a1420',
  tile: '#f4ead5',
  tileEdge: '#c9b48a',
  tileSelected: '#ffd166',
  tileSelectedEdge: '#e0a800',
  tileHot: '#ef8354',
  letter: '#1b2a3a',
  points: '#7a6a4f',
  text: '#f4ead5',
  muted: '#9db4c6',
  accent: '#ffd166',
  good: '#7bd88a',
  bad: '#ef6f6c',
  panel: '#16283c',
  panelEdge: '#2c4a68',
  hudBar: '#2c4a68',
  timer: '#ffd166',
  timerLow: '#ef6f6c',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'letterdrift.best';
