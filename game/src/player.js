/**
 * Player farmer controller, movement, collision, facing tile targeting,
 * and tool interaction logic for SUNPETAL COVE.
 */

import { TOOLS, TILE_SIZE, SEASONS } from './config.js';
import { CROP_BY_ID } from './crops.js';
import { canDigPlotAt, digNewPlot, getPlotAt, isPositionBlocked, removeCustomPlot, TERRAIN } from './world.js';
import { getCropStage, harvestPlot, plantPlot, tillPlot, waterPlot } from './garden.js';
import { addHarvest, consumeSeed, sellAllProduce } from './economy.js';
import { spawnFloatingText, spawnHarvestSparkles, spawnSoilBurst, spawnWaterSplash } from './weather.js';

export const DIR_DOWN = 0;
export const DIR_UP = 1;
export const DIR_LEFT = 2;
export const DIR_RIGHT = 3;

export function createPlayer(tx = 8, ty = 10) {
  return {
    x: tx * TILE_SIZE + 8,
    y: ty * TILE_SIZE + 8,
    dir: DIR_RIGHT,
    speed: 68,
    walkTime: 0,
    moving: false,
    toolIndex: 1, // Start with Watering Can visible in hand!
    actionTimer: 0,
    actionKind: null, // 'hoe' | 'can' | 'seed' | 'harvest'
    holdingCropId: null,
    holdTimer: 0,
  };
}

export function getSelectedTool(player) {
  return TOOLS[player.toolIndex] || TOOLS[0];
}

export function getFacingTile(player) {
  const cx = Math.floor(player.x / TILE_SIZE);
  const cy = Math.floor(player.y / TILE_SIZE);
  // If standing directly on a plot, allow interacting with standing tile or tile in front
  const dx = player.dir === DIR_LEFT ? -1 : player.dir === DIR_RIGHT ? 1 : 0;
  const dy = player.dir === DIR_UP ? -1 : player.dir === DIR_DOWN ? 1 : 0;
  return { tx: cx + dx, ty: cy + dy, underTx: cx, underTy: cy };
}

export function updatePlayer(player, dt, input, world, audio) {
  if (player.actionTimer > 0) {
    player.actionTimer = Math.max(0, player.actionTimer - dt);
    if (player.actionTimer === 0) player.actionKind = null;
  }
  if (player.holdTimer > 0) {
    player.holdTimer = Math.max(0, player.holdTimer - dt);
    if (player.holdTimer === 0) player.holdingCropId = null;
  }

  let mx = 0;
  let my = 0;
  if (input.isDown('ArrowLeft') || input.isDown('KeyA')) mx -= 1;
  if (input.isDown('ArrowRight') || input.isDown('KeyD')) mx += 1;
  if (input.isDown('ArrowUp') || input.isDown('KeyW')) my -= 1;
  if (input.isDown('ArrowDown') || input.isDown('KeyS')) my += 1;

  if (mx !== 0 || my !== 0) {
    const len = Math.hypot(mx, my);
    mx /= len;
    my /= len;
    if (Math.abs(mx) >= Math.abs(my)) {
      player.dir = mx < 0 ? DIR_LEFT : DIR_RIGHT;
    } else {
      player.dir = my < 0 ? DIR_UP : DIR_DOWN;
    }

    const stepX = mx * player.speed * dt;
    const stepY = my * player.speed * dt;
    if (!isPositionBlocked(world, player.x + stepX, player.y)) {
      player.x += stepX;
    }
    if (!isPositionBlocked(world, player.x, player.y + stepY)) {
      player.y += stepY;
    }
    player.moving = true;
    player.walkTime += dt * 9;
    audio.playSfx('step', 0.14);
  } else {
    player.moving = false;
  }
}

function getAffectedPlots(state, targetTx, targetTy, toolId) {
  const { world, player } = state;
  const primary = getPlotAt(world, targetTx, targetTy);
  const results = [];
  if (primary) results.push(primary);

  if (toolId === 'can' && results.length > 0) {
    const dx = player.dir === DIR_LEFT ? -1 : player.dir === DIR_RIGHT ? 1 : 0;
    const dy = player.dir === DIR_UP ? -1 : player.dir === DIR_DOWN ? 1 : 0;
    if (state.upgrades.has('copper_can')) {
      const second = getPlotAt(world, targetTx + dx, targetTy + dy);
      if (second) results.push(second);
    }
    if (state.upgrades.has('golden_can')) {
      const px = dy !== 0 ? 1 : 0;
      const py = dx !== 0 ? 1 : 0;
      const sideA = getPlotAt(world, targetTx + px, targetTy + py);
      const sideB = getPlotAt(world, targetTx - px, targetTy - py);
      if (sideA) results.push(sideA);
      if (sideB) results.push(sideB);
    }
  }
  return results;
}

function tryDigPlotOnGrass(state, tx, ty, successToast) {
  const { world, particles, audio, player } = state;
  const check = canDigPlotAt(world, tx, ty);
  if (!check.ok) {
    state.toast = check.reason;
    return check;
  }
  if (state.energy < 2) {
    state.toast = 'Low energy! Rest at Cottage or End Day.';
    return { ok: false, msg: state.toast };
  }
  digNewPlot(world, tx, ty);
  state.energy = Math.max(0, state.energy - 2);
  player.actionTimer = 0.28;
  player.actionKind = 'hoe';
  audio.playSfx('hoe', 0.38);
  const wx = tx * TILE_SIZE + 8;
  const wy = ty * TILE_SIZE + 8;
  spawnSoilBurst(particles, wx, wy);
  spawnFloatingText(particles, wx, wy, '+Soil Plot!', '#d8f3dc');
  state.toast = successToast;
  return { ok: true, dug: true };
}

/**
 * Use the active tool on a target tile (facing tile or clicked tile).
 */
export function useActiveTool(state, explicitTx = null, explicitTy = null, options = {}) {
  const { player, world, particles, audio } = state;
  const tool = getSelectedTool(player);
  const facing = getFacingTile(player);

  let tx = explicitTx ?? facing.tx;
  let ty = explicitTy ?? facing.ty;

  // If facing tile isn't a plot but player stands on a plot (and not digging grass with Shovel), use standing tile
  const plotAhead = getPlotAt(world, tx, ty);
  if (explicitTx === null && !plotAhead && !(tool.id === 'shovel' && canDigPlotAt(world, tx, ty).ok)) {
    if (getPlotAt(world, facing.underTx, facing.underTy)) {
      tx = facing.underTx;
      ty = facing.underTy;
    }
  }

  // Check if player is facing water or stone well with Watering Can -> refill automatically!
  if (tool.id === 'can') {
    const tileTerrain = world.terrain[ty]?.[tx];
    const nearWell = Math.hypot(player.x - (10.5 * TILE_SIZE), player.y - (5.5 * TILE_SIZE)) < 26;
    if (tileTerrain === TERRAIN.WATER || nearWell) {
      state.water = state.maxWater;
      player.actionTimer = 0.25;
      player.actionKind = 'can';
      audio.playSfx('water', 0.4);
      spawnWaterSplash(particles, tx * TILE_SIZE + 8, ty * TILE_SIZE + 8);
      spawnFloatingText(particles, player.x, player.y, 'Can Refilled!', '#90e0ef');
      return { ok: true, msg: 'Watering can refilled!' };
    }
  }

  const plot = getPlotAt(world, tx, ty);
  const seasonName = SEASONS[state.seasonIndex];
  const worldX = tx * TILE_SIZE + 8;
  const worldY = ty * TILE_SIZE + 8;

  if (tool.id === 'shovel') {
    if (!plot) {
      return tryDigPlotOnGrass(state, tx, ty, 'Dug a new garden soil plot! Plant with Seeds [3].');
    }
    if (!plot.unlocked) {
      state.toast = 'Locked terrace — unlock in Shop [B]!';
      return { ok: false, msg: state.toast };
    }
    if (options.shiftKey && plot.custom && !plot.cropId) {
      removeCustomPlot(world, tx, ty);
      audio.playSfx('hoe', 0.3);
      spawnSoilBurst(particles, worldX, worldY, '#95d5b2');
      state.toast = 'Restored custom plot back to green grass.';
      return { ok: true, removed: true };
    }
    if (!plot.tilled) {
      const res = tillPlot(plot);
      if (res.ok) {
        audio.playSfx('hoe', 0.32);
        spawnSoilBurst(particles, worldX, worldY);
        state.toast = 'Loosened soil bed! Ready for seeds [3].';
      }
      return res;
    }
    state.toast = plot.custom
      ? 'Custom plot ready for seeds [3]! (Shift+Click removes empty custom bed)'
      : 'Garden bed ready for seeds [3]! Aim at grass to dig new plots.';
    return { ok: false, msg: state.toast };
  }

  if (tool.id === 'hoe') {
    if (!plot) {
      return tryDigPlotOnGrass(state, tx, ty, 'Cleared grass into a new soil plot! Plant with Seeds [3].');
    }
    if (state.energy < 2) return { ok: false, msg: 'Low energy! Rest at Cottage or End Day.' };
    const res = tillPlot(plot);
    if (!res.ok) {
      state.toast = res.reason;
      return res;
    }
    state.energy = Math.max(0, state.energy - 2);
    player.actionTimer = 0.26;
    player.actionKind = 'hoe';
    audio.playSfx('hoe', 0.35);
    spawnSoilBurst(particles, worldX, worldY);
    state.toast = 'Soil tilled! Ready for seeds [3].';
    return res;
  }

  if (!plot) {
    state.toast = 'Face a garden bed, or dig a new plot on grass with Shovel [5] / Hoe [1]!';
    return { ok: false, msg: state.toast };
  }

  if (tool.id === 'can') {
    if (state.water <= 0) {
      state.toast = 'Watering can empty! Refill at Stone Well or Ocean [E / SPACE].';
      return { ok: false, msg: state.toast };
    }
    if (state.energy < 1) return { ok: false, msg: 'Low energy! Rest at Cottage or End Day.' };
    const targets = getAffectedPlots(state, tx, ty, 'can');
    let wateredAny = false;
    let unwateredNew = false;
    for (const p of targets) {
      const wasWatered = p.watered;
      const res = waterPlot(p, state.upgrades.has('rich_compost'));
      if (res.ok) {
        wateredAny = true;
        if (!wasWatered) unwateredNew = true;
        spawnWaterSplash(particles, p.tx * TILE_SIZE + 8, p.ty * TILE_SIZE + 8);
      }
    }
    if (!wateredAny) {
      state.toast = 'Till soil with Hoe [1] before watering.';
      return { ok: false, msg: state.toast };
    }
    player.actionTimer = 0.28;
    player.actionKind = 'can';
    audio.playSfx('water', 0.35);
    if (!unwateredNew && plot.cropId) {
      const crop = CROP_BY_ID[plot.cropId];
      state.toast = plot.readyToHarvest
        ? `${crop?.name || 'Crop'} is ripe! Harvest with Basket [4].`
        : `${crop?.name || 'Crop'} watered (${plot.daysGrown}/${crop?.growthDays || 1}d) — End Day to grow!`;
      return { ok: true, already: true };
    }
    state.water = Math.max(0, state.water - 1);
    state.energy = Math.max(0, state.energy - 1);
    if (plot.cropId) {
      const crop = CROP_BY_ID[plot.cropId];
      state.toast = plot.readyToHarvest
        ? `${crop?.name || 'Crop'} is ripe! Harvest with Basket [4].`
        : `Watered ${crop?.name || 'crop'} (${plot.daysGrown}/${crop?.growthDays || 1}d) — grows overnight!`;
    } else {
      state.toast = 'Watered tilled soil! Plant a seed [3] & End Day to grow.';
    }
    return { ok: true };
  }

  if (tool.id === 'seed') {
    if (plot.cropId && plot.readyToHarvest) {
      const crop = CROP_BY_ID[plot.cropId];
      state.toast = `${crop?.name || 'Crop'} is ripe! Switch to Basket [4] to harvest.`;
      return { ok: false, msg: state.toast };
    }
    const seedId = state.selectedSeedId;
    if (!seedId || (state.inventory.seeds[seedId] || 0) <= 0) {
      state.toast = 'Out of selected seeds! Cycle [Q] or buy more in Shop [B].';
      return { ok: false, msg: state.toast };
    }
    const res = plantPlot(plot, seedId, seasonName);
    if (!res.ok) {
      state.toast = res.reason;
      return res;
    }
    consumeSeed(state.inventory, seedId);
    player.actionTimer = 0.22;
    player.actionKind = 'seed';
    audio.playSfx('plant', 0.35);
    spawnSoilBurst(particles, worldX, worldY, '#70e000');
    const crop = CROP_BY_ID[seedId];
    state.toast = `Planted ${crop.name}! Remember to water [2].`;
    return res;
  }

  if (tool.id === 'basket') {
    const res = harvestPlot(plot, state.upgrades.has('rich_compost'));
    if (!res.ok) {
      const stage = getCropStage(plot);
      if (stage >= 0 && stage < 4) {
        const crop = CROP_BY_ID[plot.cropId];
        state.toast = `${crop?.name || 'Crop'} is growing (${plot.daysGrown}/${crop?.growthDays || 1} days).`;
      } else {
        state.toast = res.reason;
      }
      return res;
    }
    const crop = CROP_BY_ID[res.cropId];
    addHarvest(state.inventory, res.cropId, res.count);
    state.totalHarvested += res.count;
    player.actionTimer = 0.28;
    player.actionKind = 'harvest';
    player.holdingCropId = res.cropId;
    player.holdTimer = 0.9;
    audio.playSfx('harvest', 0.4);
    spawnHarvestSparkles(particles, worldX, worldY);
    spawnFloatingText(particles, worldX, worldY, `+${res.count} ${crop.name}`, '#ffd166');
    state.toast = `Harvested ${res.count}x ${crop.name}! Worth ${crop.sellPrice * res.count}g.`;
    return res;
  }

  return { ok: false };
}

/**
 * Context interaction [E]: Cottage sleep, Well refill, Shipping bin sell, Shop/Journal, NPC talk.
 */
export function interactContext(state, uiCallbacks) {
  const { player, world, villagers, particles, audio } = state;

  // 1. Check nearby villagers first
  for (const v of villagers) {
    if (Math.hypot(player.x - v.x, player.y - v.y) < 28) {
      audio.playSfx('ui', 0.3);
      if (v.action === 'open_shop') {
        uiCallbacks.openModal('shop');
      } else if (v.action === 'open_quests') {
        uiCallbacks.openModal('quests');
      } else {
        const line = v.lines[state.dayInSeason % v.lines.length];
        state.dialogue = { name: v.name, role: v.role, faceKey: v.faceKey, text: line, timer: 4.5 };
      }
      return true;
    }
  }

  // 2. Check nearby interactive props
  for (const p of world.props) {
    const px = (p.tx + p.tw * 0.5) * TILE_SIZE;
    const py = (p.ty + p.th * 0.5) * TILE_SIZE;
    if (Math.hypot(player.x - px, player.y - py) < 28) {
      if (p.action === 'refill_water') {
        state.water = state.maxWater;
        audio.playSfx('water', 0.4);
        spawnWaterSplash(particles, px, py);
        spawnFloatingText(particles, px, py, 'Refilled!', '#90e0ef');
        state.toast = 'Watering can filled from Stone Well!';
        return true;
      }
      if (p.action === 'sell_bin') {
        const res = sellAllProduce(state);
        if (res.ok) {
          audio.playSfx('coin', 0.45);
          spawnFloatingText(particles, px, py, `+${res.earned}g`, '#ffd166');
        }
        state.toast = res.msg;
        return true;
      }
      if (p.action === 'open_shop') {
        audio.playSfx('ui', 0.3);
        uiCallbacks.openModal('shop');
        return true;
      }
      if (p.action === 'open_journal') {
        audio.playSfx('ui', 0.3);
        uiCallbacks.openModal('quests');
        return true;
      }
    }
  }

  // 3. Check building doors
  for (const b of world.buildings) {
    if (b.doorTx != null) {
      const dx = (b.doorTx + 0.5) * TILE_SIZE;
      const dy = (b.doorTy + 0.5) * TILE_SIZE;
      if (Math.hypot(player.x - dx, player.y - dy) < 28) {
        if (b.interactAction === 'end_day') {
          uiCallbacks.endDay();
          return true;
        }
        if (b.interactAction === 'open_shop') {
          uiCallbacks.openModal('shop');
          return true;
        }
        if (b.interactAction === 'open_quests') {
          uiCallbacks.openModal('quests');
          return true;
        }
      }
    }
  }

  // 4. Facing water shoreline refills watering can
  const facing = getFacingTile(player);
  if (world.terrain[facing.ty]?.[facing.tx] === TERRAIN.WATER) {
    state.water = state.maxWater;
    audio.playSfx('water', 0.4);
    spawnWaterSplash(particles, facing.tx * TILE_SIZE + 8, facing.ty * TILE_SIZE + 8);
    spawnFloatingText(particles, player.x, player.y, 'Can Refilled!', '#90e0ef');
    state.toast = 'Watering can dipped in Sunpetal Cove!';
    return true;
  }

  // 5. Fallback: if standing on a mature crop, harvest it conveniently with [E]!
  const plot = getPlotAt(world, facing.tx, facing.ty) || getPlotAt(world, facing.underTx, facing.underTy);
  if (plot && plot.readyToHarvest) {
    const prevTool = player.toolIndex;
    player.toolIndex = 3; // basket
    useActiveTool(state, plot.tx, plot.ty);
    player.toolIndex = prevTool;
    return true;
  }

  return false;
}
