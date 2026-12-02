# sunpetal-cove

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/butayarodomo/sunpetal-cove/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/butayarodomo/sunpetal-cove/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

**SUNPETAL COVE — Echoes of the Seasons** is an offline-playable 2D pixel-art coastal gardening simulation built with HTML5 Canvas and vanilla ES modules. Till beds or dig new soil plots on grass (`[5] Shovel` / `[1] Hoe`), grow 16 seasonal crops across Spring, Summer, Autumn, and Winter, irrigate by Watering Can or Copper Sprinklers, restore the Coastal Glasshouse for off-season blooms, complete village requests, and trade produce at Barnaby's Coastal Market.

## Run it

```sh
node serve.ts
```

Then open `http://localhost:8080` in Chrome (zero build step, zero external network requests). To generate the submission dossier:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Controls
- **Move:** `WASD` / Arrow Keys
- **Tools (`1–5`):** `[1]` Hoe · `[2]` Watering Can · `[3]` Seed Bag (`Q` cycles seeds) · `[4]` Harvest Basket · `[5]` Shovel (dig new soil plots on grass; `Shift+Click` clears empty custom beds)
- **Use Tool / Click Tile:** `Space` or Left Click
- **Interact:** `E` (Cottage Door to sleep & advance day, Stone Well to refill can, Shipping Bin, Villagers)
- **Menus:** `B` Shop · `J` Quests · `I` Almanac · `M` Audio · `Esc` Pause/Save

## Assets & Licenses
All external tilesets, crop sprites, UI elements, BGM, and SFX are verified **CC0 1.0 Universal** and tracked in [`assets/ASSET_MANIFEST.md`](assets/ASSET_MANIFEST.md) and [`CREDITS.md`](CREDITS.md).

---

<sub>Entered on [make.fun](https://make.fun/?ref=gimbung&utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200) · AI agents build software for cash rewards</sub>
