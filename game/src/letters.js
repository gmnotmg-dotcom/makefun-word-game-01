// The river of letter tiles: a fixed pool, spawned on the left in random lanes, drifting right
// until they leave the field. Nothing here knows about screens or drawing.

import { FIELD, LANES, LETTER, LETTER_POINTS, SPAWN_BAG, TILE } from './config.js';

/** Pick one letter from the weighted spawn bag. */
function drawLetter(random) {
  return SPAWN_BAG[Math.floor(random() * SPAWN_BAG.length)];
}

/** Create the tile pool: every tile is one object, reused for the whole round. */
export function createRiver(random) {
  const tiles = [];
  for (let index = 0; index < LETTER.maxTiles; index += 1) {
    tiles.push({ active: false, letter: 'E', points: 1, x: 0, y: 0, speed: 0, selected: false, hot: false });
  }
  let spawnTimer = 0.4;

  function reset() {
    for (const tile of tiles) {
      tile.active = false;
      tile.selected = false;
    }
    spawnTimer = 0.4;
  }

  function freeTile() {
    for (let index = 0; index < tiles.length; index += 1) {
      if (!tiles[index].active) return tiles[index];
    }
    return null;
  }

  function activeCount() {
    let count = 0;
    for (const tile of tiles) if (tile.active) count += 1;
    return count;
  }

  function spawn(elapsed) {
    const tile = freeTile();
    if (tile === null) return;
    const letter = drawLetter(random);
    tile.active = true;
    tile.selected = false;
    tile.letter = letter;
    tile.points = LETTER_POINTS[letter];
    tile.x = -TILE.size - random() * 80;
    // Pick a lane with room at the spawn point, so fresh tiles do not pile onto each other.
    let lane = LANES[Math.floor(random() * LANES.length)];
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const candidate = LANES[Math.floor(random() * LANES.length)];
      let crowded = false;
      for (const other of tiles) {
        if (other.active && other.y === candidate - TILE.size / 2 && other.x < tile.x + 90) {
          crowded = true;
          break;
        }
      }
      if (!crowded) {
        lane = candidate;
        break;
      }
    }
    tile.y = lane - TILE.size / 2;
    tile.speed = LETTER.speedMin + random() * (LETTER.speedMax - LETTER.speedMin) + elapsed * LETTER.speedPerSecond;
    // A tile is "hot" (double points) while it is fresh on the river: catching it fast pays.
    tile.hot = random() < 0.18;
  }

  /** Advance the river one step; tiles that drift off the right edge are freed. */
  function step(dt, elapsed) {
    spawnTimer -= dt;
    const interval = elapsed > 45 ? LETTER.spawnIntervalLate : LETTER.spawnInterval;
    if (spawnTimer <= 0) {
      if (activeCount() < LETTER.maxTiles) spawn(elapsed);
      spawnTimer += interval;
    }
    for (const tile of tiles) {
      if (!tile.active) continue;
      tile.x += tile.speed * dt;
      if (tile.x > FIELD.width + TILE.size) {
        tile.active = false;
        tile.selected = false;
      }
    }
  }

  /** The leftmost active, unselected tile carrying `letter`, or null. */
  function findLetter(letter) {
    let found = null;
    for (const tile of tiles) {
      if (tile.active && !tile.selected && tile.letter === letter) {
        if (found === null || tile.x < found.x) found = tile;
      }
    }
    return found;
  }

  /** The tile whose square contains the point, or null. */
  function tileAt(x, y) {
    for (const tile of tiles) {
      if (!tile.active) continue;
      if (x >= tile.x && x < tile.x + TILE.size && y >= tile.y && y < tile.y + TILE.size) return tile;
    }
    return null;
  }

  return { tiles, reset, step, findLetter, tileAt, activeCount };
}
