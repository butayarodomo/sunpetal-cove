/**
 * Validated localStorage save/load/reset system for SUNPETAL COVE.
 * Safely rejects malformed or tampered payloads without crashing.
 */

import { TOOLS } from './config.js';
import { CROP_BY_ID } from './crops.js';
import { applyUpgradeEffects } from './economy.js';
import { createPlot } from './garden.js';

const SAVE_KEY = 'sunpetal_cove_save_v1';

export function hasSavedGame() {
  try {
    return Boolean(localStorage.getItem(SAVE_KEY));
  } catch {
    return false;
  }
}

export function serializeState(state) {
  return JSON.stringify({
    version: 1,
    savedAt: Date.now(),
    gold: state.gold,
    totalEarned: state.totalEarned,
    totalHarvested: state.totalHarvested,
    energy: state.energy,
    maxEnergy: state.maxEnergy,
    water: state.water,
    maxWater: state.maxWater,
    dayInSeason: state.dayInSeason,
    seasonIndex: state.seasonIndex,
    year: state.year,
    totalDays: state.totalDays,
    weather: state.weather,
    selectedSeedId: state.selectedSeedId,
    toolIndex: state.player.toolIndex,
    playerX: state.player.x,
    playerY: state.player.y,
    playerDir: state.player.dir,
    upgrades: [...state.upgrades],
    seeds: state.inventory.seeds,
    harvest: state.inventory.harvest,
    quests: state.quests.map((q) => ({ id: q.id, completed: q.completed })),
    plots: state.world.plots.map((p) => ({
      tx: p.tx,
      ty: p.ty,
      custom: Boolean(p.custom),
      unlocked: p.unlocked,
      tilled: p.tilled,
      watered: p.watered,
      composted: p.composted,
      moistureCarry: p.moistureCarry,
      cropId: p.cropId,
      daysGrown: p.daysGrown,
      readyToHarvest: p.readyToHarvest,
    })),
  });
}

export function saveGame(state) {
  try {
    localStorage.setItem(SAVE_KEY, serializeState(state));
    return true;
  } catch {
    return false;
  }
}

export function clearSave() {
  try {
    localStorage.removeItem(SAVE_KEY);
    return true;
  } catch {
    return false;
  }
}

export function loadGameIntoState(state) {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return false;
    const data = JSON.parse(raw);
    if (!data || data.version !== 1 || typeof data.gold !== 'number') return false;

    state.gold = Math.max(0, Math.floor(data.gold));
    state.totalEarned = Math.max(0, Math.floor(data.totalEarned || 0));
    state.totalHarvested = Math.max(0, Math.floor(data.totalHarvested || 0));
    state.maxEnergy = Math.max(50, Math.floor(data.maxEnergy || 100));
    state.energy = Math.max(0, Math.min(state.maxEnergy, Math.floor(data.energy || 100)));
    state.maxWater = Math.max(16, Math.floor(data.maxWater || 16));
    state.water = Math.max(0, Math.min(state.maxWater, Math.floor(data.water || 16)));
    state.dayInSeason = Math.max(1, Math.min(7, Math.floor(data.dayInSeason || 1)));
    state.seasonIndex = Math.max(0, Math.min(3, Math.floor(data.seasonIndex || 0)));
    state.year = Math.max(1, Math.floor(data.year || 1));
    state.totalDays = Math.max(1, Math.floor(data.totalDays || 1));
    if (typeof data.weather === 'string') state.weather = data.weather;

    if (typeof data.playerX === 'number' && typeof data.playerY === 'number') {
      state.player.x = data.playerX;
      state.player.y = data.playerY;
      state.player.dir = Math.max(0, Math.min(3, Math.floor(data.playerDir || 0)));
    }
    if (typeof data.toolIndex === 'number') {
      state.player.toolIndex = Math.max(0, Math.min(TOOLS.length - 1, Math.floor(data.toolIndex)));
    }

    state.upgrades = new Set();
    if (Array.isArray(data.upgrades)) {
      for (const upg of data.upgrades) {
        if (typeof upg === 'string') {
          state.upgrades.add(upg);
          applyUpgradeEffects(state, upg);
        }
      }
    }

    if (data.seeds && typeof data.seeds === 'object') {
      state.inventory.seeds = {};
      for (const [k, v] of Object.entries(data.seeds)) {
        if (CROP_BY_ID[k] && Number.isInteger(v) && v >= 0) state.inventory.seeds[k] = v;
      }
    }
    if (data.harvest && typeof data.harvest === 'object') {
      state.inventory.harvest = {};
      for (const [k, v] of Object.entries(data.harvest)) {
        if (CROP_BY_ID[k] && Number.isInteger(v) && v > 0) state.inventory.harvest[k] = v;
      }
    }
    if (typeof data.selectedSeedId === 'string' && CROP_BY_ID[data.selectedSeedId]) {
      state.selectedSeedId = data.selectedSeedId;
    }

    if (Array.isArray(data.quests)) {
      for (const savedQ of data.quests) {
        const q = state.quests.find((item) => item.id === savedQ.id);
        if (q) q.completed = Boolean(savedQ.completed);
      }
    }

    if (Array.isArray(data.plots)) {
      for (const sp of data.plots) {
        let plot = state.world.plotMap.get(`${sp.tx},${sp.ty}`);
        if (!plot && sp.custom && Number.isInteger(sp.tx) && Number.isInteger(sp.ty)) {
          plot = createPlot(sp.tx, sp.ty, 'custom', { unlocked: true, custom: true });
          state.world.plots.push(plot);
          state.world.plotMap.set(`${sp.tx},${sp.ty}`, plot);
        }
        if (!plot) continue;
        plot.unlocked = Boolean(sp.unlocked);
        plot.tilled = Boolean(sp.tilled);
        plot.watered = Boolean(sp.watered);
        plot.composted = Boolean(sp.composted);
        plot.moistureCarry = Math.max(0, Math.floor(sp.moistureCarry || 0));
        plot.cropId = sp.cropId && CROP_BY_ID[sp.cropId] ? sp.cropId : null;
        plot.daysGrown = Math.max(0, Math.floor(sp.daysGrown || 0));
        plot.readyToHarvest = Boolean(sp.readyToHarvest);
      }
    }

    return true;
  } catch {
    return false;
  }
}
