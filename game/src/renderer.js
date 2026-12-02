/**
 * Pixel-art Canvas 2D renderer for SUNPETAL COVE — Echoes of the Seasons.
 * Uses integer-friendly nearest-neighbor rendering, Y-sorted entity depth,
 * seasonal foliage/ground switching, animated coastal water, and held tools.
 */

import { SEASONS, SEASON_THEMES, TILE_SIZE, VIEW_HEIGHT, VIEW_WIDTH } from './config.js';
import { CROP_BY_ID, getCropSpriteRect } from './crops.js';
import { getCropStage } from './garden.js';
import { DIR_DOWN, DIR_LEFT, DIR_RIGHT, DIR_UP, getFacingTile, getSelectedTool } from './player.js';
import { canDigPlotAt, getPlotAt, TERRAIN } from './world.js';

export function renderGame(ctx, state) {
  const { images, world, player, villagers, particles, time, weather } = state;
  const seasonName = SEASONS[state.seasonIndex];
  const theme = SEASON_THEMES[seasonName] || SEASON_THEMES.Spring;

  ctx.imageSmoothingEnabled = false;

  // Camera centered on player, clamped neatly to island boundaries
  const worldW = world.cols * TILE_SIZE;
  const worldH = world.rows * TILE_SIZE;
  let camX = Math.round(player.x - VIEW_WIDTH / 2);
  let camY = Math.round(player.y - VIEW_HEIGHT / 2);
  camX = Math.max(0, Math.min(worldW - VIEW_WIDTH, camX));
  camY = Math.max(0, Math.min(worldH - VIEW_HEIGHT, camY));

  state.camera.x = camX;
  state.camera.y = camY;

  ctx.save();
  ctx.fillStyle = theme.waterDeep;
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.translate(-camX, -camY);

  // 1. Terrain & Coastal Water
  drawTerrainLayer(ctx, images, world, theme, time, camX, camY);

  // 2. Planting Bed Soil Tiles & Moisture State
  drawGardenBedsLayer(ctx, images, world, seasonName, time);

  // 3. Target Tile Highlight Reticle
  drawTargetReticle(ctx, state);

  // 4. Wild Flowers (underfoot layer)
  drawFlowers(ctx, images, world, time, weather);

  // 5. Y-Sorted World Entities (Buildings, Props, Crops, Sprinklers, Fences, Trees, NPCs, Dog, Player)
  const renderables = collectRenderables(state, seasonName, theme);
  renderables.sort((a, b) => a.sortY - b.sortY);
  for (const item of renderables) {
    item.draw(ctx);
  }

  // 6. Particle FX & Weather Particles & Floating Text
  drawParticles(ctx, particles);

  // 7. World-Space Speech Bubble if talking to villager
  if (state.dialogue && state.dialogue.timer > 0) {
    // Rendered crisply via HUD dialogue box too; add tiny icon over speaker if nearby
  }

  ctx.restore();

  // 8. Atmospheric Daylight / Seasonal / Rain Lighting Overlay
  drawAtmosphereOverlay(ctx, state, theme);
}

function drawTile(ctx, img, col, row, dx, dy, w = 16, h = 16) {
  if (!img) return;
  ctx.drawImage(img, col * 16, row * 16, w, h, Math.round(dx), Math.round(dy), w, h);
}

function drawTerrainLayer(ctx, images, world, theme, time, camX, camY) {
  const minC = Math.max(0, Math.floor(camX / TILE_SIZE) - 1);
  const maxC = Math.min(world.cols - 1, Math.ceil((camX + VIEW_WIDTH) / TILE_SIZE) + 1);
  const minR = Math.max(0, Math.floor(camY / TILE_SIZE) - 1);
  const maxR = Math.min(world.rows - 1, Math.ceil((camY + VIEW_HEIGHT) / TILE_SIZE) + 1);

  for (let r = minR; r <= maxR; r++) {
    for (let c = minC; c <= maxC; c++) {
      const cell = world.terrain[r][c];
      const x = c * TILE_SIZE;
      const y = r * TILE_SIZE;

      if (cell === TERRAIN.WATER) {
        drawTile(ctx, images.ninjaTiles, 20, 7, x, y);
        // Animated coastal wave crest & shoreline foam
        const above = world.terrain[r - 1]?.[c];
        if (above && above !== TERRAIN.WATER && above !== TERRAIN.WOOD_DOCK) {
          drawTile(ctx, images.ninjaTiles, 20, 6, x, y);
          const waveShift = Math.sin(time * 2.4 + c * 0.9) * 1.4;
          ctx.fillStyle = 'rgba(235, 252, 255, 0.72)';
          ctx.fillRect(x + 2, y + 6 + Math.round(waveShift), 12, 2);
        } else {
          // Subtle sparkling ocean ripples
          const sparkle = Math.sin(time * 2.2 + c * 1.7 + r * 1.1);
          if (sparkle > 0.78) {
            ctx.fillStyle = 'rgba(220, 250, 255, 0.55)';
            ctx.fillRect(x + 4, y + 7, 5, 1);
          }
        }
        continue;
      }

      if (cell === TERRAIN.SAND) {
        const alt = (c + r) % 4 === 0 ? 1 : 0;
        drawTile(ctx, images.floorTiles, alt, 5, x, y);
        // Scattered cozy seashells
        if ((c * 7 + r * 13) % 19 === 0) {
          ctx.fillStyle = '#ffe5d9';
          ctx.fillRect(x + 6, y + 8, 3, 2);
          ctx.fillStyle = '#f4a261';
          ctx.fillRect(x + 7, y + 8, 1, 1);
        }
        continue;
      }

      if (cell === TERRAIN.WOOD_DOCK) {
        drawTile(ctx, images.ninjaTiles, 20, 7, x, y);
        drawTile(ctx, images.ninjaTiles, 24 + (c % 2), 8, x, y);
        continue;
      }

      // Grass base underneath paths and soil
      const isAlt = (c * 3 + r * 5) % 7 === 0;
      const gCol = isAlt ? theme.grassAltCol : theme.grassCol;
      const gRow = isAlt ? theme.grassAltRow : theme.grassRow;
      drawTile(ctx, images.floorTiles, gCol, gRow, x, y);

      if (cell === TERRAIN.PATH) {
        // Warm sandy-cobble garden footpath (clean, high contrast against green grass & dark beds)
        ctx.fillStyle = '#d9b98b';
        ctx.fillRect(x, y, 16, 16);
        ctx.fillStyle = '#c49d6c';
        ctx.fillRect(x + 2, y + 2, 5, 4);
        ctx.fillRect(x + 9, y + 8, 5, 4);
        ctx.fillStyle = '#ebd2aa';
        ctx.fillRect(x + 3, y + 3, 3, 2);
        ctx.fillRect(x + 10, y + 9, 3, 2);
        ctx.fillRect(x + 3, y + 11, 4, 2);
      }
    }
  }
}

function drawGardenBedsLayer(ctx, images, world, seasonName, time) {
  for (const plot of world.plots) {
    const x = plot.tx * TILE_SIZE;
    const y = plot.ty * TILE_SIZE;

    if (!plot.unlocked) {
      // Locked east terrace or greenhouse plot: wooden border with driftwood look
      ctx.fillStyle = 'rgba(92, 54, 28, 0.28)';
      ctx.fillRect(x + 1, y + 1, 14, 14);
      ctx.strokeStyle = 'rgba(92, 54, 28, 0.45)';
      ctx.strokeRect(x + 1.5, y + 1.5, 13, 13);
      if (plot.group === 'east' && (plot.tx + plot.ty) % 3 === 0) {
        ctx.fillStyle = '#8c5a32';
        ctx.fillRect(x + 4, y + 6, 8, 3);
      }
      continue;
    }

    // Unlocked planting bed soil tile
    if (plot.inGreenhouse) {
      ctx.fillStyle = '#5e3c24';
      ctx.fillRect(x, y, 16, 16);
      ctx.strokeStyle = '#64dfdf';
      ctx.strokeRect(x + 0.5, y + 0.5, 15, 15);
    }

    // Base soil frame
    ctx.fillStyle = plot.tilled ? (plot.watered ? '#4a2c18' : '#7f4f2b') : '#9c6b43';
    ctx.fillRect(x + 1, y + 1, 14, 14);

    // Subtle wooden/stone raised bed rim
    ctx.fillStyle = plot.watered ? '#382010' : '#58351c';
    ctx.fillRect(x, y, 16, 1);
    ctx.fillRect(x, y + 15, 16, 1);
    ctx.fillRect(x, y, 1, 16);
    ctx.fillRect(x + 15, y, 1, 16);

    if (plot.tilled) {
      // Crisp tilled soil ridges
      ctx.fillStyle = plot.watered ? '#351e0f' : '#663c1e';
      ctx.fillRect(x + 2, y + 4, 12, 2);
      ctx.fillRect(x + 2, y + 8, 12, 2);
      ctx.fillRect(x + 2, y + 12, 12, 2);
      if (plot.watered) {
        // Moist glistening sheen
        ctx.fillStyle = 'rgba(100, 210, 240, 0.25)';
        ctx.fillRect(x + 3, y + 3, 4, 1);
        ctx.fillRect(x + 9, y + 10, 4, 1);
      }
    } else {
      // Untilled fertile loam texture
      ctx.fillStyle = '#b07d52';
      ctx.fillRect(x + 4, y + 5, 2, 2);
      ctx.fillRect(x + 10, y + 10, 2, 2);
    }

    // Compost flecks if enriched
    if (plot.composted) {
      ctx.fillStyle = '#6ab04c';
      ctx.fillRect(x + 2, y + 2, 2, 1);
      ctx.fillRect(x + 12, y + 13, 2, 1);
    }

    // Ready-to-harvest golden ground glow
    if (plot.readyToHarvest) {
      const pulse = 0.25 + 0.18 * Math.sin(time * 4.5 + plot.tx + plot.ty);
      ctx.fillStyle = `rgba(255, 224, 102, ${pulse.toFixed(2)})`;
      ctx.fillRect(x + 1, y + 1, 14, 14);
    }
  }
}

function drawTargetReticle(ctx, state) {
  const { player, world, time } = state;
  const facing = getFacingTile(player);
  let tx = facing.tx;
  let ty = facing.ty;
  const tool = getSelectedTool(player);
  const aheadPlot = getPlotAt(world, tx, ty);
  const aheadDiggable = (tool.id === 'shovel' || tool.id === 'hoe') && !aheadPlot && canDigPlotAt(world, tx, ty).ok;
  if (!aheadPlot && !aheadDiggable && getPlotAt(world, facing.underTx, facing.underTy)) {
    tx = facing.underTx;
    ty = facing.underTy;
  }
  const plot = getPlotAt(world, tx, ty);
  const canDig = (tool.id === 'shovel' || tool.id === 'hoe') && !plot && canDigPlotAt(world, tx, ty).ok;
  if (!plot && !canDig && world.terrain[ty]?.[tx] !== TERRAIN.WATER) return;

  const x = tx * TILE_SIZE;
  const y = ty * TILE_SIZE;
  const alpha = 0.65 + 0.25 * Math.sin(time * 6);
  ctx.strokeStyle = tool.id === 'can'
    ? `rgba(144, 224, 239, ${alpha})`
    : canDig
      ? `rgba(167, 243, 208, ${alpha})`
      : `rgba(255, 243, 176, ${alpha})`;
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, 15, 15);

  if (canDig) {
    // Plus indicator shows where Shovel / Hoe adds a new soil plot
    ctx.fillStyle = `rgba(216, 243, 220, ${alpha})`;
    ctx.fillRect(x + 6, y + 7, 4, 2);
    ctx.fillRect(x + 7, y + 6, 2, 4);
    return;
  }

  if (plot && plot.cropId) {
    const crop = CROP_BY_ID[plot.cropId];
    if (crop) {
      const ratio = plot.readyToHarvest ? 1 : Math.min(1, plot.daysGrown / Math.max(1, crop.growthDays));
      ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
      ctx.fillRect(x + 2, y + 13, 12, 2);
      ctx.fillStyle = plot.readyToHarvest ? '#ffd166' : '#6ee7b7';
      ctx.fillRect(x + 2, y + 13, Math.max(2, Math.round(12 * ratio)), 2);
      if (!plot.watered && !plot.readyToHarvest) {
        ctx.fillStyle = '#073b4c';
        ctx.fillRect(x + 12, y + 1, 3, 4);
        ctx.fillStyle = '#90e0ef';
        ctx.fillRect(x + 13, y + 2, 1, 2);
      }
    }
  }
}

function drawFlowers(ctx, images, world, time, weather) {
  const windAmp = weather === 'Windy' || weather === 'Stormy' ? 1.5 : 0.6;
  for (const f of world.flowers) {
    const x = f.tx * TILE_SIZE;
    const y = f.ty * TILE_SIZE + Math.round(Math.sin(time * 2.5 + f.tx) * windAmp * 0.4);
    if (f.kind === 'daisy') drawTile(ctx, images.ninjaTiles, 1, 8, x, y);
    else if (f.kind === 'sunflower') drawTile(ctx, images.ninjaTiles, 3, 15, x, y);
    else drawTile(ctx, images.ninjaTiles, 20, 29, x, y);
  }
}

function collectRenderables(state, seasonName, theme) {
  const { images, world, player, villagers, time, weather } = state;
  const list = [];

  // Buildings
  for (const b of world.buildings) {
    const x = b.tx * TILE_SIZE;
    const y = b.ty * TILE_SIZE;
    const sortY = (b.ty + b.th) * TILE_SIZE;
    list.push({
      sortY,
      draw: (c) => {
        if (b.kind === 'cottage_orange' && images.ninjaTiles) {
          c.drawImage(images.ninjaTiles, 0, 0, 64, 48, x, y, 64, 48);
        } else if (b.kind === 'cottage_sand' && images.ninjaTiles) {
          c.drawImage(images.ninjaTiles, 128, 0, 64, 48, x, y, 64, 48);
        } else if (b.kind === 'cottage_red' && images.ninjaTiles) {
          c.drawImage(images.ninjaTiles, 192, 0, 64, 48, x, y, 64, 48);
        } else if (b.kind === 'greenhouse') {
          if (b.unlocked && images.greenhouse) {
            c.drawImage(images.greenhouse, x, y);
          } else if (images.greenhouseRuined) {
            c.drawImage(images.greenhouseRuined, x, y);
          }
        }
      },
    });
  }

  // Props
  for (const p of world.props) {
    const x = p.tx * TILE_SIZE;
    const y = p.ty * TILE_SIZE;
    const sortY = (p.ty + p.th) * TILE_SIZE;
    list.push({
      sortY,
      draw: (c) => {
        if (p.kind === 'well' && images.tinyTown) {
          c.drawImage(images.tinyTown, 8 * 16, 7 * 16, 16, 32, x, y, 16, 32);
        } else if (p.kind === 'shipping_bin' && images.shippingBin) {
          c.drawImage(images.shippingBin, x, y - 3);
        } else if (p.kind === 'compost_bin' && images.compostBin) {
          c.drawImage(images.compostBin, x, y);
        } else if (p.kind === 'beehive' && images.tinyTown) {
          c.drawImage(images.tinyTown, 10 * 16, 7 * 16, 16, 16, x, y, 16, 16);
        } else if (p.kind === 'sign' && images.tinyTown) {
          c.drawImage(images.tinyTown, 11 * 16, 6 * 16, 16, 16, x, y, 16, 16);
        } else if (p.kind === 'cart' && images.ninjaTiles) {
          c.drawImage(images.ninjaTiles, 7 * 16, 8 * 16, 32, 32, x, y, 32, 32);
        } else if (p.kind === 'boat' && images.ninjaTiles) {
          const bob = Math.round(Math.sin(time * 2 + p.tx) * 1.2);
          c.drawImage(images.ninjaTiles, 26 * 16, 10 * 16, 32, 16, x, y + bob, 32, 16);
        }
      },
    });
  }

  // Fences (connected horizontal rails & connected vertical posts)
  for (let i = 0; i < world.fences.length; i++) {
    const f = world.fences[i];
    const x = f.tx * TILE_SIZE;
    const y = f.ty * TILE_SIZE;
    list.push({
      sortY: y + 14,
      draw: (c) => {
        if (!images.tinyTown) return;
        if (f.dir === 'v') {
          const hasUp = world.fences.some((o) => o.dir === 'v' && o.tx === f.tx && o.ty === f.ty - 1);
          const hasDown = world.fences.some((o) => o.dir === 'v' && o.tx === f.tx && o.ty === f.ty + 1);
          const row = !hasUp ? 3 : !hasDown ? 5 : 4;
          c.drawImage(images.tinyTown, 11 * 16, row * 16, 16, 16, x, y, 16, 16);
        } else {
          const hasLeft = world.fences.some((o) => o.dir === 'h' && o.ty === f.ty && o.tx === f.tx - 1);
          const hasRight = world.fences.some((o) => o.dir === 'h' && o.ty === f.ty && o.tx === f.tx + 1);
          const col = !hasLeft ? 8 : !hasRight ? 10 : 9;
          c.drawImage(images.tinyTown, col * 16, 6 * 16, 16, 16, x, y, 16, 16);
        }
      },
    });
  }

  // Sprinklers
  for (const sp of world.sprinklers) {
    const x = sp.tx * TILE_SIZE;
    const y = sp.ty * TILE_SIZE;
    list.push({
      sortY: y + 14,
      draw: (c) => {
        if (images.sprinklerObj) c.drawImage(images.sprinklerObj, x, y);
      },
    });
  }

  // Crops (ALL 5 distinct stages!)
  for (const plot of world.plots) {
    if (!plot.cropId) continue;
    const crop = CROP_BY_ID[plot.cropId];
    if (!crop) continue;
    const stage = getCropStage(plot);
    const rect = getCropSpriteRect(crop, stage);
    const x = plot.tx * TILE_SIZE;
    const y = plot.ty * TILE_SIZE;
    const sway = (weather === 'Windy' || weather === 'Stormy' ? 1.4 : 0.4) * Math.sin(time * 3 + plot.tx * 0.7);
    const bounce = plot.popTimer > 0 ? -Math.sin((plot.popTimer / 0.3) * Math.PI) * 3 : 0;

    list.push({
      sortY: y + 15,
      draw: (c) => {
        if (!images.crops) return;
        c.drawImage(
          images.crops,
          rect.sx,
          rect.sy,
          rect.sw,
          rect.sh,
          Math.round(x + (stage >= 2 ? sway * 0.5 : 0)),
          Math.round(y - 2 + bounce),
          16,
          16
        );
        // Harvest-ready floating star sparkle
        if (plot.readyToHarvest && Math.sin(time * 5 + plot.tx * 2 + plot.ty) > 0.35) {
          c.fillStyle = '#fff3b0';
          c.fillRect(x + 11, y - 3, 2, 2);
        }
      },
    });
  }

  // Trees & Tropical Coconut Palms
  const windSway = weather === 'Windy' || weather === 'Stormy' ? 1.8 : 0.7;
  for (const t of world.trees) {
    const x = t.tx * TILE_SIZE;
    const y = t.ty * TILE_SIZE;
    const sortY = (t.ty + t.th) * TILE_SIZE - 2;
    list.push({
      sortY,
      draw: (c) => {
        const sway = Math.round(Math.sin(time * 1.8 + t.tx) * windSway * 0.6);
        if (t.kind === 'palm' && images.palmTree) {
          c.drawImage(images.palmTree, x + sway, y - 4);
        } else if (images.ninjaTiles) {
          // Verified 32x32 complete self-contained single-tree bounds in ninja_adventure_tileset.png
          if (seasonName === 'Autumn') {
            c.drawImage(images.ninjaTiles, 4 * 16, 16 * 16, 32, 32, x + sway * 0.5, y, 32, 32);
          } else if (seasonName === 'Winter') {
            c.drawImage(images.ninjaTiles, 0, 22 * 16, 32, 32, x + sway * 0.5, y, 32, 32);
          } else if (t.kind === 'pine') {
            c.drawImage(images.ninjaTiles, 6 * 16, 10 * 16, 32, 32, x + sway * 0.5, y, 32, 32);
          } else {
            c.drawImage(images.ninjaTiles, 0, 10 * 16, 32, 32, x + sway * 0.5, y, 32, 32);
          }
        }
      },
    });
  }

  // Island Dog Companion
  if (world.dog) {
    list.push({
      sortY: world.dog.y + 7,
      draw: (c) => {
        if (!images.dog) return;
        const frame = Math.floor(time * 4) % 2;
        c.save();
        c.translate(Math.round(world.dog.x), Math.round(world.dog.y));
        if (world.dog.dir < 0) c.scale(-1, 1);
        c.drawImage(images.dog, frame * 16, 0, 16, 16, -8, -10, 16, 16);
        c.restore();
      },
    });
  }

  // Villagers
  for (const v of villagers) {
    list.push({
      sortY: v.y + 7,
      draw: (c) => {
        const sheet = images[v.spriteKey];
        if (images.shadow) c.drawImage(images.shadow, Math.round(v.x - 6), Math.round(v.y + 3));
        if (sheet) {
          const row = Math.floor(v.walkPhase || 0) % 4;
          c.drawImage(sheet, v.dir * 16, row * 16, 16, 16, Math.round(v.x - 8), Math.round(v.y - 10), 16, 16);
        }
        // Subtle quest/shop indicator above villager
        if (v.action === 'open_quests' || v.action === 'open_shop') {
          const bob = Math.round(Math.sin(time * 4 + v.x) * 1);
          c.fillStyle = '#141013';
          c.fillRect(Math.round(v.x - 3), Math.round(v.y - 18 + bob), 6, 6);
          c.fillStyle = v.action === 'open_shop' ? '#ffd166' : '#64dfdf';
          c.fillRect(Math.round(v.x - 2), Math.round(v.y - 17 + bob), 4, 4);
        }
      },
    });
  }

  // Player Farmer + Held Watering Can / Harvest Hold-up
  list.push({
    sortY: player.y + 7,
    draw: (c) => {
      if (images.shadow) c.drawImage(images.shadow, Math.round(player.x - 6), Math.round(player.y + 3));

      let row = 0;
      if (player.holdTimer > 0 && player.holdingCropId) {
        row = 6;
      } else if (player.actionTimer > 0) {
        row = 4;
      } else if (player.moving) {
        row = Math.floor(player.walkTime) % 4;
      }

      const col = player.holdTimer > 0 && player.holdingCropId ? 1 : player.dir;
      if (images.farmer) {
        c.drawImage(
          images.farmer,
          col * 16,
          row * 16,
          16,
          16,
          Math.round(player.x - 8),
          Math.round(player.y - 10),
          16,
          16
        );
      }

      // Held harvest produce above head!
      if (player.holdTimer > 0 && player.holdingCropId && images.crops) {
        const crop = CROP_BY_ID[player.holdingCropId];
        if (crop) {
          const rect = getCropSpriteRect(crop, 'icon');
          c.drawImage(
            images.crops,
            rect.sx,
            rect.sy,
            16,
            16,
            Math.round(player.x - 8),
            Math.round(player.y - 25),
            16,
            16
          );
        }
      }

      // Visibly render Watering Can in the farmer's hand whenever selected!
      const tool = getSelectedTool(player);
      if (tool.id === 'can' && !(player.holdTimer > 0)) {
        const pouring = player.actionTimer > 0 && player.actionKind === 'can';
        let sprite = images.canRight;
        let ox = 4;
        let oy = -5;
        if (player.dir === DIR_LEFT) {
          sprite = pouring ? images.canPourLeft : images.canLeft;
          ox = -15;
          oy = -5;
        } else if (player.dir === DIR_RIGHT) {
          sprite = pouring ? images.canPourRight : images.canRight;
          ox = 4;
          oy = -5;
        } else if (player.dir === DIR_DOWN) {
          sprite = images.canDown;
          ox = 3;
          oy = -3;
        } else if (player.dir === DIR_UP) {
          sprite = images.canUp;
          ox = 3;
          oy = -7;
        }
        if (sprite) {
          c.drawImage(sprite, Math.round(player.x + ox), Math.round(player.y + oy));
        }
      }
    },
  });

  return list;
}

function drawParticles(ctx, particles) {
  for (const p of particles.fxParticles) {
    ctx.fillStyle = p.color;
    ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
  }

  for (const w of particles.weatherParticles) {
    ctx.fillStyle = w.color;
    if (w.kind === 'rain') {
      ctx.fillRect(Math.round(w.x), Math.round(w.y), 1, 5);
    } else {
      ctx.fillRect(Math.round(w.x), Math.round(w.y), 2, 2);
    }
  }

  ctx.font = 'bold 7px monospace';
  ctx.textAlign = 'center';
  for (const f of particles.floatingTexts) {
    const alpha = Math.min(1, f.life / 0.5);
    ctx.fillStyle = `rgba(20, 16, 19, ${alpha})`;
    ctx.fillText(f.text, Math.round(f.x) + 1, Math.round(f.y) + 1);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, Math.round(f.x), Math.round(f.y));
  }
  ctx.textAlign = 'left';
}

function drawAtmosphereOverlay(ctx, state, theme) {
  ctx.fillStyle = theme.skyTint;
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

  if (state.weather === 'Rainy') {
    ctx.fillStyle = 'rgba(28, 60, 95, 0.16)';
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  } else if (state.weather === 'Stormy') {
    ctx.fillStyle = 'rgba(18, 32, 60, 0.24)';
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  } else if (state.weather === 'Cloudy') {
    ctx.fillStyle = 'rgba(180, 200, 220, 0.08)';
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  } else if (state.weather === 'Sunny' && state.timeMinutes >= 900) {
    // Warm sunset coastal glow later in the day
    ctx.fillStyle = 'rgba(255, 165, 95, 0.10)';
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  }

  // Clean day transition fade
  if (state.dayFade > 0) {
    ctx.fillStyle = `rgba(16, 22, 34, ${Math.min(0.88, state.dayFade)})`;
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  }
}
