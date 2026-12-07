// Game state machine, inventory items, hotspot interactions, puzzle chain, and shot presets.
(function (root) {
  'use strict';

  const LG = (root.LanternGame = root.LanternGame || {});

  const ITEMS = {
    brass_key: {
      id: 'brass_key',
      name: 'Brass Key',
      shortDesc: 'A salt-patinated keeper\'s key stamped with a lantern crest.',
    },
    matches: {
      id: 'matches',
      name: 'Matches',
      shortDesc: 'Waxed storm matches sealed inside a dented tin box.',
    },
    lens_cloth: {
      id: 'lens_cloth',
      name: 'Lens Cloth',
      shortDesc: 'Soft chamois polishing cloth kept for French prism glass.',
    },
    coil_of_rope: {
      id: 'coil_of_rope',
      name: 'Coil of Rope',
      shortDesc: 'Stout tarred hemp line from the cliff shrine winch.',
    },
    oil_can: {
      id: 'oil_can',
      name: 'Oil Can',
      shortDesc: 'Bram\'s heavy copper can brimming with clear whale-lamp oil.',
    },
    storm_charm: {
      id: 'storm_charm',
      name: 'Storm Charm',
      shortDesc: 'A sea-glass gull talisman polished smooth by winter tides.',
    },
  };

  function createInitialState() {
    return {
      scene: 'dock',
      started: false,
      shotMode: null,
      verb: 'look',
      selectedItem: null,
      inventory: ['brass_key', 'matches'],
      flags: {
        talkedToBram: false,
        readLogbook: false,
        tookLensCloth: false,
        cleanedLens: false,
        tookRope: false,
        helpedBram: false,
        reservoirUnlocked: false,
        reservoirFilled: false,
        tookCharm: false,
        litLantern: false,
      },
      player: {
        x: 560,
        y: 462,
        targetX: 560,
        targetY: 462,
        facing: 1,
        walkPhase: 0,
        walking: false,
        pendingAction: null,
      },
      dialogue: {
        speaker: LG.Dialogue.SPEAKERS.wren,
        text: 'Dusk settles heavy over Greywater Cove. Across the channel the lighthouse stands dark—better speak with Ferryman Bram by the pier.',
        choices: [],
      },
      hoveredHotspot: null,
      pointer: { x: 640, y: 260, inside: false },
      flashAlpha: 0,
      time: 0,
    };
  }

  function getSceneHotspots(state) {
    if (state.scene === 'dock') {
      const lit = state.flags.litLantern;
      return [
        {
          id: 'lighthouse_boat',
          name: lit ? 'Returning Fleet' : 'Lighthouse Boat',
          x: 195,
          y: 372,
          w: 176,
          h: 96,
          labelX: 195,
          labelY: 314,
          walkX: 275,
          walkY: 458,
          defaultVerb: lit ? 'look' : 'use',
          isExit: !lit,
        },
        {
          id: 'salt_crates',
          name: 'Salt Crates',
          x: 435,
          y: 404,
          w: 118,
          h: 84,
          labelX: 435,
          labelY: 344,
          walkX: 465,
          walkY: 464,
          defaultVerb: 'look',
        },
        {
          id: 'mooring_winch',
          name: state.flags.helpedBram ? 'Mended Winch' : 'Snapped Winch',
          x: 695,
          y: 406,
          w: 108,
          h: 86,
          labelX: 695,
          labelY: 344,
          walkX: 675,
          walkY: 464,
          defaultVerb: 'look',
        },
        {
          id: 'bram',
          name: 'Ferryman Bram',
          x: 885,
          y: 392,
          w: 104,
          h: 154,
          labelX: 885,
          labelY: 292,
          walkX: 785,
          walkY: 462,
          defaultVerb: 'talk',
        },
        {
          id: 'boathouse_path',
          name: 'Boathouse Path',
          x: 1135,
          y: 365,
          w: 152,
          h: 136,
          labelX: 1135,
          labelY: 284,
          walkX: 1055,
          walkY: 460,
          defaultVerb: 'use',
          isExit: true,
        },
      ];
    }

    if (state.scene === 'lighthouse') {
      return [
        {
          id: 'harbour_stairs',
          name: 'Harbour Stairs',
          x: 145,
          y: 412,
          w: 146,
          h: 120,
          labelX: 145,
          labelY: 330,
          walkX: 230,
          walkY: 466,
          defaultVerb: 'use',
          isExit: true,
        },
        {
          id: 'logbook',
          name: "Keeper's Logbook",
          x: 365,
          y: 382,
          w: 122,
          h: 114,
          labelX: 365,
          labelY: 304,
          walkX: 405,
          walkY: 468,
          defaultVerb: 'look',
        },
        {
          id: 'fresnel_lens',
          name: 'Great Fresnel Lens',
          x: 640,
          y: 236,
          w: 224,
          h: 218,
          labelX: 640,
          labelY: 100,
          walkX: 560,
          walkY: 468,
          defaultVerb: 'look',
        },
        {
          id: 'oil_reservoir',
          name: 'Oil Reservoir',
          x: 920,
          y: 372,
          w: 138,
          h: 126,
          labelX: 920,
          labelY: 284,
          walkX: 845,
          walkY: 468,
          defaultVerb: 'use',
        },
        {
          id: 'storm_window',
          name: 'Storm Window',
          x: 1125,
          y: 220,
          w: 156,
          h: 150,
          labelX: 1125,
          labelY: 130,
          walkX: 1015,
          walkY: 468,
          defaultVerb: 'look',
        },
      ];
    }

    // Scene 3: Cliff Shrine & Boathouse
    return [
      {
        id: 'dock_path',
        name: 'Dock Path',
        x: 135,
        y: 396,
        w: 146,
        h: 124,
        labelX: 135,
        labelY: 310,
        walkX: 215,
        walkY: 464,
        defaultVerb: 'use',
        isExit: true,
      },
      {
        id: 'shrine_candles',
        name: 'Shrine Candles',
        x: 375,
        y: 310,
        w: 130,
        h: 130,
        labelX: 375,
        labelY: 222,
        walkX: 395,
        walkY: 466,
        defaultVerb: 'look',
      },
      {
        id: 'tide_pool',
        name: 'Tide Pool',
        x: 635,
        y: 462,
        w: 186,
        h: 78,
        labelX: 635,
        labelY: 400,
        walkX: 565,
        walkY: 468,
        defaultVerb: state.flags.tookCharm ? 'look' : 'take',
      },
      {
        id: 'boathouse_crate',
        name: 'Boathouse Crate',
        x: 875,
        y: 390,
        w: 136,
        h: 104,
        labelX: 875,
        labelY: 314,
        walkX: 840,
        walkY: 466,
        defaultVerb: state.flags.tookLensCloth ? 'look' : 'take',
      },
      {
        id: 'cliff_winch',
        name: 'Cliff Rope Winch',
        x: 1115,
        y: 350,
        w: 146,
        h: 144,
        labelX: 1115,
        labelY: 254,
        walkX: 1030,
        walkY: 464,
        defaultVerb: state.flags.tookRope ? 'look' : 'take',
      },
    ];
  }

  function hasItem(state, itemId) {
    return state.inventory.indexOf(itemId) !== -1;
  }

  function addItem(state, itemId) {
    if (!hasItem(state, itemId)) {
      state.inventory.push(itemId);
    }
  }

  function removeItem(state, itemId) {
    const idx = state.inventory.indexOf(itemId);
    if (idx !== -1) state.inventory.splice(idx, 1);
    if (state.selectedItem === itemId) state.selectedItem = null;
  }

  function say(state, speaker, text, choices) {
    state.dialogue = {
      speaker: speaker || LG.Dialogue.SPEAKERS.wren,
      text: text,
      choices: choices || [],
    };
  }

  function transitionScene(state, nextScene, spawnX, facing) {
    state.scene = nextScene;
    state.player.x = spawnX;
    state.player.targetX = spawnX;
    state.player.y = 464;
    state.player.targetY = 464;
    state.player.facing = facing || 1;
    state.player.walking = false;
    state.player.pendingAction = null;
    state.hoveredHotspot = null;
    state.selectedItem = null;
    state.flashAlpha = 0.25;
  }

  function completeRopeTrade(state) {
    removeItem(state, 'coil_of_rope');
    addItem(state, 'oil_can');
    state.flags.helpedBram = true;
    state.flags.talkedToBram = true;
    LG.Audio.playSuccess();
    const reply = {
      speaker: LG.Dialogue.SPEAKERS.bram,
      text: '"Now THAT is honest tarred hemp! Watch the skiff locker rise... there she is! Take my spare Oil Can, Wren—get that beacon burning before the red sails hit the reef!"',
      choices: [
        { id: 'bram_after_lamp', label: 'Remind me what the lamp needs.' },
        { id: 'close', label: 'Heading straight for the lighthouse!' },
      ],
    };
    state.dialogue = reply;
    return reply;
  }

  function triggerEnding(state) {
    removeItem(state, 'matches');
    state.flags.litLantern = true;
    LG.Audio.playLanternFlare();
    transitionScene(state, 'dock', 610, 1);
    state.flashAlpha = 0.85;
    state.dialogue = LG.Dialogue.getBramGreeting(state);
  }

  function interactItemOnHotspot(state, itemId, hotspot) {
    const W = LG.Dialogue.SPEAKERS.wren;
    const B = LG.Dialogue.SPEAKERS.bram;
    const item = ITEMS[itemId];

    // Puzzle: Lens Cloth on Great Fresnel Lens
    if (itemId === 'lens_cloth' && hotspot.id === 'fresnel_lens') {
      if (state.flags.cleanedLens) {
        say(state, W, 'The French glass already gleams like cut ice.');
        return;
      }
      state.flags.cleanedLens = true;
      removeItem(state, 'lens_cloth');
      LG.Audio.playSuccess();
      say(
        state,
        W,
        'The chamois lifts away thick coastal soot—and reveals a hairline crack along the seaward prism! I shift the brass mounting ring a hair left so the beam will cast straight past the shoals.'
      );
      return;
    }

    // Puzzle: Coil of Rope on Bram or Snapped Winch
    if (itemId === 'coil_of_rope' && (hotspot.id === 'bram' || hotspot.id === 'mooring_winch')) {
      if (state.flags.helpedBram) {
        say(state, B, '"Winch is already lashed tighter than a gale rig, Wren."');
        return;
      }
      completeRopeTrade(state);
      return;
    }

    // Puzzle: Brass Key on Oil Reservoir
    if (itemId === 'brass_key' && hotspot.id === 'oil_reservoir') {
      if (state.flags.reservoirUnlocked) {
        say(state, W, 'The brass padlock already hangs open on the filler chain.');
        return;
      }
      state.flags.reservoirUnlocked = true;
      LG.Audio.playSuccess();
      say(
        state,
        W,
        'The salt-crusted brass padlock clicks open on the first turn! The copper filler cap swings wide—ready for fresh lamp oil.'
      );
      return;
    }

    // Puzzle: Oil Can on Oil Reservoir
    if (itemId === 'oil_can' && hotspot.id === 'oil_reservoir') {
      if (!state.flags.reservoirUnlocked) {
        LG.Audio.playWrong();
        say(
          state,
          W,
          'The brass padlock is clamped tight across the filler cap. My Brass Key should persuade it first.'
        );
        return;
      }
      if (state.flags.reservoirFilled) {
        say(state, W, 'The sight-glass already glows golden to the brim.');
        return;
      }
      state.flags.reservoirFilled = true;
      removeItem(state, 'oil_can');
      LG.Audio.playSuccess();
      say(
        state,
        W,
        'Clear amber oil glugs smoothly into the copper reservoir until the sight-glass rises full. The braided cotton wick drinks it right up.'
      );
      return;
    }

    // Puzzle: Matches on Great Fresnel Lens or Oil Reservoir burner
    if (itemId === 'matches' && (hotspot.id === 'fresnel_lens' || hotspot.id === 'oil_reservoir')) {
      if (!state.flags.cleanedLens) {
        LG.Audio.playWrong();
        say(
          state,
          W,
          'Lighting the burner under all that tar-thick soot would only smother the prism. I need a proper Lens Cloth from the boathouse first.'
        );
        return;
      }
      if (!state.flags.reservoirUnlocked) {
        LG.Audio.playWrong();
        say(
          state,
          W,
          'The oil reservoir is still padlocked and dry. Unlock it with the Brass Key and fill it with oil before wasting a storm match.'
        );
        return;
      }
      if (!state.flags.reservoirFilled) {
        LG.Audio.playWrong();
        say(
          state,
          W,
          'The wick is still bone dry! Striking a match now would only toast my fingertips—I need Bram\'s Oil Can first.'
        );
        return;
      }
      triggerEnding(state);
      return;
    }

    // Story bonus: Storm Charm on Bram
    if (itemId === 'storm_charm' && hotspot.id === 'bram') {
      LG.Audio.playPickup();
      state.dialogue = LG.Dialogue.handleBramChoice('bram_charm_topic', state, {
        completeRopeTrade: function () {
          return completeRopeTrade(state);
        },
      });
      return;
    }

    // Story bonus: Storm Charm on Shrine Candles
    if (itemId === 'storm_charm' && hotspot.id === 'shrine_candles') {
      LG.Audio.playPickup();
      say(
        state,
        W,
        'I hold the sea-glass gull beside the shrine flames. Its teal wing catches the candlelight like calm water inside a squall.'
      );
      return;
    }

    // Witty specific wrong-use responses (never a dead end)
    LG.Audio.playWrong();
    if (itemId === 'matches' && hotspot.id === 'boathouse_crate') {
      say(state, W, 'Setting fire to the harbour\'s supply crate might draw the fleet\'s eye, but Bram would never forgive me.');
    } else if (itemId === 'matches' && hotspot.id === 'bram') {
      say(state, B, '"Keep that matchbox dry, Wren—my pipe\'s already lit and the tower needs that spark far more than I do!"');
    } else if (itemId === 'matches' && hotspot.id === 'shrine_candles') {
      say(state, W, 'The sheltered tallow candles are already burning steady behind the basalt overhang.');
    } else if (itemId === 'brass_key' && hotspot.id === 'bram') {
      say(state, B, '"That\'s the keeper\'s reservoir key, lad. Won\'t fit my jammed skiff winch—only stout hemp rope will."');
    } else if (itemId === 'brass_key' && hotspot.id === 'fresnel_lens') {
      say(state, W, 'Brass against French prism glass? Grandfather would haunt the spiral stairs if I scratched that lens.');
    } else if (itemId === 'oil_can' && hotspot.id === 'fresnel_lens') {
      say(state, W, 'Lamp oil belongs inside the copper reservoir below, not splashed across the polished glass.');
    } else if (itemId === 'lens_cloth' && hotspot.id === 'storm_window') {
      say(state, W, 'Polishing storm glass while the gale throws rain at it feels like bailing the cove with a spoon.');
    } else if (itemId === 'coil_of_rope' && hotspot.id === 'cliff_winch') {
      say(state, W, 'I just wrestled this rope off the cliff winch—Bram needs it down on the harbour pier.');
    } else {
      say(
        state,
        W,
        'Using the ' + item.name + ' on the ' + hotspot.name + ' won\'t relight the harbour before the tide turns.'
      );
    }
  }

  function interactHotspot(state, hotspot, verbOverride) {
    const W = LG.Dialogue.SPEAKERS.wren;
    const B = LG.Dialogue.SPEAKERS.bram;
    const verb = verbOverride || state.verb;

    // If an inventory item is armed and verb is use (or direct item click), apply item
    if (state.selectedItem && (verb === 'use' || !verbOverride)) {
      const chosen = state.selectedItem;
      state.selectedItem = null;
      interactItemOnHotspot(state, chosen, hotspot);
      return;
    }

    // Scene exits
    if (hotspot.id === 'lighthouse_boat') {
      if (state.flags.litLantern) {
        LG.Audio.playClick();
        say(
          state,
          W,
          'Four lantern-lit fishing boats glide safely through the channel—Kestrel leading the line with her red sails furled against the wind.'
        );
        return;
      }
      if (verb === 'use' || verb === 'take') {
        LG.Audio.playStep();
        transitionScene(state, 'lighthouse', 240, 1);
        say(
          state,
          W,
          'I row Bram\'s little ferry skiff across the choppy cove and climb the spiral steps into the dark lamp room.'
        );
        return;
      }
      if (verb === 'talk') {
        say(state, W, 'The timber skiff creaks politely against the pilings, ready to ferry me to the lighthouse.');
        return;
      }
      say(
        state,
        W,
        'Bram\'s weathered ferry skiff bobs at the jetty steps. Use it to row across the channel to the lighthouse tower.'
      );
      return;
    }

    if (hotspot.id === 'boathouse_path') {
      if (verb === 'use' || verb === 'take') {
        LG.Audio.playStep();
        transitionScene(state, 'shrine', 220, 1);
        say(
          state,
          W,
          'Wet basalt steps climb east beneath the cliff overhang, where candle glow warms the old sea-shrine and boathouse.'
        );
        return;
      }
      say(
        state,
        W,
        'A narrow stone path winds east along the bluff toward the cliff shrine and boathouse.'
      );
      return;
    }

    if (hotspot.id === 'harbour_stairs') {
      if (verb === 'use' || verb === 'take') {
        LG.Audio.playStep();
        transitionScene(state, 'dock', 290, 1);
        say(state, W, 'Back on the rain-slick timber dock. The harbour swell is rising fast.');
        return;
      }
      say(state, W, 'Iron spiral steps wind down to the lighthouse landing and the ferry skiff back to the dock.');
      return;
    }

    if (hotspot.id === 'dock_path') {
      if (verb === 'use' || verb === 'take') {
        LG.Audio.playStep();
        transitionScene(state, 'dock', 1020, -1);
        say(state, W, 'I descend the wet stone trail back onto the harbour dock.');
        return;
      }
      say(state, W, 'The cliffside path leads west back to Bram and the harbour pier.');
      return;
    }

    // NPC: Ferryman Bram
    if (hotspot.id === 'bram') {
      if (verb === 'talk' || verb === 'use') {
        LG.Audio.playClick();
        const greeting = LG.Dialogue.getBramGreeting(state);
        state.flags.talkedToBram = true;
        state.dialogue = greeting;
        return;
      }
      if (verb === 'take') {
        LG.Audio.playWrong();
        say(state, B, '"Hands off my oilskin coat, Wren—forty winters of sea-salt hold these seams together!"');
        return;
      }
      say(
        state,
        W,
        state.flags.helpedBram
          ? 'Old Ferryman Bram puffs his pipe with relief, watching the mended skiff winch hold steady against the tide.'
          : 'Old Ferryman Bram hunches in his yellow sou\'wester beside a snapped winch line, peering anxiously toward the dark reefs.'
      );
      return;
    }

    // Dock hotspots
    if (hotspot.id === 'salt_crates') {
      if (verb === 'take') {
        LG.Audio.playWrong();
        say(state, W, 'Those herring-salt crates weigh more than I do—and none of them hold lamp oil.');
      } else if (verb === 'use') {
        say(state, W, 'Only rock salt and coiled cod-hooks inside. The keeper\'s lens cloth is kept over at the boathouse.');
      } else if (verb === 'talk') {
        say(state, W, 'The salt crates keep their own salty silence.');
      } else {
        say(state, W, 'Weathered timber crates stamped "GREYWATER FISHERY." Sea spray darkens their pine slats.');
      }
      return;
    }

    if (hotspot.id === 'mooring_winch') {
      if (state.flags.helpedBram) {
        say(
          state,
          W,
          'Tarred hemp from the cliff shrine wraps cleanly around Bram\'s iron capstan, holding the skiff locker clear of the tide.'
        );
      } else if (verb === 'take') {
        say(state, W, 'What\'s left of the snapped line is frayed into soggy ribbons—useless for hauling.');
      } else if (verb === 'use') {
        say(state, W, 'The winch gears turn fine, but the rotted rope parted right at the drum. It needs a stout Coil of Rope.');
      } else {
        say(state, W, 'A rusted harbour winch with a frayed, snapped hemp line dangling toward the dark water.');
      }
      return;
    }

    // Lighthouse hotspots
    if (hotspot.id === 'logbook') {
      state.flags.readLogbook = true;
      LG.Audio.playClick();
      if (verb === 'take') {
        say(state, W, 'A keeper\'s logbook never leaves the lamp room lectern—it belongs to the tower.');
      } else {
        say(
          state,
          W,
          'Grandfather\'s final ink entry reads: "Storm soot hides a hairline crack on the seaward prism—polish with chamois cloth first, unlock the brass reservoir with the keeper\'s key, fill with oil, then strike true."'
        );
      }
      return;
    }

    if (hotspot.id === 'fresnel_lens') {
      if (verb === 'take') {
        LG.Audio.playWrong();
        say(state, W, 'Two hundred pounds of hand-ground French crystal and cast brass. I\'d rather light it where it stands.');
      } else if (verb === 'use') {
        if (!state.flags.cleanedLens) {
          say(state, W, 'My coat sleeve only smears the oily storm soot. I need the soft Lens Cloth from the boathouse.');
        } else if (!state.flags.reservoirFilled) {
          say(state, W, 'The crystal rings sparkle cleanly now, waiting for fuel in the oil reservoir below.');
        } else {
          say(state, W, 'The wick is soaked and the prism is spotless—select my Matches and use them here to ignite the beacon!');
        }
      } else if (verb === 'talk') {
        say(state, W, 'My voice echoes softly inside the curved crystal dome.');
      } else {
        say(
          state,
          W,
          state.flags.cleanedLens
            ? 'The Great Fresnel Lens gleams cleanly—the realigned hairline prism crack catches my hand-lantern like spun gold.'
            : 'The monumental Fresnel lens is dulled by a thick cloak of dark storm soot. Without wiping it clean, no beam will pierce this gale.'
        );
      }
      return;
    }

    if (hotspot.id === 'oil_reservoir') {
      if (verb === 'take') {
        LG.Audio.playWrong();
        say(state, W, 'It\'s riveted straight into the tower\'s cast-iron pedestal.');
      } else if (verb === 'use') {
        if (!state.flags.reservoirUnlocked) {
          say(state, W, 'A tarnished brass padlock seals the filler cap. My Brass Key from the inventory should unlock it.');
        } else if (!state.flags.reservoirFilled) {
          say(state, W, 'The filler cap is unlocked and hollow-dry. I need to pour Bram\'s Oil Can in here.');
        } else {
          say(state, W, 'The copper tank is full to the brass sight-line—now select Matches to light the great lamp!');
        }
      } else {
        if (!state.flags.reservoirUnlocked) {
          say(state, W, 'A riveted copper oil reservoir. Its sight-glass is empty, and a heavy brass padlock guards the filler cap.');
        } else if (!state.flags.reservoirFilled) {
          say(state, W, 'The brass padlock hangs unlocked, waiting for a fresh pour of lamp oil.');
        } else {
          say(state, W, 'Clear amber lamp oil shimmers all the way up the glass gauge.');
        }
      }
      return;
    }

    if (hotspot.id === 'storm_window') {
      if (verb === 'take' || verb === 'use') {
        say(state, W, 'Better keep the storm latches bolted—the gale would blow my hand-lantern right out.');
      } else {
        say(
          state,
          W,
          'Rain lashes the arched panes. Far out beyond the black reefs, four tiny red mast-lights pitch in the dark swell—the fleet is searching for our beam.'
        );
      }
      return;
    }

    // Shrine & Boathouse hotspots
    if (hotspot.id === 'shrine_candles') {
      if (verb === 'take') {
        LG.Audio.playWrong();
        say(state, W, 'Never steal a sailor\'s shrine candle before a storm—that\'s asking the tide to swallow your boots.');
      } else if (verb === 'talk') {
        say(state, W, 'I whisper a quiet wish for the Kestrel and the rest of the harbour fleet.');
      } else {
        say(
          state,
          W,
          'Sheltered inside a basalt hollow, amber tallow candles burn for every boat out past the bar. Wax tears trace old names carved into the stone.'
        );
      }
      return;
    }

    if (hotspot.id === 'tide_pool') {
      if (verb === 'take' || verb === 'use') {
        if (state.flags.tookCharm) {
          say(state, W, 'Only dark kelp and cold rainwater ripple in the stone basin now.');
        } else {
          state.flags.tookCharm = true;
          addItem(state, 'storm_charm');
          LG.Audio.playPickup();
          say(
            state,
            W,
            'I reach into the chilly tide pool and lift out a carved sea-glass gull—a Storm Charm! Bram might recognize who lost it.'
          );
        }
      } else {
        say(
          state,
          W,
          state.flags.tookCharm
            ? 'Raindrops ring across the dark kelp-lined tide pool, reflecting the warm glow of the shrine candles.'
            : 'Beneath the rain-rippled surface, something smooth and sea-green glints like a tiny wing among the pebbles.'
        );
      }
      return;
    }

    if (hotspot.id === 'boathouse_crate') {
      if (verb === 'take' || verb === 'use') {
        if (state.flags.tookLensCloth) {
          say(state, W, 'Nothing left in the crate besides dry cedar shavings and a bent oarlock.');
        } else {
          state.flags.tookLensCloth = true;
          addItem(state, 'lens_cloth');
          LG.Audio.playPickup();
          say(
            state,
            W,
            'Tucked inside the dry lid is Grandfather\'s folded chamois Lens Cloth! Just the thing to scour the soot off the Great Fresnel Lens.'
          );
        }
      } else {
        say(
          state,
          W,
          state.flags.tookLensCloth
            ? 'An open pine supply crate sheltered under the boathouse eaves.'
            : 'An open keeper\'s crate beneath the boathouse eaves. A soft pale chamois Lens Cloth rests folded inside.'
        );
      }
      return;
    }

    if (hotspot.id === 'cliff_winch') {
      if (verb === 'take' || verb === 'use') {
        if (state.flags.tookRope) {
          say(state, W, 'The iron drum stands bare now—Bram\'s spare hemp is already in good hands.');
        } else {
          state.flags.tookRope = true;
          addItem(state, 'coil_of_rope');
          LG.Audio.playPickup();
          say(
            state,
            W,
            'I slip the heavy Coil of Rope free from the cliff winch drum. Stout tarred hemp—Bram will be grinning ear to ear when he sees this.'
          );
        }
      } else {
        say(
          state,
          W,
          state.flags.tookRope
            ? 'The weathered cliff winch drum sits unspooled, its iron pawl clicking softly in the gust.'
            : 'An old timber-and-iron hauling winch wound thick with a fresh Coil of Rope—far stronger than Bram\'s snapped dock line.'
        );
      }
      return;
    }
  }

  function applyShotPreset(state, shotName) {
    state.shotMode = shotName;
    state.started = true;
    state.selectedItem = null;
    state.verb = 'look';

    if (shotName === 'cover') {
      state.scene = 'dock';
      state.inventory = ['brass_key', 'matches'];
      state.flags.talkedToBram = true;
      state.player.x = 560;
      state.player.targetX = 560;
      state.player.y = 462;
      state.player.targetY = 462;
      state.player.facing = 1;
      state.time = 2.4;
      state.dialogue = {
        speaker: LG.Dialogue.SPEAKERS.bram,
        text: '"Wren! The tower lamp ran dry at sunset and the fishing fleet is two miles off the black reefs—and my skiff winch snapped right before I could reach the spare oil."',
        choices: [
          { id: 'bram_ask_lamp', label: 'What does the lighthouse need?' },
          { id: 'bram_ask_rope', label: 'How can I fix your winch?' },
          { id: 'bram_ask_storm', label: 'How long until the storm breaks?' },
        ],
      };
      return;
    }

    if (shotName === 'lighthouse') {
      state.scene = 'lighthouse';
      state.inventory = ['oil_can', 'matches'];
      state.flags.talkedToBram = true;
      state.flags.readLogbook = true;
      state.flags.tookLensCloth = true;
      state.flags.cleanedLens = true;
      state.flags.tookRope = true;
      state.flags.helpedBram = true;
      state.flags.reservoirUnlocked = true;
      state.player.x = 505;
      state.player.targetX = 505;
      state.player.y = 468;
      state.player.targetY = 468;
      state.player.facing = 1;
      state.time = 4.1;
      state.dialogue = {
        speaker: LG.Dialogue.SPEAKERS.wren,
        text: 'The prism gleams clear of storm soot and the brass padlock hangs open. One pour from Bram\'s Oil Can, then a single storm match to guide the fleet home.',
        choices: [],
      };
      return;
    }

    if (shotName === 'ending') {
      state.scene = 'dock';
      state.inventory = ['brass_key', 'storm_charm'];
      state.flags.talkedToBram = true;
      state.flags.readLogbook = true;
      state.flags.tookLensCloth = true;
      state.flags.cleanedLens = true;
      state.flags.tookRope = true;
      state.flags.helpedBram = true;
      state.flags.reservoirUnlocked = true;
      state.flags.reservoirFilled = true;
      state.flags.tookCharm = true;
      state.flags.litLantern = true;
      state.player.x = 562;
      state.player.targetX = 562;
      state.player.y = 462;
      state.player.targetY = 462;
      state.player.facing = 1;
      state.time = 6.2;
      state.dialogue = {
        speaker: LG.Dialogue.SPEAKERS.bram,
        text: '"Look at that golden sweep, Wren! You mended my winch, scoured the prism clean, and carried your grandfather\'s storm charm home. Every red sail is rounding the breakwater safe."',
        choices: [],
      };
    }
  }

  function drawItemIcon(ctx, itemId, size) {
    const s = size || 44;
    ctx.clearRect(0, 0, s, s);
    ctx.save();
    ctx.translate(s * 0.5, s * 0.5);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (itemId === 'brass_key') {
      ctx.rotate(-0.55);
      ctx.strokeStyle = '#f2c166';
      ctx.fillStyle = '#c48935';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(-10, 0, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#18242e';
      ctx.beginPath();
      ctx.arc(-10, 0, 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-3, 0);
      ctx.lineTo(14, 0);
      ctx.moveTo(8, 0);
      ctx.lineTo(8, 6);
      ctx.moveTo(13, 0);
      ctx.lineTo(13, 5);
      ctx.stroke();
    } else if (itemId === 'matches') {
      // Storm matchbox + protruding red-tipped match
      ctx.fillStyle = '#5c3c28';
      ctx.strokeStyle = '#d9a45b';
      ctx.lineWidth = 2;
      ctx.fillRect(-13, -7, 22, 18);
      ctx.strokeRect(-13, -7, 22, 18);
      ctx.fillStyle = '#e0a958';
      ctx.fillRect(-9, -3, 14, 10);
      // Matchstick
      ctx.strokeStyle = '#f3dfb8';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(2, 4);
      ctx.lineTo(13, -12);
      ctx.stroke();
      ctx.fillStyle = '#e85d35';
      ctx.beginPath();
      ctx.arc(13.5, -12.5, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffd57a';
      ctx.beginPath();
      ctx.arc(14.5, -13.5, 1.4, 0, Math.PI * 2);
      ctx.fill();
    } else if (itemId === 'lens_cloth') {
      ctx.fillStyle = '#e7d5b0';
      ctx.strokeStyle = '#b49462';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-13, -8);
      ctx.quadraticCurveTo(0, -13, 13, -6);
      ctx.quadraticCurveTo(15, 6, 8, 13);
      ctx.quadraticCurveTo(-4, 10, -14, 12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#9c7d4d';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-6, -4);
      ctx.quadraticCurveTo(2, 1, 7, -1);
      ctx.moveTo(-7, 4);
      ctx.quadraticCurveTo(1, 6, 6, 4);
      ctx.stroke();
    } else if (itemId === 'coil_of_rope') {
      ctx.strokeStyle = '#c89b5d';
      ctx.lineWidth = 4;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.ellipse(0, i * 4 - 4, 13 - i * 1.5, 6, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.strokeStyle = '#8b6232';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(8, 5);
      ctx.quadraticCurveTo(15, 11, 11, 15);
      ctx.stroke();
    } else if (itemId === 'oil_can') {
      // Copper oil can with long spout
      ctx.fillStyle = '#c97236';
      ctx.strokeStyle = '#f2b872';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-11, 13);
      ctx.lineTo(-9, -3);
      ctx.lineTo(5, -3);
      ctx.lineTo(7, 13);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Spout
      ctx.beginPath();
      ctx.moveTo(2, -3);
      ctx.lineTo(15, -14);
      ctx.stroke();
      // Handle
      ctx.beginPath();
      ctx.arc(-11, 4, 5, Math.PI * 0.5, Math.PI * 1.5);
      ctx.stroke();
      // Amber drop
      ctx.fillStyle = '#ffd06b';
      ctx.beginPath();
      ctx.arc(16, -11, 2.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (itemId === 'storm_charm') {
      // Carved sea-glass gull talisman on cord
      ctx.strokeStyle = '#d4b483';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, -11, 4.5, Math.PI, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#6dd4c9';
      ctx.strokeStyle = '#d3faf5';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-14, -2);
      ctx.quadraticCurveTo(-5, -10, 0, -2);
      ctx.quadraticCurveTo(6, -10, 14, -2);
      ctx.quadraticCurveTo(5, 3, 0, 12);
      ctx.quadraticCurveTo(-5, 3, -14, -2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  }

  LG.Puzzles = {
    ITEMS: ITEMS,
    createInitialState: createInitialState,
    getSceneHotspots: getSceneHotspots,
    interactHotspot: interactHotspot,
    completeRopeTrade: completeRopeTrade,
    applyShotPreset: applyShotPreset,
    drawItemIcon: drawItemIcon,
  };
})(window);
