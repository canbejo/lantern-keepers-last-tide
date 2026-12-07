// Painterly canvas renderer for all three coastal scenes, weather, lighting, and hotspot markers.
(function (root) {
  'use strict';

  const LG = (root.LanternGame = root.LanternGame || {});

  const W = 1280;
  const H = 524;

  // Deterministic pseudo-random generator for organic brush textures without frame jitter
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function paintBrushDabs(ctx, seed, count, bounds, colors, minW, maxW, minH, maxH, alpha) {
    const rng = mulberry32(seed);
    ctx.save();
    ctx.globalAlpha = alpha;
    for (let i = 0; i < count; i++) {
      const x = bounds.x + rng() * bounds.w;
      const y = bounds.y + rng() * bounds.h;
      const rx = minW + rng() * (maxW - minW);
      const ry = minH + rng() * (maxH - minH);
      const rot = (rng() - 0.5) * 0.45;
      ctx.fillStyle = colors[Math.floor(rng() * colors.length)];
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  function drawCloudBank(ctx, cx, cy, rx, ry, topColor, rimColor, seed) {
    const rng = mulberry32(seed);
    ctx.save();
    for (let i = 0; i < 11; i++) {
      const ox = (rng() - 0.5) * rx * 1.5;
      const oy = (rng() - 0.5) * ry * 0.65;
      const r = ry * (0.55 + rng() * 0.62);
      const px = cx + ox;
      const py = cy + oy;

      // Soft dusk amber underlight wash
      const under = ctx.createRadialGradient(px, py + r * 0.34, r * 0.1, px, py + r * 0.28, r * 1.35);
      under.addColorStop(0, rimColor);
      under.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.save();
      ctx.globalAlpha = 0.45;
      ctx.fillStyle = under;
      ctx.beginPath();
      ctx.ellipse(px, py + r * 0.22, r * 1.45, r * 0.72, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Feathered painterly storm-cloud puff
      const puff = ctx.createRadialGradient(px - r * 0.2, py - r * 0.15, r * 0.08, px, py, r * 1.3);
      puff.addColorStop(0, topColor);
      puff.addColorStop(0.68, topColor);
      puff.addColorStop(1, 'rgba(16, 34, 46, 0)');
      ctx.save();
      ctx.globalAlpha = 0.78;
      ctx.fillStyle = puff;
      ctx.beginPath();
      ctx.ellipse(px, py, r * 1.5, r * 0.74, (rng() - 0.5) * 0.18, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  function drawGull(ctx, x, y, scale, wingPhase) {
    const flap = Math.sin(wingPhase) * 6 * scale;
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = 'rgba(220, 228, 224, 0.78)';
    ctx.lineWidth = Math.max(1.5, 2.2 * scale);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-14 * scale, -2 * scale + flap);
    ctx.quadraticCurveTo(-6 * scale, -9 * scale + flap * 0.3, 0, 0);
    ctx.quadraticCurveTo(6 * scale, -9 * scale + flap * 0.3, 14 * scale, -2 * scale + flap);
    ctx.stroke();
    ctx.restore();
  }

  function drawRain(ctx, time, intensity, bounds) {
    const bx = bounds ? bounds.x : 0;
    const by = bounds ? bounds.y : 0;
    const bw = bounds ? bounds.w : W;
    const bh = bounds ? bounds.h : H;
    const count = Math.floor(intensity);
    ctx.save();
    ctx.strokeStyle = 'rgba(188, 218, 230, 0.28)';
    ctx.lineWidth = 1.25;
    for (let i = 0; i < count; i++) {
      const seed = (i * 9301 + 49297) % 233280;
      const frac = seed / 233280;
      const speed = 340 + (i % 7) * 55;
      const x = bx + ((frac * bw + time * -95 + i * 37) % bw + bw) % bw;
      const y = by + ((frac * bh + time * speed + i * 53) % bh);
      const len = 13 + (i % 5) * 4;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - len * 0.28, y + len);
      ctx.stroke();
    }
    ctx.restore();
  }

  // ---------------------------------------------------------------- Scene 1: Harbour Dock at Dusk
  function drawDockScene(ctx, state, time) {
    const lit = state.flags.litLantern;

    // 1. Layered dusk sky gradient (teal-slate meeting burnt amber dusk)
    const sky = ctx.createLinearGradient(0, 0, 0, 285);
    sky.addColorStop(0, lit ? '#0b1c2a' : '#0b1926');
    sky.addColorStop(0.45, lit ? '#173749' : '#163140');
    sky.addColorStop(0.78, lit ? '#2d535c' : '#26444e');
    sky.addColorStop(0.94, lit ? '#9a5f42' : '#7d4b3c');
    sky.addColorStop(1, lit ? '#dfa056' : '#bf7845');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, 290);

    // Painterly gouache sky brush texture
    paintBrushDabs(
      ctx,
      101,
      58,
      { x: 0, y: 8, w: W, h: 250 },
      ['#1e3e4d', '#142c3b', '#335962', '#8f5944', '#c57f4b'],
      32,
      115,
      8,
      24,
      0.19
    );

    // Storm cloud banks with warm dusk undersides
    const drift = Math.sin(time * 0.18) * 14;
    drawCloudBank(ctx, 180 + drift, 74, 210, 48, '#172e3e', '#5a4344', 11);
    drawCloudBank(ctx, 570 - drift * 0.7, 62, 260, 56, '#142a39', '#6e4940', 22);
    drawCloudBank(ctx, 990 + drift * 0.5, 86, 250, 52, '#162d3d', '#67463e', 33);
    drawCloudBank(ctx, 410 + drift * 0.4, 152, 190, 32, '#22404f', '#9a6144', 44);
    drawCloudBank(ctx, 840 - drift * 0.5, 168, 220, 30, '#203c4a', '#8d5841', 55);

    // 2. Distant dark headlands & sea stacks
    ctx.fillStyle = '#122430';
    ctx.beginPath();
    ctx.moveTo(0, 275);
    ctx.lineTo(0, 226);
    ctx.quadraticCurveTo(95, 206, 175, 238);
    ctx.quadraticCurveTo(255, 214, 345, 245);
    ctx.quadraticCurveTo(430, 262, 515, 275);
    ctx.closePath();
    ctx.fill();

    // Far eastern cliff silhouette
    ctx.fillStyle = '#142836';
    ctx.beginPath();
    ctx.moveTo(860, 276);
    ctx.quadraticCurveTo(975, 232, 1090, 206);
    ctx.quadraticCurveTo(1185, 184, 1280, 168);
    ctx.lineTo(1280, 280);
    ctx.closePath();
    ctx.fill();

    // 3. FOCAL POINT: The Lighthouse on the headland across the harbour
    const lhX = 268;
    const lhBaseY = 248;
    // Jagged basalt rock pedestal
    ctx.fillStyle = '#0d1a24';
    ctx.beginPath();
    ctx.moveTo(lhX - 78, 278);
    ctx.lineTo(lhX - 52, 236);
    ctx.lineTo(lhX + 46, 234);
    ctx.lineTo(lhX + 86, 278);
    ctx.closePath();
    ctx.fill();

    // Keeper's cottage beside tower
    ctx.fillStyle = '#1e303c';
    ctx.fillRect(lhX + 20, 220, 34, 24);
    ctx.fillStyle = '#142029';
    ctx.beginPath();
    ctx.moveTo(lhX + 16, 220);
    ctx.lineTo(lhX + 37, 208);
    ctx.lineTo(lhX + 58, 220);
    ctx.closePath();
    ctx.fill();
    // Warm cottage window speck
    ctx.fillStyle = '#d98f46';
    ctx.fillRect(lhX + 33, 228, 7, 7);

    // Tapered painted whitewashed stone lighthouse tower
    const towerGrad = ctx.createLinearGradient(lhX - 24, 110, lhX + 24, 244);
    towerGrad.addColorStop(0, '#c8c4b4');
    towerGrad.addColorStop(0.55, '#8c9496');
    towerGrad.addColorStop(1, '#394c56');
    ctx.fillStyle = towerGrad;
    ctx.beginPath();
    ctx.moveTo(lhX - 24, lhBaseY);
    ctx.lineTo(lhX - 15, 118);
    ctx.lineTo(lhX + 15, 118);
    ctx.lineTo(lhX + 24, lhBaseY);
    ctx.closePath();
    ctx.fill();

    // Crimson coastal warning band around tower
    ctx.fillStyle = '#8b352c';
    ctx.beginPath();
    ctx.moveTo(lhX - 19, 174);
    ctx.lineTo(lhX - 17, 152);
    ctx.lineTo(lhX + 17, 152);
    ctx.lineTo(lhX + 19, 174);
    ctx.closePath();
    ctx.fill();

    // Gallery rail & lantern cupola
    ctx.fillStyle = '#16242f';
    ctx.fillRect(lhX - 21, 114, 42, 6);
    ctx.fillStyle = lit ? '#ffe694' : '#253944';
    ctx.fillRect(lhX - 13, 94, 26, 20);
    // Vertical lantern bars
    ctx.strokeStyle = '#142029';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(lhX - 13, 94, 26, 20);
    ctx.beginPath();
    ctx.moveTo(lhX - 4, 94);
    ctx.lineTo(lhX - 4, 114);
    ctx.moveTo(lhX + 4, 94);
    ctx.lineTo(lhX + 4, 114);
    ctx.stroke();

    // Cupola dome & finial spire
    ctx.fillStyle = '#1a2d39';
    ctx.beginPath();
    ctx.arc(lhX, 94, 14, Math.PI, 0);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(lhX, 71);
    ctx.lineTo(lhX, 82);
    ctx.strokeStyle = '#9aa8aa';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Sweeping golden volumetric beam when relit!
    if (lit) {
      const sweep = Math.sin(time * 0.9) * 0.14;
      ctx.save();
      ctx.translate(lhX, 103);

      // Primary seaward/harbour sweep beam (rightward)
      ctx.save();
      ctx.rotate(-0.04 + sweep);
      const beamR = ctx.createLinearGradient(0, 0, 960, 0);
      beamR.addColorStop(0, 'rgba(255, 240, 175, 0.85)');
      beamR.addColorStop(0.25, 'rgba(255, 208, 106, 0.42)');
      beamR.addColorStop(0.7, 'rgba(245, 174, 78, 0.14)');
      beamR.addColorStop(1, 'rgba(245, 174, 78, 0)');
      ctx.fillStyle = beamR;
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.lineTo(960, -125);
      ctx.lineTo(960, 145);
      ctx.lineTo(0, 10);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Opposite sweep beam (leftward)
      ctx.save();
      ctx.rotate(0.08 - sweep);
      const beamL = ctx.createLinearGradient(0, 0, -300, 0);
      beamL.addColorStop(0, 'rgba(255, 236, 165, 0.7)');
      beamL.addColorStop(1, 'rgba(255, 198, 96, 0)');
      ctx.fillStyle = beamL;
      ctx.beginPath();
      ctx.moveTo(0, -9);
      ctx.lineTo(-300, -58);
      ctx.lineTo(-300, 58);
      ctx.lineTo(0, 9);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Radiant lantern halo
      const halo = ctx.createRadialGradient(0, 0, 4, 0, 0, 112);
      halo.addColorStop(0, 'rgba(255, 252, 224, 0.98)');
      halo.addColorStop(0.32, 'rgba(255, 208, 112, 0.54)');
      halo.addColorStop(0.68, 'rgba(244, 170, 74, 0.18)');
      halo.addColorStop(1, 'rgba(255, 180, 72, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, 112, 0, Math.PI * 2);
      ctx.fill();

      // Golden rain-motes sparkling inside the sweeping light cone
      ctx.fillStyle = 'rgba(255, 240, 184, 0.65)';
      for (let m = 0; m < 18; m++) {
        const dist = 75 + ((m * 47 + time * 32) % 520);
        const spread = Math.sin(m * 3.1 + time * 1.4) * (dist * 0.1);
        ctx.beginPath();
        ctx.arc(dist, spread - dist * 0.03, 1.4 + (m % 3) * 0.65, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Soft coastal mist along distant waterline
    const mistGrad = ctx.createLinearGradient(0, 246, 0, 290);
    mistGrad.addColorStop(0, 'rgba(186, 206, 212, 0)');
    mistGrad.addColorStop(0.55, lit ? 'rgba(232, 198, 146, 0.16)' : 'rgba(154, 186, 198, 0.14)');
    mistGrad.addColorStop(1, 'rgba(186, 206, 212, 0)');
    ctx.fillStyle = mistGrad;
    ctx.fillRect(0, 246, W, 44);

    // 4. Harbour bay water with painterly dusk reflections
    const waterGrad = ctx.createLinearGradient(0, 272, 0, 385);
    waterGrad.addColorStop(0, lit ? '#2c4b59' : '#1f3b49');
    waterGrad.addColorStop(0.45, '#132836');
    waterGrad.addColorStop(1, '#091520');
    ctx.fillStyle = waterGrad;
    ctx.fillRect(0, 272, W, 118);

    // Animated horizontal water brush ripples
    for (let i = 0; i < 42; i++) {
      const y = 278 + (i * 2.55);
      const wave = Math.sin(time * 1.8 + i * 0.7) * 16;
      const x = ((i * 173) % (W - 140)) + wave;
      const w = 44 + (i % 5) * 24;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(222, 146, 86, 0.16)' : 'rgba(130, 178, 192, 0.14)';
      ctx.fillRect(x, y, w, 2.2);
    }

    // Golden shimmer on water beneath lit lighthouse
    if (lit) {
      for (let r = 0; r < 14; r++) {
        const ry = 282 + r * 6.5;
        const rw = 26 + r * 8 + Math.sin(time * 3 + r) * 10;
        ctx.fillStyle = 'rgba(255, 208, 112, ' + (0.36 - r * 0.022).toFixed(2) + ')';
        ctx.fillRect(lhX - rw * 0.5 + Math.sin(time * 2 + r) * 6, ry, rw, 3);
      }
    }

    // Distant fishing fleet silhouettes (in dusk: far tiny dots; in ending: 4 proud boats sailing home!)
    const boats = lit
      ? [
          { x: 430, y: 296, s: 1.05 },
          { x: 585, y: 288, s: 0.88 },
          { x: 745, y: 304, s: 1.15 },
          { x: 1010, y: 294, s: 0.86 },
        ]
      : [
          { x: 545, y: 282, s: 0.45 },
          { x: 660, y: 280, s: 0.38 },
        ];
    boats.forEach(function (b, idx) {
      const bob = Math.sin(time * 2.1 + idx * 1.4) * 2.4;
      ctx.save();
      ctx.translate(b.x, b.y + bob);
      ctx.scale(b.s, b.s);
      // Hull
      ctx.fillStyle = '#121d27';
      ctx.beginPath();
      ctx.moveTo(-26, 0);
      ctx.lineTo(28, 0);
      ctx.lineTo(19, 10);
      ctx.lineTo(-18, 10);
      ctx.closePath();
      ctx.fill();
      // Mast & terracotta sail
      ctx.strokeStyle = '#1d2d3a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -34);
      ctx.stroke();
      ctx.fillStyle = lit ? '#a84733' : '#4a3130';
      ctx.beginPath();
      ctx.moveTo(2, -31);
      ctx.quadraticCurveTo(22, -18, 18, -3);
      ctx.lineTo(2, -5);
      ctx.closePath();
      ctx.fill();
      // Warm mast lantern
      ctx.fillStyle = '#ffcf6e';
      ctx.beginPath();
      ctx.arc(-5, -18, lit ? 3.4 : 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // Animated gulls gliding across dusk sky
    drawGull(ctx, (130 + time * 18) % (W + 80) - 40, 118 + Math.sin(time * 1.6) * 8, 1.0, time * 4.2);
    drawGull(ctx, (460 + time * 14) % (W + 80) - 40, 92 + Math.cos(time * 1.3) * 9, 0.8, time * 3.8 + 1.2);
    drawGull(ctx, (820 + time * 16) % (W + 80) - 40, 146 + Math.sin(time * 1.9) * 7, 0.72, time * 4.6 + 2.4);

    // 5. Foreground Weathered Timber Jetty & Pier Props
    // Support pilings plunging into water
    const pilings = [85, 295, 515, 765, 985, 1180];
    pilings.forEach(function (px) {
      ctx.fillStyle = '#161b20';
      ctx.fillRect(px - 11, 354, 22, 42);
      ctx.fillStyle = '#2a3338';
      ctx.fillRect(px - 9, 354, 7, 36);
    });

    // Timber pier deck
    const deckGrad = ctx.createLinearGradient(0, 355, 0, H);
    deckGrad.addColorStop(0, '#36322f');
    deckGrad.addColorStop(0.35, '#2b2726');
    deckGrad.addColorStop(1, '#19191d');
    ctx.fillStyle = deckGrad;
    ctx.beginPath();
    ctx.moveTo(0, 368);
    ctx.lineTo(1280, 362);
    ctx.lineTo(1280, H);
    ctx.lineTo(0, H);
    ctx.closePath();
    ctx.fill();

    // Individual painted planks & perspective seams
    ctx.strokeStyle = 'rgba(10, 13, 18, 0.65)';
    ctx.lineWidth = 2;
    for (let py = 376; py < H; py += 20) {
      ctx.beginPath();
      ctx.moveTo(0, py);
      ctx.lineTo(W, py - 3);
      ctx.stroke();
    }
    paintBrushDabs(
      ctx,
      202,
      70,
      { x: 0, y: 365, w: W, h: 155 },
      ['#453c35', '#272a2e', '#3a342e', '#1e242b'],
      28,
      92,
      4,
      9,
      0.24
    );

    // Hotspot Prop 1: Moored Ferry Skiff (Lighthouse Boat) on left dock edge
    const skiffBob = Math.sin(time * 2.2) * 3;
    ctx.save();
    ctx.translate(195, 380 + skiffBob);
    ctx.fillStyle = '#533526';
    ctx.strokeStyle = '#8b5f42';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-78, -6);
    ctx.quadraticCurveTo(0, -16, 78, -4);
    ctx.lineTo(58, 26);
    ctx.quadraticCurveTo(0, 34, -62, 24);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Wooden thwart benches & oars
    ctx.fillStyle = '#332018';
    ctx.fillRect(-42, -5, 84, 7);
    ctx.strokeStyle = '#c49862';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-54, 4);
    ctx.lineTo(42, 16);
    ctx.stroke();
    // Mooring rope to cleat
    ctx.strokeStyle = '#b9935f';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(64, -2);
    ctx.quadraticCurveTo(88, 12, 100, -4);
    ctx.stroke();
    ctx.restore();

    // Hotspot Prop 2: Stacked Salt Crates (x: 435)
    ctx.save();
    ctx.translate(435, 412);
    // Back crate
    ctx.fillStyle = '#5c4430';
    ctx.strokeStyle = '#2d1f15';
    ctx.lineWidth = 2;
    ctx.fillRect(-48, -36, 56, 52);
    ctx.strokeRect(-48, -36, 56, 52);
    // Diagonal slat
    ctx.beginPath();
    ctx.moveTo(-48, -36);
    ctx.lineTo(8, 16);
    ctx.stroke();
    // Front lower crate
    ctx.fillStyle = '#6f5339';
    ctx.fillRect(-8, -22, 54, 46);
    ctx.strokeRect(-8, -22, 54, 46);
    ctx.fillStyle = '#8c6b49';
    ctx.fillRect(-8, -22, 54, 9);
    ctx.restore();

    // Hotspot Prop 3: Mooring Winch (x: 695)
    ctx.save();
    ctx.translate(695, 418);
    // Timber base & iron gear frame
    ctx.fillStyle = '#3d2f24';
    ctx.fillRect(-32, 2, 64, 18);
    ctx.fillStyle = '#4f5d66';
    ctx.strokeStyle = '#1b242b';
    ctx.lineWidth = 2;
    ctx.fillRect(-24, -34, 10, 40);
    ctx.fillRect(14, -34, 10, 40);
    // Drum
    ctx.fillStyle = state.flags.helpedBram ? '#c69959' : '#354047';
    ctx.fillRect(-14, -26, 28, 22);
    ctx.strokeRect(-14, -26, 28, 22);
    // Crank wheel
    ctx.strokeStyle = '#8a99a3';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(24, -15, 13, 0, Math.PI * 2);
    ctx.stroke();
    if (state.flags.helpedBram) {
      // Taut fresh hemp coil running down
      ctx.strokeStyle = '#d3a664';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(0, -15);
      ctx.lineTo(-42, 16);
      ctx.stroke();
    } else {
      // Frayed snapped stub
      ctx.strokeStyle = '#9c7b52';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-4, -8);
      ctx.quadraticCurveTo(-18, 2, -26, 12);
      ctx.stroke();
    }
    ctx.restore();

    // Hotspot Prop 5: Eastern Stone Arch & Lantern Post (Boathouse Path, x: 1135)
    ctx.save();
    ctx.translate(1135, 385);
    // Stone cliff steps curving east
    ctx.fillStyle = '#25313a';
    ctx.beginPath();
    ctx.moveTo(-62, 10);
    ctx.lineTo(145, -75);
    ctx.lineTo(145, 52);
    ctx.lineTo(-62, 48);
    ctx.closePath();
    ctx.fill();
    // Wooden guidepost with hanging amber dock lantern
    ctx.fillStyle = '#3c2b1f';
    ctx.fillRect(-26, -78, 9, 98);
    ctx.fillRect(-26, -76, 36, 7);
    // Glowing post lantern
    const postGlow = ctx.createRadialGradient(4, -56, 3, 4, -56, 54);
    postGlow.addColorStop(0, 'rgba(255, 210, 122, 0.72)');
    postGlow.addColorStop(1, 'rgba(255, 170, 72, 0)');
    ctx.fillStyle = postGlow;
    ctx.beginPath();
    ctx.arc(4, -56, 54, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffe194';
    ctx.fillRect(-2, -64, 12, 16);
    ctx.strokeStyle = '#382515';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(-2, -64, 12, 16);
    ctx.restore();

    // Ferryman Bram on the pier
    LG.Characters.drawBram(ctx, 885, 456, time, state);

    // Wren on the dock
    LG.Characters.drawWren(ctx, state.player, time);

    // Light dusk coastal rain (lighter in ending so golden beam shines!)
    drawRain(ctx, time, lit ? 34 : 58);
  }

  // ---------------------------------------------------------------- Scene 2: Lighthouse Lamp Room Interior
  function drawLighthouseScene(ctx, state, time) {
    // 1. Stormy sky seen through panoramic curved lantern windows
    const sky = ctx.createLinearGradient(0, 0, 0, 320);
    sky.addColorStop(0, '#091622');
    sky.addColorStop(0.55, '#193545');
    sky.addColorStop(0.88, '#36555f');
    sky.addColorStop(1, '#7c5545');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, 330);

    // Dramatic storm clouds outside glass
    const drift = Math.sin(time * 0.25) * 18;
    drawCloudBank(ctx, 210 + drift, 108, 220, 54, '#132735', '#4b3b3d', 71);
    drawCloudBank(ctx, 640 - drift * 0.6, 86, 280, 60, '#102331', '#5a4240', 72);
    drawCloudBank(ctx, 1080 + drift * 0.8, 114, 240, 56, '#142938', '#5e4540', 73);

    // Distant dark ocean & tiny pitching red lights of the fishing fleet outside window
    ctx.fillStyle = '#0d1e2b';
    ctx.fillRect(0, 245, W, 85);
    const fleetDots = [165, 295, 1055, 1145];
    fleetDots.forEach(function (fx, idx) {
      const fy = 266 + Math.sin(time * 2.4 + idx) * 2.5;
      ctx.fillStyle = '#ff6b4a';
      ctx.beginPath();
      ctx.arc(fx, fy, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 120, 80, 0.35)';
      ctx.beginPath();
      ctx.arc(fx, fy, 10, 0, Math.PI * 2);
      ctx.fill();
    });

    // Heavy driving storm rain streaking across window panes
    drawRain(ctx, time, 118, { x: 40, y: 20, w: W - 80, h: 295 });

    // 2. Curved iron lantern-room mullions & arched glass framing
    ctx.strokeStyle = '#18242e';
    ctx.lineWidth = 10;
    const mullions = [70, 260, 455, 825, 1020, 1210];
    mullions.forEach(function (mx) {
      ctx.beginPath();
      ctx.moveTo(mx, 20);
      ctx.lineTo(mx, 326);
      ctx.stroke();
    });
    // Horizontal crossbars & vaulted ceiling dome rim
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(0, 148);
    ctx.lineTo(W, 148);
    ctx.moveTo(0, 268);
    ctx.lineTo(W, 268);
    ctx.stroke();

    // Curved ceiling cupola overhang
    ctx.fillStyle = '#111b24';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(W, 0);
    ctx.lineTo(W, 68);
    ctx.quadraticCurveTo(W * 0.5, 18, 0, 68);
    ctx.closePath();
    ctx.fill();

    // 3. Curved stone parapet wall & slate-and-brass gallery floor
    const wallGrad = ctx.createLinearGradient(0, 315, 0, 415);
    wallGrad.addColorStop(0, '#2a3741');
    wallGrad.addColorStop(1, '#1b262f');
    ctx.fillStyle = wallGrad;
    ctx.fillRect(0, 315, W, 95);

    // Painterly stonework texture
    paintBrushDabs(
      ctx,
      303,
      64,
      { x: 0, y: 320, w: W, h: 85 },
      ['#364652', '#22303a', '#43525b', '#19232c'],
      22,
      64,
      8,
      18,
      0.32
    );

    // Brass handrail along parapet
    ctx.fillStyle = '#a5793d';
    ctx.fillRect(0, 314, W, 7);
    ctx.fillStyle = '#e2ba71';
    ctx.fillRect(0, 314, W, 2.2);

    // Circular stone & cast-iron floor
    const floorGrad = ctx.createLinearGradient(0, 404, 0, H);
    floorGrad.addColorStop(0, '#202b33');
    floorGrad.addColorStop(1, '#11181f');
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, 404, W, H - 404);

    // Radial brass floor inlay lines
    ctx.strokeStyle = 'rgba(182, 138, 72, 0.22)';
    ctx.lineWidth = 2;
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath();
      ctx.moveTo(640 + i * 85, 405);
      ctx.lineTo(640 + i * 195, H);
      ctx.stroke();
    }

    // 4. Hotspot Prop 1: Iron Spiral Stairwell Hatch (Harbour Stairs, x: 145)
    ctx.save();
    ctx.translate(145, 428);
    ctx.fillStyle = '#0c131a';
    ctx.beginPath();
    ctx.ellipse(0, 12, 68, 28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#6c7c86';
    ctx.lineWidth = 4;
    ctx.stroke();
    // Spiral iron railing posts
    ctx.strokeStyle = '#9aa8b0';
    ctx.lineWidth = 3;
    for (let s = -45; s <= 45; s += 22) {
      ctx.beginPath();
      ctx.moveTo(s, -36);
      ctx.lineTo(s, 6);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(-55, -36);
    ctx.quadraticCurveTo(0, -54, 55, -36);
    ctx.stroke();
    ctx.restore();

    // 5. Hotspot Prop 2: Keeper's Logbook on Oak Lectern (x: 365)
    ctx.save();
    ctx.translate(365, 392);
    // Pedestal stand
    ctx.fillStyle = '#472f1e';
    ctx.fillRect(-10, -20, 20, 66);
    ctx.fillStyle = '#332014';
    ctx.fillRect(-28, 40, 56, 10);
    // Slanted desk & open cream parchment pages
    ctx.fillStyle = '#5c3d26';
    ctx.beginPath();
    ctx.moveTo(-44, -26);
    ctx.lineTo(44, -26);
    ctx.lineTo(36, -6);
    ctx.lineTo(-36, -6);
    ctx.closePath();
    ctx.fill();
    // Open book pages
    ctx.fillStyle = '#ead9b7';
    ctx.beginPath();
    ctx.moveTo(-34, -30);
    ctx.quadraticCurveTo(-16, -36, 0, -28);
    ctx.quadraticCurveTo(16, -36, 34, -30);
    ctx.lineTo(30, -10);
    ctx.lineTo(-30, -10);
    ctx.closePath();
    ctx.fill();
    // Crimson ribbon bookmark & ink lines
    ctx.strokeStyle = '#8b3228';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(2, -28);
    ctx.lineTo(7, -3);
    ctx.stroke();
    ctx.restore();

    // 6. FOCAL POINT & Hotspot Prop 3: Great Fresnel Lens (x: 640, y: 235)
    ctx.save();
    ctx.translate(640, 240);
    // Cast-iron turret pedestal descending to floor
    const pedGrad = ctx.createLinearGradient(-72, 90, 72, 185);
    pedGrad.addColorStop(0, '#2c3a44');
    pedGrad.addColorStop(0.5, '#465762');
    pedGrad.addColorStop(1, '#1c262e');
    ctx.fillStyle = pedGrad;
    ctx.beginPath();
    ctx.moveTo(-64, 92);
    ctx.lineTo(64, 92);
    ctx.lineTo(86, 195);
    ctx.lineTo(-86, 195);
    ctx.closePath();
    ctx.fill();
    // Brass gear ring
    ctx.fillStyle = '#b98942';
    ctx.fillRect(-72, 84, 144, 14);
    ctx.fillStyle = '#e7be72';
    ctx.fillRect(-72, 84, 144, 4);

    // Crystal glass prism drum
    const clean = state.flags.cleanedLens;
    const lensGrad = ctx.createRadialGradient(-18, -12, 10, 0, 0, 108);
    if (clean) {
      lensGrad.addColorStop(0, 'rgba(255, 240, 188, 0.92)');
      lensGrad.addColorStop(0.45, 'rgba(178, 224, 232, 0.72)');
      lensGrad.addColorStop(0.85, 'rgba(92, 148, 164, 0.65)');
      lensGrad.addColorStop(1, 'rgba(42, 74, 88, 0.85)');
    } else {
      lensGrad.addColorStop(0, 'rgba(96, 104, 106, 0.78)');
      lensGrad.addColorStop(0.5, 'rgba(54, 62, 66, 0.85)');
      lensGrad.addColorStop(1, 'rgba(26, 32, 38, 0.92)');
    }
    ctx.fillStyle = lensGrad;
    ctx.beginPath();
    ctx.moveTo(-88, -78);
    ctx.quadraticCurveTo(0, -108, 88, -78);
    ctx.lineTo(88, 78);
    ctx.quadraticCurveTo(0, 96, -88, 78);
    ctx.closePath();
    ctx.fill();

    // Concentric Fresnel bullseye rings
    ctx.strokeStyle = clean ? 'rgba(255, 242, 200, 0.78)' : 'rgba(130, 142, 146, 0.35)';
    ctx.lineWidth = clean ? 2.6 : 1.8;
    for (let r = 18; r <= 68; r += 16) {
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Horizontal prism louvers
    ctx.strokeStyle = clean ? 'rgba(220, 244, 248, 0.55)' : 'rgba(98, 108, 112, 0.35)';
    ctx.lineWidth = 2;
    for (let ly = -62; ly <= 62; ly += 24) {
      ctx.beginPath();
      ctx.moveTo(-84, ly);
      ctx.lineTo(84, ly);
      ctx.stroke();
    }

    // Soot smudges if not cleaned, OR sparkling hairline crack clue if cleaned!
    if (!clean) {
      paintBrushDabs(
        ctx,
        404,
        28,
        { x: -75, y: -68, w: 150, h: 136 },
        ['#181c20', '#272a2c', '#121518'],
        10,
        28,
        8,
        18,
        0.58
      );
    } else {
      // Subtle amber-white crystal glints & hairline prism crack clue
      ctx.strokeStyle = '#fff5cf';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(22, -32);
      ctx.lineTo(36, -12);
      ctx.lineTo(31, 8);
      ctx.lineTo(44, 24);
      ctx.stroke();
      // Sparkle star
      const sp = 0.65 + Math.sin(time * 4) * 0.35;
      ctx.fillStyle = 'rgba(255, 246, 204, ' + sp.toFixed(2) + ')';
      ctx.beginPath();
      ctx.arc(-26, -24, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Brass vertical ribs & crown cap
    ctx.strokeStyle = '#c49348';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-88, -78);
    ctx.lineTo(-88, 78);
    ctx.moveTo(88, -78);
    ctx.lineTo(88, 78);
    ctx.moveTo(-42, -88);
    ctx.lineTo(-42, 82);
    ctx.moveTo(42, -88);
    ctx.lineTo(42, 82);
    ctx.stroke();
    ctx.fillStyle = '#9c6e30';
    ctx.fillRect(-74, -92, 148, 16);
    ctx.restore();

    // 7. Hotspot Prop 4: Copper Oil Reservoir with Padlock & Sight-Glass (x: 920)
    ctx.save();
    ctx.translate(920, 386);
    // Feed pipe connecting left toward Fresnel turret
    ctx.strokeStyle = '#a86b3a';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-44, 10);
    ctx.lineTo(-210, 10);
    ctx.stroke();

    // Copper cylindrical tank
    const tankGrad = ctx.createLinearGradient(-46, -42, 46, 48);
    tankGrad.addColorStop(0, '#c46c37');
    tankGrad.addColorStop(0.5, '#8f4722');
    tankGrad.addColorStop(1, '#4c2614');
    ctx.fillStyle = tankGrad;
    ctx.strokeStyle = '#2d180e';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(-44, -42, 88, 92, 12);
    ctx.fill();
    ctx.stroke();

    // Brass sight-glass column
    ctx.fillStyle = '#18242e';
    ctx.fillRect(-10, -24, 20, 56);
    if (state.flags.reservoirFilled) {
      ctx.fillStyle = '#ffbe4f';
      ctx.fillRect(-7, -18, 14, 48);
    }
    ctx.strokeStyle = '#d9aa5b';
    ctx.lineWidth = 2.2;
    ctx.strokeRect(-10, -24, 20, 56);

    // Brass filler cap & padlock (visually unlocked when reservoirUnlocked!)
    ctx.fillStyle = '#d5a352';
    ctx.fillRect(-16, -54, 32, 12);
    if (!state.flags.reservoirUnlocked) {
      ctx.fillStyle = '#e6b85c';
      ctx.fillRect(14, -46, 16, 18);
      ctx.strokeStyle = '#f5d489';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(22, -46, 6, Math.PI, 0);
      ctx.stroke();
    } else {
      // Hanging unlocked brass padlock swung open
      ctx.fillStyle = '#c89844';
      ctx.fillRect(24, -36, 13, 15);
      ctx.strokeStyle = '#f5d489';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(34, -39, 5, Math.PI, 0.2);
      ctx.stroke();
    }
    ctx.restore();

    // Wren inside the lamp room
    LG.Characters.drawWren(ctx, state.player, time);
  }

  // ---------------------------------------------------------------- Scene 3: Cliff Shrine & Boathouse
  function drawShrineScene(ctx, state, time) {
    // 1. Stormy dusk sky over open ocean
    const sky = ctx.createLinearGradient(0, 0, 0, 290);
    sky.addColorStop(0, '#0a1824');
    sky.addColorStop(0.5, '#193545');
    sky.addColorStop(0.86, '#3b565e');
    sky.addColorStop(1, '#9c6244');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, 295);

    paintBrushDabs(
      ctx,
      505,
      46,
      { x: 180, y: 12, w: 880, h: 240 },
      ['#1b3847', '#2c4c57', '#6a4842', '#9c6244'],
      28,
      96,
      8,
      22,
      0.22
    );

    drawCloudBank(ctx, 560, 74, 240, 52, '#142937', '#6c4940', 81);
    drawCloudBank(ctx, 880, 96, 210, 44, '#18303f', '#60423c', 82);

    // Churning storm sea visible through cliff opening
    const sea = ctx.createLinearGradient(0, 250, 0, 390);
    sea.addColorStop(0, '#1e3c4b');
    sea.addColorStop(1, '#0c1d28');
    ctx.fillStyle = sea;
    ctx.fillRect(0, 250, W, 155);

    // White spray & swell crests
    for (let i = 0; i < 18; i++) {
      const sy = 266 + i * 7;
      const sx = 380 + ((i * 89 + time * 18) % 520);
      ctx.fillStyle = 'rgba(204, 226, 232, 0.24)';
      ctx.fillRect(sx, sy, 48 + (i % 4) * 18, 2.5);
    }

    // 2. Massive Basalt Cliff Overhang on left framing the Sea-Shrine
    const cliffGrad = ctx.createLinearGradient(0, 0, 520, 450);
    cliffGrad.addColorStop(0, '#18242e');
    cliffGrad.addColorStop(0.6, '#22313b');
    cliffGrad.addColorStop(1, '#111a22');
    ctx.fillStyle = cliffGrad;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(540, 0);
    ctx.quadraticCurveTo(475, 110, 455, 225);
    ctx.quadraticCurveTo(445, 345, 485, 420);
    ctx.lineTo(0, 440);
    ctx.closePath();
    ctx.fill();

    paintBrushDabs(
      ctx,
      606,
      55,
      { x: 0, y: 10, w: 465, h: 400 },
      ['#2d3f4a', '#17232c', '#354954', '#131d25'],
      20,
      64,
      10,
      28,
      0.34
    );

    // 3. Hotspot Prop 2: Carved Cliff Shrine Niche with Glowing Candles (x: 375, y: 310)
    ctx.save();
    ctx.translate(375, 314);
    // Warm amber candle wash against basalt stone
    const shrineGlow = ctx.createRadialGradient(0, -10, 6, 0, -10, 128);
    shrineGlow.addColorStop(0, 'rgba(255, 206, 110, 0.56)');
    shrineGlow.addColorStop(0.5, 'rgba(230, 138, 56, 0.2)');
    shrineGlow.addColorStop(1, 'rgba(230, 138, 56, 0)');
    ctx.fillStyle = shrineGlow;
    ctx.beginPath();
    ctx.arc(0, -10, 128, 0, Math.PI * 2);
    ctx.fill();

    // Recessed arched alcove
    ctx.fillStyle = '#0e161d';
    ctx.beginPath();
    ctx.arc(0, -24, 44, Math.PI, 0);
    ctx.lineTo(44, 34);
    ctx.lineTo(-44, 34);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#5d6b73';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Stone shelf & five flickering tallow candles
    ctx.fillStyle = '#3c4a52';
    ctx.fillRect(-48, 28, 96, 10);
    const candles = [
      { x: -26, h: 24 },
      { x: -12, h: 32 },
      { x: 2, h: 28 },
      { x: 16, h: 34 },
      { x: 28, h: 20 },
    ];
    candles.forEach(function (c, idx) {
      ctx.fillStyle = '#e7d5b2';
      ctx.fillRect(c.x - 4, 28 - c.h, 8, c.h);
      const flk = Math.sin(time * 9 + idx * 1.9) * 1.4;
      ctx.fillStyle = '#ffbf54';
      ctx.beginPath();
      ctx.ellipse(c.x + flk * 0.4, 22 - c.h, 3.6, 7.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff9df';
      ctx.beginPath();
      ctx.ellipse(c.x, 24 - c.h, 1.6, 3.6, 0, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();

    // 4. Right Side: Timber Boathouse Shed & Slate Roof
    ctx.save();
    ctx.fillStyle = '#2d2520';
    ctx.fillRect(775, 165, 505, 255);
    // Vertical timber plank seams
    ctx.strokeStyle = '#181412';
    ctx.lineWidth = 2;
    for (let bx = 795; bx < W; bx += 26) {
      ctx.beginPath();
      ctx.moveTo(bx, 165);
      ctx.lineTo(bx, 420);
      ctx.stroke();
    }
    // Slanted overhanging slate roof
    ctx.fillStyle = '#1a2730';
    ctx.beginPath();
    ctx.moveTo(735, 178);
    ctx.lineTo(1280, 118);
    ctx.lineTo(1280, 172);
    ctx.lineTo(750, 194);
    ctx.closePath();
    ctx.fill();
    // Support beam & warm boathouse doorway lantern
    ctx.fillStyle = '#3f2e22';
    ctx.fillRect(770, 182, 16, 238);
    ctx.restore();

    // 5. Rocky Coastal Ledge Floor
    const ledge = ctx.createLinearGradient(0, 395, 0, H);
    ledge.addColorStop(0, '#2a373f');
    ledge.addColorStop(0.5, '#1c262e');
    ledge.addColorStop(1, '#11181f');
    ctx.fillStyle = ledge;
    ctx.beginPath();
    ctx.moveTo(0, 412);
    ctx.quadraticCurveTo(380, 392, 760, 405);
    ctx.lineTo(W, 398);
    ctx.lineTo(W, H);
    ctx.lineTo(0, H);
    ctx.closePath();
    ctx.fill();

    // Hotspot Prop 1: Dock Path steps on far left (x: 135)
    ctx.fillStyle = '#38464f';
    ctx.beginPath();
    ctx.moveTo(0, 402);
    ctx.lineTo(195, 424);
    ctx.lineTo(175, 468);
    ctx.lineTo(0, 462);
    ctx.closePath();
    ctx.fill();

    // Hotspot Prop 3: Shimmering Tide Pool (x: 635, y: 462)
    ctx.save();
    ctx.translate(635, 468);
    // Wet rock rim
    ctx.fillStyle = '#152028';
    ctx.beginPath();
    ctx.ellipse(0, 0, 96, 32, 0, 0, Math.PI * 2);
    ctx.fill();
    // Translucent teal pool water
    const poolGrad = ctx.createRadialGradient(-12, -4, 6, 0, 0, 86);
    poolGrad.addColorStop(0, '#2f6573');
    poolGrad.addColorStop(0.65, '#193b47');
    poolGrad.addColorStop(1, '#0e222b');
    ctx.fillStyle = poolGrad;
    ctx.beginPath();
    ctx.ellipse(0, 0, 84, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    // Ripples
    ctx.strokeStyle = 'rgba(176, 224, 232, 0.35)';
    ctx.lineWidth = 1.5;
    const rip = (time * 18) % 34;
    ctx.beginPath();
    ctx.ellipse(-18, -2, 8 + rip, 3 + rip * 0.25, 0, 0, Math.PI * 2);
    ctx.stroke();
    // Glinting Storm Charm if not yet taken!
    if (!state.flags.tookCharm) {
      const glint = 0.65 + Math.sin(time * 5.2) * 0.35;
      ctx.fillStyle = 'rgba(128, 240, 226, ' + glint.toFixed(2) + ')';
      ctx.beginPath();
      ctx.arc(16, 2, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ebfffd';
      ctx.beginPath();
      ctx.arc(16, 2, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Hotspot Prop 4: Boathouse Crate holding Lens Cloth (x: 875, y: 390)
    ctx.save();
    ctx.translate(875, 400);
    ctx.fillStyle = '#624731';
    ctx.strokeStyle = '#261a12';
    ctx.lineWidth = 2.5;
    ctx.fillRect(-52, -32, 104, 58);
    ctx.strokeRect(-52, -32, 104, 58);
    // Open angled lid
    ctx.fillStyle = '#4e3724';
    ctx.beginPath();
    ctx.moveTo(-54, -32);
    ctx.lineTo(-34, -56);
    ctx.lineTo(54, -56);
    ctx.lineTo(54, -32);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Folded pale chamois Lens Cloth visible until taken!
    if (!state.flags.tookLensCloth) {
      ctx.fillStyle = '#ead8b2';
      ctx.strokeStyle = '#b1915c';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-22, -32);
      ctx.quadraticCurveTo(0, -45, 24, -31);
      ctx.lineTo(18, -20);
      ctx.lineTo(-18, -20);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();

    // Hotspot Prop 5: Cliff Rope Winch holding Coil of Rope (x: 1115, y: 350)
    ctx.save();
    ctx.translate(1115, 368);
    // Heavy timber A-frame
    ctx.fillStyle = '#4c3624';
    ctx.fillRect(-46, -54, 14, 104);
    ctx.fillRect(32, -54, 14, 104);
    ctx.fillRect(-52, -62, 104, 14);
    // Iron drum axle
    ctx.fillStyle = '#4f5d66';
    ctx.fillRect(-34, -22, 68, 28);
    // Thick wound Coil of Rope visible until taken!
    if (!state.flags.tookRope) {
      ctx.strokeStyle = '#cfa05e';
      ctx.lineWidth = 5;
      for (let rx = -24; rx <= 24; rx += 8) {
        ctx.beginPath();
        ctx.moveTo(rx, -26);
        ctx.lineTo(rx, 10);
        ctx.stroke();
      }
      ctx.strokeStyle = '#9b6e38';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(22, 8);
      ctx.quadraticCurveTo(32, 34, 16, 48);
      ctx.stroke();
    }
    // Iron spoked wheel
    ctx.strokeStyle = '#9aa8b0';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(52, -8, 20, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Wren in the cliff shrine
    LG.Characters.drawWren(ctx, state.player, time);

    // Heavier cliffside storm rain
    drawRain(ctx, time, 88);
  }

  // ---------------------------------------------------------------- Usable Hotspot Markers & Hover Cursor
  function drawHotspotMarkers(ctx, state, time) {
    const hotspots = LG.Puzzles.getSceneHotspots(state);
    ctx.save();
    ctx.font = '600 13.5px "Trebuchet MS", "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    hotspots.forEach(function (hs, idx) {
      const hovered = state.hoveredHotspot && state.hoveredHotspot.id === hs.id;
      const pulse = 0.5 + 0.5 * Math.sin(time * 3.1 + idx * 1.15);

      // Soft warm radial beacon glow + concentric pulse ring on the hotspot
      const ringR = (hovered ? 17 : 12.5) + pulse * 3.8;
      ctx.save();
      const beaconGlow = ctx.createRadialGradient(hs.x, hs.y, 2, hs.x, hs.y, ringR + 12);
      beaconGlow.addColorStop(0, hovered ? 'rgba(255, 224, 134, 0.42)' : 'rgba(244, 192, 102, 0.24)');
      beaconGlow.addColorStop(1, 'rgba(244, 192, 102, 0)');
      ctx.fillStyle = beaconGlow;
      ctx.beginPath();
      ctx.arc(hs.x, hs.y, ringR + 12, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = hovered
        ? 'rgba(255, 224, 134, 0.96)'
        : 'rgba(244, 192, 102, ' + (0.52 + pulse * 0.34).toFixed(2) + ')';
      ctx.lineWidth = hovered ? 2.6 : 1.8;
      ctx.beginPath();
      ctx.arc(hs.x, hs.y, ringR, 0, Math.PI * 2);
      ctx.stroke();

      // Secondary subtle outer ripple ring
      ctx.strokeStyle = 'rgba(255, 214, 126, ' + (0.28 * (1 - pulse * 0.65)).toFixed(2) + ')';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(hs.x, hs.y, ringR + 5.5, 0, Math.PI * 2);
      ctx.stroke();

      // Inner amber dot
      ctx.fillStyle = hovered ? '#fff2be' : 'rgba(255, 212, 124, 0.9)';
      ctx.beginPath();
      ctx.arc(hs.x, hs.y, hovered ? 4.5 : 3.2, 0, Math.PI * 2);
      ctx.fill();

      // Thin brass leader stem up to pill tag
      ctx.strokeStyle = hovered ? 'rgba(255, 224, 134, 0.85)' : 'rgba(226, 184, 108, 0.48)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(hs.x, hs.y - ringR - 2);
      ctx.lineTo(hs.labelX, hs.labelY + 14);
      ctx.stroke();

      // Crisp floating name pill
      const prefix = hs.isExit ? '-> ' : '';
      const text = prefix + hs.name;
      const textW = ctx.measureText(text).width;
      const padX = 12;
      const pillW = textW + padX * 2;
      const pillH = 26;
      const px = hs.labelX - pillW * 0.5;
      const py = hs.labelY - pillH * 0.5;

      ctx.fillStyle = hovered ? 'rgba(34, 48, 60, 0.95)' : 'rgba(13, 24, 34, 0.84)';
      ctx.strokeStyle = hovered ? '#ffd479' : 'rgba(218, 174, 98, 0.72)';
      ctx.lineWidth = hovered ? 2 : 1.4;
      ctx.beginPath();
      ctx.roundRect(px, py, pillW, pillH, 13);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = hovered ? '#fff6d8' : '#f2e3c2';
      ctx.fillText(text, hs.labelX, hs.labelY + 0.5);
      ctx.restore();
    });

    // Live hover cursor action label ("Verb + Target")
    if (state.pointer.inside && state.hoveredHotspot && !state.shotMode) {
      const hs = state.hoveredHotspot;
      const verbLabel = state.selectedItem
        ? 'Use ' + LG.Puzzles.ITEMS[state.selectedItem].name + ' on ' + hs.name
        : state.verb.charAt(0).toUpperCase() + state.verb.slice(1) + ' ' + hs.name;

      ctx.font = '600 13px "Trebuchet MS", "Segoe UI", system-ui, sans-serif';
      const tw = ctx.measureText(verbLabel).width + 20;
      const th = 26;
      let tx = state.pointer.x + 16;
      let ty = state.pointer.y - 34;
      if (tx + tw > W - 12) tx = state.pointer.x - tw - 14;
      if (ty < 12) ty = state.pointer.y + 20;

      ctx.fillStyle = 'rgba(20, 32, 42, 0.94)';
      ctx.strokeStyle = '#f5c76e';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(tx, ty, tw, th, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffeab8';
      ctx.textAlign = 'left';
      ctx.fillText(verbLabel, tx + 10, ty + 13.5);
    }

    ctx.restore();
  }

  function renderScene(ctx, state) {
    const time = state.time;
    ctx.clearRect(0, 0, W, H);

    if (state.scene === 'dock') {
      drawDockScene(ctx, state, time);
    } else if (state.scene === 'lighthouse') {
      drawLighthouseScene(ctx, state, time);
    } else {
      drawShrineScene(ctx, state, time);
    }

    // Painterly subtle vignette framing the canvas
    const vig = ctx.createRadialGradient(W * 0.5, H * 0.5, W * 0.34, W * 0.5, H * 0.5, W * 0.68);
    vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vig.addColorStop(1, 'rgba(5, 11, 17, 0.42)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, W, H);

    // Always draw visibly usable hotspot markers
    drawHotspotMarkers(ctx, state, time);

    // Scene transition / lantern ignition flash
    if (state.flashAlpha > 0.005) {
      ctx.fillStyle = 'rgba(255, 232, 168, ' + state.flashAlpha.toFixed(3) + ')';
      ctx.fillRect(0, 0, W, H);
    }
  }

  LG.Art = {
    WIDTH: W,
    HEIGHT: H,
    renderScene: renderScene,
  };
})(window);
