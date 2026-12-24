// Lush 3D-shaded Pixar-storybook procedural Canvas sprites for Elfie, Ila, Camilla, Squishies, Obstacles & Landmarks

function drawRoundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(x, y, w, h, r);
    return;
  }
  const radii = Array.isArray(r) ? r : [r, r, r, r];
  const [tl = 0, tr = tl, br = tl, bl = tr] = radii.map((v) => Math.min(v, Math.abs(w) / 2, Math.abs(h) / 2));
  ctx.moveTo(x + tl, y);
  ctx.lineTo(x + w - tr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + tr);
  ctx.lineTo(x + w, y + h - br);
  ctx.quadraticCurveTo(x + w, y + h, x + w - br, y + h);
  ctx.lineTo(x + bl, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - bl);
  ctx.lineTo(x, y + tl);
  ctx.quadraticCurveTo(x, y, x + tl, y);
  ctx.closePath();
}

/** Draw Elfie (flying Christmas elf with fluttering scarf, pointy hat, jingle bell, rosy cheeks & blinking eyes) */
export function drawElfie(ctx, x, y, opts = {}) {
  const {
    t = 0,
    scale = 1,
    tilt = 0,
    squashX = 1,
    squashY = 1,
    invuln = false,
    dashing = false,
    surprised = false,
    dreamGlow = false,
  } = opts;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(scale * squashX, scale * squashY);

  if (invuln && Math.floor(t * 14) % 2 === 0) {
    ctx.globalAlpha = 0.65;
  }

  // Magical halo glow
  const haloGrad = ctx.createRadialGradient(0, 0, 10, 0, 0, dashing ? 72 : 52);
  haloGrad.addColorStop(0, dashing ? 'rgba(255, 224, 102, 0.72)' : dreamGlow ? 'rgba(255, 175, 225, 0.45)' : 'rgba(255, 232, 165, 0.34)');
  haloGrad.addColorStop(0.55, dashing ? 'rgba(255, 128, 210, 0.32)' : 'rgba(255, 210, 130, 0.08)');
  haloGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = haloGrad;
  ctx.beginPath();
  ctx.arc(0, 0, dashing ? 72 : 52, 0, Math.PI * 2);
  ctx.fill();

  // Fluttering cozy scarf behind Elfie
  const wave = Math.sin(t * 9) * 6;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-6, 8);
  ctx.quadraticCurveTo(-28, 12 + wave, -48, 2 + wave * 1.4);
  ctx.lineTo(-45, 12 + wave * 1.2);
  ctx.quadraticCurveTo(-26, 22 + wave, -4, 16);
  ctx.closePath();
  const scarfGrad = ctx.createLinearGradient(-48, 0, 0, 18);
  scarfGrad.addColorStop(0, '#5ce1c6');
  scarfGrad.addColorStop(0.5, '#ffdf6b');
  scarfGrad.addColorStop(1, '#ff5c77');
  ctx.fillStyle = scarfGrad;
  ctx.fill();
  ctx.restore();

  // Little boots peeking back while soaring
  const legKick = Math.sin(t * 10) * 3;
  ctx.fillStyle = '#3d2219';
  ctx.beginPath();
  ctx.ellipse(-28, 10 + legKick, 8, 5, -0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(-24, 16 - legKick, 8, 5, -0.15, 0, Math.PI * 2);
  ctx.fill();
  // Cute white fur boot cuffs
  ctx.fillStyle = '#fffaf0';
  ctx.beginPath();
  ctx.arc(-22, 8 + legKick, 4.2, 0, Math.PI * 2);
  ctx.arc(-18, 14 - legKick, 4.2, 0, Math.PI * 2);
  ctx.fill();

  // Body (red velvet tunic)
  ctx.save();
  ctx.translate(-8, 8);
  ctx.rotate(-0.3);
  const bodyGrad = ctx.createLinearGradient(-16, -12, 16, 14);
  bodyGrad.addColorStop(0, '#ff5b73');
  bodyGrad.addColorStop(0.55, '#d62843');
  bodyGrad.addColorStop(1, '#98192e');
  ctx.fillStyle = bodyGrad;
  drawRoundRect(ctx, -17, -11, 30, 22, 11);
  ctx.fill();
  // Golden belt
  ctx.fillStyle = '#47251c';
  drawRoundRect(ctx, -11, -10, 6, 20, 2);
  ctx.fill();
  ctx.fillStyle = '#ffcf56';
  drawRoundRect(ctx, -12, -4, 8, 8, 2);
  ctx.fill();
  // Green scalloped collar
  ctx.fillStyle = '#2da87a';
  ctx.beginPath();
  ctx.moveTo(6, -12);
  ctx.lineTo(14, -7);
  ctx.lineTo(8, 0);
  ctx.lineTo(14, 7);
  ctx.lineTo(5, 11);
  ctx.lineTo(2, -1);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Outstretched happy arm with mitten
  ctx.save();
  ctx.strokeStyle = '#d62843';
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(2, 4);
  ctx.lineTo(21, -5 + Math.sin(t * 7) * 2);
  ctx.stroke();
  ctx.fillStyle = '#2da87a';
  ctx.beginPath();
  ctx.arc(23, -6 + Math.sin(t * 7) * 2, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Auburn ponytail fluttering behind head
  ctx.fillStyle = '#a8522d';
  ctx.beginPath();
  ctx.ellipse(-18, -10 + Math.sin(t * 8.5) * 3, 12, 6.5, -0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c86f40';
  ctx.beginPath();
  ctx.ellipse(-16, -12 + Math.sin(t * 8.5) * 3, 7, 3, -0.35, 0, Math.PI * 2);
  ctx.fill();

  // Cute elf ear
  ctx.fillStyle = '#f8c9a8';
  ctx.beginPath();
  ctx.moveTo(-6, -10);
  ctx.lineTo(-16, -16);
  ctx.lineTo(-9, -4);
  ctx.closePath();
  ctx.fill();

  // Head
  const headGrad = ctx.createRadialGradient(8, -14, 3, 5, -10, 19);
  headGrad.addColorStop(0, '#ffe3cb');
  headGrad.addColorStop(0.75, '#f6be98');
  headGrad.addColorStop(1, '#e19d77');
  ctx.fillStyle = headGrad;
  ctx.beginPath();
  ctx.arc(6, -11, 16, 0, Math.PI * 2);
  ctx.fill();

  // Warm auburn bangs
  ctx.fillStyle = '#9e4b28';
  ctx.beginPath();
  ctx.arc(4, -17, 14, Math.PI * 0.95, Math.PI * 1.98);
  ctx.quadraticCurveTo(13, -18, 6, -14);
  ctx.quadraticCurveTo(-2, -16, -9, -12);
  ctx.closePath();
  ctx.fill();

  // Rosy cheeks
  ctx.fillStyle = 'rgba(255, 118, 138, 0.48)';
  ctx.beginPath();
  ctx.ellipse(2, -5, 4.3, 2.7, 0, 0, Math.PI * 2);
  ctx.ellipse(16, -5, 3.8, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Eyes (blink every ~3.4s)
  const blink = (t % 3.4) > 3.26 && !surprised;
  if (blink) {
    ctx.strokeStyle = '#332018';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(5, -11); ctx.lineTo(10, -11);
    ctx.moveTo(14, -11); ctx.lineTo(18, -11);
    ctx.stroke();
  } else {
    // Sparkling emerald eyes
    for (const ex of [7.5, 15.8]) {
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.ellipse(ex, -11.5, 3.6, surprised ? 4.6 : 4.0, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1f8a65';
      ctx.beginPath();
      ctx.arc(ex + 0.7, -11.2, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#16241f';
      ctx.beginPath();
      ctx.arc(ex + 0.9, -11.2, 1.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(ex - 0.1, -12.6, 1.0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Smile / surprised "O"
  ctx.strokeStyle = '#8b3e30';
  ctx.lineWidth = 1.9;
  ctx.lineCap = 'round';
  if (surprised) {
    ctx.fillStyle = '#8b3e30';
    ctx.beginPath();
    ctx.arc(12, -3.5, 2.6, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.arc(11.5, -6, 4.2, 0.2, Math.PI - 0.25);
    ctx.stroke();
  }

  // Pointy red velvet Elf hat with fluffy white fur trim & jingle bell
  const hatFlop = Math.sin(t * 7.5) * 3;
  const hatGrad = ctx.createLinearGradient(-22, -36, 18, -18);
  hatGrad.addColorStop(0, '#c21e38');
  hatGrad.addColorStop(0.55, '#eb3a54');
  hatGrad.addColorStop(1, '#ff6d82');
  ctx.fillStyle = hatGrad;
  ctx.beginPath();
  ctx.moveTo(-10, -20);
  ctx.quadraticCurveTo(-8, -42, -26, -34 + hatFlop);
  ctx.quadraticCurveTo(-6, -24, 18, -20);
  ctx.closePath();
  ctx.fill();

  // Fluffy white brim
  ctx.fillStyle = '#fffaf2';
  for (let i = -10; i <= 18; i += 6.5) {
    ctx.beginPath();
    ctx.arc(i, -20, 5.2, 0, Math.PI * 2);
    ctx.fill();
  }
  // Golden jingle bell
  ctx.fillStyle = '#ffcf56';
  ctx.beginPath();
  ctx.arc(-26, -34 + hatFlop, 5.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff6c2';
  ctx.beginPath();
  ctx.arc(-27.6, -35.8 + hatFlop, 1.8, 0, Math.PI * 2);
  ctx.fill();

  // Magic Rainbow Shield bubble when dashing or invulnerable
  if (dashing || invuln) {
    const shieldGrad = ctx.createRadialGradient(0, -2, 20, 0, -2, 46);
    shieldGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
    shieldGrad.addColorStop(0.75, dashing ? 'rgba(255, 210, 110, 0.35)' : 'rgba(130, 230, 255, 0.3)');
    shieldGrad.addColorStop(1, dashing ? 'rgba(255, 130, 210, 0.78)' : 'rgba(255, 200, 240, 0.65)');
    ctx.fillStyle = shieldGrad;
    ctx.beginPath();
    ctx.arc(0, -2, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = dashing ? 'rgba(255, 240, 160, 0.9)' : 'rgba(255, 255, 255, 0.7)';
    ctx.lineWidth = 2.4;
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Draw Ila (6yo blonde) or Camilla (5yo brunette) riding in a dreamy cloud bubble!
 * Only appears when Dream State is ON!
 */
export function drawDreamGirl(ctx, who, x, y, opts = {}) {
  const { t = 0, scale = 0.88, tilt = 0 } = opts;
  const isIla = who === 'ila';

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt * 0.7);
  ctx.scale(scale, scale);

  // Soft pastel Dream Bubble aura
  const bubbleGrad = ctx.createRadialGradient(0, -2, 10, 0, -2, 40);
  bubbleGrad.addColorStop(0, 'rgba(255, 255, 255, 0.08)');
  bubbleGrad.addColorStop(0.7, isIla ? 'rgba(255, 170, 216, 0.28)' : 'rgba(195, 165, 255, 0.30)');
  bubbleGrad.addColorStop(1, isIla ? 'rgba(255, 224, 150, 0.56)' : 'rgba(130, 238, 224, 0.56)');
  ctx.fillStyle = bubbleGrad;
  ctx.beginPath();
  ctx.arc(0, -2, 40, 0, Math.PI * 2);
  ctx.fill();

  // Fluttering fairy wings behind cloud bubble
  const flap = Math.sin(t * 14 + (isIla ? 0 : 1.7)) * 0.35;
  ctx.save();
  ctx.translate(-12, -4);
  ctx.rotate(-0.4 + flap);
  ctx.fillStyle = isIla ? 'rgba(255, 210, 238, 0.72)' : 'rgba(190, 245, 238, 0.72)';
  ctx.beginPath();
  ctx.ellipse(-10, -4, 14, 8, -0.3, 0, Math.PI * 2);
  ctx.ellipse(-8, 6, 10, 6, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Fluffy sleepy dream cloud seat underneath
  ctx.fillStyle = '#fff8fd';
  for (const [cx, cy, r] of [[-14, 15, 9], [-4, 17, 11], [8, 16, 10], [18, 14, 8]]) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Pajama torso
  ctx.fillStyle = isIla ? '#ffd9e8' : '#d8c4ff';
  drawRoundRect(ctx, -10, 0, 20, 17, 8);
  ctx.fill();
  // Little stars/rainbows on PJs
  ctx.fillStyle = isIla ? '#ffcf56' : '#74e8d2';
  ctx.beginPath();
  ctx.arc(-2, 8, 2.2, 0, Math.PI * 2);
  ctx.arc(5, 11, 2, 0, Math.PI * 2);
  ctx.fill();

  // Flowing wavy hair behind head (Ila = golden blonde, Camilla = chestnut brunette)
  const hairMain = isIla ? '#f0c35a' : '#6c422a';
  const hairHi = isIla ? '#ffe18f' : '#945d3c';
  const flow = Math.sin(t * 7 + (isIla ? 0 : 1)) * 3;
  ctx.fillStyle = hairMain;
  ctx.beginPath();
  ctx.arc(0, -10, 16.5, 0, Math.PI * 2);
  ctx.ellipse(-14, -4 + flow, 9, 13, 0.35, 0, Math.PI * 2);
  ctx.fill();

  // Face
  const faceGrad = ctx.createRadialGradient(4, -12, 2, 2, -9, 15);
  faceGrad.addColorStop(0, '#ffe8d4');
  faceGrad.addColorStop(1, '#f5c09e');
  ctx.fillStyle = faceGrad;
  ctx.beginPath();
  ctx.arc(2, -9, 13.5, 0, Math.PI * 2);
  ctx.fill();

  // Hair front swoop
  ctx.fillStyle = hairMain;
  ctx.beginPath();
  ctx.arc(1, -13, 13.5, Math.PI * 0.92, Math.PI * 2.02);
  ctx.quadraticCurveTo(8, -16, 2, -13);
  ctx.quadraticCurveTo(-5, -14, -12, -9);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = hairHi;
  ctx.beginPath();
  ctx.ellipse(-1, -19, 8, 3.2, -0.25, 0, Math.PI * 2);
  ctx.fill();

  // Cute hair bow! (Ila = pink snowflake bow, Camilla = lavender/mint bow)
  ctx.save();
  ctx.translate(-8, -21);
  ctx.rotate(-0.35);
  ctx.fillStyle = isIla ? '#ff8cb9' : '#b794ff';
  ctx.beginPath();
  ctx.ellipse(-5, 0, 5.5, 3.8, -0.2, 0, Math.PI * 2);
  ctx.ellipse(5, 0, 5.5, 3.8, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = isIla ? '#ffe4f0' : '#74ebd5';
  ctx.beginPath();
  ctx.arc(0, 0, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Rosy cheeks
  ctx.fillStyle = 'rgba(255, 118, 150, 0.45)';
  ctx.beginPath();
  ctx.ellipse(-2, -4, 3.4, 2.2, 0, 0, Math.PI * 2);
  ctx.ellipse(11, -4, 3.2, 2.1, 0, 0, Math.PI * 2);
  ctx.fill();

  // Sparkling eyes (Ila = sky blue, Camilla = warm hazel-brown)
  const eyeColor = isIla ? '#3689d9' : '#6e4023';
  for (const ex of [2.5, 10]) {
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.ellipse(ex, -9.5, 3.1, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = eyeColor;
    ctx.beginPath();
    ctx.arc(ex + 0.5, -9.3, 1.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#181818';
    ctx.beginPath();
    ctx.arc(ex + 0.6, -9.3, 1.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(ex - 0.2, -10.5, 0.85, 0, Math.PI * 2);
    ctx.fill();
  }

  // Happy smile
  ctx.strokeStyle = '#994b40';
  ctx.lineWidth = 1.7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(6.5, -5.5, 3.5, 0.2, Math.PI - 0.2);
  ctx.stroke();

  // Bubble specular highlight
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, -2, 39, -2.5, -1.7);
  ctx.stroke();

  // Tiny name ribbon underneath
  ctx.fillStyle = isIla ? 'rgba(255, 138, 190, 0.92)' : 'rgba(178, 148, 255, 0.92)';
  drawRoundRect(ctx, -20, 26, 40, 14, 7);
  ctx.fill();
  ctx.fillStyle = '#2c122e';
  ctx.font = '700 9.5px Fredoka, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(isIla ? 'Ila' : 'Camilla', 0, 33.5);

  ctx.restore();
}

/** Draw glossy, adorable collectibles (Squishies, Unicorn, Rainbow, Gift, Star, Cocoa Heart) */
export function drawCollectible(ctx, item, t) {
  const { x, y, type, variant = 0, radius = 20 } = item;
  const bob = Math.sin(t * 4.5 + item.seed) * 4;
  const squish = 1 + Math.sin(t * 6 + item.seed) * 0.06;

  ctx.save();
  ctx.translate(x, y + bob);

  // Soft sparkle aura behind collectible
  const auraColor =
    type === 'unicorn' ? 'rgba(255, 150, 230, 0.58)'
    : type === 'rainbow' ? 'rgba(110, 240, 220, 0.52)'
    : type === 'squishy' ? 'rgba(255, 190, 220, 0.52)'
    : type === 'heart' ? 'rgba(255, 120, 150, 0.5)'
    : 'rgba(255, 225, 110, 0.48)';
  const g = ctx.createRadialGradient(0, 0, 4, 0, 0, radius * 1.9);
  g.addColorStop(0, auraColor);
  g.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 1.9, 0, Math.PI * 2);
  ctx.fill();

  ctx.scale(squish, 2 - squish);

  if (type === 'star') {
    drawStarShape(ctx, 0, 0, 5, radius * 0.95, radius * 0.46, '#ffe066', '#ffaa2b');
  } else if (type === 'gift') {
    const palettes = [
      ['#ff5e7e', '#ffdf6b'],
      ['#5ce1c6', '#ff8fb8'],
      ['#9f8cff', '#ffe082'],
      ['#ff9f43', '#fff5d6'],
    ];
    const [box, rib] = palettes[variant % palettes.length];
    ctx.fillStyle = box;
    drawRoundRect(ctx, -16, -13, 32, 28, 6);
    ctx.fill();
    // Lid highlight
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    drawRoundRect(ctx, -18, -16, 36, 9, 4);
    ctx.fill();
    // Satin ribbons
    ctx.fillStyle = rib;
    ctx.fillRect(-4, -16, 8, 31);
    ctx.fillRect(-16, -3, 32, 7);
    // Cute bow
    ctx.beginPath();
    ctx.ellipse(-7, -19, 7, 4.5, -0.3, 0, Math.PI * 2);
    ctx.ellipse(7, -19, 7, 4.5, 0.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (type === 'squishy') {
    // 3 cute kawaii squishy variants!
    if (variant % 3 === 0) {
      // Pink Strawberry Squishy
      const sg = ctx.createRadialGradient(-5, -6, 3, 0, 2, 22);
      sg.addColorStop(0, '#ffbdd4');
      sg.addColorStop(0.7, '#ff6495');
      sg.addColorStop(1, '#d9386d');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.moveTo(0, 19);
      ctx.bezierCurveTo(-20, 12, -22, -14, 0, -14);
      ctx.bezierCurveTo(22, -14, 20, 12, 0, 19);
      ctx.fill();
      // Leaf cap
      ctx.fillStyle = '#4ad18d';
      ctx.beginPath();
      ctx.ellipse(-7, -14, 7, 4, -0.3, 0, Math.PI * 2);
      ctx.ellipse(7, -14, 7, 4, 0.3, 0, Math.PI * 2);
      ctx.ellipse(0, -16, 5, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      // Seeds
      ctx.fillStyle = '#ffe7f0';
      for (const [sx, sy] of [[-9, 5], [9, 5], [0, 10]]) {
        ctx.beginPath(); ctx.ellipse(sx, sy, 1.4, 2.1, 0, 0, Math.PI * 2); ctx.fill();
      }
      drawKawaiiFace(ctx, 0, 0, '#4d1428');
    } else if (variant % 3 === 1) {
      // Mint Kitty Squishy
      const kg = ctx.createRadialGradient(-6, -6, 3, 0, 2, 22);
      kg.addColorStop(0, '#d8fff7');
      kg.addColorStop(0.7, '#6ce2cd');
      kg.addColorStop(1, '#31b39d');
      ctx.fillStyle = kg;
      // Ears
      ctx.beginPath();
      ctx.moveTo(-15, -4); ctx.lineTo(-14, -20); ctx.lineTo(-3, -12); ctx.closePath();
      ctx.moveTo(15, -4); ctx.lineTo(14, -20); ctx.lineTo(3, -12); ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ff9fc4';
      ctx.beginPath();
      ctx.moveTo(-12, -8); ctx.lineTo(-12, -16); ctx.lineTo(-6, -11); ctx.closePath();
      ctx.moveTo(12, -8); ctx.lineTo(12, -16); ctx.lineTo(6, -11); ctx.closePath();
      ctx.fill();
      ctx.fillStyle = kg;
      ctx.beginPath();
      ctx.ellipse(0, 2, 18, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      drawKawaiiFace(ctx, 0, 2, '#14423b');
    } else {
      // Pink Frosting Cupcake Squishy
      ctx.fillStyle = '#f5c78e';
      ctx.beginPath();
      ctx.moveTo(-13, 3); ctx.lineTo(-10, 17); ctx.lineTo(10, 17); ctx.lineTo(13, 3); ctx.closePath();
      ctx.fill();
      const fg = ctx.createRadialGradient(-4, -8, 2, 0, -2, 18);
      fg.addColorStop(0, '#ffe8f5');
      fg.addColorStop(1, '#ff7bc0');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.arc(-8, 0, 9, 0, Math.PI * 2);
      ctx.arc(8, 0, 9, 0, Math.PI * 2);
      ctx.arc(0, -6, 11, 0, Math.PI * 2);
      ctx.fill();
      // Rainbow sprinkles
      ctx.fillStyle = '#ffdf6b'; ctx.fillRect(-5, -12, 4, 2);
      ctx.fillStyle = '#5ce1c6'; ctx.fillRect(2, -9, 4, 2);
      // Cherry on top
      ctx.fillStyle = '#ff2f5f';
      ctx.beginPath(); ctx.arc(0, -17, 4, 0, Math.PI * 2); ctx.fill();
      drawKawaiiFace(ctx, 0, 2, '#4a1b34');
    }
    // Glossy squishy shine highlight
    ctx.fillStyle = 'rgba(255,255,255,0.52)';
    ctx.beginPath();
    ctx.ellipse(-7, -8, 5, 2.6, -0.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (type === 'rainbow') {
    // Glowing Rainbow Arc Booster!
    const bands = ['#ff5e7e', '#ffb347', '#ffe066', '#5ce1a8', '#68b5ff', '#b98cff'];
    ctx.lineWidth = 4.2;
    bands.forEach((c, idx) => {
      ctx.strokeStyle = c;
      ctx.beginPath();
      ctx.arc(0, 10, 24 - idx * 3.1, Math.PI, 0);
      ctx.stroke();
    });
    // Fluffy white end clouds
    ctx.fillStyle = '#fff';
    for (const cx of [-21, 21]) {
      ctx.beginPath();
      ctx.arc(cx, 10, 7, 0, Math.PI * 2);
      ctx.arc(cx - 5, 13, 5, 0, Math.PI * 2);
      ctx.arc(cx + 5, 13, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (type === 'unicorn') {
    // Magical Pastel Unicorn Charm (Magnet Power-Up!)
    // Rainbow mane
    const mane = ['#ff6ca8', '#ffcf56', '#5ce1c6', '#b388ff'];
    mane.forEach((c, i) => {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(-10 - i * 1.4, -4 + i * 4.5, 6, 0, Math.PI * 2);
      ctx.fill();
    });
    // White plush head
    ctx.fillStyle = '#fff8fd';
    ctx.beginPath();
    ctx.ellipse(2, 2, 16, 13, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(13, 4, 8, 6.5, 0.2, 0, Math.PI * 2);
    ctx.fill();
    // Cute ear
    ctx.beginPath();
    ctx.moveTo(-6, -8); ctx.lineTo(-9, -19); ctx.lineTo(1, -11); ctx.closePath();
    ctx.fill();
    // Golden spiral horn!
    ctx.fillStyle = '#ffcf56';
    ctx.beginPath();
    ctx.moveTo(4, -9); ctx.lineTo(14, -27); ctx.lineTo(11, -6); ctx.closePath();
    ctx.fill();
    // Happy eye & blush
    ctx.strokeStyle = '#3c2142';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(4, -1, 3.2, Math.PI + 0.3, -0.3);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 128, 180, 0.5)';
    ctx.beginPath();
    ctx.ellipse(9, 4, 3.5, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (type === 'heart') {
    // Cozy Heart Cookie / Restores a Heart!
    ctx.fillStyle = '#ff5e8c';
    ctx.beginPath();
    ctx.moveTo(0, 14);
    ctx.bezierCurveTo(-22, 2, -22, -17, -9, -17);
    ctx.bezierCurveTo(-3, -17, 0, -11, 0, -9);
    ctx.bezierCurveTo(0, -11, 3, -17, 9, -17);
    ctx.bezierCurveTo(22, -17, 22, 2, 0, 14);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.42)';
    ctx.beginPath();
    ctx.ellipse(-7, -9, 4, 2.5, -0.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawKawaiiFace(ctx, x, y, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x - 6, y, 2.2, 0, Math.PI * 2);
  ctx.arc(x + 6, y, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(x - 6.7, y - 0.8, 0.9, 0, Math.PI * 2);
  ctx.arc(x + 5.3, y - 0.8, 0.9, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(x, y + 1.5, 3, 0.25, Math.PI - 0.25);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255, 110, 150, 0.45)';
  ctx.beginPath();
  ctx.ellipse(x - 10, y + 3, 2.6, 1.5, 0, 0, Math.PI * 2);
  ctx.ellipse(x + 10, y + 3, 2.6, 1.5, 0, 0, Math.PI * 2);
  ctx.fill();
}

export function drawStarShape(ctx, cx, cy, spikes, outerR, innerR, color1, color2) {
  let rot = (Math.PI / 2) * 3;
  const step = Math.PI / spikes;
  ctx.beginPath();
  ctx.moveTo(cx, cy - outerR);
  for (let i = 0; i < spikes; i++) {
    ctx.lineTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
    rot += step;
    ctx.lineTo(cx + Math.cos(rot) * innerR, cy + Math.sin(rot) * innerR);
    rot += step;
  }
  ctx.closePath();
  const g = ctx.createRadialGradient(cx - 4, cy - 4, 2, cx, cy, outerR);
  g.addColorStop(0, '#fff9c4');
  g.addColorStop(0.55, color1);
  g.addColorStop(1, color2);
  ctx.fillStyle = g;
  ctx.fill();
}

/** Draw charming, unmistakably readable, kid-friendly obstacles */
export function drawObstacle(ctx, obs, t) {
  const { x, y, type, w, h, variant = 0 } = obs;
  ctx.save();
  ctx.translate(x, y);

  if (type === 'car' || type === 'van' || type === 'snowplow') {
    // Cozy warm headlight beam shining left into the snow!
    const beam = ctx.createLinearGradient(-w * 0.45, 4, -w * 1.65, 14);
    beam.addColorStop(0, 'rgba(255, 240, 165, 0.52)');
    beam.addColorStop(1, 'rgba(255, 240, 165, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(-w * 0.45, -2);
    ctx.lineTo(-w * 1.7, -18);
    ctx.lineTo(-w * 1.7, 22);
    ctx.lineTo(-w * 0.45, 14);
    ctx.closePath();
    ctx.fill();

    // Soft ground shadow
    ctx.fillStyle = 'rgba(10, 20, 42, 0.34)';
    ctx.beginPath();
    ctx.ellipse(0, h * 0.44, w * 0.48, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    const colors = ['#e63956', '#3a86ff', '#2ec4b6', '#ff9f1c'];
    const bodyCol = type === 'snowplow' ? '#ffbe0b' : colors[variant % colors.length];

    // Body
    ctx.fillStyle = bodyCol;
    if (type === 'van') {
      drawRoundRect(ctx, -w * 0.5, -h * 0.42, w, h * 0.72, 12);
      ctx.fill();
      // Candy stripe on delivery van!
      ctx.fillStyle = '#fff5ea';
      ctx.fillRect(-w * 0.48, -2, w * 0.96, 6);
      // Little rooftop Christmas tree!
      ctx.fillStyle = '#2a9d6e';
      ctx.beginPath();
      ctx.moveTo(-18, -h * 0.42); ctx.lineTo(14, -h * 0.58); ctx.lineTo(18, -h * 0.42); ctx.closePath();
      ctx.fill();
    } else if (type === 'snowplow') {
      drawRoundRect(ctx, -w * 0.44, -h * 0.38, w * 0.92, h * 0.68, 10);
      ctx.fill();
      // Curved snow shovel on front
      ctx.fillStyle = '#d9e3f0';
      ctx.beginPath();
      ctx.moveTo(-w * 0.44, -h * 0.14);
      ctx.quadraticCurveTo(-w * 0.62, h * 0.12, -w * 0.46, h * 0.36);
      ctx.lineTo(-w * 0.36, h * 0.34);
      ctx.closePath();
      ctx.fill();
      // Blinking amber beacon
      ctx.fillStyle = Math.floor(t * 6) % 2 === 0 ? '#ffe066' : '#ff7b00';
      ctx.beginPath(); ctx.arc(0, -h * 0.45, 5, 0, Math.PI * 2); ctx.fill();
    } else {
      // Sedan
      drawRoundRect(ctx, -w * 0.5, -h * 0.12, w, h * 0.44, 12);
      ctx.fill();
      // Roof cabin
      drawRoundRect(ctx, -w * 0.28, -h * 0.45, w * 0.56, h * 0.42, 12);
      ctx.fill();
    }

    // Glowing cozy windows
    ctx.fillStyle = '#c9eeff';
    if (type === 'van') {
      drawRoundRect(ctx, -w * 0.42, -h * 0.32, w * 0.24, h * 0.28, 5);
      ctx.fill();
    } else {
      drawRoundRect(ctx, -w * 0.22, -h * 0.38, w * 0.2, h * 0.24, 5);
      ctx.fill();
      drawRoundRect(ctx, w * 0.03, -h * 0.38, w * 0.19, h * 0.24, 5);
      ctx.fill();
    }

    // Headlight & tail light
    ctx.fillStyle = '#fff3b0';
    ctx.beginPath(); ctx.arc(-w * 0.47, 4, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ff4d6d';
    ctx.beginPath(); ctx.arc(w * 0.47, 4, 4, 0, Math.PI * 2); ctx.fill();

    // Wheels
    for (const wx of [-w * 0.28, w * 0.28]) {
      ctx.fillStyle = '#1f293d';
      ctx.beginPath(); ctx.arc(wx, h * 0.32, 10, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#d8e3f5';
      ctx.beginPath(); ctx.arc(wx, h * 0.32, 4.5, 0, Math.PI * 2); ctx.fill();
    }
  } else if (type === 'storm_cloud') {
    const bounce = Math.sin(t * 3 + obs.seed) * 3;
    ctx.translate(0, bounce);
    const cg = ctx.createRadialGradient(-8, -10, 6, 0, 2, w * 0.55);
    cg.addColorStop(0, '#c7d3eb');
    cg.addColorStop(0.6, '#7a8ab8');
    cg.addColorStop(1, '#52608f');
    ctx.fillStyle = cg;
    for (const [cx, cy, r] of [[-24, 4, 18], [-8, -10, 22], [12, -8, 20], [26, 4, 17], [0, 8, 22]]) {
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
    }
    // Cute sleepy-grumpy face (never scary!)
    ctx.strokeStyle = '#2d3756';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-12, -4); ctx.lineTo(-4, -1);
    ctx.moveTo(12, -4); ctx.lineTo(4, -1);
    ctx.stroke();
    ctx.fillStyle = '#2d3756';
    ctx.beginPath();
    ctx.arc(-8, 3, 2.4, 0, Math.PI * 2);
    ctx.arc(8, 3, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 11, 5, Math.PI + 0.4, -0.4);
    ctx.stroke();
    // Little twinkling zap spark occasionally
    if (Math.sin(t * 8 + obs.seed) > 0.72) {
      ctx.fillStyle = '#ffe066';
      ctx.beginPath();
      ctx.moveTo(-2, 18); ctx.lineTo(-8, 30); ctx.lineTo(0, 28); ctx.lineTo(-3, 39);
      ctx.lineTo(8, 25); ctx.lineTo(0, 26); ctx.closePath();
      ctx.fill();
    }
  } else if (type === 'plane') {
    // Charming toy paper-and-ribbon night airplane
    const wobble = Math.sin(t * 6 + obs.seed) * 0.08;
    ctx.rotate(wobble);
    ctx.fillStyle = variant % 2 === 0 ? '#ffe9f3' : '#d8f3ff';
    ctx.beginPath();
    ctx.moveTo(-34, 2);
    ctx.lineTo(28, -14);
    ctx.lineTo(18, 2);
    ctx.lineTo(30, 16);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = variant % 2 === 0 ? '#ff7eb3' : '#58c4ff';
    ctx.beginPath();
    ctx.moveTo(-34, 2);
    ctx.lineTo(18, 2);
    ctx.lineTo(24, 9);
    ctx.closePath();
    ctx.fill();
    // Twinkling nose LED
    ctx.fillStyle = '#ffdf6b';
    ctx.beginPath(); ctx.arc(-34, 2, 3.5, 0, Math.PI * 2); ctx.fill();
  } else if (type === 'owl') {
    // Cozy snowy night owl flapping gently
    const flap = Math.sin(t * 9 + obs.seed) * 14;
    ctx.fillStyle = '#f2eef7';
    // Wings
    ctx.beginPath();
    ctx.ellipse(-8, -4 + flap * 0.6, 18, 9, -0.35 + flap * 0.03, 0, Math.PI * 2);
    ctx.ellipse(8, -4 - flap * 0.5, 18, 9, 0.35, 0, Math.PI * 2);
    ctx.fill();
    // Plump body
    ctx.fillStyle = '#ddd6ea';
    ctx.beginPath();
    ctx.ellipse(0, 2, 16, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    // Cozy red scarf
    ctx.fillStyle = '#e63956';
    drawRoundRect(ctx, -13, -3, 26, 6, 3);
    ctx.fill();
    // Big golden owl eyes
    for (const ex of [-6, 4]) {
      ctx.fillStyle = '#ffe066';
      ctx.beginPath(); ctx.arc(ex, -8, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#231f2e';
      ctx.beginPath(); ctx.arc(ex - 1, -8, 2.2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#ff9f1c';
    ctx.beginPath(); ctx.moveTo(-2, -4); ctx.lineTo(4, -4); ctx.lineTo(0, 1); ctx.closePath(); ctx.fill();
  } else if (type === 'snowball') {
    // Swirling frosty snowball puff
    ctx.rotate(t * -3.5 + obs.seed);
    const sg = ctx.createRadialGradient(-6, -6, 4, 0, 0, 22);
    sg.addColorStop(0, '#ffffff');
    sg.addColorStop(0.7, '#d4e8ff');
    sg.addColorStop(1, '#8cb8f0');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(0, 0, 21, 0, Math.PI * 2);
    ctx.fill();
    // Swirling wind accent arcs
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 13, 0, 1.8);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 9, 3.1, 4.7);
    ctx.stroke();
  } else if (type === 'gondola') {
    // Twinkling alpine ski gondola swinging gently
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, -34); ctx.lineTo(0, -18); ctx.stroke();
    ctx.fillStyle = variant % 2 === 0 ? '#e63956' : '#2ec4b6';
    drawRoundRect(ctx, -20, -18, 40, 34, 10);
    ctx.fill();
    ctx.fillStyle = '#fff3b0';
    drawRoundRect(ctx, -14, -12, 28, 15, 5);
    ctx.fill();
    // Cute Christmas wreath on door
    ctx.strokeStyle = '#2da87a';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 9, 5, 0, Math.PI * 2); ctx.stroke();
  }

  ctx.restore();
}

/** Draw North Pole Castle & Workshop landing beacon at the end of each level */
export function drawNorthPoleArrival(ctx, x, y, t) {
  ctx.save();
  ctx.translate(x, y);

  // Warm golden beacon rays
  const glow = ctx.createRadialGradient(0, -10, 20, 0, -10, 240);
  glow.addColorStop(0, 'rgba(255, 226, 120, 0.72)');
  glow.addColorStop(0.5, 'rgba(255, 165, 200, 0.25)');
  glow.addColorStop(1, 'rgba(255, 226, 120, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(0, -10, 240, 0, Math.PI * 2); ctx.fill();

  // Snowy hilltop
  ctx.fillStyle = '#f2f7ff';
  ctx.beginPath();
  ctx.ellipse(0, 125, 220, 90, 0, 0, Math.PI * 2);
  ctx.fill();

  // Candy cane North Pole sign
  ctx.fillStyle = '#fff';
  drawRoundRect(ctx, -98, -28, 14, 96, 6);
  ctx.fill();
  ctx.fillStyle = '#e63956';
  for (let i = -20; i < 60; i += 18) {
    ctx.fillRect(-98, i, 14, 7);
  }
  ctx.fillStyle = '#ffcf56';
  ctx.beginPath(); ctx.arc(-91, -30, 10, 0, Math.PI * 2); ctx.fill();

  // Main cozy log Workshop lodge
  ctx.fillStyle = '#8b4d32';
  drawRoundRect(ctx, -62, -16, 148, 86, 10);
  ctx.fill();
  // Snowy pitched roof
  ctx.fillStyle = '#d62843';
  ctx.beginPath();
  ctx.moveTo(-78, -14);
  ctx.lineTo(12, -88);
  ctx.lineTo(102, -14);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fffaf5';
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#fffaf5';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-76, -14);
  ctx.lineTo(12, -86);
  ctx.lineTo(100, -14);
  ctx.stroke();

  // Warm glowing arched windows & door
  ctx.fillStyle = '#ffe58f';
  drawRoundRect(ctx, -6, 14, 36, 56, [18, 18, 4, 4]);
  ctx.fill();
  ctx.fillRect(-44, 14, 24, 24);
  ctx.fillRect(42, 14, 24, 24);

  // Sparkling star on rooftop!
  drawStarShape(ctx, 12, -104 + Math.sin(t * 3) * 3, 5, 22, 10, '#ffdf6b', '#f59f00');

  // Twinkling colored lights along roofline
  const bulbCols = ['#ff5e7e', '#ffdf6b', '#5ce1c6', '#a78bfa'];
  for (let i = 0; i < 9; i++) {
    const bx = -60 + i * 18;
    const by = -12 + Math.sin(i * 0.9) * 3;
    ctx.fillStyle = bulbCols[(i + Math.floor(t * 3)) % bulbCols.length];
    ctx.beginPath(); ctx.arc(bx, by, 4.2, 0, Math.PI * 2); ctx.fill();
  }

  // Cheerful Christmas tree beside workshop
  ctx.fillStyle = '#248f63';
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(116, -54 + i * 24);
    ctx.lineTo(84 - i * 6, 4 + i * 22);
    ctx.lineTo(148 + i * 6, 4 + i * 22);
    ctx.closePath();
    ctx.fill();
  }
  drawStarShape(ctx, 116, -60, 5, 11, 5, '#ffe066', '#ff9f1c');

  ctx.restore();
}
