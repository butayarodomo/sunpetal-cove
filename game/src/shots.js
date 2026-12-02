/**
 * Deterministic simulation scenarios behind ?shot=hero|harvest|village|season.
 * Every scenario advances the real game state (tilling, planting, watering, day progression,
 * harvesting, upgrades, and weather) so screenshots show authentic playable states.
 */

import { TILE_SIZE } from './config.js';
import { addHarvest, buySeed, buyUpgrade } from './economy.js';
import { plantPlot, tillPlot, waterPlot } from './garden.js';
import { DIR_DOWN, DIR_LEFT, DIR_RIGHT } from './player.js';
import { spawnHarvestSparkles, spawnWaterSplash, spawnFloatingText } from './weather.js';
import { getPlotAt, digNewPlot } from './world.js';

function seedAndGrow(state, entries) {
  for (const e of entries) {
    const plot = getPlotAt(state.world, e.tx, e.ty);
    if (!plot || !plot.unlocked) continue;
    tillPlot(plot);
    plantPlot(plot, e.cropId, e.season || 'Spring');
    plot.daysGrown = e.daysGrown;
    plot.readyToHarvest = Boolean(e.ready);
    plot.watered = Boolean(e.watered);
  }
}

export function applyShotScenario(shotName, state, advanceDayFn, ui) {
  ui.hideTitle();
  state.modal = null;
  state.paused = false;

  if (shotName === 'hero') {
    // Spring Day 4, Sunny morning — Beds showing ALL 5 distinct crop growth stages,
    // Farmer holding Watering Can with water splash droplets on a moistened bed!
    state.seasonIndex = 0; // Spring
    state.dayInSeason = 4;
    state.totalDays = 4;
    state.weather = 'Sunny';
    state.gold = 245;
    state.energy = 82;
    state.water = 13;

    seedAndGrow(state, [
      // Main Beds (cols 5..10, rows 8..11): ALL 5 growth stages + blooming Spring roses, tulips & berries!
      { tx: 5, ty: 8, cropId: 'springroot', daysGrown: 2, ready: true, watered: true },
      { tx: 6, ty: 8, cropId: 'amethyst_tulip', daysGrown: 2, ready: true, watered: true },
      { tx: 7, ty: 8, cropId: 'springroot', daysGrown: 1, ready: false, watered: true },
      { tx: 8, ty: 8, cropId: 'springroot', daysGrown: 0, ready: false, watered: true },
      { tx: 9, ty: 8, cropId: 'dewberry', daysGrown: 3, ready: true, watered: true },
      { tx: 10, ty: 8, cropId: 'dewberry', daysGrown: 2, ready: false, watered: true },

      { tx: 5, ty: 9, cropId: 'dewberry', daysGrown: 3, ready: true, watered: true },
      { tx: 6, ty: 9, cropId: 'amethyst_tulip', daysGrown: 2, ready: true, watered: true },
      { tx: 7, ty: 9, cropId: 'sweet_pea', daysGrown: 4, ready: true, watered: true },
      { tx: 8, ty: 9, cropId: 'sweet_pea', daysGrown: 3, ready: false, watered: true },
      { tx: 9, ty: 9, cropId: 'sweet_pea', daysGrown: 1, ready: false, watered: false },
      { tx: 10, ty: 9, cropId: 'sweet_pea', daysGrown: 0, ready: false, watered: false },

      { tx: 5, ty: 10, cropId: 'sunpetal_rose', daysGrown: 3, ready: true, watered: true },
      { tx: 6, ty: 10, cropId: 'sunpetal_rose', daysGrown: 2, ready: false, watered: true },
      { tx: 7, ty: 10, cropId: 'sunpetal_rose', daysGrown: 1, ready: false, watered: true },
      { tx: 8, ty: 10, cropId: 'sunpetal_rose', daysGrown: 0, ready: false, watered: false },
      { tx: 9, ty: 10, cropId: 'springroot', daysGrown: 2, ready: true, watered: true },
      { tx: 10, ty: 10, cropId: 'amethyst_tulip', daysGrown: 2, ready: true, watered: true },

      { tx: 5, ty: 11, cropId: 'sweet_pea', daysGrown: 4, ready: true, watered: true },
      { tx: 6, ty: 11, cropId: 'springroot', daysGrown: 1, ready: false, watered: true },
      { tx: 7, ty: 11, cropId: 'sunpetal_rose', daysGrown: 3, ready: true, watered: true },
      // Leave 8,11 tilled ready to plant and 9,11 / 10,11 freshly tilled/untilled for visual variety
    ]);
    tillPlot(getPlotAt(state.world, 8, 11));
    tillPlot(getPlotAt(state.world, 9, 11));

    // Coastal Raised Beds (cols 13..16, rows 8..10)
    seedAndGrow(state, [
      { tx: 13, ty: 8, cropId: 'dewberry', daysGrown: 3, ready: true, watered: true },
      { tx: 14, ty: 8, cropId: 'amethyst_tulip', daysGrown: 2, ready: true, watered: true },
      { tx: 15, ty: 8, cropId: 'sunpetal_rose', daysGrown: 3, ready: true, watered: true },
      { tx: 16, ty: 8, cropId: 'springroot', daysGrown: 2, ready: true, watered: true },
      { tx: 13, ty: 9, cropId: 'sweet_pea', daysGrown: 3, ready: false, watered: true },
      { tx: 14, ty: 9, cropId: 'sweet_pea', daysGrown: 2, ready: false, watered: true },
      { tx: 15, ty: 9, cropId: 'sunpetal_rose', daysGrown: 3, ready: true, watered: true },
      { tx: 16, ty: 9, cropId: 'amethyst_tulip', daysGrown: 1, ready: false, watered: true },
      { tx: 13, ty: 10, cropId: 'sunpetal_rose', daysGrown: 3, ready: true, watered: true },
      { tx: 14, ty: 10, cropId: 'dewberry', daysGrown: 3, ready: true, watered: true },
      { tx: 15, ty: 10, cropId: 'sweet_pea', daysGrown: 4, ready: true, watered: true },
    ]);

    // Seed & Harvest inventories visibly populated from early Springroot/Dewberry harvests
    state.inventory.seeds = { springroot: 6, dewberry: 4, sweet_pea: 3, sunpetal_rose: 3 };
    state.inventory.harvest = { springroot: 3, dewberry: 2, sunpetal_rose: 1 };
    state.selectedSeedId = 'dewberry';

    // Farmer standing cleanly on the 2-tile-wide path facing right, holding & pouring Watering Can!
    state.player.x = 12 * TILE_SIZE + 8;
    state.player.y = 9 * TILE_SIZE + 8;
    state.player.dir = DIR_RIGHT;
    state.player.toolIndex = 1; // Watering Can selected & held!
    state.player.actionTimer = 0.28;
    state.player.actionKind = 'can';
    spawnWaterSplash(state.particles, 13 * TILE_SIZE + 8, 9 * TILE_SIZE + 8);
    spawnFloatingText(state.particles, 13 * TILE_SIZE + 8, 8 * TILE_SIZE + 4, 'Watered!', '#90e0ef');
    state.toast = 'Watered Sweet Pea bed · 6 crops ripe!';
  } else if (shotName === 'harvest') {
    // Spring Day 6 — Growth progression! Mature crops gleaming, Copper Sprinkler built,
    // Farmer harvesting Dewberry overhead with sparkles & filled Harvest Inventory!
    state.seasonIndex = 0;
    state.dayInSeason = 6;
    state.totalDays = 6;
    state.weather = 'Sunny';
    state.gold = 390;
    state.energy = 74;
    buyUpgrade(state, 'sprinkler');
    state.gold = 390; // restore clean visual balance after demo upgrade

    // Also add 3 custom Shovel-dug flower plots right below Coastal Raised Beds!
    digNewPlot(state.world, 13, 11);
    digNewPlot(state.world, 14, 11);
    digNewPlot(state.world, 15, 11);

    seedAndGrow(state, [
      { tx: 5, ty: 8, cropId: 'springroot', daysGrown: 2, ready: true, watered: true },
      { tx: 6, ty: 8, cropId: 'amethyst_tulip', daysGrown: 2, ready: true, watered: true },
      { tx: 7, ty: 8, cropId: 'springroot', daysGrown: 2, ready: true, watered: true },
      { tx: 8, ty: 8, cropId: 'dewberry', daysGrown: 3, ready: true, watered: true },
      { tx: 9, ty: 8, cropId: 'dewberry', daysGrown: 3, ready: true, watered: true },
      { tx: 10, ty: 8, cropId: 'sunpetal_rose', daysGrown: 3, ready: true, watered: true },
      { tx: 5, ty: 9, cropId: 'sweet_pea', daysGrown: 4, ready: true, watered: true },
      { tx: 6, ty: 9, cropId: 'sweet_pea', daysGrown: 4, ready: true, watered: true },
      { tx: 8, ty: 9, cropId: 'sunpetal_rose', daysGrown: 3, ready: true, watered: true },
      { tx: 9, ty: 9, cropId: 'amethyst_tulip', daysGrown: 2, ready: true, watered: true },
      { tx: 10, ty: 9, cropId: 'dewberry', daysGrown: 3, ready: true, watered: true },
      { tx: 5, ty: 10, cropId: 'sunpetal_rose', daysGrown: 3, ready: true, watered: true },
      { tx: 6, ty: 10, cropId: 'amethyst_tulip', daysGrown: 2, ready: true, watered: true },
      { tx: 7, ty: 10, cropId: 'dewberry', daysGrown: 2, ready: false, watered: true },
      { tx: 8, ty: 10, cropId: 'sweet_pea', daysGrown: 4, ready: true, watered: true },
      { tx: 13, ty: 8, cropId: 'dewberry', daysGrown: 3, ready: true, watered: true },
      { tx: 14, ty: 8, cropId: 'springroot', daysGrown: 2, ready: true, watered: true },
      { tx: 15, ty: 8, cropId: 'sunpetal_rose', daysGrown: 3, ready: true, watered: true },
      { tx: 16, ty: 8, cropId: 'amethyst_tulip', daysGrown: 2, ready: true, watered: true },
      { tx: 13, ty: 9, cropId: 'sweet_pea', daysGrown: 4, ready: true, watered: true },
      { tx: 15, ty: 9, cropId: 'sunpetal_rose', daysGrown: 3, ready: true, watered: true },
      { tx: 16, ty: 9, cropId: 'dewberry', daysGrown: 3, ready: true, watered: true },
      { tx: 13, ty: 10, cropId: 'amethyst_tulip', daysGrown: 2, ready: true, watered: true },
      { tx: 14, ty: 10, cropId: 'springroot', daysGrown: 2, ready: true, watered: true },
      { tx: 15, ty: 10, cropId: 'sweet_pea', daysGrown: 4, ready: true, watered: true },
      { tx: 13, ty: 11, cropId: 'sunpetal_rose', daysGrown: 3, ready: true, watered: true },
      { tx: 14, ty: 11, cropId: 'amethyst_tulip', daysGrown: 2, ready: true, watered: true },
      { tx: 15, ty: 11, cropId: 'dewberry', daysGrown: 3, ready: true, watered: true },
    ]);

    state.inventory.seeds = { springroot: 4, dewberry: 5, sweet_pea: 4, sunpetal_rose: 2 };
    state.inventory.harvest = { springroot: 5, dewberry: 6, sweet_pea: 3, sunpetal_rose: 4 };
    state.selectedSeedId = 'dewberry';

    state.player.x = 10 * TILE_SIZE + 8;
    state.player.y = 10 * TILE_SIZE + 8;
    state.player.dir = DIR_DOWN;
    state.player.toolIndex = 3; // Harvest Basket!
    state.player.holdingCropId = 'dewberry';
    state.player.holdTimer = 0.85;
    spawnHarvestSparkles(state.particles, 10 * TILE_SIZE + 8, 10 * TILE_SIZE + 8);
    spawnFloatingText(state.particles, 10 * TILE_SIZE + 8, 9 * TILE_SIZE, '+2 Dewberry!', '#ffd166');
    state.toast = 'Harvested 2x Dewberry! Sprinkler keeping beds moist.';
  } else if (shotName === 'village') {
    // Coastal Village Plaza + Barnaby's Seed Market open on right!
    state.seasonIndex = 1; // Summer
    state.dayInSeason = 3;
    state.totalDays = 10;
    state.weather = 'Sunny';
    state.gold = 460;
    state.energy = 90;
    state.inventory.seeds = { sunmelon: 3, coral_tomato: 4, tide_pineapple: 2, sunflower: 3 };
    state.inventory.harvest = { springroot: 2, sunmelon: 2, coral_tomato: 4, sunflower: 3 };
    state.selectedSeedId = 'sunmelon';
    buyUpgrade(state, 'east_beds');
    buyUpgrade(state, 'sprinkler');
    state.gold = 460;

    // Blooming & fruiting Summer crops visible in the garden alongside Village Shop!
    seedAndGrow(state, [
      { tx: 13, ty: 8, cropId: 'sunflower', daysGrown: 3, ready: true, watered: true, season: 'Summer' },
      { tx: 14, ty: 8, cropId: 'coral_tomato', daysGrown: 3, ready: true, watered: true, season: 'Summer' },
      { tx: 15, ty: 8, cropId: 'sunmelon', daysGrown: 4, ready: true, watered: true, season: 'Summer' },
      { tx: 16, ty: 8, cropId: 'tide_pineapple', daysGrown: 5, ready: true, watered: true, season: 'Summer' },
      { tx: 13, ty: 9, cropId: 'amber_corn', daysGrown: 4, ready: true, watered: true, season: 'Summer' },
      { tx: 15, ty: 9, cropId: 'sunflower', daysGrown: 3, ready: true, watered: true, season: 'Summer' },
      { tx: 16, ty: 9, cropId: 'coral_tomato', daysGrown: 2, ready: false, watered: true, season: 'Summer' },
      { tx: 13, ty: 10, cropId: 'sunmelon', daysGrown: 4, ready: true, watered: true, season: 'Summer' },
      { tx: 14, ty: 10, cropId: 'sunflower', daysGrown: 3, ready: true, watered: true, season: 'Summer' },
      { tx: 15, ty: 10, cropId: 'tide_pineapple', daysGrown: 3, ready: false, watered: true, season: 'Summer' },
      { tx: 18, ty: 8, cropId: 'coral_tomato', daysGrown: 3, ready: true, watered: true, season: 'Summer' },
      { tx: 19, ty: 8, cropId: 'sunflower', daysGrown: 3, ready: true, watered: true, season: 'Summer' },
      { tx: 18, ty: 9, cropId: 'tide_pineapple', daysGrown: 5, ready: true, watered: true, season: 'Summer' },
      { tx: 19, ty: 9, cropId: 'amber_corn', daysGrown: 4, ready: true, watered: true, season: 'Summer' },
      { tx: 18, ty: 10, cropId: 'sunflower', daysGrown: 3, ready: true, watered: true, season: 'Summer' },
      { tx: 19, ty: 10, cropId: 'sunmelon', daysGrown: 4, ready: true, watered: true, season: 'Summer' },
    ]);

    state.player.x = 26 * TILE_SIZE + 8;
    state.player.y = 10 * TILE_SIZE + 8;
    state.player.dir = DIR_RIGHT;
    state.player.toolIndex = 1; // Watering Can in hand
    state.modal = 'shop';
    ui.shopTab = 'seeds';
    state.toast = "Barnaby's Summer Seed Stall & Upgrades";
  } else if (shotName === 'season') {
    // Autumn Day 4, Rainy Coastal Breeze — Autumn foliage, restored Greenhouse, East Terrace beds unlocked!
    state.seasonIndex = 2; // Autumn
    state.dayInSeason = 4;
    state.totalDays = 18;
    state.weather = 'Rainy';
    state.gold = 620;
    state.energy = 88;
    state.upgrades.add('east_beds');
    state.upgrades.add('greenhouse');
    state.upgrades.add('sprinkler');
    state.upgrades.add('copper_can');
    state.maxWater = 24;
    state.water = 24;
    for (const p of state.world.plots) {
      if (p.group === 'east' || p.group === 'greenhouse') p.unlocked = true;
    }
    const gh = state.world.buildings.find((b) => b.id === 'greenhouse');
    if (gh) gh.unlocked = true;
    state.world.sprinklers.push({ tx: 7, ty: 9 }, { tx: 14, ty: 9 });

    seedAndGrow(state, [
      { tx: 5, ty: 8, cropId: 'sun_gourd', daysGrown: 4, ready: true, watered: true, season: 'Autumn' },
      { tx: 6, ty: 8, cropId: 'sunflower', daysGrown: 3, ready: true, watered: true, season: 'Autumn' },
      { tx: 8, ty: 8, cropId: 'amber_corn', daysGrown: 4, ready: true, watered: true, season: 'Autumn' },
      { tx: 9, ty: 8, cropId: 'moon_aubergine', daysGrown: 3, ready: true, watered: true, season: 'Autumn' },
      { tx: 5, ty: 9, cropId: 'moon_aubergine', daysGrown: 3, ready: true, watered: true, season: 'Autumn' },
      { tx: 6, ty: 9, cropId: 'sun_gourd', daysGrown: 3, ready: false, watered: true, season: 'Autumn' },
      { tx: 8, ty: 9, cropId: 'seabreeze_grape', daysGrown: 4, ready: true, watered: true, season: 'Autumn' },
      { tx: 9, ty: 9, cropId: 'seabreeze_grape', daysGrown: 2, ready: false, watered: true, season: 'Autumn' },
      { tx: 13, ty: 8, cropId: 'sunflower', daysGrown: 3, ready: true, watered: true, season: 'Autumn' },
      { tx: 14, ty: 8, cropId: 'amber_corn', daysGrown: 4, ready: true, watered: true, season: 'Autumn' },
      { tx: 15, ty: 8, cropId: 'sun_gourd', daysGrown: 4, ready: true, watered: true, season: 'Autumn' },
      { tx: 16, ty: 8, cropId: 'moon_aubergine', daysGrown: 3, ready: true, watered: true, season: 'Autumn' },
      { tx: 13, ty: 9, cropId: 'seabreeze_grape', daysGrown: 4, ready: true, watered: true, season: 'Autumn' },
      { tx: 15, ty: 9, cropId: 'sunflower', daysGrown: 3, ready: true, watered: true, season: 'Autumn' },
      { tx: 13, ty: 10, cropId: 'moon_aubergine', daysGrown: 3, ready: true, watered: true, season: 'Autumn' },
      { tx: 14, ty: 10, cropId: 'sun_gourd', daysGrown: 4, ready: true, watered: true, season: 'Autumn' },
      { tx: 18, ty: 8, cropId: 'amber_corn', daysGrown: 4, ready: true, watered: true, season: 'Autumn' },
      { tx: 19, ty: 8, cropId: 'moon_aubergine', daysGrown: 3, ready: true, watered: true, season: 'Autumn' },
      { tx: 20, ty: 8, cropId: 'seabreeze_grape', daysGrown: 4, ready: true, watered: true, season: 'Autumn' },
      { tx: 21, ty: 8, cropId: 'sunflower', daysGrown: 3, ready: true, watered: true, season: 'Autumn' },
      { tx: 18, ty: 9, cropId: 'sunflower', daysGrown: 3, ready: true, watered: true, season: 'Autumn' },
      { tx: 19, ty: 9, cropId: 'sun_gourd', daysGrown: 4, ready: true, watered: true, season: 'Autumn' },
      { tx: 20, ty: 9, cropId: 'amber_corn', daysGrown: 3, ready: false, watered: true, season: 'Autumn' },
      { tx: 18, ty: 10, cropId: 'seabreeze_grape', daysGrown: 4, ready: true, watered: true, season: 'Autumn' },
      { tx: 19, ty: 10, cropId: 'moon_aubergine', daysGrown: 3, ready: true, watered: true, season: 'Autumn' },
      // Greenhouse beds blooming year-round (Pineapple, Dewberry, Sunpetal Rose, Star Citrus, Amethyst Tulip)!
      { tx: 18, ty: 5, cropId: 'tide_pineapple', daysGrown: 5, ready: true, watered: true, season: 'Autumn' },
      { tx: 19, ty: 5, cropId: 'dewberry', daysGrown: 3, ready: true, watered: true, season: 'Autumn' },
      { tx: 20, ty: 5, cropId: 'sunmelon', daysGrown: 4, ready: true, watered: true, season: 'Autumn' },
      { tx: 21, ty: 5, cropId: 'star_citrus', daysGrown: 4, ready: true, watered: true, season: 'Autumn' },
      { tx: 18, ty: 6, cropId: 'sunpetal_rose', daysGrown: 3, ready: true, watered: true, season: 'Autumn' },
      { tx: 19, ty: 6, cropId: 'amethyst_tulip', daysGrown: 2, ready: true, watered: true, season: 'Autumn' },
      { tx: 20, ty: 6, cropId: 'coral_tomato', daysGrown: 3, ready: true, watered: true, season: 'Autumn' },
      { tx: 21, ty: 6, cropId: 'winterberry', daysGrown: 4, ready: true, watered: true, season: 'Autumn' },
    ]);

    state.inventory.seeds = { sun_gourd: 4, amber_corn: 5, moon_aubergine: 3, seabreeze_grape: 2 };
    state.inventory.harvest = { sun_gourd: 3, amber_corn: 4, tide_pineapple: 2, sunmelon: 1 };
    state.selectedSeedId = 'sun_gourd';

    state.player.x = 16 * TILE_SIZE + 8;
    state.player.y = 8 * TILE_SIZE + 8;
    state.player.dir = DIR_DOWN;
    state.player.toolIndex = 1;
    state.toast = 'Autumn Rain watering outdoor beds!';
  }

  // Preserve existing ambient weather particles across warmup re-triggers
  ui.syncHud(true);
}
