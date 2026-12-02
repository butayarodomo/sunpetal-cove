/**
 * Weather simulation and atmospheric particles for SUNPETAL COVE.
 * Rainy and Stormy days automatically irrigate outdoor crops.
 */

import { SEASON_THEMES, TILE_SIZE, VIEW_WIDTH, VIEW_HEIGHT } from './config.js';

const SEASON_WEIGHTS = {
  Spring: [
    ['Sunny', 0.48],
    ['Cloudy', 0.18],
    ['Rainy', 0.24],
    ['Windy', 0.10],
  ],
  Summer: [
    ['Sunny', 0.56],
    ['Windy', 0.16],
    ['Cloudy', 0.10],
    ['Rainy', 0.10],
    ['Stormy', 0.08],
  ],
  Autumn: [
    ['Sunny', 0.34],
    ['Windy', 0.30],
    ['Cloudy', 0.20],
    ['Rainy', 0.16],
  ],
  Winter: [
    ['Cloudy', 0.32],
    ['Sunny', 0.30],
    ['Windy', 0.24],
    ['Rainy', 0.08],
    ['Stormy', 0.06],
  ],
};

export function rollWeather(seasonName, rng = Math.random) {
  const table = SEASON_WEIGHTS[seasonName] || SEASON_WEIGHTS.Spring;
  let roll = rng();
  for (const [weather, prob] of table) {
    roll -= prob;
    if (roll <= 0) return weather;
  }
  return table[0][0];
}

export function isWetWeather(weather) {
  return weather === 'Rainy' || weather === 'Stormy';
}

export function createParticleSystem() {
  return {
    weatherParticles: [],
    fxParticles: [],
    floatingTexts: [],
  };
}

export function spawnWaterSplash(particles, worldX, worldY) {
  for (let i = 0; i < 8; i++) {
    const angle = -Math.PI * 0.15 - Math.random() * Math.PI * 0.7;
    const speed = 18 + Math.random() * 24;
    particles.fxParticles.push({
      x: worldX + (Math.random() - 0.5) * 6,
      y: worldY - 2,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 6,
      gravity: 95,
      life: 0.42 + Math.random() * 0.16,
      maxLife: 0.58,
      color: i % 2 === 0 ? '#90e0ef' : '#4ea8de',
      size: 2,
    });
  }
}

export function spawnSoilBurst(particles, worldX, worldY, color = '#8c5a32') {
  for (let i = 0; i < 6; i++) {
    const angle = -Math.PI * 0.1 - Math.random() * Math.PI * 0.8;
    const speed = 16 + Math.random() * 20;
    particles.fxParticles.push({
      x: worldX,
      y: worldY,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      gravity: 110,
      life: 0.35 + Math.random() * 0.15,
      maxLife: 0.5,
      color,
      size: 2,
    });
  }
}

export function spawnHarvestSparkles(particles, worldX, worldY, color = '#ffd166') {
  for (let i = 0; i < 12; i++) {
    const angle = (Math.PI * 2 * i) / 12 + Math.random() * 0.3;
    const speed = 14 + Math.random() * 22;
    particles.fxParticles.push({
      x: worldX,
      y: worldY - 4,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 12,
      gravity: 25,
      life: 0.6 + Math.random() * 0.25,
      maxLife: 0.85,
      color: i % 3 === 0 ? '#fff3b0' : color,
      size: i % 2 === 0 ? 2 : 1,
    });
  }
}

export function spawnFloatingText(particles, worldX, worldY, text, color = '#fff3b0') {
  particles.floatingTexts.push({
    x: worldX,
    y: worldY - 12,
    text,
    color,
    life: 1.25,
    maxLife: 1.25,
  });
}

export function updateParticles(particles, dt, weather, seasonName, camX, camY) {
  // Update FX particles
  for (let i = particles.fxParticles.length - 1; i >= 0; i--) {
    const p = particles.fxParticles[i];
    p.life -= dt;
    if (p.life <= 0) {
      particles.fxParticles.splice(i, 1);
      continue;
    }
    p.vy += (p.gravity || 0) * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }

  // Update floating feedback texts
  for (let i = particles.floatingTexts.length - 1; i >= 0; i--) {
    const f = particles.floatingTexts[i];
    f.life -= dt;
    f.y -= 12 * dt;
    if (f.life <= 0) particles.floatingTexts.splice(i, 1);
  }

  // Maintain ambient weather particles inside viewport
  const targetCount =
    weather === 'Stormy' ? 85 :
    weather === 'Rainy' ? 55 :
    weather === 'Windy' ? 24 :
    seasonName === 'Winter' ? 28 : 10;

  while (particles.weatherParticles.length < targetCount) {
    const isRain = weather === 'Rainy' || weather === 'Stormy';
    particles.weatherParticles.push({
      x: camX + Math.random() * (VIEW_WIDTH + 60) - 30,
      y: camY - Math.random() * VIEW_HEIGHT,
      vx: isRain ? (weather === 'Stormy' ? -55 : -24) : (weather === 'Windy' ? -42 : -12),
      vy: isRain ? (weather === 'Stormy' ? 220 : 175) : (18 + Math.random() * 14),
      kind: isRain ? 'rain' : (seasonName === 'Winter' ? 'snow' : 'petal'),
      phase: Math.random() * Math.PI * 2,
    });
  }
  if (particles.weatherParticles.length > targetCount) {
    particles.weatherParticles.length = targetCount;
  }

  const theme = SEASON_THEMES[seasonName] || SEASON_THEMES.Spring;
  for (const w of particles.weatherParticles) {
    w.phase += dt * 3;
    w.x += (w.vx + (w.kind === 'petal' ? Math.sin(w.phase) * 14 : 0)) * dt;
    w.y += w.vy * dt;
    w.color = w.kind === 'rain' ? '#a2e3f5' : theme.petalColor;
    if (w.y > camY + VIEW_HEIGHT + 12 || w.x < camX - 40) {
      w.x = camX + Math.random() * (VIEW_WIDTH + 40);
      w.y = camY - TILE_SIZE * Math.random() * 2;
    }
  }
}
