/**
 * Offline local audio manager for SUNPETAL COVE.
 * Plays bundled CC0 music, coastal wave/bird/rain ambience, and tool SFX.
 */

const SFX_FILES = {
  hoe: './assets/audio/sfx_hoe.ogg',
  water: './assets/audio/sfx_water.ogg',
  plant: './assets/audio/sfx_plant.ogg',
  harvest: './assets/audio/sfx_harvest.ogg',
  coin: './assets/audio/sfx_coin.ogg',
  quest: './assets/audio/sfx_quest.ogg',
  step: './assets/audio/sfx_step.ogg',
  ui: './assets/audio/sfx_ui.ogg',
};

export class AudioManager {
  constructor() {
    this.muted = false;
    this.started = false;
    this.bgm = null;
    this.waves = null;
    this.birds = null;
    this.rain = null;
    this.lastStepAt = 0;
  }

  unlock() {
    if (this.started) return;
    this.started = true;
    try {
      this.bgm = this.makeLoop('./assets/audio/bgm_village.ogg', 0.22);
      this.waves = this.makeLoop('./assets/audio/ambience_waves.ogg', 0.14);
      this.birds = this.makeLoop('./assets/audio/ambience_birds.ogg', 0.10);
      this.rain = this.makeLoop('./assets/audio/ambience_rain.ogg', 0.0);
      this.syncPlayState();
    } catch {
      // Headless or restricted audio contexts fail silently without breaking gameplay
    }
  }

  makeLoop(src, volume) {
    const audio = new Audio(src);
    audio.loop = true;
    audio.volume = volume;
    return audio;
  }

  setWeather(weather) {
    if (!this.started) return;
    const isWet = weather === 'Rainy' || weather === 'Stormy';
    if (this.rain) this.rain.volume = this.muted ? 0 : (isWet ? 0.20 : 0);
    if (this.birds) this.birds.volume = this.muted ? 0 : (isWet ? 0.02 : 0.11);
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    this.syncPlayState();
  }

  toggleMute() {
    this.setMuted(!this.muted);
    return this.muted;
  }

  syncPlayState() {
    const tracks = [this.bgm, this.waves, this.birds, this.rain];
    for (const t of tracks) {
      if (!t) continue;
      if (this.muted) {
        t.pause();
      } else {
        const p = t.play();
        if (p && typeof p.catch === 'function') p.catch(() => {});
      }
    }
  }

  playSfx(name, volume = 0.35) {
    if (this.muted || !this.started) return;
    const src = SFX_FILES[name];
    if (!src) return;
    if (name === 'step') {
      const now = performance.now();
      if (now - this.lastStepAt < 280) return;
      this.lastStepAt = now;
    }
    try {
      const a = new Audio(src);
      a.volume = volume;
      const p = a.play();
      if (p && typeof p.catch === 'function') p.catch(() => {});
    } catch {
      // ignore offline headless decode failures
    }
  }
}
