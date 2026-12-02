/**
 * Seed pouch, harvest basket inventory, shop trading, and equipment/land upgrades
 * for SUNPETAL COVE. Guards against negative quantities or gold exploits.
 */

import { UPGRADES } from './config.js';
import { CROP_BY_ID, CROPS } from './crops.js';

export function createInventory() {
  return {
    seeds: {
      springroot: 6,
      dewberry: 4,
      sweet_pea: 2,
      sunpetal_rose: 2,
    },
    harvest: {},
  };
}

export function getSeedStackLimit(upgrades) {
  return upgrades.has('seed_pouch') ? 60 : 20;
}

export function getEffectiveSeedCost(crop, upgrades) {
  if (!crop) return 0;
  return upgrades.has('seed_pouch') ? Math.max(1, Math.round(crop.seedCost * 0.9)) : crop.seedCost;
}

export function addSeed(inv, cropId, count, upgrades) {
  if (!CROP_BY_ID[cropId] || count <= 0) return false;
  const maxStack = getSeedStackLimit(upgrades);
  const current = inv.seeds[cropId] || 0;
  if (current + count > maxStack) return false;
  inv.seeds[cropId] = current + count;
  return true;
}

export function consumeSeed(inv, cropId) {
  const current = inv.seeds[cropId] || 0;
  if (current <= 0) return false;
  inv.seeds[cropId] = current - 1;
  return true;
}

export function addHarvest(inv, cropId, count = 1) {
  if (!CROP_BY_ID[cropId] || count <= 0) return;
  inv.harvest[cropId] = (inv.harvest[cropId] || 0) + count;
}

export function removeHarvest(inv, cropId, count = 1) {
  const current = inv.harvest[cropId] || 0;
  if (count <= 0 || current < count) return false;
  const next = current - count;
  if (next === 0) delete inv.harvest[cropId];
  else inv.harvest[cropId] = next;
  return true;
}

export function getNonZeroSeeds(inv) {
  return CROPS.filter((c) => (inv.seeds[c.id] || 0) > 0).map((c) => ({
    crop: c,
    count: inv.seeds[c.id],
  }));
}

export function getNonZeroHarvests(inv) {
  return CROPS.filter((c) => (inv.harvest[c.id] || 0) > 0).map((c) => ({
    crop: c,
    count: inv.harvest[c.id],
  }));
}

export function buySeed(state, cropId, qty = 1) {
  if (!Number.isInteger(qty) || qty <= 0) return { ok: false, reason: 'Invalid quantity.' };
  const crop = CROP_BY_ID[cropId];
  if (!crop) return { ok: false, reason: 'Unknown seed.' };
  const unitCost = getEffectiveSeedCost(crop, state.upgrades);
  const totalCost = unitCost * qty;
  if (state.gold < totalCost) return { ok: false, reason: `Need ${totalCost}g (you have ${state.gold}g).` };
  const maxStack = getSeedStackLimit(state.upgrades);
  const cur = state.inventory.seeds[cropId] || 0;
  if (cur + qty > maxStack) return { ok: false, reason: `Seed pouch limit (${maxStack}) reached.` };

  state.gold -= totalCost;
  state.inventory.seeds[cropId] = cur + qty;
  state.selectedSeedId = cropId;
  return { ok: true, msg: `Bought ${qty}x ${crop.name} Seeds (-${totalCost}g)` };
}

export function sellProduce(state, cropId, qty = 1) {
  if (!Number.isInteger(qty) || qty <= 0) return { ok: false, reason: 'Invalid quantity.' };
  const crop = CROP_BY_ID[cropId];
  if (!crop) return { ok: false, reason: 'Unknown produce.' };
  if (!removeHarvest(state.inventory, cropId, qty)) {
    return { ok: false, reason: `Not enough ${crop.name} to sell.` };
  }
  const earned = crop.sellPrice * qty;
  state.gold += earned;
  state.totalEarned += earned;
  return { ok: true, earned, msg: `Sold ${qty}x ${crop.name} (+${earned}g)` };
}

export function sellAllProduce(state) {
  const items = getNonZeroHarvests(state.inventory);
  if (items.length === 0) return { ok: false, earned: 0, msg: 'Your harvest basket is empty.' };
  let total = 0;
  let count = 0;
  for (const { crop, count: qty } of items) {
    if (removeHarvest(state.inventory, crop.id, qty)) {
      total += crop.sellPrice * qty;
      count += qty;
    }
  }
  state.gold += total;
  state.totalEarned += total;
  return { ok: true, earned: total, count, msg: `Shipped ${count} crops for +${total}g!` };
}

export function buyUpgrade(state, upgradeId) {
  const upg = UPGRADES.find((u) => u.id === upgradeId);
  if (!upg) return { ok: false, reason: 'Unknown upgrade.' };
  if (state.upgrades.has(upgradeId)) return { ok: false, reason: 'Already owned.' };
  if (upg.requires && !state.upgrades.has(upg.requires)) {
    const req = UPGRADES.find((u) => u.id === upg.requires);
    return { ok: false, reason: `Requires ${req?.name || upg.requires} first.` };
  }
  if (state.gold < upg.cost) return { ok: false, reason: `Need ${upg.cost}g.` };

  state.gold -= upg.cost;
  state.upgrades.add(upgradeId);
  applyUpgradeEffects(state, upgradeId);
  return { ok: true, msg: `Unlocked ${upg.name}!` };
}

export function applyUpgradeEffects(state, upgradeId) {
  if (upgradeId === 'copper_can') {
    state.maxWater = Math.max(state.maxWater, 24);
    state.water = state.maxWater;
  } else if (upgradeId === 'golden_can') {
    state.maxWater = Math.max(state.maxWater, 40);
    state.water = state.maxWater;
  } else if (upgradeId === 'east_beds') {
    for (const p of state.world.plots) {
      if (p.group === 'east') p.unlocked = true;
    }
  } else if (upgradeId === 'greenhouse') {
    for (const p of state.world.plots) {
      if (p.group === 'greenhouse') p.unlocked = true;
    }
    const gh = state.world.buildings.find((b) => b.id === 'greenhouse');
    if (gh) gh.unlocked = true;
  } else if (upgradeId === 'sprinkler') {
    if (state.world.sprinklers.length === 0) {
      state.world.sprinklers.push({ tx: 7, ty: 9 });
      state.world.sprinklers.push({ tx: 14, ty: 9 });
    }
  } else if (upgradeId === 'rich_compost') {
    for (const p of state.world.plots) {
      p.composted = true;
    }
  }
}
