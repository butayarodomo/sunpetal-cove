/**
 * Local offline asset loader for SUNPETAL COVE — Echoes of the Seasons.
 * All image and audio assets load strictly from relative game/assets/ paths.
 */

export const IMAGE_PATHS = {
  ninjaTiles: './assets/tilesets/ninja_adventure_tileset.png',
  floorTiles: './assets/tilesets/ninja_floor_autotiles.png',
  tinyTown: './assets/tilesets/tiny_town_tilemap.png',
  crops: './assets/crops/farming_crops_16x16.png',
  farmer: './assets/characters/farmer_hero.png',
  marina: './assets/characters/villager_marina.png',
  barnaby: './assets/characters/villager_barnaby.png',
  tilly: './assets/characters/villager_tilly.png',
  kai: './assets/characters/villager_kai.png',
  faceMarina: './assets/characters/faceset_marina.png',
  faceBarnaby: './assets/characters/faceset_barnaby.png',
  faceTilly: './assets/characters/faceset_tilly.png',
  faceKai: './assets/characters/faceset_kai.png',
  dog: './assets/characters/island_dog.png',
  shadow: './assets/characters/char_shadow.png',
  uiSmall: './assets/ui/pixel_adventure_ui_small.png',
  uiLarge: './assets/ui/pixel_adventure_ui_large.png',
  goldenUi: './assets/ui/golden_ui.png',
  hoeIcon: './assets/tools/hoe_icon.png',
  canIcon: './assets/tools/watering_can_icon.png',
  seedIcon: './assets/tools/seed_bag_icon.png',
  basketIcon: './assets/tools/harvest_basket_icon.png',
  shovelIcon: './assets/tools/shovel_icon.png',
  canDown: './assets/tools/can_hand_down.png',
  canUp: './assets/tools/can_hand_up.png',
  canLeft: './assets/tools/can_hand_left.png',
  canRight: './assets/tools/can_hand_right.png',
  canPourLeft: './assets/tools/can_pour_left.png',
  canPourRight: './assets/tools/can_pour_right.png',
  palmTree: './assets/vegetation/palm_tree.png',
  greenhouse: './assets/buildings/greenhouse.png',
  greenhouseRuined: './assets/buildings/greenhouse_ruined.png',
  shippingBin: './assets/buildings/shipping_bin.png',
  sprinklerObj: './assets/buildings/sprinkler_obj.png',
  compostBin: './assets/buildings/compost_bin.png',
  iconSpring: './assets/icons/icon_spring.png',
  iconSummer: './assets/icons/icon_summer.png',
  iconAutumn: './assets/icons/icon_autumn.png',
  iconWinter: './assets/icons/icon_winter.png',
  iconRain: './assets/icons/icon_rain.png',
  iconCloud: './assets/icons/icon_cloud.png',
  iconCoin: './assets/icons/icon_coin.png',
  iconEnergy: './assets/icons/icon_energy.png',
};

function loadImage(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export async function loadAllImages() {
  const entries = Object.entries(IMAGE_PATHS);
  const loaded = await Promise.all(entries.map(([, path]) => loadImage(path)));
  const images = {};
  for (let i = 0; i < entries.length; i++) {
    images[entries[i][0]] = loaded[i];
  }
  return images;
}
