/**
 * Core configuration, palette moods, seasonal calendar, and progression constants
 * for SUNPETAL COVE — Echoes of the Seasons.
 */

export const TILE_SIZE = 16;
export const VIEW_WIDTH = 480;
export const VIEW_HEIGHT = 270;

export const WORLD_COLS = 40;
export const WORLD_ROWS = 24;

export const DAYS_PER_SEASON = 7;
export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];

export const WEATHER_TYPES = ['Sunny', 'Cloudy', 'Rainy', 'Windy', 'Stormy'];

export const TOOLS = [
  { id: 'hoe', key: '1', name: 'Hoe', desc: 'Till soil beds (or clear grass into new plots)' },
  { id: 'can', key: '2', name: 'Watering Can', desc: 'Water tilled beds and crops' },
  { id: 'seed', key: '3', name: 'Seed Bag', desc: 'Plant selected seeds (Q to cycle)' },
  { id: 'basket', key: '4', name: 'Harvest Basket', desc: 'Harvest mature crops' },
  { id: 'shovel', key: '5', name: 'Shovel', desc: 'Dig new soil plots on grass (Shift+Click removes empty custom bed)' },
];

export const SEASON_THEMES = {
  Spring: {
    label: 'Spring',
    skyTint: 'rgba(255, 245, 210, 0.05)',
    waterTop: '#3cb9c9',
    waterDeep: '#228fa8',
    petalColor: '#ffb3c6',
    treeRowOffset: 0,
    grassCol: 11,
    grassRow: 12,
    grassAltCol: 14,
    grassAltRow: 12,
    dirtOriginCol: 15,
    dirtOriginRow: 7,
  },
  Summer: {
    label: 'Summer',
    skyTint: 'rgba(255, 215, 130, 0.09)',
    waterTop: '#2ec4d6',
    waterDeep: '#1a7ca3',
    petalColor: '#ffe066',
    treeRowOffset: 0,
    grassCol: 11,
    grassRow: 12,
    grassAltCol: 15,
    grassAltRow: 12,
    dirtOriginCol: 15,
    dirtOriginRow: 7,
  },
  Autumn: {
    label: 'Autumn',
    skyTint: 'rgba(232, 135, 68, 0.12)',
    waterTop: '#3699ab',
    waterDeep: '#1e6b85',
    petalColor: '#ff7f50',
    treeRowOffset: 5,
    grassCol: 0,
    grassRow: 12,
    grassAltCol: 2,
    grassAltRow: 12,
    dirtOriginCol: 4,
    dirtOriginRow: 7,
  },
  Winter: {
    label: 'Winter',
    skyTint: 'rgba(175, 215, 255, 0.14)',
    waterTop: '#4c99b8',
    waterDeep: '#2b6787',
    petalColor: '#e8f7ff',
    treeRowOffset: 11,
    grassCol: 0,
    grassRow: 19,
    grassAltCol: 2,
    grassAltRow: 19,
    dirtOriginCol: 4,
    dirtOriginRow: 14,
  },
};

export const UPGRADES = [
  {
    id: 'copper_can',
    name: 'Copper Watering Can',
    cost: 120,
    desc: 'Holds 24 water charges and waters 2x1 tiles ahead.',
    badge: 'Tool',
  },
  {
    id: 'golden_can',
    name: 'Sunpetal Watering Can',
    cost: 280,
    requires: 'copper_can',
    desc: 'Holds 40 charges and waters a wide 3-tile coastal arc.',
    badge: 'Tool',
  },
  {
    id: 'seed_pouch',
    name: 'Botanist Seed Pouch',
    cost: 100,
    desc: 'Expands max per-seed stack from 20 to 60 and cuts seed costs 10%.',
    badge: 'Pouch',
  },
  {
    id: 'rich_compost',
    name: 'Coral Kelp Compost',
    cost: 140,
    desc: 'Soil retains moisture longer; 25% chance for bonus double harvest.',
    badge: 'Soil',
  },
  {
    id: 'east_beds',
    name: 'Expand East Terrace Beds',
    cost: 160,
    desc: 'Clears driftwood to unlock 12 fertile raised garden beds.',
    badge: 'Land',
  },
  {
    id: 'sprinkler',
    name: 'Tidal Copper Sprinkler',
    cost: 180,
    desc: 'Auto-waters central 3x3 garden beds every sunrise.',
    badge: 'Auto',
  },
  {
    id: 'greenhouse',
    name: 'Coastal Glass Greenhouse',
    cost: 360,
    desc: 'Restores the glasshouse so any season crop grows year-round.',
    badge: 'Build',
  },
];

export const INITIAL_STATE = {
  gold: 180,
  energy: 100,
  maxEnergy: 100,
  water: 16,
  maxWater: 16,
  dayInSeason: 1,
  seasonIndex: 0,
  year: 1,
  totalDays: 1,
  timeMinutes: 480, // 8:00 AM
  score: 0,
};
