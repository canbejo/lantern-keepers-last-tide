// Dialogue lines, branching NPC conversations, Bram's memory state, and story hints.
(function (root) {
  'use strict';

  const LG = (root.LanternGame = root.LanternGame || {});

  const SPEAKERS = {
    wren: { id: 'wren', name: 'Wren', role: 'Lantern Keeper' },
    bram: { id: 'bram', name: 'Ferryman Bram', role: 'Old Harbour Pilot' },
    narrator: { id: 'narrator', name: 'Tide Journal', role: 'Harbour Notes' },
  };

  function getBramGreeting(state) {
    if (state.flags.litLantern) {
      if (state.flags.tookCharm) {
        return {
          speaker: SPEAKERS.bram,
          text: '"Look at that golden sweep, Wren! You mended my winch, scoured the prism clean, and carried your grandfather\'s storm charm home. The red sails are already rounding the breakwater."',
          choices: [
            { id: 'bram_end_fleet', label: 'How many boats are coming in?' },
            { id: 'bram_end_charm', label: 'My grandfather\'s charm kept the tide calm.' },
            { id: 'close', label: 'Watch the harbour beam' },
          ],
        };
      }
      return {
        speaker: SPEAKERS.bram,
        text: '"You did it, Wren! After you rescued my winch with that cliff rope and cleaned the old prism, the lighthouse burns brighter than it has in twenty winters. Every boat in the fleet sees home."',
        choices: [
          { id: 'bram_end_fleet', label: 'How many boats are coming in?' },
          { id: 'bram_end_winch', label: 'Glad your skiff held through the squall.' },
          { id: 'close', label: 'Watch the harbour beam' },
        ],
      };
    }

    if (state.flags.helpedBram) {
      let progressNote = 'Get that oil up to the tower lamp before the squall swallows the shoals.';
      if (!state.flags.cleanedLens) {
        progressNote = 'Mind the prism soot up in the lamp room too—my old cloth crate at the boathouse should still hold a chamois.';
      } else if (!state.flags.reservoirUnlocked) {
        progressNote = 'The brass padlock on the oil tank still clicks open with your keeper\'s key, then pour the oil and strike a match.';
      } else if (!state.flags.reservoirFilled) {
        progressNote = 'The tank is unlocked now—pour that oil in and put a storm match to the wick!';
      } else {
        progressNote = 'Tank\'s brimming and glass is spotless—all that\'s left is a match to the burner!';
      }

      const choices = [
        { id: 'bram_after_lamp', label: 'Tell me about the lighthouse again.' },
        { id: 'bram_after_fleet', label: 'How close is the fishing fleet?' },
      ];
      if (state.flags.tookCharm) {
        choices.push({ id: 'bram_charm_topic', label: 'Show him the sea-glass Storm Charm.' });
      } else {
        choices.push({ id: 'close', label: 'I\'ll race back to the tower.' });
      }

      return {
        speaker: SPEAKERS.bram,
        text: '"My winch sits taut as harp wire thanks to your rope, Wren. ' + progressNote + '"',
        choices: choices,
      };
    }

    if (state.flags.tookRope) {
      const choices = [
        { id: 'bram_give_rope', label: 'Hand over the Coil of Rope.' },
        { id: 'bram_ask_lamp', label: 'Why did the lighthouse lamp go dark?' },
        { id: 'close', label: 'Give me a moment.' },
      ];
      return {
        speaker: SPEAKERS.bram,
        text: '"Hah—sharp eyes, Wren! You climbed the cliff shrine and hauled back my spare hemp coil. Toss me that rope and I\'ll crank the skiff locker free for your oil can."',
        choices: choices,
      };
    }

    if (state.flags.talkedToBram) {
      const choices = [
        { id: 'bram_ask_rope', label: 'Where can I find stout rope?' },
        { id: 'bram_ask_lamp', label: 'What happened to the tower lamp?' },
      ];
      if (state.flags.tookCharm) {
        choices.push({ id: 'bram_charm_topic', label: 'Show him the sea-glass Storm Charm.' });
      } else {
        choices.push({ id: 'close', label: 'I\'ll head east to the boathouse.' });
      }
      return {
        speaker: SPEAKERS.bram,
        text: '"The dusk swell is rising fast, Wren. Without a coil of hemp from the cliff boathouse to mend this snapped winch, my spare oil can stays trapped under the skiff boards."',
        choices: choices,
      };
    }

    // First conversation with Bram
    return {
      speaker: SPEAKERS.bram,
      text: '"Wren! Thank the tide you\'re here. The tower lamp ran dry at sunset and the fishing fleet is two miles off the black reefs—and my skiff winch snapped right before I could reach the spare oil."',
      choices: [
        { id: 'bram_ask_lamp', label: 'What does the lighthouse need to relight?' },
        { id: 'bram_ask_rope', label: 'How can I help fix your winch?' },
        { id: 'bram_ask_storm', label: 'How long before the storm breaks?' },
      ],
    };
  }

  function handleBramChoice(choiceId, state, actions) {
    if (choiceId === 'close') {
      return {
        speaker: SPEAKERS.wren,
        text: state.flags.litLantern
          ? 'The golden beam cuts cleanly across the rain. Every sail on the horizon turns safely toward the harbour wall.'
          : 'No time to lose. The dusk tide is already climbing the lower pilings.',
        choices: [],
      };
    }

    if (choiceId === 'bram_ask_lamp') {
      return {
        speaker: SPEAKERS.bram,
        text: '"Three troubles at once, lad: the great Fresnel lens is choked with storm soot, the oil reservoir is bone dry behind its brass padlock, and the wick waits for a dry match. Take my ferry skiff over whenever you\'re ready."',
        choices: [
          { id: 'bram_ask_rope', label: 'Where is your spare lamp oil?' },
          { id: 'bram_ask_cloth', label: 'Is there anything to wipe the lens?' },
          { id: 'close', label: 'I\'ll see to the lantern.' },
        ],
      };
    }

    if (choiceId === 'bram_ask_rope') {
      return {
        speaker: SPEAKERS.bram,
        text: '"My spare oil can is wedged inside the skiff locker, and this rotted line snapped like wet twine. Follow the east stone path to the cliff shrine boathouse—there\'s a stout coil of tarred rope wound on the old cliff winch."',
        choices: [
          { id: 'bram_ask_cloth', label: 'Anything else at the boathouse?' },
          { id: 'bram_ask_storm', label: 'How fierce is this gale?' },
          { id: 'close', label: 'On my way to the cliff shrine.' },
        ],
      };
    }

    if (choiceId === 'bram_ask_cloth') {
      return {
        speaker: SPEAKERS.bram,
        text: '"Aye—your grandfather kept a chamois lens cloth tucked inside the wooden boathouse crate by the shrine candles. Nothing else clears salt-soot off French prism glass without scratching it."',
        choices: [
          { id: 'bram_ask_rope', label: 'And the rope for your winch?' },
          { id: 'close', label: 'I\'ll fetch both right away.' },
        ],
      };
    }

    if (choiceId === 'bram_ask_storm') {
      return {
        speaker: SPEAKERS.bram,
        text: '"Hear the gulls crying inland? Twenty minutes, maybe less, before the squall hides the headland wall. Even old captains lose the channel when the lantern sleeps."',
        choices: [
          { id: 'bram_ask_lamp', label: 'Tell me what the lamp needs.' },
          { id: 'bram_ask_rope', label: 'How do we free your oil can?' },
          { id: 'close', label: 'We won\'t let them miss the channel.' },
        ],
      };
    }

    if (choiceId === 'bram_give_rope') {
      return actions.completeRopeTrade();
    }

    if (choiceId === 'bram_after_lamp') {
      return {
        speaker: SPEAKERS.bram,
        text: '"Climb the spiral stairs to the lamp room: wipe the great lens clean, turn your Brass Key in the reservoir lock, pour the oil, and touch a storm match to the wick. Your grandfather taught you true."',
        choices: [
          { id: 'bram_after_fleet', label: 'Can you still spot the fleet?' },
          { id: 'close', label: 'Back to the lighthouse.' },
        ],
      };
    }

    if (choiceId === 'bram_after_fleet') {
      return {
        speaker: SPEAKERS.bram,
        text: '"Four red lanterns bobbing beyond the outer bar—Kestrel, Sea-Lark, Bellwether, and young Maren\'s dory. Give them a sweeping beam and they\'ll glide straight into calm water."',
        choices: [
          { id: 'close', label: 'I\'ll light the tower right now.' },
        ],
      };
    }

    if (choiceId === 'bram_charm_topic') {
      return {
        speaker: SPEAKERS.bram,
        text: '"By the salt—that\'s old Keeper Hale\'s sea-glass gull! He dropped it in the cliff tide pool the night he retired. Said it always finds the hand that belongs at the top of the tower."',
        choices: [
          { id: 'close', label: 'I\'ll keep it close in my coat.' },
        ],
      };
    }

    if (choiceId === 'bram_end_fleet') {
      return {
        speaker: SPEAKERS.bram,
        text: '"Every last hull—Kestrel\'s already dropping sail by the pier, and Maren\'s ringing her brass bell from the bow. You saved the whole tide, Wren."',
        choices: [{ id: 'close', label: 'Let the beam sweep on.' }],
      };
    }

    if (choiceId === 'bram_end_charm') {
      return {
        speaker: SPEAKERS.bram,
        text: '"Your grandfather always swore the sea remembers a careful keeper. Tonight it remembered two of you."',
        choices: [{ id: 'close', label: 'Rest easy, Bram.' }],
      };
    }

    if (choiceId === 'bram_end_winch') {
      return {
        speaker: SPEAKERS.bram,
        text: '"Tightest splice this pier has seen in a decade! Next calm morning, I owe you hot cider and a fresh coat of tar on the skiff."',
        choices: [{ id: 'close', label: 'Deal, Bram.' }],
      };
    }

    return {
      speaker: SPEAKERS.wren,
      text: 'The rain taps softly against my lantern hood.',
      choices: [],
    };
  }

  function getHintLine(state) {
    if (state.flags.litLantern) {
      return 'The lighthouse beam sweeps across the dusk harbour and the fishing fleet is safe! Enjoy the ending or click Play Again.';
    }
    if (!state.flags.talkedToBram) {
      return 'Hint: Select Talk (or double-click) on Ferryman Bram at the harbour dock to learn why the lighthouse went dark.';
    }
    if (!state.flags.tookLensCloth && !state.flags.cleanedLens) {
      return 'Hint: Follow the Boathouse Path east to the Cliff Shrine and Take the Lens Cloth from the Boathouse Crate.';
    }
    if (!state.flags.cleanedLens) {
      return 'Hint: Take the Lighthouse Boat to the Lamp Room, select the Lens Cloth in your inventory, and Use it on the Great Fresnel Lens.';
    }
    if (!state.flags.tookRope && !state.flags.helpedBram) {
      return 'Hint: Visit the Cliff Shrine & Boathouse and Take the Coil of Rope from the Cliff Rope Winch.';
    }
    if (!state.flags.helpedBram) {
      return 'Hint: Return to the Harbour Dock and Use the Coil of Rope on Ferryman Bram (or Talk to him) to receive the Oil Can.';
    }
    if (!state.flags.reservoirUnlocked) {
      return 'Hint: In the Lighthouse Lamp Room, select your Brass Key and Use it on the Oil Reservoir to unlock the brass padlock.';
    }
    if (!state.flags.reservoirFilled) {
      return 'Hint: Select the Oil Can in your inventory and Use it on the unlocked Oil Reservoir.';
    }
    return 'Hint: Select your Matches and Use them on the Great Fresnel Lens (or Oil Reservoir burner) to relight the lighthouse!';
  }

  function getObjectiveLine(state) {
    if (state.flags.litLantern) {
      return 'The lantern burns bright — the fishing fleet is sailing safely home.';
    }
    if (!state.flags.talkedToBram) {
      return 'Talk to Ferryman Bram on the harbour dock.';
    }
    if (!state.flags.tookLensCloth && !state.flags.cleanedLens) {
      return 'Find a Lens Cloth at the Cliff Shrine boathouse.';
    }
    if (!state.flags.cleanedLens) {
      return 'Clean the sooty Great Fresnel Lens inside the Lighthouse Lamp Room.';
    }
    if (!state.flags.tookRope && !state.flags.helpedBram) {
      return 'Fetch the Coil of Rope from the Cliff Shrine winch for Bram.';
    }
    if (!state.flags.helpedBram) {
      return 'Bring the Coil of Rope to Ferryman Bram to trade for his Oil Can.';
    }
    if (!state.flags.reservoirUnlocked) {
      return 'Unlock the Lighthouse Oil Reservoir with your Brass Key.';
    }
    if (!state.flags.reservoirFilled) {
      return 'Pour lamp oil from the Oil Can into the Lighthouse Oil Reservoir.';
    }
    return 'Strike your Matches at the Great Fresnel Lens to relight the beacon.';
  }

  LG.Dialogue = {
    SPEAKERS: SPEAKERS,
    getBramGreeting: getBramGreeting,
    handleBramChoice: handleBramChoice,
    getHintLine: getHintLine,
    getObjectiveLine: getObjectiveLine,
  };
})(window);
