/**
 * Game entrypoint and loop orchestrator for SUNPETAL COVE — Echoes of the Seasons.
 */

import { DAYS_PER_SEASON, INITIAL_STATE, SEASONS, TILE_SIZE, TOOLS, VIEW_HEIGHT, VIEW_WIDTH } from './config.js';
import { CROP_BY_ID } from './crops.js';
import { loadAllImages } from './assets.js';
import { AudioManager } from './audio.js';
import { createInventory, getNonZeroSeeds } from './economy.js';
import { advanceGardenDay, getCropStage } from './garden.js';
import { createInputController } from './input.js';
import { createPlayer, getSelectedTool, updatePlayer } from './player.js';
import { renderGame } from './renderer.js';
import { loadGameIntoState, saveGame } from './save.js';
import { applyShotScenario } from './shots.js';
import { GameUI } from './ui.js';
import { createInitialQuests, createVillagers, updateVillagers } from './villagers.js';
import { createParticleSystem, isWetWeather, rollWeather, spawnHarvestSparkles, spawnSoilBurst, updateParticles } from './weather.js';
import { buildWorld } from './world.js';

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_WIDTH;
canvas.height = VIEW_HEIGHT;

function createFreshState(images, audio) {
  const world = buildWorld();
  // Pre-till 4 welcoming starter garden tiles in front of the cottage so the player immediately sees the garden layout
  for (let tx = 6; tx <= 9; tx++) {
    const plot = world.plotMap.get(`${tx},9`);
    if (plot) plot.tilled = true;
  }

  return {
    images,
    audio,
    world,
    player: createPlayer(7, 7),
    villagers: createVillagers(),
    quests: createInitialQuests(),
    inventory: createInventory(),
    particles: createParticleSystem(),
    upgrades: new Set(),
    camera: { x: 0, y: 0 },
    gold: INITIAL_STATE.gold,
    totalEarned: 0,
    totalHarvested: 0,
    energy: INITIAL_STATE.energy,
    maxEnergy: INITIAL_STATE.maxEnergy,
    water: INITIAL_STATE.water,
    maxWater: INITIAL_STATE.maxWater,
    dayInSeason: INITIAL_STATE.dayInSeason,
    seasonIndex: INITIAL_STATE.seasonIndex,
    year: INITIAL_STATE.year,
    totalDays: INITIAL_STATE.totalDays,
    timeMinutes: INITIAL_STATE.timeMinutes,
    weather: 'Sunny',
    selectedSeedId: 'springroot',
    toast: 'Welcome to Sunpetal Cove! Dig plots [5], Till [1], Plant [3], Water [2], Harvest [4].',
    dialogue: null,
    modal: null,
    paused: false,
    dayFade: 0,
    time: 0,
  };
}

let state = null;
let ui = null;
let input = null;

function selectTool(index) {
  if (!state) return;
  state.player.toolIndex = Math.max(0, Math.min(TOOLS.length - 1, index));
  state.audio.playSfx('ui', 0.25);
  const tool = getSelectedTool(state.player);
  state.toast = `${tool.name} selected — ${tool.desc}`;
  ui.syncHud(true);
}

function cycleSeed() {
  if (!state) return;
  const owned = getNonZeroSeeds(state.inventory);
  if (owned.length === 0) {
    state.toast = 'No seeds in pouch! Open Shop [B] to buy seeds.';
    ui.syncHud(true);
    return;
  }
  const curIdx = owned.findIndex((x) => x.crop.id === state.selectedSeedId);
  const next = owned[(curIdx + 1) % owned.length];
  state.selectedSeedId = next.crop.id;
  state.player.toolIndex = 2; // Seed Bag
  state.audio.playSfx('ui', 0.25);
  state.toast = `Selected ${next.crop.name} Seeds (${next.count} left).`;
  ui.syncHud(true);
}

function endDay() {
  if (!state) return;
  state.dayFade = 0.9;
  state.dayInSeason += 1;
  state.totalDays += 1;
  if (state.dayInSeason > DAYS_PER_SEASON) {
    state.dayInSeason = 1;
    state.seasonIndex = (state.seasonIndex + 1) % SEASONS.length;
    if (state.seasonIndex === 0) state.year += 1;
  }
  const seasonName = SEASONS[state.seasonIndex];
  state.weather = rollWeather(seasonName);
  state.energy = state.maxEnergy;
  state.timeMinutes = 480;

  const isRainy = isWetWeather(state.weather);
  const summary = advanceGardenDay(state.world.plots, {
    seasonName,
    isRainy,
    sprinklers: state.world.sprinklers,
    hasCompostUpgrade: state.upgrades.has('rich_compost'),
  });

  if (summary.grownCount > 0 || summary.newlyMature > 0) {
    let fxCount = 0;
    for (const p of state.world.plots) {
      if (!p.cropId || fxCount >= 8) continue;
      const wx = p.tx * TILE_SIZE + 8;
      const wy = p.ty * TILE_SIZE + 8;
      if (p.readyToHarvest) {
        spawnHarvestSparkles(state.particles, wx, wy);
      } else {
        spawnSoilBurst(state.particles, wx, wy, '#70e000');
      }
      fxCount++;
    }
  }

  state.audio.setWeather(state.weather);
  state.audio.playSfx(isRainy ? 'water' : 'quest', 0.35);

  const notes = [`Sunrise · ${seasonName} Day ${state.dayInSeason} (${state.weather})`];
  if (isRainy) notes.push('Rain watered outdoor beds!');
  if (summary.newlyMature > 0) notes.push(`${summary.newlyMature} crop(s) ready to harvest!`);
  else if (summary.grownCount > 0) notes.push(`${summary.grownCount} crop(s) grew!`);
  state.toast = notes.join(' · ');

  saveGame(state);
  ui.syncHud(true);
}

function stepGame(dt) {
  if (!state) return;
  state.time += dt;
  state.timeMinutes += dt * 4;
  if (state.dayFade > 0) state.dayFade = Math.max(0, state.dayFade - dt * 2.1);
  if (state.dialogue && state.dialogue.timer > 0) {
    state.dialogue.timer = Math.max(0, state.dialogue.timer - dt);
  }

  for (const plot of state.world.plots) {
    if (plot.popTimer > 0) plot.popTimer = Math.max(0, plot.popTimer - dt);
  }

  if (!state.paused && !state.modal) {
    updatePlayer(state.player, dt, input, state.world, state.audio);
  }
  updateVillagers(state.villagers, dt, state.time);

  // Island dog companion trots gently along southern cottage lawn
  if (state.world.dog) {
    const d = state.world.dog;
    d.x += d.vx * dt;
    if (d.x > 10.5 * TILE_SIZE) {
      d.vx = -10;
      d.dir = -1;
    } else if (d.x < 5.2 * TILE_SIZE) {
      d.vx = 10;
      d.dir = 1;
    }
  }

  const seasonName = SEASONS[state.seasonIndex];
  updateParticles(state.particles, dt, state.weather, seasonName, state.camera.x, state.camera.y);
  ui.syncHud(false);
}

async function init() {
  const images = await loadAllImages();
  const audio = new AudioManager();

  state = createFreshState(images, audio);
  ui = new GameUI(state, {
    startNewGame: () => {
      state = createFreshState(images, audio);
      ui.setState(state);
      input.setState(state);
      ui.hideTitle();
      audio.unlock();
      audio.setWeather(state.weather);
      ui.syncHud(true);
    },
    continueGame: () => {
      state = createFreshState(images, audio);
      loadGameIntoState(state);
      ui.setState(state);
      input.setState(state);
      ui.hideTitle();
      audio.unlock();
      audio.setWeather(state.weather);
      ui.syncHud(true);
    },
    selectTool,
    cycleSeed,
    endDay,
    openModal: (k) => ui.openModal(k),
    toggleModal: (k) => ui.toggleModal(k),
    togglePause: () => ui.togglePause(),
    toggleMute: () => {
      audio.unlock();
      audio.toggleMute();
      ui.syncHud(true);
    },
    syncHud: () => ui.syncHud(true),
  });
  input = createInputController(canvas, state, {
    selectTool,
    cycleSeed,
    endDay,
    openModal: (k) => ui.openModal(k),
    toggleModal: (k) => ui.toggleModal(k),
    togglePause: () => ui.togglePause(),
    toggleMute: () => {
      audio.unlock();
      audio.toggleMute();
      ui.syncHud(true);
    },
    syncHud: () => ui.syncHud(true),
  });

  // Check deterministic shot mode for screenshots / QA
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (shot) {
    applyShotScenario(shot, state, endDay, ui);
    // Warm up ambient loops (villagers, dog, weather particles) then re-trigger shot FX so particles & tool poses render vividly!
    for (let i = 0; i < 40; i++) stepGame(1 / 30);
    applyShotScenario(shot, state, endDay, ui);
    stepGame(1 / 30);
    renderGame(ctx, state);
  } else {
    ui.syncHud(true);
  }

  let lastTs = performance.now();
  function frame(ts) {
    const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
    lastTs = ts;
    if (ui.el.titleOverlay?.classList.contains('hidden')) {
      stepGame(dt);
    } else {
      state.time += dt;
      updateParticles(state.particles, dt, state.weather, SEASONS[state.seasonIndex], state.camera.x, state.camera.y);
    }
    renderGame(ctx, state);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // Deterministic QA hooks for Playwright playtest verification
  window.advanceTime = (ms) => {
    const steps = Math.max(1, Math.round(ms / (1000 / 60)));
    for (let i = 0; i < steps; i++) stepGame(1 / 60);
    renderGame(ctx, state);
  };
  window.render_game_to_text = () => {
    const planted = state.world.plots
      .filter((p) => p.cropId)
      .map((p) => ({
        tx: p.tx,
        ty: p.ty,
        crop: CROP_BY_ID[p.cropId]?.name || p.cropId,
        stage: getCropStage(p),
        watered: p.watered,
        ready: p.readyToHarvest,
      }));
    return JSON.stringify({
      season: SEASONS[state.seasonIndex],
      day: state.dayInSeason,
      year: state.year,
      weather: state.weather,
      gold: state.gold,
      energy: state.energy,
      water: state.water,
      maxWater: state.maxWater,
      tool: getSelectedTool(state.player).id,
      selectedSeed: state.selectedSeedId,
      playerTile: { tx: Math.floor(state.player.x / TILE_SIZE), ty: Math.floor(state.player.y / TILE_SIZE) },
      camera: { x: state.camera.x, y: state.camera.y },
      seeds: state.inventory.seeds,
      harvest: state.inventory.harvest,
      planted,
      plantedCount: planted.length,
      readyCount: planted.filter((p) => p.ready).length,
      tilledCount: state.world.plots.filter((p) => p.tilled).length,
      modal: state.modal,
    });
  };
  window.__SUNPETAL = { getState: () => state, endDay, selectTool, cycleSeed };
}

init();
