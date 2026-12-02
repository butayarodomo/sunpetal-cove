/**
 * Villagers, seasonal dialogues, and coastal restoration quests for SUNPETAL COVE.
 */

import { TILE_SIZE } from './config.js';
import { CROP_BY_ID } from './crops.js';
import { removeHarvest, addSeed } from './economy.js';

export function createVillagers() {
  return [
    {
      id: 'barnaby',
      name: 'Barnaby',
      role: 'Seed Merchant',
      spriteKey: 'barnaby',
      faceKey: 'faceBarnaby',
      x: 27 * TILE_SIZE + 8,
      y: 8 * TILE_SIZE + 8,
      homeX: 27 * TILE_SIZE + 8,
      homeY: 8 * TILE_SIZE + 8,
      dir: 0,
      action: 'open_shop',
      lines: [
        'Fresh coastal seeds every season! Check the stall whenever you need supplies.',
        'Rainy mornings save your watering can — plan bigger beds ahead of storms!',
        'Kelp compost keeps soil moist into the next day and doubles rare harvests.',
      ],
    },
    {
      id: 'marina',
      name: 'Marina',
      role: 'Coastal Botanist',
      spriteKey: 'marina',
      faceKey: 'faceMarina',
      x: 33 * TILE_SIZE + 8,
      y: 8 * TILE_SIZE + 8,
      homeX: 33 * TILE_SIZE + 8,
      homeY: 8 * TILE_SIZE + 8,
      dir: 0,
      action: 'open_quests',
      lines: [
        'Every blossom brings sea-butterflies back to Sunpetal Cove!',
        'Our old Glasshouse north of the beds just needs repair to grow all seasons.',
        'Have you checked the Garden Journal [J]? The village has work for a green thumb!',
      ],
    },
    {
      id: 'tilly',
      name: 'Tilly',
      role: 'Harbor Florist',
      spriteKey: 'tilly',
      faceKey: 'faceTilly',
      x: 29 * TILE_SIZE + 8,
      y: 12 * TILE_SIZE + 8,
      homeX: 29 * TILE_SIZE + 8,
      homeY: 12 * TILE_SIZE + 8,
      dir: 2,
      action: 'open_quests',
      lines: [
        'Dewberry tarts and Sunpetal bouquets are the talk of the harbor!',
        'Climbing Sweet Peas look lovely along the coastal beds in Spring.',
      ],
    },
    {
      id: 'kai',
      name: 'Kai',
      role: 'Tide Pier Watcher',
      spriteKey: 'kai',
      faceKey: 'faceKai',
      x: 27 * TILE_SIZE + 8,
      y: 16 * TILE_SIZE + 8,
      homeX: 27 * TILE_SIZE + 8,
      homeY: 16 * TILE_SIZE + 8,
      dir: 0,
      action: 'talk',
      lines: [
        'You can dip your watering can right into the cove shoreline or the stone well!',
        'Trade winds shift every 7 days — watch the seasonal calendar before planting.',
      ],
    },
  ];
}

export function createInitialQuests() {
  return [
    {
      id: 'q_spring_roots',
      title: 'Awaken the Soil',
      giver: 'Marina',
      desc: 'Harvest and deliver 3 Springroots to revive the coastal nursery pantry.',
      kind: 'deliver',
      cropId: 'springroot',
      required: 3,
      rewardGold: 95,
      rewardSeed: { cropId: 'dewberry', count: 3 },
      completed: false,
    },
    {
      id: 'q_dewberry_tart',
      title: 'Dewberry Harbor Tarts',
      giver: 'Tilly',
      desc: 'Deliver 3 Dewberries for the Sunpetal harbor festival.',
      kind: 'deliver',
      cropId: 'dewberry',
      required: 3,
      rewardGold: 130,
      rewardSeed: { cropId: 'sunpetal_rose', count: 3 },
      completed: false,
    },
    {
      id: 'q_coral_bouquet',
      title: 'Sunpetal Bouquet',
      giver: 'Marina',
      desc: 'Grow and deliver 2 Sunpetal Roses to restore pollinator paths.',
      kind: 'deliver',
      cropId: 'sunpetal_rose',
      required: 2,
      rewardGold: 145,
      rewardSeed: { cropId: 'sunmelon', count: 2 },
      completed: false,
    },
    {
      id: 'q_summer_feast',
      title: 'Summer Reef Feast',
      giver: 'Barnaby',
      desc: 'Deliver 3 Coral Tomatoes from your sunlit summer beds.',
      kind: 'deliver',
      cropId: 'coral_tomato',
      required: 3,
      rewardGold: 170,
      rewardSeed: { cropId: 'tide_pineapple', count: 2 },
      completed: false,
    },
    {
      id: 'q_autumn_lantern',
      title: 'Lantern Harvest',
      giver: 'Kai',
      desc: 'Deliver 2 Sun Gourds for the autumn tide-lantern ceremony.',
      kind: 'deliver',
      cropId: 'sun_gourd',
      required: 2,
      rewardGold: 220,
      rewardSeed: { cropId: 'star_citrus', count: 2 },
      completed: false,
    },
  ];
}

export function tryCompleteQuest(state, questId) {
  const q = state.quests.find((item) => item.id === questId);
  if (!q || q.completed) return { ok: false, reason: 'Quest already finished.' };
  if (q.kind === 'deliver') {
    const have = state.inventory.harvest[q.cropId] || 0;
    if (have < q.required) {
      const crop = CROP_BY_ID[q.cropId];
      return { ok: false, reason: `Need ${q.required}x ${crop?.name || q.cropId} (have ${have}).` };
    }
    removeHarvest(state.inventory, q.cropId, q.required);
    q.completed = true;
    state.gold += q.rewardGold;
    state.totalEarned += q.rewardGold;
    if (q.rewardSeed) {
      addSeed(state.inventory, q.rewardSeed.cropId, q.rewardSeed.count, state.upgrades);
    }
    return {
      ok: true,
      msg: `Completed "${q.title}"! +${q.rewardGold}g & bonus ${CROP_BY_ID[q.rewardSeed.cropId]?.name || ''} seeds!`,
    };
  }
  return { ok: false, reason: 'Cannot turn in yet.' };
}

export function updateVillagers(villagers, dt, time) {
  for (let i = 0; i < villagers.length; i++) {
    const v = villagers[i];
    // Gentle idle patrol step around home spot so town feels alive without wandering into walls
    const sway = Math.sin(time * 0.65 + i * 2.1);
    v.x = v.homeX + sway * 10;
    v.dir = Math.abs(Math.cos(time * 0.65 + i * 2.1)) < 0.35 ? 0 : Math.cos(time * 0.65 + i * 2.1) > 0 ? 3 : 2;
    v.walkPhase = (time * 3 + i) % 4;
  }
}
