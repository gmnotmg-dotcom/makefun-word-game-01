// Drawing only: the world's state and the current screen in, pixels out. The 1280x720 playfield
// is scaled to fit the window and centred, the margin filled with the backdrop colour. Flat
// colours, rounded tiles and canvas text for the HUD, the word tray and the panels.

import { FIELD, FONT, LANES, MIN_WORD, PALETTE, ROUND_SECONDS, TILE } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const HUD = { height: 96, riverTop: 96, riverBottom: 636 };
const TRAY = { top: 636, height: 84 };
/** The on-screen SUBMIT and CLEAR buttons, in field coordinates. */
export const SUBMIT_BUTTON = { x: 1064, y: 648, width: 128, height: 60 };
export const CLEAR_BUTTON = { x: 920, y: 648, width: 128, height: 60 };

/** The panel's width; its height grows with its lines. */
const PANEL = { width: 680, top: 128, line: 32, bottom: 64 };

function formatTime(seconds) {
  const total = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align, weight) {
    const key = `${weight ?? ''}${size}`;
    if (!fonts.has(key)) fonts.set(key, `${weight ?? ''} ${size}px ${FONT}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align;
    context.fillText(value, x, y);
  }

  function roundRectPath(x, y, width, height, radius) {
    context.beginPath();
    context.moveTo(x + radius, y);
    context.arcTo(x + width, y, x + width, y + height, radius);
    context.arcTo(x + width, y + height, x, y + height, radius);
    context.arcTo(x, y + height, x, y, radius);
    context.arcTo(x, y, x + width, y, radius);
    context.closePath();
  }

  /** Window (CSS pixel) coordinates to playfield coordinates. */
  function toField(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (clientX - rect.left) / rect.width * canvas.width / view.scale - view.x / view.scale,
      y: (clientY - rect.top) / rect.height * canvas.height / view.scale - view.y / view.scale,
    };
  }

  function buttonAt(x, y) {
    if (x >= SUBMIT_BUTTON.x && x < SUBMIT_BUTTON.x + SUBMIT_BUTTON.width &&
        y >= SUBMIT_BUTTON.y && y < SUBMIT_BUTTON.y + SUBMIT_BUTTON.height) return 'submit';
    if (x >= CLEAR_BUTTON.x && x < CLEAR_BUTTON.x + CLEAR_BUTTON.width &&
        y >= CLEAR_BUTTON.y && y < CLEAR_BUTTON.y + CLEAR_BUTTON.height) return 'clear';
    return null;
  }

  function drawRiver(state) {
    context.fillStyle = PALETTE.river;
    context.fillRect(0, HUD.riverTop, FIELD.width, HUD.riverBottom - HUD.riverTop);
    context.fillStyle = PALETTE.bank;
    context.fillRect(0, HUD.riverTop, FIELD.width, 6);
    context.fillRect(0, HUD.riverBottom - 6, FIELD.width, 6);
    context.strokeStyle = PALETTE.riverLine;
    context.lineWidth = 2;
    for (const lane of LANES) {
      context.beginPath();
      context.moveTo(0, lane + TILE.size / 2 + 22);
      context.lineTo(FIELD.width, lane + TILE.size / 2 + 22);
      context.stroke();
    }
    // Drifting wave marks, placed from the clock so the river always looks alive.
    context.fillStyle = PALETTE.riverLine;
    for (let index = 0; index < 14; index += 1) {
      const x = ((index * 173 + state.elapsed * 30) % (FIELD.width + 120)) - 60;
      const y = HUD.riverTop + 24 + ((index * 67) % (HUD.riverBottom - HUD.riverTop - 48));
      context.beginPath();
      context.arc(x, y, 3, 0, Math.PI * 2);
      context.fill();
    }
  }

  function drawTile(tile) {
    const lift = tile.selected ? -8 : 0;
    const x = tile.x;
    const y = tile.y + lift;
    context.fillStyle = 'rgba(0,0,0,0.25)';
    roundRectPath(x + 3, y + 5, TILE.size, TILE.size, 10);
    context.fill();
    context.fillStyle = tile.selected ? PALETTE.tileSelected : PALETTE.tile;
    roundRectPath(x, y, TILE.size, TILE.size, 10);
    context.fill();
    context.lineWidth = tile.hot ? 4 : 2;
    context.strokeStyle = tile.selected ? PALETTE.tileSelectedEdge : tile.hot ? PALETTE.tileHot : PALETTE.tileEdge;
    context.stroke();
    text(tile.letter, x + TILE.size / 2, y + 36, 30, PALETTE.letter, 'center', 'bold');
    text(String(tile.points), x + TILE.size - 8, y + TILE.size - 8, 13, PALETTE.points, 'right', 'bold');
    if (tile.hot) text('x2', x + 8, y + 16, 12, PALETTE.tileHot, 'left', 'bold');
  }

  function drawHud(state) {
    context.fillStyle = PALETTE.bank;
    context.fillRect(0, 0, FIELD.width, HUD.height);
    text(`SCORE  ${state.score}`, 24, 40, 30, PALETTE.text, 'left', 'bold');
    text(`CHAIN  x${Math.max(1, state.chain)}`, 300, 40, 26, PALETTE.accent, 'left', 'bold');
    text(`WORDS  ${state.words}`, 500, 40, 26, PALETTE.muted, 'left');
    text(`BEST  ${state.bestWord === '' ? '—' : state.bestWord}`, 700, 40, 26, PALETTE.muted, 'left');
    const timeText = formatTime(state.timeLeft);
    const low = state.timeLeft <= 15;
    text(timeText, FIELD.width - 24, 40, 30, low ? PALETTE.timerLow : PALETTE.timer, 'right', 'bold');
    // The timer bar drains across the top of the river.
    const barWidth = FIELD.width * Math.max(0, state.timeLeft / ROUND_SECONDS);
    context.fillStyle = PALETTE.hudBar;
    context.fillRect(0, HUD.height - 10, FIELD.width, 10);
    context.fillStyle = low ? PALETTE.timerLow : PALETTE.timer;
    context.fillRect(0, HUD.height - 10, barWidth, 10);
  }

  function drawTray(state) {
    context.fillStyle = PALETTE.bank;
    context.fillRect(0, TRAY.top, FIELD.width, TRAY.height);
    // The chain target: the letter the next word must start with.
    const target = state.chainLetter === '' ? 'ANY' : state.chainLetter;
    text('NEXT WORD STARTS WITH', 24, TRAY.top + 30, 16, PALETTE.muted, 'left', 'bold');
    context.fillStyle = PALETTE.panel;
    roundRectPath(24, TRAY.top + 40, 56, 36, 8);
    context.fill();
    context.lineWidth = 2;
    context.strokeStyle = PALETTE.panelEdge;
    context.stroke();
    text(target, 52, TRAY.top + 67, 24, PALETTE.accent, 'center', 'bold');
    // The word being built, as big tiles.
    const word = state.current;
    const tileSize = 44;
    const gap = 6;
    const total = word.length * (tileSize + gap) - gap;
    let x = (FIELD.width - total) / 2 - 60;
    for (let index = 0; index < word.length; index += 1) {
      context.fillStyle = PALETTE.tileSelected;
      roundRectPath(x, TRAY.top + 20, tileSize, tileSize, 8);
      context.fill();
      text(word[index], x + tileSize / 2, TRAY.top + 52, 28, PALETTE.letter, 'center', 'bold');
      x += tileSize + gap;
    }
    if (word.length === 0) text('click letters, or type them', (FIELD.width) / 2 - 60, TRAY.top + 52, 20, PALETTE.muted, 'center');
    // Feedback message above the tray.
    if (state.message !== '' && state.messageAge < 2.5) {
      const alpha = state.messageAge > 1.8 ? Math.max(0, 1 - (state.messageAge - 1.8) / 0.7) : 1;
      context.globalAlpha = alpha;
      text(state.message, FIELD.width / 2 - 60, TRAY.top - 16, 22, state.messageKind === 'good' ? PALETTE.good : PALETTE.bad, 'center', 'bold');
      context.globalAlpha = 1;
    }
    // The last banked word pops up over the tray, then fades.
    if (state.lastBanked !== '' && state.lastBankedAge < 1.6) {
      const alpha = Math.max(0, 1 - state.lastBankedAge / 1.6);
      context.globalAlpha = alpha;
      text(`+${state.lastBankedPoints}  ${state.lastBanked}`, FIELD.width / 2 - 60, TRAY.top - 48, 26, PALETTE.good, 'center', 'bold');
      context.globalAlpha = 1;
    }
    // Buttons.
    context.fillStyle = word.length >= MIN_WORD ? PALETTE.good : PALETTE.panelEdge;
    roundRectPath(SUBMIT_BUTTON.x, SUBMIT_BUTTON.y, SUBMIT_BUTTON.width, SUBMIT_BUTTON.height, 10);
    context.fill();
    text('BANK', SUBMIT_BUTTON.x + SUBMIT_BUTTON.width / 2, SUBMIT_BUTTON.y + 38, 22, '#0d1b2a', 'center', 'bold');
    context.fillStyle = PALETTE.panel;
    roundRectPath(CLEAR_BUTTON.x, CLEAR_BUTTON.y, CLEAR_BUTTON.width, CLEAR_BUTTON.height, 10);
    context.fill();
    context.lineWidth = 2;
    context.strokeStyle = PALETTE.panelEdge;
    context.stroke();
    text('CLEAR', CLEAR_BUTTON.x + CLEAR_BUTTON.width / 2, CLEAR_BUTTON.y + 38, 22, PALETTE.text, 'center', 'bold');
  }

  function drawPanel(title, lines, prompt) {
    const height = PANEL.top + lines.length * PANEL.line + PANEL.bottom;
    const x = (FIELD.width - PANEL.width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = 'rgba(6,12,20,0.55)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    context.fillStyle = PALETTE.panel;
    roundRectPath(x, y, PANEL.width, height, 16);
    context.fill();
    context.lineWidth = 2;
    context.strokeStyle = PALETTE.panelEdge;
    context.stroke();
    context.textBaseline = 'alphabetic';
    text(title, FIELD.width / 2, y + 76, 46, PALETTE.text, 'center', 'bold');
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], FIELD.width / 2, y + PANEL.top + index * PANEL.line, 21, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 36, 23, PALETTE.accent, 'center', 'bold');
  }

  const TITLE_LINES = [
    'Letters drift down the river — catch them to spell words.',
    'Click a letter, or type it. ENTER banks your word.',
    'THE TWIST: every word after the first must start',
    'with the last letter of the word before it.',
    'Chain words to multiply your score. Hot tiles pay double.',
    'One round: 90 seconds. How long can you keep the chain going?',
    '',
  ];
  const PAUSED_LINES = ['The river will wait for you.'];
  const OVER_LINES = ['', '', '', ''];

  /** Paint one frame: the river, then the HUD, the tray, or a panel for the screen. */
  function draw(world, screen, best) {
    const state = world.state;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawRiver(state);
    for (const tile of world.river.tiles) if (tile.active) drawTile(tile);
    if (screen === SCREEN_TITLE) {
      TITLE_LINES[6] = `Best score ${best}`;
      drawPanel('LETTERDRIFT', TITLE_LINES, 'Press Space or click to play');
      return;
    }
    drawHud(state);
    drawTray(state);
    if (screen === SCREEN_PAUSED) drawPanel('Paused', PAUSED_LINES, 'Press P to resume');
    else if (screen === SCREEN_OVER) {
      OVER_LINES[0] = `Score  ${state.score}`;
      OVER_LINES[1] = `Best  ${best}`;
      OVER_LINES[2] = `Words banked  ${state.words}   ·   Chain reached  x${Math.max(1, state.chain)}`;
      OVER_LINES[3] = state.bestWord === '' ? 'No word banked — the river got away.' : `Best word  ${state.bestWord}  (+${state.bestWordPoints})`;
      drawPanel("Time's up!", OVER_LINES, 'Press Space or click to play again');
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, toField, buttonAt };
}
