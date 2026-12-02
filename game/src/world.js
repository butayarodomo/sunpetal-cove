/**
 * Island layout, terrain map, solid obstacle bounds, interactive hotspots,
 * and Y-sorted decorative objects for SUNPETAL COVE.
 */

import { TILE_SIZE, WORLD_COLS, WORLD_ROWS } from './config.js';
import { createPlot } from './garden.js';

export const TERRAIN = {
  GRASS: 'grass',
  SAND: 'sand',
  WATER: 'water',
  PATH: 'path',
  WOOD_DOCK: 'dock',
};

/**
 * Build the coastal island map, planting plots, structures, trees, and hotspots.
 */
export function buildWorld() {
  const terrain = Array.from({ length: WORLD_ROWS }, () => Array(WORLD_COLS).fill(TERRAIN.GRASS));

  // Southern sandy beach & turquoise ocean cove (rows 15..23)
  for (let r = 0; r < WORLD_ROWS; r++) {
    for (let c = 0; c < WORLD_COLS; c++) {
      if (r >= 17) terrain[r][c] = TERRAIN.WATER;
      else if (r >= 15) terrain[r][c] = TERRAIN.SAND;
    }
  }

  // Cove inlet curve on far-west & far-east for organic island feel
  for (let r = 14; r < 17; r++) {
    terrain[r][0] = TERRAIN.WATER;
    terrain[r][1] = TERRAIN.SAND;
    terrain[r][WORLD_COLS - 1] = TERRAIN.WATER;
  }

  // Wooden coastal piers extending into the cove (2 tiles wide each)
  for (let r = 16; r <= 19; r++) {
    terrain[r][11] = TERRAIN.WOOD_DOCK;
    terrain[r][12] = TERRAIN.WOOD_DOCK;
    terrain[r][27] = TERRAIN.WOOD_DOCK;
    terrain[r][28] = TERRAIN.WOOD_DOCK;
  }

  // Horizontal walkways connecting Cottage -> Garden Beds -> Village Plaza
  for (let c = 4; c <= 34; c++) terrain[12][c] = TERRAIN.PATH;
  for (let c = 4; c <= 22; c++) terrain[7][c] = TERRAIN.PATH;

  // 2-tile-wide path leading straight down to Garden Cove Bridge (cols 11..12)
  for (let r = 6; r <= 15; r++) {
    terrain[r][11] = TERRAIN.PATH;
    terrain[r][12] = TERRAIN.PATH;
  }

  // Garden walkways (west border, east border, between Raised & East Terrace beds)
  for (let r = 7; r <= 12; r++) terrain[r][4] = TERRAIN.PATH;
  for (let r = 7; r <= 12; r++) terrain[r][17] = TERRAIN.PATH;
  for (let r = 7; r <= 12; r++) terrain[r][22] = TERRAIN.PATH;

  // 2-tile-wide path leading straight down to Village Harbor Bridge (cols 27..28)
  for (let r = 7; r <= 15; r++) {
    terrain[r][27] = TERRAIN.PATH;
    terrain[r][28] = TERRAIN.PATH;
  }

  // Village Plaza stone area (east)
  for (let r = 8; r <= 11; r++) {
    for (let c = 25; c <= 34; c++) {
      terrain[r][c] = TERRAIN.PATH;
    }
  }

  // Garden Planting Plots (non-overlapping with 2-tile paths, fences, and buildings)
  const plots = [];
  // Group A: Main Garden Beds (cols 5..10, rows 8..11 = 24 tiles)
  for (let ty = 8; ty <= 11; ty++) {
    for (let tx = 5; tx <= 10; tx++) {
      plots.push(createPlot(tx, ty, 'main', { unlocked: true }));
    }
  }
  // Group B: Coastal Raised Beds (cols 13..16, rows 8..10 = 12 tiles)
  for (let ty = 8; ty <= 10; ty++) {
    for (let tx = 13; tx <= 16; tx++) {
      plots.push(createPlot(tx, ty, 'coastal', { unlocked: true }));
    }
  }
  // Group C: East Terrace Expansion Beds (cols 18..21, rows 8..10 = 12 tiles, upgrade)
  for (let ty = 8; ty <= 10; ty++) {
    for (let tx = 18; tx <= 21; tx++) {
      plots.push(createPlot(tx, ty, 'east', { unlocked: false }));
    }
  }
  // Group D: Greenhouse Protected Beds (cols 18..21, rows 5..6 = 8 tiles, all-season)
  for (let ty = 5; ty <= 6; ty++) {
    for (let tx = 18; tx <= 21; tx++) {
      plots.push(createPlot(tx, ty, 'greenhouse', { unlocked: false, inGreenhouse: true }));
    }
  }

  const plotMap = new Map();
  for (const p of plots) {
    plotMap.set(`${p.tx},${p.ty}`, p);
  }

  // Buildings & Interactive Stations (spaced cleanly from HUD corners & paths)
  const buildings = [
    {
      id: 'cottage',
      kind: 'cottage_orange',
      name: 'Sunpetal Cottage',
      tx: 5,
      ty: 2,
      tw: 4,
      th: 3,
      doorTx: 6,
      doorTy: 5,
      interactAction: 'end_day',
      hint: 'Press [E] at Cottage Door to Rest & End Day',
    },
    {
      id: 'greenhouse',
      kind: 'greenhouse',
      name: 'Coastal Glasshouse',
      tx: 18,
      ty: 2,
      tw: 4,
      th: 3,
      unlocked: false,
      interactAction: 'open_shop',
      hint: 'Unlock Coastal Glasshouse in Seed & Build Shop [B]',
    },
    {
      id: 'barnaby_shop',
      kind: 'cottage_sand',
      name: "Barnaby's Seed Market",
      tx: 26,
      ty: 4,
      tw: 4,
      th: 3,
      doorTx: 27,
      doorTy: 7,
      interactAction: 'open_shop',
      hint: "Press [E] or [B] to browse Barnaby's Seeds & Upgrades",
    },
    {
      id: 'marina_nursery',
      kind: 'cottage_red',
      name: "Marina's Coastal Nursery",
      tx: 32,
      ty: 4,
      tw: 4,
      th: 3,
      doorTx: 33,
      doorTy: 7,
      interactAction: 'open_quests',
      hint: "Press [E] or [J] to check Coastal Nursery Requests",
    },
  ];

  // Interactive Props (Beehive moved to open garden terrace at 15,6; clear of left HUD!)
  const props = [
    { id: 'well', kind: 'well', tx: 10, ty: 4, tw: 1, th: 2, solid: true, action: 'refill_water', label: 'Refill Can [E]' },
    { id: 'shipping_bin', kind: 'shipping_bin', tx: 8, ty: 6, tw: 1.5, th: 1, solid: true, action: 'sell_bin', label: 'Sell Produce [E]' },
    { id: 'compost_bin', kind: 'compost_bin', tx: 10, ty: 6, tw: 1, th: 1, solid: true, action: 'inspect_compost', label: 'Compost Bin' },
    { id: 'beehive', kind: 'beehive', tx: 15, ty: 6, tw: 1, th: 1, solid: true },
    { id: 'sign_garden', kind: 'sign', tx: 13, ty: 6, tw: 1, th: 1, solid: true, action: 'open_journal', label: 'Garden Almanac [J]' },
    { id: 'sign_market', kind: 'sign', tx: 24, ty: 6, tw: 1, th: 1, solid: true, action: 'open_shop', label: 'Village Market ->' },
    { id: 'cart_seeds', kind: 'cart', tx: 24, ty: 7, tw: 2, th: 2, solid: true, action: 'open_shop', label: 'Seed Stall [B]' },
    { id: 'cart_market', kind: 'cart', tx: 30, ty: 10, tw: 2, th: 2, solid: true, action: 'open_shop', label: 'Produce Market [B]' },
    { id: 'boat_cove', kind: 'boat', tx: 13, ty: 19, tw: 2, th: 1, solid: false },
    { id: 'boat_harbor', kind: 'boat', tx: 29, ty: 19, tw: 2, th: 1, solid: false },
  ];

  // Trees & Tropical Coconut Palms (2x2 clean single trees, clear of top edge & top-right HUD buttons)
  const trees = [
    // Northern & mid-garden woodland trees
    { kind: 'seasonal', tx: 14, ty: 3, tw: 2, th: 2 },
    { kind: 'pine', tx: 23, ty: 4, tw: 2, th: 2 },
    { kind: 'seasonal', tx: 36, ty: 4, tw: 2, th: 2 },
    { kind: 'pine', tx: 36, ty: 10, tw: 2, th: 2 },
    // Tropical sandy beach coconut palms (swaying in coastal breeze!)
    { kind: 'palm', tx: 2, ty: 14, tw: 2, th: 2.5 },
    { kind: 'palm', tx: 14, ty: 14, tw: 2, th: 2.5 },
    { kind: 'palm', tx: 22, ty: 14, tw: 2, th: 2.5 },
    { kind: 'palm', tx: 34, ty: 14, tw: 2, th: 2.5 },
  ];

  // Wooden Garden Fences along west & south edges (with 2-tile-wide opening to beach/bridge)
  const fences = [
    { tx: 3, ty: 7, dir: 'v' }, { tx: 3, ty: 8, dir: 'v' }, { tx: 3, ty: 9, dir: 'v' }, { tx: 3, ty: 10, dir: 'v' }, { tx: 3, ty: 11, dir: 'v' },
    { tx: 4, ty: 13, dir: 'h' }, { tx: 5, ty: 13, dir: 'h' }, { tx: 6, ty: 13, dir: 'h' },
    { tx: 8, ty: 13, dir: 'h' }, { tx: 9, ty: 13, dir: 'h' }, { tx: 10, ty: 13, dir: 'h' },
  ];

  // Decorative wild coastal flowers (clear of fences, paths, and beehives)
  const flowers = [
    { tx: 2, ty: 7, kind: 'daisy' },
    { tx: 2, ty: 9, kind: 'tulip' },
    { tx: 14, ty: 6, kind: 'sunflower' },
    { tx: 16, ty: 6, kind: 'daisy' },
    { tx: 24, ty: 11, kind: 'sunflower' },
    { tx: 34, ty: 8, kind: 'tulip' },
    { tx: 35, ty: 9, kind: 'daisy' },
    { tx: 21, ty: 13, kind: 'tulip' },
    { tx: 1, ty: 12, kind: 'daisy' },
  ];

  const sprinklers = [];

  const dog = {
    x: 7.5 * TILE_SIZE,
    y: 13.5 * TILE_SIZE,
    vx: 10,
    dir: 1,
    timer: 0,
  };

  return {
    cols: WORLD_COLS,
    rows: WORLD_ROWS,
    terrain,
    plots,
    plotMap,
    buildings,
    props,
    trees,
    fences,
    flowers,
    sprinklers,
    dog,
  };
}

export function getPlotAt(world, tx, ty) {
  return world.plotMap.get(`${tx},${ty}`) || null;
}

/**
 * Check whether a grass tile can hold a newly dug garden soil plot.
 */
export function canDigPlotAt(world, tx, ty) {
  if (tx < 2 || tx > world.cols - 3 || ty < 3 || ty > world.rows - 4) {
    return { ok: false, reason: 'Too close to the island border.' };
  }
  if (world.terrain[ty]?.[tx] !== TERRAIN.GRASS) {
    return { ok: false, reason: 'Dig new soil plots on green grass!' };
  }
  const existing = getPlotAt(world, tx, ty);
  if (existing) {
    return {
      ok: false,
      reason: existing.unlocked ? 'Garden plot already exists here.' : 'Locked terrace — unlock in Shop [B]!',
    };
  }
  for (const b of world.buildings) {
    const inFootprint = tx >= b.tx && tx < b.tx + b.tw && ty >= b.ty && ty < b.ty + b.th;
    const atDoor = b.doorTx !== undefined && tx === b.doorTx && ty === b.doorTy;
    if (inFootprint || atDoor) {
      return { ok: false, reason: 'Cannot dig right on a building or doorway.' };
    }
  }
  for (const p of world.props) {
    if (tx >= Math.floor(p.tx) && tx < Math.ceil(p.tx + p.tw) && ty >= Math.floor(p.ty) && ty < Math.ceil(p.ty + p.th)) {
      return { ok: false, reason: 'Cannot dig on equipment or props.' };
    }
  }
  for (const t of world.trees) {
    if (tx >= t.tx && tx < t.tx + Math.ceil(t.tw) && ty >= t.ty && ty < t.ty + Math.ceil(t.th)) {
      return { ok: false, reason: 'Cannot dig underneath a tree.' };
    }
  }
  if (world.fences.some((f) => f.tx === tx && f.ty === ty) || world.flowers.some((f) => f.tx === tx && f.ty === ty)) {
    return { ok: false, reason: 'Cannot dig over fences or wild flowers.' };
  }
  return { ok: true };
}

/**
 * Create and register a new custom soil plot on open island grass.
 */
export function digNewPlot(world, tx, ty) {
  const check = canDigPlotAt(world, tx, ty);
  if (!check.ok) return null;
  const plot = createPlot(tx, ty, 'custom', { unlocked: true, tilled: true, custom: true });
  plot.popTimer = 0.3;
  world.plots.push(plot);
  world.plotMap.set(`${tx},${ty}`, plot);
  return plot;
}

/**
 * Restore an empty custom-dug soil plot back to clean island grass.
 */
export function removeCustomPlot(world, tx, ty) {
  const plot = getPlotAt(world, tx, ty);
  if (!plot || !plot.custom || plot.cropId) return false;
  const idx = world.plots.indexOf(plot);
  if (idx >= 0) world.plots.splice(idx, 1);
  world.plotMap.delete(`${tx},${ty}`);
  return true;
}

/**
 * Solid AABB collision check for player & NPC movement.
 */
export function isPositionBlocked(world, px, py, halfW = 5, halfH = 4) {
  const minX = px - halfW;
  const maxX = px + halfW;
  const minY = py - halfH;
  const maxY = py + halfH;

  if (minX < TILE_SIZE * 0.6 || maxX > (world.cols - 0.6) * TILE_SIZE) return true;
  if (minY < TILE_SIZE * 1.2 || maxY > (world.rows - 0.6) * TILE_SIZE) return true;

  const tMinX = Math.floor(minX / TILE_SIZE);
  const tMaxX = Math.floor(maxX / TILE_SIZE);
  const tMinY = Math.floor(minY / TILE_SIZE);
  const tMaxY = Math.floor(maxY / TILE_SIZE);
  for (let r = tMinY; r <= tMaxY; r++) {
    for (let c = tMinX; c <= tMaxX; c++) {
      const cell = world.terrain[r]?.[c];
      if (cell === TERRAIN.WATER) return true;
    }
  }

  for (const b of world.buildings) {
    if (b.id === 'greenhouse' && !b.unlocked) {
      const bx1 = b.tx * TILE_SIZE + 4;
      const by1 = (b.ty + 1) * TILE_SIZE;
      const bx2 = (b.tx + b.tw) * TILE_SIZE - 4;
      const by2 = (b.ty + b.th) * TILE_SIZE - 2;
      if (maxX > bx1 && minX < bx2 && maxY > by1 && minY < by2) return true;
      continue;
    }
    const bx1 = b.tx * TILE_SIZE + 2;
    const by1 = b.ty * TILE_SIZE + 8;
    const bx2 = (b.tx + b.tw) * TILE_SIZE - 2;
    const by2 = (b.ty + b.th) * TILE_SIZE - 2;
    if (maxX > bx1 && minX < bx2 && maxY > by1 && minY < by2) return true;
  }

  for (const p of world.props) {
    if (!p.solid) continue;
    const x1 = p.tx * TILE_SIZE + 2;
    const y1 = p.ty * TILE_SIZE + 2;
    const x2 = (p.tx + p.tw) * TILE_SIZE - 2;
    const y2 = (p.ty + p.th) * TILE_SIZE - 2;
    if (maxX > x1 && minX < x2 && maxY > y1 && minY < y2) return true;
  }

  for (const t of world.trees) {
    const cx = (t.tx + t.tw * 0.5) * TILE_SIZE;
    const cy = (t.ty + t.th) * TILE_SIZE - 4;
    if (maxX > cx - 6 && minX < cx + 6 && maxY > cy - 5 && minY < cy + 3) return true;
  }

  for (const f of world.fences) {
    const x1 = f.tx * TILE_SIZE + 2;
    const y1 = f.ty * TILE_SIZE + 4;
    const x2 = (f.tx + 1) * TILE_SIZE - 2;
    const y2 = (f.ty + 1) * TILE_SIZE - 1;
    if (maxX > x1 && minX < x2 && maxY > y1 && minY < y2) return true;
  }

  for (const sp of world.sprinklers) {
    const cx = (sp.tx + 0.5) * TILE_SIZE;
    const cy = (sp.ty + 0.5) * TILE_SIZE;
    if (maxX > cx - 4 && minX < cx + 4 && maxY > cy - 4 && minY < cy + 4) return true;
  }

  return false;
}
