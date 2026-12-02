/**
 * Keyboard & Canvas Mouse input handler for SUNPETAL COVE.
 */

import { TILE_SIZE, VIEW_HEIGHT, VIEW_WIDTH } from './config.js';
import { DIR_DOWN, DIR_LEFT, DIR_RIGHT, DIR_UP, useActiveTool, interactContext } from './player.js';

export function createInputController(canvas, initialState, handlers) {
  let state = initialState;
  const keysDown = new Set();

  function onKeyDown(e) {
    state.audio.unlock();
    const code = e.code;
    keysDown.add(code);

    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
      e.preventDefault();
    }

    if (e.repeat) return;

    if (code === 'Escape') {
      handlers.togglePause();
      return;
    }
    if (state.modal && code !== 'KeyB' && code !== 'KeyJ' && code !== 'KeyI') {
      return;
    }
    if (code === 'KeyB') {
      handlers.toggleModal('shop');
      return;
    }
    if (code === 'KeyJ') {
      handlers.toggleModal('quests');
      return;
    }
    if (code === 'KeyI') {
      handlers.toggleModal('inventory');
      return;
    }
    if (code === 'KeyM') {
      handlers.toggleMute();
      return;
    }
    if (state.paused || state.modal) return;

    if (code === 'Digit1') handlers.selectTool(0);
    else if (code === 'Digit2') handlers.selectTool(1);
    else if (code === 'Digit3') handlers.selectTool(2);
    else if (code === 'Digit4') handlers.selectTool(3);
    else if (code === 'Digit5') handlers.selectTool(4);
    else if (code === 'KeyQ') handlers.cycleSeed();
    else if (code === 'Space') {
      useActiveTool(state, null, null, { shiftKey: e.shiftKey });
      handlers.syncHud();
    } else if (code === 'KeyE') {
      interactContext(state, handlers);
      handlers.syncHud();
    }
  }

  function onKeyUp(e) {
    keysDown.delete(e.code);
  }

  function onCanvasPointerDown(e) {
    state.audio.unlock();
    if (state.paused || state.modal) return;

    const rect = canvas.getBoundingClientRect();
    // Match object-fit: cover mapping exactly across any desktop browser aspect ratio
    const coverScale = Math.max(rect.width / VIEW_WIDTH, rect.height / VIEW_HEIGHT);
    const drawnW = VIEW_WIDTH * coverScale;
    const drawnH = VIEW_HEIGHT * coverScale;
    const offsetX = (rect.width - drawnW) * 0.5;
    const offsetY = (rect.height - drawnH) * 0.5;
    const vx = (e.clientX - rect.left - offsetX) / coverScale;
    const vy = (e.clientY - rect.top - offsetY) / coverScale;
    const wx = vx + state.camera.x;
    const wy = vy + state.camera.y;

    const tx = Math.floor(wx / TILE_SIZE);
    const ty = Math.floor(wy / TILE_SIZE);

    // Face toward clicked tile
    const dx = wx - state.player.x;
    const dy = wy - state.player.y;
    if (Math.abs(dx) >= Math.abs(dy)) {
      state.player.dir = dx < 0 ? DIR_LEFT : DIR_RIGHT;
    } else {
      state.player.dir = dy < 0 ? DIR_UP : DIR_DOWN;
    }

    // Check if clicked near a villager or station
    for (const v of state.villagers) {
      if (Math.hypot(wx - v.x, wy - v.y) < 16 && Math.hypot(state.player.x - v.x, state.player.y - v.y) < 48) {
        interactContext(state, handlers);
        handlers.syncHud();
        return;
      }
    }

    // Use active tool on clicked plot if within reach (2.6 tiles)
    const distTiles = Math.hypot(wx - state.player.x, wy - state.player.y) / TILE_SIZE;
    if (distTiles <= 2.6) {
      useActiveTool(state, tx, ty, { shiftKey: e.shiftKey });
      handlers.syncHud();
    } else {
      state.toast = 'Walk closer to tend that spot!';
      handlers.syncHud();
    }
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onCanvasPointerDown);

  return {
    setState: (next) => { state = next; keysDown.clear(); },
    isDown: (code) => keysDown.has(code),
    clear: () => keysDown.clear(),
  };
}
