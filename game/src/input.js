// Keyboard and pointer input. One-shot presses (start, bank, pause) are queued as bit flags
// and taken once by the loop, so a press between two frames is never lost and never counted
// twice; typed letters and pointer taps are queued in order for the loop to take.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_SUBMIT = 4;
export const ACTION_CLEAR = 8;
export const ACTION_BACKSPACE = 16;

const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);

/**
 * `handlers` is { onPointer(fieldX, fieldY) }: the loop decides what a tap means (a tile, a
 * button, or the panel). Letters are typed straight into the word.
 */
export function createInput(canvas, toField, handlers) {
  let actions = 0;
  const letters = [];
  const pointers = [];

  window.addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
      event.preventDefault();
      return;
    }
    if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
      event.preventDefault();
      return;
    }
    if (event.code === 'Backspace') {
      if (!event.repeat) actions |= ACTION_BACKSPACE;
      event.preventDefault();
      return;
    }
    if (event.code.startsWith('Key') && event.code.length === 4) {
      if (!event.repeat) letters.push(event.code.slice(3));
      event.preventDefault();
    }
  });
  // A key released while the tab is hidden never sends keyup: nothing here is held, so there
  // is nothing to let go of.
  canvas.addEventListener('pointerdown', (event) => {
    const field = toField(event.clientX, event.clientY);
    pointers.push(field);
    event.preventDefault();
  });

  return {
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** Typed letters since the last call, in order. */
    takeLetters() {
      return letters.splice(0, letters.length);
    },
    /** Pointer taps since the last call, in field coordinates, in order. */
    takePointers() {
      return pointers.splice(0, pointers.length);
    },
  };
}
