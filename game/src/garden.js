/**
 * Garden plot & crop lifecycle simulation for SUNPETAL COVE.
 * Manages soil states, watering persistence, rain/sprinkler irrigation,
 * multi-stage botanical growth, and harvesting.
 */

import { CROP_BY_ID, isCropInSeason } from './crops.js';

export const PLOT_LOCKED = 'locked';
export const PLOT_EMPTY = 'empty';
export const PLOT_TILLED = 'tilled';

/**
 * Create a single plot state object.
 */
export function createPlot(tx, ty, group, options = {}) {
  return {
    tx,
    ty,
    group, // 'main' | 'coastal' | 'east' | 'greenhouse' | 'custom'
    custom: Boolean(options.custom),
    inGreenhouse: Boolean(options.inGreenhouse),
    unlocked: options.unlocked !== false,
    tilled: Boolean(options.tilled),
    watered: Boolean(options.watered),
    composted: Boolean(options.composted),
    moistureCarry: options.moistureCarry || 0, // extra days of moisture retention
    cropId: options.cropId || null,
    daysGrown: options.daysGrown || 0,
    readyToHarvest: Boolean(options.readyToHarvest),
    withered: false,
    popTimer: 0, // visual pop animation timer on plant/water/harvest
  };
}

/**
 * Compute visual growth stage (0..4) for a planted crop.
 * Stage 0: newly planted seeds
 * Stage 1: small sprout
 * Stage 2: developing plant
 * Stage 3: mature budding plant
 * Stage 4: harvest-ready with colorful produce
 */
export function getCropStage(plot) {
  if (!plot || !plot.cropId) return -1;
  if (plot.readyToHarvest) return 4;
  const crop = CROP_BY_ID[plot.cropId];
  if (!crop) return 0;
  if (plot.daysGrown <= 0) return 0;
  const ratio = plot.daysGrown / Math.max(1, crop.growthDays);
  if (ratio >= 1) return 4;
  if (ratio >= 0.65) return 3;
  if (ratio >= 0.35) return 2;
  return 1;
}

/**
 * Till an unlocked empty plot.
 */
export function tillPlot(plot) {
  if (!plot || !plot.unlocked) return { ok: false, reason: 'Locked driftwood terrace — unlock in Shop!' };
  if (plot.cropId) return { ok: false, reason: 'A crop is already growing here.' };
  if (plot.tilled) return { ok: false, reason: 'Already tilled into soft garden soil.' };
  plot.tilled = true;
  plot.popTimer = 0.25;
  return { ok: true };
}

/**
 * Water a tilled or planted plot.
 */
export function waterPlot(plot, hasCompostUpgrade = false) {
  if (!plot || !plot.unlocked) return { ok: false, reason: 'Plot is locked.' };
  if (!plot.tilled && !plot.cropId) return { ok: false, reason: 'Till soil with Hoe [1] before watering.' };
  const already = plot.watered;
  plot.watered = true;
  if (hasCompostUpgrade || plot.composted) {
    plot.moistureCarry = Math.max(plot.moistureCarry, 1);
  }
  plot.popTimer = 0.25;
  return { ok: true, already };
}

/**
 * Plant a seed into a tilled empty plot.
 */
export function plantPlot(plot, cropId, seasonName) {
  if (!plot || !plot.unlocked) return { ok: false, reason: 'Locked plot.' };
  if (!plot.tilled) return { ok: false, reason: 'Till the soil with Hoe [1] first.' };
  if (plot.cropId) return { ok: false, reason: 'Something is already planted here.' };
  const crop = CROP_BY_ID[cropId];
  if (!crop) return { ok: false, reason: 'Unknown seed.' };
  if (!isCropInSeason(crop, seasonName, plot.inGreenhouse)) {
    return {
      ok: false,
      reason: `${crop.name} grows in ${crop.seasons.join('/')} (or inside the Greenhouse).`,
    };
  }
  plot.cropId = cropId;
  plot.daysGrown = 0;
  plot.readyToHarvest = false;
  plot.withered = false;
  plot.popTimer = 0.3;
  return { ok: true };
}

/**
 * Harvest a mature crop; handles single-harvest and repeat-harvest regrow rules.
 */
export function harvestPlot(plot, hasCompostUpgrade = false, rng = Math.random) {
  if (!plot || !plot.cropId) return { ok: false, reason: 'Nothing planted here.' };
  if (!plot.readyToHarvest) return { ok: false, reason: 'Crop is still growing — keep watering!' };
  const crop = CROP_BY_ID[plot.cropId];
  if (!crop) return { ok: false, reason: 'Invalid crop.' };

  let yieldCount = 1;
  if ((hasCompostUpgrade || plot.composted) && rng() < 0.28) {
    yieldCount = 2;
  }

  const harvestedCropId = plot.cropId;
  if (crop.regrowDays > 0) {
    // Repeat-harvest crops step back to developing/mature stage and keep producing!
    plot.readyToHarvest = false;
    plot.daysGrown = Math.max(1, crop.growthDays - crop.regrowDays);
  } else {
    plot.cropId = null;
    plot.daysGrown = 0;
    plot.readyToHarvest = false;
    // Soil remains tilled so player can smoothly replant!
  }
  plot.popTimer = 0.35;
  return { ok: true, cropId: harvestedCropId, count: yieldCount, regrowing: crop.regrowDays > 0 };
}

/**
 * Advance all plots cleanly at the start of a new day.
 * - Watered crops (or crops watered by overnight rain / sprinkler) grow +1 day.
 * - Moisture carries between days if composted / rich soil.
 * - Out-of-season outdoor crops wither when season changes unless in Greenhouse.
 */
export function advanceGardenDay(plots, { seasonName, isRainy, sprinklers = [], hasCompostUpgrade = false }) {
  let grownCount = 0;
  let newlyMature = 0;
  let witheredCount = 0;

  // Sprinkler 3x3 irrigation zones
  const sprinklerSet = new Set();
  for (const sp of sprinklers) {
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        sprinklerSet.add(`${sp.tx + dx},${sp.ty + dy}`);
      }
    }
  }

  for (const plot of plots) {
    if (!plot.unlocked) continue;
    const key = `${plot.tx},${plot.ty}`;
    const autoWatered = isRainy || sprinklerSet.has(key);

    if (plot.cropId) {
      const crop = CROP_BY_ID[plot.cropId];
      if (!crop || !isCropInSeason(crop, seasonName, plot.inGreenhouse)) {
        // Off-season outdoor crop clears gracefully at season rollover
        plot.cropId = null;
        plot.daysGrown = 0;
        plot.readyToHarvest = false;
        plot.withered = false;
        witheredCount++;
      } else if (plot.watered || autoWatered) {
        if (!plot.readyToHarvest) {
          plot.daysGrown += 1;
          grownCount++;
          if (plot.daysGrown >= crop.growthDays) {
            plot.readyToHarvest = true;
            newlyMature++;
          }
        }
      }
    }

    // Water retention carry-over into the new morning
    if (autoWatered) {
      plot.watered = true;
    } else if (plot.watered && (plot.moistureCarry > 0 || hasCompostUpgrade)) {
      if (plot.moistureCarry > 0) {
        plot.moistureCarry -= 1;
        plot.watered = true;
      } else {
        plot.watered = false;
      }
    } else {
      plot.watered = false;
    }
  }

  return { grownCount, newlyMature, witheredCount };
}
