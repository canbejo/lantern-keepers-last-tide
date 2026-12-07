// Game boot, animation loop, HUD/dialogue/inventory synchronization, and deterministic shot mode.
(function (root) {
  'use strict';

  const LG = (root.LanternGame = root.LanternGame || {});

  const SCENE_TITLES = {
    dock: 'Harbour Dock at Dusk',
    lighthouse: 'Lighthouse Lamp Room',
    shrine: 'Cliff Shrine & Boathouse',
  };

  let state = null;
  let canvas = null;
  let ctx = null;
  let portraitCanvas = null;
  let portraitCtx = null;
  let lastTs = 0;

  const dom = {};

  function cacheDom() {
    canvas = document.getElementById('scene-canvas');
    ctx = canvas.getContext('2d');
    portraitCanvas = document.getElementById('portrait-canvas');
    portraitCtx = portraitCanvas.getContext('2d');

    dom.titleScreen = document.getElementById('title-screen');
    dom.startBtn = document.getElementById('start-btn');
    dom.endingCard = document.getElementById('ending-card');
    dom.restartBtn = document.getElementById('restart-btn');
    dom.sceneBadge = document.getElementById('scene-badge');
    dom.objectiveText = document.getElementById('objective-text');
    dom.hintBtn = document.getElementById('hint-btn');
    dom.muteBtn = document.getElementById('mute-btn');
    dom.speakerName = document.getElementById('speaker-name');
    dom.speakerRole = document.getElementById('speaker-role');
    dom.dialogueText = document.getElementById('dialogue-text');
    dom.dialogueChoices = document.getElementById('dialogue-choices');
    dom.actionLine = document.getElementById('action-line');
    dom.inventoryList = document.getElementById('inventory-list');
    dom.verbBtns = Array.prototype.slice.call(document.querySelectorAll('.verb-btn'));
  }

  function setVerb(nextVerb) {
    state.verb = nextVerb;
    if (nextVerb !== 'use') {
      state.selectedItem = null;
    }
    LG.Audio.playClick();
    syncUI();
  }

  function showHint() {
    LG.Audio.unlock();
    LG.Audio.playClick();
    state.dialogue = {
      speaker: LG.Dialogue.SPEAKERS.narrator,
      text: LG.Dialogue.getHintLine(state),
      choices: [],
    };
    syncUI();
  }

  function toggleMute() {
    LG.Audio.unlock();
    const isNowMuted = LG.Audio.toggleMute();
    dom.muteBtn.textContent = isNowMuted ? 'Sound: Off' : 'Sound: On';
    dom.muteBtn.setAttribute('aria-pressed', isNowMuted ? 'true' : 'false');
  }

  function restartGame() {
    LG.Audio.unlock();
    LG.Audio.playClick();
    state = LG.Puzzles.createInitialState();
    state.started = true;
    rebindInputState();
    syncUI();
  }

  function syncActionLine() {
    if (state.selectedItem) {
      const itemName = LG.Puzzles.ITEMS[state.selectedItem].name;
      const target = state.hoveredHotspot ? state.hoveredHotspot.name : '...';
      dom.actionLine.textContent = 'Use ' + itemName + ' on ' + target;
      return;
    }
    const verbTitle = state.verb.charAt(0).toUpperCase() + state.verb.slice(1);
    const prep = state.verb === 'look' ? ' at ' : state.verb === 'talk' ? ' to ' : ' ';
    const target = state.hoveredHotspot ? state.hoveredHotspot.name : '...';
    dom.actionLine.textContent = verbTitle + prep + target;
  }

  function syncInventory() {
    dom.inventoryList.innerHTML = '';
    state.inventory.forEach(function (itemId) {
      const item = LG.Puzzles.ITEMS[itemId];
      if (!item) return;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'inv-slot' + (state.selectedItem === itemId ? ' selected' : '');
      btn.title = item.shortDesc;

      const iconCanvas = document.createElement('canvas');
      iconCanvas.width = 44;
      iconCanvas.height = 44;
      iconCanvas.className = 'inv-icon';
      LG.Puzzles.drawItemIcon(iconCanvas.getContext('2d'), itemId, 44);

      const label = document.createElement('span');
      label.className = 'inv-name';
      label.textContent = item.name;

      btn.appendChild(iconCanvas);
      btn.appendChild(label);

      btn.addEventListener('click', function () {
        LG.Audio.unlock();
        LG.Audio.playClick();
        if (state.verb === 'look' && !state.selectedItem) {
          state.dialogue = {
            speaker: LG.Dialogue.SPEAKERS.wren,
            text: item.name + ': ' + item.shortDesc,
            choices: [],
          };
          syncUI();
          return;
        }
        if (state.selectedItem === itemId) {
          state.selectedItem = null;
        } else {
          state.selectedItem = itemId;
          state.verb = 'use';
          state.dialogue = {
            speaker: LG.Dialogue.SPEAKERS.wren,
            text: 'Holding ' + item.name + ' — click a hotspot in the scene to use it.',
            choices: [],
          };
        }
        syncUI();
      });

      dom.inventoryList.appendChild(btn);
    });
  }

  function syncDialogue() {
    const dlg = state.dialogue;
    const sp = dlg.speaker || LG.Dialogue.SPEAKERS.wren;
    dom.speakerName.textContent = sp.name;
    dom.speakerRole.textContent = sp.role;
    dom.dialogueText.textContent = dlg.text;
    LG.Characters.drawPortrait(portraitCtx, sp.id, 72);

    dom.dialogueChoices.innerHTML = '';
    if (dlg.choices && dlg.choices.length > 0) {
      dom.dialogueChoices.classList.remove('hidden');
      dlg.choices.forEach(function (ch) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'choice-btn';
        btn.textContent = ch.label;
        btn.addEventListener('click', function () {
          LG.Audio.unlock();
          LG.Audio.playClick();
          state.dialogue = LG.Dialogue.handleBramChoice(ch.id, state, {
            completeRopeTrade: function () {
              return LG.Puzzles.completeRopeTrade(state);
            },
          });
          syncUI();
        });
        dom.dialogueChoices.appendChild(btn);
      });
    } else {
      dom.dialogueChoices.classList.add('hidden');
    }
  }

  function syncUI() {
    dom.titleScreen.classList.toggle('hidden', state.started);
    dom.endingCard.classList.toggle('hidden', !state.flags.litLantern);

    dom.sceneBadge.textContent = SCENE_TITLES[state.scene] || 'Harbour Dock';
    dom.objectiveText.textContent = LG.Dialogue.getObjectiveLine(state);

    dom.verbBtns.forEach(function (btn) {
      const v = btn.getAttribute('data-verb');
      btn.classList.toggle('active', state.verb === v);
    });

    syncActionLine();
    syncDialogue();
    syncInventory();
  }

  function rebindInputState() {
    // Update the shared reference on window so input handler always reads latest state
    LG._stateRef = state;
  }

  function tick(ts) {
    if (!lastTs) lastTs = ts;
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;

    if (!state.shotMode) {
      state.time += dt;
      if (state.flashAlpha > 0) {
        state.flashAlpha = Math.max(0, state.flashAlpha - dt * 1.4);
      }

      const arrived = LG.Characters.updatePlayer(state.player, dt);
      if (arrived && state.player.pendingAction) {
        const act = state.player.pendingAction;
        state.player.pendingAction = null;
        state.player.facing = act.hotspot.x >= state.player.x ? 1 : -1;
        LG.Puzzles.interactHotspot(state, act.hotspot, act.verb);
        syncUI();
      }
      syncActionLine();
    }

    LG.Art.renderScene(ctx, state);
    if (!state.shotMode) {
      root.requestAnimationFrame(tick);
    }
  }

  function boot() {
    cacheDom();
    state = LG.Puzzles.createInitialState();
    rebindInputState();

    const params = new URLSearchParams(root.location.search);
    const shot = params.get('shot');
    if (shot === 'cover' || shot === 'lighthouse' || shot === 'ending') {
      LG.Puzzles.applyShotPreset(state, shot);
    }

    dom.startBtn.addEventListener('click', function () {
      LG.Audio.unlock();
      LG.Audio.playSuccess();
      state.started = true;
      syncUI();
    });

    dom.restartBtn.addEventListener('click', restartGame);
    dom.hintBtn.addEventListener('click', showHint);
    dom.muteBtn.addEventListener('click', toggleMute);

    dom.verbBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        LG.Audio.unlock();
        setVerb(btn.getAttribute('data-verb'));
      });
    });

    // Proxy object so input bindings survive restartGame() cleanly
    const stateProxy = new Proxy(
      {},
      {
        get: function (_, prop) {
          return LG._stateRef[prop];
        },
        set: function (_, prop, val) {
          LG._stateRef[prop] = val;
          return true;
        },
      }
    );

    LG.Input.bindInput(canvas, stateProxy, {
      setVerb: setVerb,
      showHint: showHint,
      toggleMute: toggleMute,
      syncUI: syncUI,
    });

    syncUI();
    LG.Art.renderScene(ctx, state);
    if (!state.shotMode) {
      root.requestAnimationFrame(tick);
    }
  }

  document.addEventListener('DOMContentLoaded', boot);
})(window);
