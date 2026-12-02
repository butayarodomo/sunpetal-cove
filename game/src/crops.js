/**
 * Botanical crop database for SUNPETAL COVE — Echoes of the Seasons.
 * Sprite rows and columns map to game/assets/crops/farming_crops_16x16.png (16x16 grid, 12x10).
 * Each crop has an icon tile and 5 visually distinct growth stages (0..4).
 */

export const CROPS = [
  // SPRING
  {
    id: 'springroot',
    name: 'Springroot',
    seasons: ['Spring'],
    growthDays: 2,
    regrowDays: 0,
    seedCost: 18,
    sellPrice: 46,
    sheetRow: 0,
    side: 'left', // cols 0=icon, 5->1 = stages 1..5
    rarity: 'Common',
    desc: 'Crisp lavender-tipped coastal turnip prized for quick spring harvests.',
  },
  {
    id: 'dewberry',
    name: 'Dewberry',
    seasons: ['Spring'],
    growthDays: 3,
    regrowDays: 2,
    seedCost: 36,
    sellPrice: 54,
    sheetRow: 6,
    side: 'left',
    rarity: 'Repeat',
    desc: 'Sweet scarlet island berries that keep producing every 2 days.',
  },
  {
    id: 'sweet_pea',
    name: 'Sweet Pea',
    seasons: ['Spring'],
    growthDays: 4,
    regrowDays: 2,
    seedCost: 42,
    sellPrice: 64,
    sheetRow: 1,
    side: 'left',
    rarity: 'Repeat',
    desc: 'Climbing coastal snap-pea vine trained on cedar garden trellises.',
  },
  {
    id: 'sunpetal_rose',
    name: 'Sunpetal Rose',
    seasons: ['Spring'],
    growthDays: 3,
    regrowDays: 0,
    seedCost: 30,
    sellPrice: 78,
    sheetRow: 0,
    side: 'right',
    rarity: 'Floral',
    desc: 'Velvet coastal rose beloved by Sunpetal Cove villagers.',
  },

  // SUMMER
  {
    id: 'sunmelon',
    name: 'Sunmelon',
    seasons: ['Summer'],
    growthDays: 4,
    regrowDays: 0,
    seedCost: 52,
    sellPrice: 135,
    sheetRow: 2,
    side: 'right',
    rarity: 'Prized',
    desc: 'Juicy emerald-striped island melon packed with sea-breeze sweetness.',
  },
  {
    id: 'coral_tomato',
    name: 'Coral Tomato',
    seasons: ['Summer'],
    growthDays: 3,
    regrowDays: 2,
    seedCost: 44,
    sellPrice: 68,
    sheetRow: 2,
    side: 'left',
    rarity: 'Repeat',
    desc: 'Sun-ripened reef tomatoes that regrow continuously through summer.',
  },
  {
    id: 'tide_pineapple',
    name: 'Tide Pineapple',
    seasons: ['Summer'],
    growthDays: 5,
    regrowDays: 0,
    seedCost: 68,
    sellPrice: 175,
    sheetRow: 4,
    side: 'left',
    rarity: 'Tropical',
    desc: 'Golden crown jewel of tropical coastal gardens.',
  },
  {
    id: 'sunflower',
    name: 'Sunpetal Bloom',
    seasons: ['Summer', 'Autumn'],
    growthDays: 3,
    regrowDays: 0,
    seedCost: 34,
    sellPrice: 92,
    sheetRow: 9,
    side: 'right',
    rarity: 'Floral',
    desc: 'Radiant golden blossom that turns toward the coastal sun.',
  },

  // AUTUMN
  {
    id: 'sun_gourd',
    name: 'Sun Gourd',
    seasons: ['Autumn'],
    growthDays: 4,
    regrowDays: 0,
    seedCost: 56,
    sellPrice: 145,
    sheetRow: 8,
    side: 'left',
    rarity: 'Prized',
    desc: 'Bright tangerine autumn gourd bursting with warm honey flavor.',
  },
  {
    id: 'amber_corn',
    name: 'Amber Corn',
    seasons: ['Autumn', 'Summer'],
    growthDays: 4,
    regrowDays: 2,
    seedCost: 48,
    sellPrice: 74,
    sheetRow: 9,
    side: 'left',
    rarity: 'Repeat',
    desc: 'Golden coastal maize stalks offering multiple harvest waves.',
  },
  {
    id: 'moon_aubergine',
    name: 'Moon Aubergine',
    seasons: ['Autumn'],
    growthDays: 3,
    regrowDays: 0,
    seedCost: 40,
    sellPrice: 108,
    sheetRow: 3,
    side: 'left',
    rarity: 'Common',
    desc: 'Glossy twilight-purple eggplant thriving in crisp autumn mist.',
  },
  {
    id: 'seabreeze_grape',
    name: 'Sea-Breeze Grape',
    seasons: ['Autumn'],
    growthDays: 4,
    regrowDays: 2,
    seedCost: 60,
    sellPrice: 94,
    sheetRow: 5,
    side: 'right',
    rarity: 'Repeat',
    desc: 'Trellised coastal grapevines producing sweet violet clusters.',
  },

  // WINTER
  {
    id: 'frost_tuber',
    name: 'Frost Tuber',
    seasons: ['Winter'],
    growthDays: 3,
    regrowDays: 0,
    seedCost: 32,
    sellPrice: 88,
    sheetRow: 7,
    side: 'left',
    rarity: 'Hardy',
    desc: 'Hearty russet tuber that sweetens in brisk winter sea winds.',
  },
  {
    id: 'star_citrus',
    name: 'Star Citrus',
    seasons: ['Winter'],
    growthDays: 4,
    regrowDays: 0,
    seedCost: 58,
    sellPrice: 152,
    sheetRow: 3,
    side: 'right',
    rarity: 'Tropical',
    desc: 'Bright fragrant yuzu citrus shrub that fruits during winter.',
  },
  {
    id: 'amethyst_tulip',
    name: 'Amethyst Tulip',
    seasons: ['Winter', 'Spring'],
    growthDays: 2,
    regrowDays: 0,
    seedCost: 26,
    sellPrice: 72,
    sheetRow: 1,
    side: 'right',
    rarity: 'Floral',
    desc: 'Velvet violet bloom prized at winter harbor festivals.',
  },
  {
    id: 'winterberry',
    name: 'Winterberry',
    seasons: ['Winter'],
    growthDays: 4,
    regrowDays: 2,
    seedCost: 54,
    sellPrice: 86,
    sheetRow: 7,
    side: 'right',
    rarity: 'Repeat',
    desc: 'Scarlet evergreen berry shrub resilient against winter frost.',
  },
];

export const CROP_BY_ID = Object.fromEntries(CROPS.map((c) => [c.id, c]));

/** Returns exact 16x16 sprite rectangle for a crop's harvest icon or growth stage (0..4). */
export function getCropSpriteRect(crop, stageIndex) {
  const baseCol = crop.side === 'left' ? 0 : 6;
  const row = crop.sheetRow;
  if (stageIndex === 'icon') {
    // Row 7 right has a seed bag in col 6; use mature fruit icon from col 7 or coral tomato fallback
    const iconCol = crop.id === 'winterberry' ? 7 : baseCol;
    return { sx: iconCol * 16, sy: row * 16, sw: 16, sh: 16 };
  }
  // Stage 0 (newly planted seeds) is col baseCol+5, Stage 4 (harvest-ready) is col baseCol+1
  const clamped = Math.max(0, Math.min(4, stageIndex));
  const stageCol = baseCol + (5 - clamped);
  return { sx: stageCol * 16, sy: row * 16, sw: 16, sh: 16 };
}

export function isCropInSeason(crop, seasonName, inGreenhouse) {
  return Boolean(inGreenhouse || crop.seasons.includes(seasonName));
}
