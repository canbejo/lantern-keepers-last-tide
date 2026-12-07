// Readable silhouette rendering for Wren, Ferryman Bram, walking motion, and dialogue portraits.
(function (root) {
  'use strict';

  const LG = (root.LanternGame = root.LanternGame || {});

  function drawWren(ctx, player, time) {
    const x = player.x;
    const y = player.y;
    const dir = player.facing || 1;
    const walking = player.walking;
    const step = walking ? Math.sin(player.walkPhase * 11) : 0;
    const bob = walking ? Math.abs(Math.sin(player.walkPhase * 11)) * -4.5 : Math.sin(time * 2.2) * 1.8;
    const lanternSwing = walking ? Math.sin(player.walkPhase * 11) * 0.24 : Math.sin(time * 1.7) * 0.06;

    ctx.save();
    ctx.translate(x, y);

    // Warm ground spill light from Wren's lantern
    const lanternWorldX = dir * 32;
    const lanternWorldY = -44 + bob;
    const aura = ctx.createRadialGradient(lanternWorldX, lanternWorldY, 4, lanternWorldX, lanternWorldY, 138);
    aura.addColorStop(0, 'rgba(255, 206, 112, 0.42)');
    aura.addColorStop(0.35, 'rgba(244, 152, 62, 0.16)');
    aura.addColorStop(1, 'rgba(244, 152, 62, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(lanternWorldX, lanternWorldY, 138, 0, Math.PI * 2);
    ctx.fill();

    // Soft cast shadow on planks/stone
    ctx.fillStyle = 'rgba(7, 13, 20, 0.52)';
    ctx.beginPath();
    ctx.ellipse(0, 4, 28, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.scale(dir, 1);
    ctx.translate(0, bob);

    // Boots (stride)
    ctx.fillStyle = '#0e1720';
    ctx.strokeStyle = '#334d5e';
    ctx.lineWidth = 1.5;
    // Back leg
    ctx.beginPath();
    ctx.moveTo(-6, -24);
    ctx.lineTo(-9 - step * 10, 0);
    ctx.lineTo(-1 - step * 10, 2);
    ctx.lineTo(1, -24);
    ctx.closePath();
    ctx.fill();
    // Front leg
    ctx.beginPath();
    ctx.moveTo(2, -24);
    ctx.lineTo(6 + step * 10, 1);
    ctx.lineTo(15 + step * 10, 2);
    ctx.lineTo(10, -24);
    ctx.closePath();
    ctx.fill();

    // Sweeping dark oilskin keeper coat (distinctive flared silhouette)
    const coatGrad = ctx.createLinearGradient(-22, -92, 24, -18);
    coatGrad.addColorStop(0, '#162836');
    coatGrad.addColorStop(0.55, '#1e3a4c');
    coatGrad.addColorStop(1, '#101d28');
    ctx.fillStyle = coatGrad;
    ctx.beginPath();
    ctx.moveTo(-9, -86);
    ctx.quadraticCurveTo(-22, -52, -25 - Math.abs(step) * 3, -18);
    ctx.quadraticCurveTo(0, -13, 21, -20);
    ctx.quadraticCurveTo(17, -54, 12, -84);
    ctx.closePath();
    ctx.fill();

    // Warm rim highlight on coat edge facing lantern
    ctx.strokeStyle = 'rgba(255, 202, 118, 0.65)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(12, -84);
    ctx.quadraticCurveTo(18, -54, 20, -21);
    ctx.stroke();

    // Rust-amber wool scarf fluttering slightly behind neck
    const scarfWave = Math.sin(time * 3.2) * 3.5;
    ctx.fillStyle = '#c86234';
    ctx.beginPath();
    ctx.moveTo(-8, -84);
    ctx.quadraticCurveTo(-24, -81 + scarfWave, -32, -68 + scarfWave);
    ctx.quadraticCurveTo(-20, -67 + scarfWave, -6, -75);
    ctx.closePath();
    ctx.fill();

    // Collar & scarf wrap
    ctx.fillStyle = '#d97642';
    ctx.beginPath();
    ctx.ellipse(2, -83, 12, 5.5, 0.08, 0, Math.PI * 2);
    ctx.fill();

    // Head & coastal hood / swept hair silhouette
    ctx.fillStyle = '#14222e';
    ctx.beginPath();
    ctx.arc(2, -98, 13.5, 0, Math.PI * 2);
    ctx.fill();
    // Hood peak + brim
    ctx.beginPath();
    ctx.moveTo(-12, -95);
    ctx.quadraticCurveTo(-18, -112, -2, -114);
    ctx.quadraticCurveTo(14, -114, 16, -98);
    ctx.quadraticCurveTo(6, -104, -5, -101);
    ctx.closePath();
    ctx.fill();
    // Warm lit cheek/profile
    ctx.fillStyle = '#e7bd93';
    ctx.beginPath();
    ctx.arc(8.5, -96, 6.2, -0.7, 1.35);
    ctx.fill();
    // Eye glint
    ctx.fillStyle = '#15202b';
    ctx.beginPath();
    ctx.arc(10.5, -97.5, 1.3, 0, Math.PI * 2);
    ctx.fill();

    // Extended forearm holding hand-lantern
    ctx.strokeStyle = '#1b3545';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(7, -74);
    ctx.lineTo(24, -63);
    ctx.lineTo(31, -66);
    ctx.stroke();

    // Swinging brass hand-lantern
    ctx.save();
    ctx.translate(32, -65);
    ctx.rotate(lanternSwing);
    // Bail handle
    ctx.strokeStyle = '#d9a452';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 3, 4.5, Math.PI, 0);
    ctx.stroke();
    // Cap
    ctx.fillStyle = '#4c341d';
    ctx.fillRect(-7, 5, 14, 4);
    // Glowing glass chamber
    const flameFlicker = 0.88 + Math.sin(time * 9.5) * 0.12;
    ctx.fillStyle = 'rgba(255, 224, 138, ' + flameFlicker.toFixed(2) + ')';
    ctx.fillRect(-5.5, 9, 11, 13);
    // Bright flame core
    ctx.fillStyle = '#fff8dc';
    ctx.beginPath();
    ctx.ellipse(0, 15, 2.8, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Brass ribs & base
    ctx.strokeStyle = '#6f4b24';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(-5.5, 9, 11, 13);
    ctx.fillStyle = '#4c341d';
    ctx.fillRect(-7.5, 22, 15, 3.5);
    ctx.restore();

    ctx.restore();
  }

  function drawBram(ctx, x, y, time, state) {
    const sway = Math.sin(time * 1.4) * 1.6;
    const happy = state.flags.litLantern || state.flags.helpedBram;

    ctx.save();
    ctx.translate(x, y);

    // Shadow
    ctx.fillStyle = 'rgba(7, 13, 20, 0.54)';
    ctx.beginPath();
    ctx.ellipse(0, 4, 30, 8.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(0, sway);

    // Heavy sea boots
    ctx.fillStyle = '#111922';
    ctx.fillRect(-14, -26, 11, 28);
    ctx.fillRect(4, -26, 11, 28);

    // Broad weathered fisherman oilskin coat (ochre-mustard silhouette contrasting Wren's slate coat!)
    const coatGrad = ctx.createLinearGradient(-26, -98, 24, -18);
    coatGrad.addColorStop(0, '#9a6e2f');
    coatGrad.addColorStop(0.55, '#724d21');
    coatGrad.addColorStop(1, '#3b2916');
    ctx.fillStyle = coatGrad;
    ctx.beginPath();
    ctx.moveTo(-18, -88);
    ctx.quadraticCurveTo(-28, -55, -24, -18);
    ctx.lineTo(25, -18);
    ctx.quadraticCurveTo(28, -58, 17, -88);
    ctx.closePath();
    ctx.fill();

    // Coat rim & brass buttons
    ctx.strokeStyle = 'rgba(246, 208, 126, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-18, -88);
    ctx.quadraticCurveTo(-28, -55, -24, -18);
    ctx.stroke();

    ctx.fillStyle = '#d9ad5b';
    ctx.beginPath();
    ctx.arc(-4, -68, 2.1, 0, Math.PI * 2);
    ctx.arc(-4, -52, 2.1, 0, Math.PI * 2);
    ctx.arc(-4, -36, 2.1, 0, Math.PI * 2);
    ctx.fill();

    // Beard & weathered profile facing left toward Wren
    ctx.fillStyle = '#d8d4ca';
    ctx.beginPath();
    ctx.moveTo(-14, -95);
    ctx.quadraticCurveTo(-18, -76, -4, -73);
    ctx.quadraticCurveTo(9, -76, 8, -94);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#d49d76';
    ctx.beginPath();
    ctx.arc(-5, -100, 9.5, 0, Math.PI * 2);
    ctx.fill();

    // Iconic wide-brimmed yellow-ochre sou'wester hat
    ctx.fillStyle = '#b48232';
    ctx.beginPath();
    ctx.moveTo(-24, -102);
    ctx.quadraticCurveTo(-3, -112, 24, -97);
    ctx.quadraticCurveTo(18, -92, 10, -96);
    ctx.quadraticCurveTo(-6, -104, -24, -102);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#8e6223';
    ctx.beginPath();
    ctx.arc(-1, -106, 12.5, Math.PI, 0);
    ctx.fill();

    // Glowing wooden pipe & rising wisp
    ctx.strokeStyle = '#3b2416';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-13, -95);
    ctx.lineTo(-24, -92);
    ctx.stroke();
    ctx.fillStyle = '#ff8b3d';
    ctx.beginPath();
    ctx.arc(-25, -93, 2.5 + Math.sin(time * 5) * 0.5, 0, Math.PI * 2);
    ctx.fill();

    // Subtle pipe smoke curl
    ctx.strokeStyle = 'rgba(218, 228, 234, 0.35)';
    ctx.lineWidth = 1.8;
    const smokeOff = (time * 14) % 18;
    ctx.beginPath();
    ctx.moveTo(-25, -97);
    ctx.quadraticCurveTo(-30, -105 - smokeOff * 0.3, -23, -114 - smokeOff * 0.6);
    ctx.stroke();

    // Raised hand wave when lantern is lit or Bram is helped
    if (happy) {
      ctx.strokeStyle = '#7c5524';
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-16, -74);
      ctx.lineTo(-30, -86 + Math.sin(time * 3) * 3);
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawPortrait(ctx, speakerId, size) {
    const s = size || 72;
    ctx.clearRect(0, 0, s, s);
    ctx.save();

    // Medallion backdrop
    const bg = ctx.createRadialGradient(s * 0.5, s * 0.38, 4, s * 0.5, s * 0.5, s * 0.55);
    if (speakerId === 'bram') {
      bg.addColorStop(0, '#465e6b');
      bg.addColorStop(1, '#14222c');
    } else if (speakerId === 'wren') {
      bg.addColorStop(0, '#5a432d');
      bg.addColorStop(1, '#162430');
    } else {
      bg.addColorStop(0, '#3e5460');
      bg.addColorStop(1, '#121c25');
    }
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(s * 0.5, s * 0.5, s * 0.47, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(s * 0.5, s * 0.5, s * 0.45, 0, Math.PI * 2);
    ctx.clip();

    if (speakerId === 'wren') {
      // Warm glow on right side
      const glow = ctx.createRadialGradient(s * 0.78, s * 0.7, 2, s * 0.78, s * 0.7, 36);
      glow.addColorStop(0, 'rgba(255, 205, 112, 0.65)');
      glow.addColorStop(1, 'rgba(255, 205, 112, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, s, s);

      // Shoulders & scarf
      ctx.fillStyle = '#172b39';
      ctx.beginPath();
      ctx.ellipse(s * 0.48, s * 0.94, 24, 20, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#d46d3a';
      ctx.beginPath();
      ctx.ellipse(s * 0.48, s * 0.74, 15, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      // Hood & face profile
      ctx.fillStyle = '#13222e';
      ctx.beginPath();
      ctx.arc(s * 0.46, s * 0.46, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e7bd93';
      ctx.beginPath();
      ctx.arc(s * 0.54, s * 0.48, 9, -0.8, 1.4);
      ctx.fill();
      ctx.fillStyle = '#13222e';
      ctx.beginPath();
      ctx.arc(s * 0.57, s * 0.46, 1.8, 0, Math.PI * 2);
      ctx.fill();
    } else if (speakerId === 'bram') {
      // Shoulders
      ctx.fillStyle = '#7e5523';
      ctx.beginPath();
      ctx.ellipse(s * 0.52, s * 0.95, 27, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      // Beard
      ctx.fillStyle = '#d9d4c7';
      ctx.beginPath();
      ctx.ellipse(s * 0.48, s * 0.64, 13, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      // Face
      ctx.fillStyle = '#d49d76';
      ctx.beginPath();
      ctx.arc(s * 0.48, s * 0.5, 12, 0, Math.PI * 2);
      ctx.fill();
      // Sou'wester hat
      ctx.fillStyle = '#b48232';
      ctx.beginPath();
      ctx.moveTo(10, s * 0.44);
      ctx.quadraticCurveTo(s * 0.48, s * 0.28, s - 6, s * 0.5);
      ctx.quadraticCurveTo(s * 0.5, s * 0.42, 10, s * 0.44);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#8d6020';
      ctx.beginPath();
      ctx.arc(s * 0.5, s * 0.39, 15, Math.PI, 0);
      ctx.fill();
      // Pipe glow
      ctx.fillStyle = '#ff8b3d';
      ctx.beginPath();
      ctx.arc(s * 0.25, s * 0.6, 3.2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Glowing lantern emblem
      ctx.strokeStyle = '#e7b865';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(s * 0.36, s * 0.34, s * 0.28, s * 0.34);
      ctx.fillStyle = '#ffe08c';
      ctx.beginPath();
      ctx.ellipse(s * 0.5, s * 0.51, 6, 10, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();

    // Brass medallion rim
    ctx.strokeStyle = '#cfa056';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(s * 0.5, s * 0.5, s * 0.46, 0, Math.PI * 2);
    ctx.stroke();
  }

  function updatePlayer(player, dt) {
    if (!player.walking) return false;
    const dx = player.targetX - player.x;
    const dy = player.targetY - player.y;
    const dist = Math.hypot(dx, dy);
    const speed = 560; // Fast, responsive walking (< 0.8s across scene)
    if (dist <= speed * dt + 2) {
      player.x = player.targetX;
      player.y = player.targetY;
      player.walking = false;
      return true;
    }
    player.facing = dx >= 0 ? 1 : -1;
    player.x += (dx / dist) * speed * dt;
    player.y += (dy / dist) * speed * dt;
    player.walkPhase += dt;
    return false;
  }

  LG.Characters = {
    drawWren: drawWren,
    drawBram: drawBram,
    drawPortrait: drawPortrait,
    updatePlayer: updatePlayer,
  };
})(window);
