/**
 * Custom pixel-art DOM HUD & modal controller for SUNPETAL COVE.
 * Keeps the Season Calendar, Gold, Energy, Active Tool, Seed Pouch, and Harvest Basket
 * continuously visible around screen edges without obscuring the garden beds.
 */

import { DAYS_PER_SEASON, SEASONS, TOOLS, UPGRADES } from './config.js';
import { CROP_BY_ID, CROPS, getCropSpriteRect, isCropInSeason } from './crops.js';
import {
  buySeed,
  buyUpgrade,
  getEffectiveSeedCost,
  getNonZeroHarvests,
  getNonZeroSeeds,
  getSeedStackLimit,
  sellAllProduce,
  sellProduce,
} from './economy.js';
import { tryCompleteQuest } from './villagers.js';
import { clearSave, hasSavedGame, saveGame } from './save.js';

const SEASON_ICON = {
  Spring: './assets/icons/icon_spring.png',
  Summer: './assets/icons/icon_summer.png',
  Autumn: './assets/icons/icon_autumn.png',
  Winter: './assets/icons/icon_winter.png',
};

const WEATHER_ICON = {
  Sunny: './assets/icons/icon_summer.png',
  Cloudy: './assets/icons/icon_cloud.png',
  Rainy: './assets/icons/icon_rain.png',
  Windy: './assets/icons/icon_cloud.png',
  Stormy: './assets/icons/icon_rain.png',
};

const TOOL_ICON = {
  hoe: './assets/tools/hoe_icon.png',
  can: './assets/tools/watering_can_icon.png',
  seed: './assets/tools/seed_bag_icon.png',
  basket: './assets/tools/harvest_basket_icon.png',
  shovel: './assets/tools/shovel_icon.png',
};

const TOOL_SLOT_LABEL = {
  hoe: 'Hoe',
  can: 'Can',
  seed: 'Seeds',
  basket: 'Basket',
  shovel: 'Shovel',
};

function cropIconHtml(crop, size = 24) {
  const rect = getCropSpriteRect(crop, 'icon');
  const scale = size / 16;
  const bgW = 192 * scale;
  const bgH = 160 * scale;
  const px = -(rect.sx * scale);
  const py = -(rect.sy * scale);
  return `<span class="crop-sprite" style="width:${size}px;height:${size}px;background-size:${bgW}px ${bgH}px;background-position:${px}px ${py}px;"></span>`;
}

export class GameUI {
  constructor(state, callbacks) {
    this.state = state;
    this.callbacks = callbacks;
    this.shopTab = 'seeds';
    this.lastSeedSig = '';
    this.lastHarvestSig = '';
    this.lastModalKey = '';

    this.el = {
      titleOverlay: document.getElementById('title-overlay'),
      btnContinue: document.getElementById('btn-continue'),
      btnNewGame: document.getElementById('btn-new-game'),
      seasonIcon: document.getElementById('hud-season-icon'),
      seasonLabel: document.getElementById('hud-season-label'),
      dayStrip: document.getElementById('hud-day-strip'),
      weatherIcon: document.getElementById('hud-weather-icon'),
      weatherLabel: document.getElementById('hud-weather-label'),
      goldVal: document.getElementById('hud-gold'),
      energyFill: document.getElementById('hud-energy-fill'),
      energyText: document.getElementById('hud-energy-text'),
      btnEndDay: document.getElementById('btn-end-day'),
      btnShop: document.getElementById('btn-shop'),
      btnQuests: document.getElementById('btn-quests'),
      btnAlmanac: document.getElementById('btn-almanac'),
      btnMute: document.getElementById('btn-mute'),
      btnPause: document.getElementById('btn-pause'),
      questBadge: document.getElementById('hud-quest-badge'),
      toolBar: document.getElementById('tool-hotbar'),
      seedList: document.getElementById('seed-inventory-list'),
      harvestList: document.getElementById('harvest-inventory-list'),
      harvestTotalVal: document.getElementById('harvest-total-value'),
      btnSellAllQuick: document.getElementById('btn-sell-all-quick'),
      toastText: document.getElementById('toast-text'),
      dialogueBox: document.getElementById('dialogue-box'),
      dialogueFace: document.getElementById('dialogue-face'),
      dialogueName: document.getElementById('dialogue-name'),
      dialogueText: document.getElementById('dialogue-text'),
      modalBackdrop: document.getElementById('modal-backdrop'),
      modalTitle: document.getElementById('modal-title'),
      modalBody: document.getElementById('modal-body'),
      modalClose: document.getElementById('modal-close'),
    };

    this.bindStaticEvents();
    this.buildToolBar();
    this.refreshTitleButtons();
  }

  setState(nextState) {
    this.state = nextState;
    this.lastSeedSig = '';
    this.lastHarvestSig = '';
    this.lastModalKey = '';
  }

  bindStaticEvents() {
    this.el.btnNewGame?.addEventListener('click', () => {
      this.callbacks.startNewGame();
    });
    this.el.btnContinue?.addEventListener('click', () => {
      this.callbacks.continueGame();
    });
    this.el.btnEndDay?.addEventListener('click', () => {
      this.callbacks.endDay();
    });
    this.el.btnShop?.addEventListener('click', () => this.toggleModal('shop'));
    this.el.btnQuests?.addEventListener('click', () => this.toggleModal('quests'));
    this.el.btnAlmanac?.addEventListener('click', () => this.toggleModal('inventory'));
    this.el.btnMute?.addEventListener('click', () => this.callbacks.toggleMute());
    this.el.btnPause?.addEventListener('click', () => this.togglePause());
    this.el.btnSellAllQuick?.addEventListener('click', () => {
      const res = sellAllProduce(this.state);
      if (res.ok) this.state.audio.playSfx('coin', 0.45);
      this.state.toast = res.msg;
      this.syncHud(true);
    });
    this.el.modalClose?.addEventListener('click', () => this.closeModal());
    this.el.modalBackdrop?.addEventListener('click', (e) => {
      if (e.target === this.el.modalBackdrop) this.closeModal();
    });
  }

  refreshTitleButtons() {
    if (!this.el.btnContinue) return;
    const exists = hasSavedGame();
    this.el.btnContinue.style.display = exists ? 'inline-flex' : 'none';
  }

  hideTitle() {
    if (this.el.titleOverlay) this.el.titleOverlay.classList.add('hidden');
  }

  showTitle() {
    this.refreshTitleButtons();
    if (this.el.titleOverlay) this.el.titleOverlay.classList.remove('hidden');
  }

  buildToolBar() {
    if (!this.el.toolBar) return;
    this.el.toolBar.innerHTML = TOOLS.map(
      (t, idx) => `
      <button class="tool-slot" data-tool-index="${idx}" title="${t.name}: ${t.desc}">
        <span class="slot-key">${t.key}</span>
        <img src="${TOOL_ICON[t.id]}" alt="${t.name}" class="pixel-img tool-img" />
        <span class="slot-name">${TOOL_SLOT_LABEL[t.id] || t.name}</span>
        ${t.id === 'can' ? '<span class="water-meter"><span class="water-meter-fill" id="can-water-fill"></span></span>' : ''}
      </button>
    `
    ).join('');

    this.el.toolBar.querySelectorAll('.tool-slot').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.toolIndex);
        this.callbacks.selectTool(idx);
      });
    });
  }

  openModal(kind) {
    this.state.modal = kind;
    this.renderModal(true);
  }

  closeModal() {
    this.state.modal = null;
    this.state.paused = false;
    if (this.el.modalBackdrop) this.el.modalBackdrop.classList.add('hidden');
  }

  toggleModal(kind) {
    if (this.state.modal === kind) this.closeModal();
    else this.openModal(kind);
  }

  togglePause() {
    if (this.state.modal === 'pause') {
      this.closeModal();
    } else if (this.state.modal) {
      this.closeModal();
    } else {
      this.state.paused = true;
      this.openModal('pause');
    }
  }

  syncHud(force = false) {
    const s = this.state;
    const seasonName = SEASONS[s.seasonIndex];

    if (this.el.seasonIcon) this.el.seasonIcon.src = SEASON_ICON[seasonName] || SEASON_ICON.Spring;
    if (this.el.seasonLabel) this.el.seasonLabel.textContent = `${seasonName.toUpperCase()} · DAY ${s.dayInSeason}/${DAYS_PER_SEASON}`;
    if (this.el.weatherIcon) this.el.weatherIcon.src = WEATHER_ICON[s.weather] || WEATHER_ICON.Sunny;
    if (this.el.weatherLabel) this.el.weatherLabel.textContent = `${s.weather} · Yr ${s.year}`;

    if (this.el.dayStrip) {
      let stripHtml = '';
      for (let d = 1; d <= DAYS_PER_SEASON; d++) {
        const cls = d === s.dayInSeason ? 'cal-day active' : d < s.dayInSeason ? 'cal-day past' : 'cal-day';
        stripHtml += `<span class="${cls}">${d}</span>`;
      }
      if (this.el.dayStrip.innerHTML !== stripHtml) this.el.dayStrip.innerHTML = stripHtml;
    }

    if (this.el.goldVal) this.el.goldVal.textContent = `${s.gold}g`;
    if (this.el.energyFill) {
      const pct = Math.max(0, Math.min(100, Math.round((s.energy / s.maxEnergy) * 100)));
      this.el.energyFill.style.width = `${pct}%`;
    }
    if (this.el.energyText) this.el.energyText.textContent = `${s.energy}/${s.maxEnergy}`;
    if (this.el.btnMute) this.el.btnMute.textContent = s.audio.muted ? '[M] Muted' : '[M] Audio';

    // Active tool & watering can level
    if (this.el.toolBar) {
      this.el.toolBar.querySelectorAll('.tool-slot').forEach((btn) => {
        const idx = Number(btn.dataset.toolIndex);
        btn.classList.toggle('active', idx === s.player.toolIndex);
      });
      const fill = document.getElementById('can-water-fill');
      if (fill) {
        const wpct = Math.max(0, Math.min(100, Math.round((s.water / s.maxWater) * 100)));
        fill.style.width = `${wpct}%`;
      }
    }

    // Seed Inventory Bar
    const seeds = getNonZeroSeeds(s.inventory);
    const seedSig = `${s.selectedSeedId}|${seasonName}|` + seeds.map((x) => `${x.crop.id}:${x.count}`).join(',');
    if (force || seedSig !== this.lastSeedSig) {
      this.lastSeedSig = seedSig;
      if (this.el.seedList) {
        if (seeds.length === 0) {
          this.el.seedList.innerHTML = '<div class="empty-note">No seeds — visit Shop [B]</div>';
        } else {
          this.el.seedList.innerHTML = seeds
            .map(({ crop, count }) => {
              const active = crop.id === s.selectedSeedId ? 'active' : '';
              const inSeason = isCropInSeason(crop, seasonName, s.upgrades.has('greenhouse'));
              const dim = inSeason ? '' : 'offseason';
              return `
              <button class="inv-chip seed-chip ${active} ${dim}" data-seed-id="${crop.id}" title="${crop.name} (${crop.seasons.join('/')}, ${crop.growthDays}d)">
                ${cropIconHtml(crop, 22)}
                <span class="chip-info">
                  <span class="chip-name">${crop.name}</span>
                  <span class="chip-meta">x${count} · ${crop.growthDays}d</span>
                </span>
              </button>`;
            })
            .join('');
          this.el.seedList.querySelectorAll('.seed-chip').forEach((btn) => {
            btn.addEventListener('click', () => {
              s.selectedSeedId = btn.dataset.seedId;
              s.player.toolIndex = 2; // auto-select Seed Bag!
              s.audio.playSfx('ui', 0.25);
              this.syncHud(true);
            });
          });
        }
      }
    }

    // Harvest Inventory Dock
    const harvests = getNonZeroHarvests(s.inventory);
    const harvestSig = harvests.map((x) => `${x.crop.id}:${x.count}`).join(',');
    if (force || harvestSig !== this.lastHarvestSig) {
      this.lastHarvestSig = harvestSig;
      let totalVal = 0;
      if (this.el.harvestList) {
        if (harvests.length === 0) {
          this.el.harvestList.innerHTML = '<div class="empty-note">Harvest crops with Basket [4]</div>';
        } else {
          this.el.harvestList.innerHTML = harvests
            .map(({ crop, count }) => {
              const value = crop.sellPrice * count;
              totalVal += value;
              return `
              <div class="inv-chip harvest-chip" title="${crop.name}: ${crop.sellPrice}g each">
                ${cropIconHtml(crop, 22)}
                <span class="chip-info">
                  <span class="chip-name">${crop.name}</span>
                  <span class="chip-meta">x${count} · ${value}g</span>
                </span>
              </div>`;
            })
            .join('');
        }
      }
      if (this.el.harvestTotalVal) {
        this.el.harvestTotalVal.textContent = `${totalVal}g`;
      }
      if (this.el.btnSellAllQuick) {
        this.el.btnSellAllQuick.disabled = harvests.length === 0;
      }
    }

    // Active quest mini summary
    const nextQuest = s.quests.find((q) => !q.completed);
    if (this.el.questBadge) {
      if (nextQuest) {
        const have = s.inventory.harvest[nextQuest.cropId] || 0;
        const crop = CROP_BY_ID[nextQuest.cropId];
        this.el.questBadge.textContent = `${nextQuest.title}: ${Math.min(have, nextQuest.required)}/${nextQuest.required} ${crop?.name || ''}`;
      } else {
        this.el.questBadge.textContent = 'All Cove Quests Complete!';
      }
    }

    if (this.el.toastText) {
      this.el.toastText.textContent = s.toast || 'WASD Move · 1-4 Tools · Q Seeds · SPACE Use · E Interact · B Shop';
    }

    // Dialogue toast
    if (this.el.dialogueBox) {
      if (s.dialogue && s.dialogue.timer > 0) {
        this.el.dialogueBox.classList.remove('hidden');
        const imgPath = `./assets/characters/faceset_${s.dialogue.name.toLowerCase()}.png`;
        if (this.el.dialogueFace) this.el.dialogueFace.src = imgPath;
        if (this.el.dialogueName) this.el.dialogueName.textContent = `${s.dialogue.name} · ${s.dialogue.role}`;
        if (this.el.dialogueText) this.el.dialogueText.textContent = s.dialogue.text;
      } else {
        this.el.dialogueBox.classList.add('hidden');
      }
    }

    if (s.modal) {
      this.renderModal(force);
    }
  }

  renderModal(force = false) {
    const s = this.state;
    const modalKey = `${s.modal}|${this.shopTab}|${s.gold}|${s.seasonIndex}|${[...s.upgrades].join(',')}|${this.lastHarvestSig}|${this.lastSeedSig}`;
    if (!force && modalKey === this.lastModalKey) return;
    this.lastModalKey = modalKey;

    if (!this.el.modalBackdrop || !this.el.modalBody || !this.el.modalTitle) return;
    this.el.modalBackdrop.classList.remove('hidden');
    this.el.modalBackdrop.classList.toggle('dock-right', s.modal === 'shop');

    if (s.modal === 'shop') {
      this.renderShopModal();
    } else if (s.modal === 'quests') {
      this.renderQuestsModal();
    } else if (s.modal === 'inventory') {
      this.renderAlmanacModal();
    } else if (s.modal === 'pause') {
      this.renderPauseModal();
    }
  }

  renderShopModal() {
    const s = this.state;
    const seasonName = SEASONS[s.seasonIndex];
    this.el.modalTitle.textContent = `Barnaby's Coastal Market · ${s.gold}g`;
    const maxStack = getSeedStackLimit(s.upgrades);

    let html = `
      <div class="modal-tabs">
        <button class="tab-btn ${this.shopTab === 'seeds' ? 'active' : ''}" data-tab="seeds">Seeds (${seasonName})</button>
        <button class="tab-btn ${this.shopTab === 'sell' ? 'active' : ''}" data-tab="sell">Sell Harvests</button>
        <button class="tab-btn ${this.shopTab === 'upgrades' ? 'active' : ''}" data-tab="upgrades">Upgrades & Land</button>
      </div>
    `;

    if (this.shopTab === 'seeds') {
      const available = CROPS.filter((c) => isCropInSeason(c, seasonName, s.upgrades.has('greenhouse')));
      html += `<div class="modal-list">`;
      for (const c of available) {
        const cost = getEffectiveSeedCost(c, s.upgrades);
        const owned = s.inventory.seeds[c.id] || 0;
        const regrow = c.regrowDays > 0 ? ` · Regrows ${c.regrowDays}d` : '';
        html += `
          <div class="shop-row">
            <div class="shop-row-left">
              ${cropIconHtml(c, 28)}
              <div>
                <div class="row-title">${c.name} <span class="tag">${c.seasons.join('/')}</span></div>
                <div class="row-sub">Grows ${c.growthDays}d${regrow} · Sells ${c.sellPrice}g · Own ${owned}/${maxStack}</div>
              </div>
            </div>
            <div class="shop-actions">
              <button class="px-btn buy-btn" data-crop="${c.id}" data-qty="1" ${s.gold < cost ? 'disabled' : ''}>+1 (${cost}g)</button>
              <button class="px-btn buy-btn" data-crop="${c.id}" data-qty="5" ${s.gold < cost * 5 ? 'disabled' : ''}>+5 (${cost * 5}g)</button>
            </div>
          </div>`;
      }
      html += `</div>`;
    } else if (this.shopTab === 'sell') {
      const harvests = getNonZeroHarvests(s.inventory);
      if (harvests.length === 0) {
        html += `<div class="empty-modal">Your Harvest Basket is empty. Grow and harvest crops with [4]!</div>`;
      } else {
        html += `<div class="sell-header"><button class="px-btn gold-btn" id="modal-sell-all">Sell All Produce</button></div><div class="modal-list">`;
        for (const { crop, count } of harvests) {
          html += `
            <div class="shop-row">
              <div class="shop-row-left">
                ${cropIconHtml(crop, 28)}
                <div>
                  <div class="row-title">${crop.name} (x${count})</div>
                  <div class="row-sub">${crop.sellPrice}g each · Total ${crop.sellPrice * count}g</div>
                </div>
              </div>
              <div class="shop-actions">
                <button class="px-btn sell-btn" data-crop="${crop.id}" data-qty="1">Sell 1</button>
                <button class="px-btn sell-btn" data-crop="${crop.id}" data-qty="${count}">All (${crop.sellPrice * count}g)</button>
              </div>
            </div>`;
        }
        html += `</div>`;
      }
    } else {
      html += `<div class="modal-list">`;
      for (const u of UPGRADES) {
        const owned = s.upgrades.has(u.id);
        const missingReq = u.requires && !s.upgrades.has(u.requires);
        html += `
          <div class="shop-row ${owned ? 'done' : ''}">
            <div class="shop-row-left">
              <span class="upg-badge">${u.badge}</span>
              <div>
                <div class="row-title">${u.name}</div>
                <div class="row-sub">${u.desc}</div>
              </div>
            </div>
            <div class="shop-actions">
              ${
                owned
                  ? '<span class="owned-pill">Unlocked</span>'
                  : `<button class="px-btn upg-btn" data-upg="${u.id}" ${s.gold < u.cost || missingReq ? 'disabled' : ''}>${u.cost}g</button>`
              }
            </div>
          </div>`;
      }
      html += `</div>`;
    }

    this.el.modalBody.innerHTML = html;

    this.el.modalBody.querySelectorAll('.tab-btn').forEach((b) => {
      b.addEventListener('click', () => {
        this.shopTab = b.dataset.tab;
        s.audio.playSfx('ui', 0.25);
        this.renderModal(true);
      });
    });
    this.el.modalBody.querySelectorAll('.buy-btn').forEach((b) => {
      b.addEventListener('click', () => {
        const res = buySeed(s, b.dataset.crop, Number(b.dataset.qty));
        s.audio.playSfx(res.ok ? 'coin' : 'ui', 0.35);
        s.toast = res.msg || res.reason;
        this.syncHud(true);
      });
    });
    this.el.modalBody.querySelectorAll('.sell-btn').forEach((b) => {
      b.addEventListener('click', () => {
        const res = sellProduce(s, b.dataset.crop, Number(b.dataset.qty));
        if (res.ok) s.audio.playSfx('coin', 0.4);
        s.toast = res.msg || res.reason;
        this.syncHud(true);
      });
    });
    document.getElementById('modal-sell-all')?.addEventListener('click', () => {
      const res = sellAllProduce(s);
      if (res.ok) s.audio.playSfx('coin', 0.45);
      s.toast = res.msg;
      this.syncHud(true);
    });
    this.el.modalBody.querySelectorAll('.upg-btn').forEach((b) => {
      b.addEventListener('click', () => {
        const res = buyUpgrade(s, b.dataset.upg);
        if (res.ok) s.audio.playSfx('quest', 0.45);
        s.toast = res.msg || res.reason;
        this.syncHud(true);
      });
    });
  }

  renderQuestsModal() {
    const s = this.state;
    this.el.modalTitle.textContent = 'Sunpetal Cove Village Requests';
    let html = `<div class="modal-list">`;
    for (const q of s.quests) {
      const crop = CROP_BY_ID[q.cropId];
      const have = s.inventory.harvest[q.cropId] || 0;
      const ready = !q.completed && have >= q.required;
      const rewardCrop = CROP_BY_ID[q.rewardSeed.cropId];
      html += `
        <div class="shop-row ${q.completed ? 'done' : ''}">
          <div class="shop-row-left">
            ${crop ? cropIconHtml(crop, 28) : ''}
            <div>
              <div class="row-title">${q.title} <span class="tag">${q.giver}</span></div>
              <div class="row-sub">${q.desc}</div>
              <div class="row-sub">Progress: ${Math.min(have, q.required)}/${q.required} · Reward: ${q.rewardGold}g + ${q.rewardSeed.count}x ${rewardCrop?.name || ''} Seeds</div>
            </div>
          </div>
          <div class="shop-actions">
            ${
              q.completed
                ? '<span class="owned-pill">Completed</span>'
                : `<button class="px-btn quest-turnin" data-qid="${q.id}" ${ready ? '' : 'disabled'}>${ready ? 'Deliver!' : 'Need Crops'}</button>`
            }
          </div>
        </div>`;
    }
    html += `</div>`;
    this.el.modalBody.innerHTML = html;

    this.el.modalBody.querySelectorAll('.quest-turnin').forEach((b) => {
      b.addEventListener('click', () => {
        const res = tryCompleteQuest(s, b.dataset.qid);
        if (res.ok) s.audio.playSfx('quest', 0.5);
        s.toast = res.msg || res.reason;
        this.syncHud(true);
      });
    });
  }

  renderAlmanacModal() {
    const s = this.state;
    const seasonName = SEASONS[s.seasonIndex];
    this.el.modalTitle.textContent = `Botanical Almanac & Stats · ${seasonName}`;
    let html = `
      <div class="stats-banner">
        <span>Day ${s.totalDays} (${seasonName} ${s.dayInSeason}/7)</span>
        <span>Harvested: ${s.totalHarvested}</span>
        <span>Total Earned: ${s.totalEarned}g</span>
        <span>Upgrades: ${s.upgrades.size}/${UPGRADES.length}</span>
      </div>
      <div class="modal-list">
    `;
    for (const c of CROPS) {
      const active = isCropInSeason(c, seasonName, s.upgrades.has('greenhouse'));
      html += `
        <div class="shop-row ${active ? '' : 'muted-row'}">
          <div class="shop-row-left">
            ${cropIconHtml(c, 26)}
            <div>
              <div class="row-title">${c.name} <span class="tag">${c.seasons.join(', ')}</span></div>
              <div class="row-sub">${c.desc}</div>
            </div>
          </div>
          <div class="shop-actions">
            <span class="row-sub">${c.growthDays}d · Seed ${c.seedCost}g -> ${c.sellPrice}g</span>
          </div>
        </div>`;
    }
    html += `</div>`;
    this.el.modalBody.innerHTML = html;
  }

  renderPauseModal() {
    this.el.modalTitle.textContent = 'SUNPETAL COVE — Menu';
    this.el.modalBody.innerHTML = `
      <div class="pause-menu">
        <button class="px-btn gold-btn" id="pause-resume">Resume Gardening</button>
        <button class="px-btn" id="pause-save">Save Garden Progress</button>
        <button class="px-btn" id="pause-load" ${hasSavedGame() ? '' : 'disabled'}>Load Last Save</button>
        <button class="px-btn danger-btn" id="pause-reset">Reset & Start Fresh</button>
        <div class="controls-legend">
          <div><b>WASD / Arrows:</b> Walk around Sunpetal Cove</div>
          <div><b>1-4:</b> Hoe / Watering Can / Seed Bag / Harvest Basket</div>
          <div><b>Q:</b> Change Seed · <b>SPACE / Click:</b> Use Tool</div>
          <div><b>E:</b> Talk / Well Refill / Sell Bin / Cottage Rest</div>
          <div><b>B:</b> Market Shop · <b>J:</b> Requests · <b>I:</b> Almanac · <b>M:</b> Mute</div>
        </div>
      </div>
    `;
    document.getElementById('pause-resume')?.addEventListener('click', () => this.closeModal());
    document.getElementById('pause-save')?.addEventListener('click', () => {
      const ok = saveGame(this.state);
      this.state.toast = ok ? 'Progress saved locally!' : 'Save failed.';
      this.closeModal();
      this.syncHud(true);
    });
    document.getElementById('pause-load')?.addEventListener('click', () => {
      this.callbacks.continueGame();
      this.closeModal();
    });
    document.getElementById('pause-reset')?.addEventListener('click', () => {
      if (document.getElementById('pause-reset').dataset.confirm === 'yes') {
        clearSave();
        this.callbacks.startNewGame();
        this.closeModal();
      } else {
        document.getElementById('pause-reset').dataset.confirm = 'yes';
        document.getElementById('pause-reset').textContent = 'Click again to confirm Reset!';
      }
    });
  }
}
