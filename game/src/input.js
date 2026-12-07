// Canvas pointer hit-testing, hotspot hover tracking, double-click default verb, and keyboard input.
(function (root) {
  'use strict';

  const LG = (root.LanternGame = root.LanternGame || {});

  function canvasCoords(canvas, clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const sx = LG.Art.WIDTH / rect.width;
    const sy = LG.Art.HEIGHT / rect.height;
    return {
      x: (clientX - rect.left) * sx,
      y: (clientY - rect.top) * sy,
    };
  }

  function findHotspotAt(state, x, y) {
    const hotspots = LG.Puzzles.getSceneHotspots(state);
    for (let i = hotspots.length - 1; i >= 0; i--) {
      const hs = hotspots[i];
      // Check both object hitbox and floating pill label box for effortless clicking
      const inBody =
        Math.abs(x - hs.x) <= hs.w * 0.52 &&
        Math.abs(y - hs.y) <= hs.h * 0.52;
      const inPill =
        Math.abs(x - hs.labelX) <= 78 &&
        Math.abs(y - hs.labelY) <= 16;
      if (inBody || inPill) return hs;
    }
    return null;
  }

  function clampWalkPoint(state, x, y) {
    const minX = state.scene === 'lighthouse' ? 175 : 105;
    const maxX = state.scene === 'lighthouse' ? 1105 : 1165;
    const minY = 444;
    const maxY = 486;
    return {
      x: Math.max(minX, Math.min(maxX, x)),
      y: Math.max(minY, Math.min(maxY, y)),
    };
  }

  function bindInput(canvas, state, callbacks) {
    let lastClickTime = 0;
    let lastClickHotspotId = null;

    canvas.addEventListener('pointermove', function (e) {
      const pt = canvasCoords(canvas, e.clientX, e.clientY);
      state.pointer.x = pt.x;
      state.pointer.y = pt.y;
      state.pointer.inside = true;
      const hit = findHotspotAt(state, pt.x, pt.y);
      state.hoveredHotspot = hit;
      canvas.style.cursor = hit ? 'pointer' : 'crosshair';
    });

    canvas.addEventListener('pointerleave', function () {
      state.pointer.inside = false;
      state.hoveredHotspot = null;
    });

    canvas.addEventListener('pointerdown', function (e) {
      if (!state.started) return;
      LG.Audio.unlock();

      const pt = canvasCoords(canvas, e.clientX, e.clientY);
      const hit = findHotspotAt(state, pt.x, pt.y);
      const now = performance.now();

      if (hit) {
        const isDouble = hit.id === lastClickHotspotId && now - lastClickTime < 380;
        lastClickTime = now;
        lastClickHotspotId = hit.id;

        const verbToRun = state.selectedItem
          ? 'use'
          : isDouble
            ? hit.defaultVerb
            : state.verb;

        // Instant response: walk swiftly to the hotspot and trigger immediately on arrival
        const dist = Math.hypot(hit.walkX - state.player.x, hit.walkY - state.player.y);
        state.player.facing = hit.x >= state.player.x ? 1 : -1;

        if (dist < 42) {
          state.player.walking = false;
          state.player.pendingAction = null;
          LG.Puzzles.interactHotspot(state, hit, verbToRun);
          callbacks.syncUI();
        } else {
          state.player.targetX = hit.walkX;
          state.player.targetY = hit.walkY;
          state.player.walking = true;
          state.player.pendingAction = { hotspot: hit, verb: verbToRun };
          LG.Audio.playStep();
        }
        return;
      }

      // Clicking empty ground walks Wren smoothly there
      const dest = clampWalkPoint(state, pt.x, pt.y);
      state.player.targetX = dest.x;
      state.player.targetY = dest.y;
      state.player.walking = true;
      state.player.pendingAction = null;
      if (state.selectedItem) {
        state.selectedItem = null;
        callbacks.syncUI();
      }
      LG.Audio.playStep();
    });

    root.addEventListener('keydown', function (e) {
      if (!state.started) return;
      if (e.key === '1') callbacks.setVerb('look');
      else if (e.key === '2') callbacks.setVerb('take');
      else if (e.key === '3') callbacks.setVerb('use');
      else if (e.key === '4') callbacks.setVerb('talk');
      else if (e.key === 'h' || e.key === 'H') callbacks.showHint();
      else if (e.key === 'm' || e.key === 'M') callbacks.toggleMute();
      else if (e.key === 'Escape') {
        state.selectedItem = null;
        callbacks.syncUI();
      }
    });
  }

  LG.Input = {
    bindInput: bindInput,
  };
})(window);
