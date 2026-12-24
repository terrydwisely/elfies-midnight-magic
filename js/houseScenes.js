// Five unique, richly illustrated & animated interactive Morning House Surprise Scenes (one for every level!)

import { audio } from './audio.js';
import { drawCollectible, drawElfie, drawStarShape } from './sprites.js';

function roundRect(ctx, x, y, w, h, r) {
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

export class HouseSceneRenderer {
  constructor(canvas, callbacks = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.cb = callbacks;

    this.active = false;
    this.rafId = null;
    this.t = 0;
    this.lastTime = 0;
    this.level = null;
    this.bgImg = null;
    this.bgLoaded = false;
    this.bgFailed = false;
    this.imgBox = { dx: 0, dy: 0, dw: 1280, dh: 720 };

    this.foundIds = new Set();
    this.bounceMap = new Map();
    this.particles = [];
    this.bubbles = [];
    this.sledPhase = 0;
    this.sledBoosting = false;

    this._onClick = (e) => this._handleTap(e);
    this.canvas.addEventListener('pointerdown', this._onClick);
  }

  start(level) {
    this.level = level;
    this.foundIds.clear();
    this.bounceMap.clear();
    this.particles = [];
    this.bubbles = [];
    this.sledPhase = 0;
    this.sledBoosting = false;
    this.t = 0;
    this.bgImg = null;
    this.bgLoaded = false;
    this.bgFailed = false;

    if (level.houseScene.bgImage) {
      const img = new Image();
      img.onload = () => {
        this.bgLoaded = true;
        this.bgFailed = false;
      };
      img.onerror = () => {
        this.bgLoaded = false;
        this.bgFailed = true;
      };
      img.src = level.houseScene.bgImage;
      this.bgImg = img;
    }

    this.active = true;
    this.lastTime = performance.now();
    this.cb.onProgress?.(0, level.houseScene.hotspots.length, null, false, false);
    if (!this.rafId) {
      this.rafId = requestAnimationFrame((ts) => this._loop(ts));
    }
  }

  stop() {
    this.active = false;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  _getSledPositions(w, h) {
    const p1 = (this.sledPhase * 0.55) % 0.6;
    const p2 = ((this.sledPhase + 0.18) * 0.52) % 0.6;
    return {
      sled1: { x: w * (0.30 + p1 * 0.64), y: h * (0.34 + p1 * 0.56) },
      sled2: { x: w * (0.48 + p2 * 0.52), y: h * (0.50 + p2 * 0.44) },
    };
  }

  /** Computes exact pixel coordinates & circular hit radius for any hotspot across all screen sizes */
  _getHotspotScreenPos(hs, w, h) {
    const scene = this.level.houseScene;
    if (scene.id === 1 && this.bgLoaded && this.bgImg) {
      const b = this.imgBox;
      return {
        x: b.dx + hs.x * b.dw,
        y: b.dy + hs.y * b.dh,
        r: Math.max(34, Math.min(b.dw, b.dh) * hs.r * 0.9),
      };
    }
    if (scene.id === 4 && (hs.id === 'sled1' || hs.id === 'sled2')) {
      const sp = this._getSledPositions(w, h)[hs.id];
      return {
        x: sp.x,
        y: sp.y - 12,
        r: Math.max(38, Math.min(w, h) * 0.085),
      };
    }
    return {
      x: hs.x * w,
      y: hs.y * h,
      r: Math.max(34, Math.min(w, h) * hs.r * 0.92),
    };
  }

  _handleTap(e) {
    if (!this.active || !this.level || e.target !== this.canvas) return;
    audio.unlock();
    const rect = this.canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const hs = this.level.houseScene.hotspots;
    let best = null;
    let bestDist = Infinity;
    for (const h of hs) {
      const pos = this._getHotspotScreenPos(h, rect.width, rect.height);
      const d = Math.hypot(x - pos.x, y - pos.y);
      if (d <= pos.r + 14 && d < bestDist) {
        best = h;
        bestDist = d;
      }
    }

    if (best) {
      const isNew = !this.foundIds.has(best.id);
      this.foundIds.add(best.id);
      this.bounceMap.set(best.id, 1.0);
      if (best.id.startsWith('sled')) this.sledBoosting = true;
      if (best.sound === 'duck') audio.playDuck();
      else if (best.sound === 'squish') audio.playSquish();
      else if (best.sound === 'rainbow') audio.playRainbow();
      else if (best.sound === 'chime') audio.playChime();
      else audio.playSparkle();

      this._burst(x, y, 22);
      this.bubbles.push({
        x,
        y: Math.max(108, Math.min(rect.height - 135, y - 36)),
        text: `${best.emoji} ${best.label}`,
        life: 1.0,
      });

      const foundAll = this.foundIds.size >= hs.length;
      this.cb.onProgress?.(this.foundIds.size, hs.length, best, isNew, foundAll, this.level);
    } else {
      audio.playStar(2);
      this._burst(x, y, 10);
    }
  }

  _burst(x, y, count) {
    const colors = ['#ffdf6b', '#ff85c0', '#5ce1c6', '#fff', '#c4a1ff'];
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 55 + Math.random() * 165;
      this.particles.push({
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 40,
        r: 3 + Math.random() * 5,
        color: colors[i % colors.length],
        life: 1.0,
      });
    }
  }

  _loop(ts) {
    if (!this.active) {
      this.rafId = null;
      return;
    }
    const dt = Math.min(0.05, Math.max(0.001, (ts - this.lastTime) / 1000));
    this.lastTime = ts;
    this.t += dt;

    for (const [k, v] of this.bounceMap.entries()) {
      const nv = v - dt * 1.9;
      if (nv <= 0) this.bounceMap.delete(k);
      else this.bounceMap.set(k, nv);
    }

    if (this.sledBoosting) {
      this.sledPhase += dt * 0.95;
      if (this.sledPhase > 1.2) {
        this.sledPhase = 0;
        this.sledBoosting = false;
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 120 * dt;
      p.life -= dt * 1.15;
      if (p.life <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.bubbles.length - 1; i >= 0; i--) {
      const b = this.bubbles[i];
      b.y -= 20 * dt;
      b.life -= dt * 0.45;
      if (b.life <= 0) this.bubbles.splice(i, 1);
    }

    this._render();
    this.rafId = requestAnimationFrame((n) => this._loop(n));
  }

  _render() {
    const ctx = this.ctx;
    const rect = this.canvas.getBoundingClientRect();
    const w = rect.width;
    const h = rect.height;
    if (!w || !h || !this.level) return;
    const scene = this.level.houseScene;

    ctx.clearRect(0, 0, w, h);

    if (scene.id === 1) {
      this._drawMarshmallowBathScene(ctx, w, h);
    } else if (scene.id === 2) {
      this._drawBreakfastKitchen(ctx, w, h);
    } else if (scene.id === 3) {
      this._drawSquishyPillowFort(ctx, w, h);
    } else if (scene.id === 4) {
      this._drawStaircaseSledRace(ctx, w, h);
    } else {
      this._drawChristmasMorningFinale(ctx, w, h);
    }

    // Hint rings & found stars projected accurately for every viewport!
    for (const hs of scene.hotspots) {
      const pos = this._getHotspotScreenPos(hs, w, h);
      const found = this.foundIds.has(hs.id);
      if (!found) {
        const pulse = 1 + Math.sin(this.t * 4.5) * 0.12;
        const rad = Math.min(48, Math.max(24, pos.r * 0.72)) * pulse;
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 232, 130, 0.92)';
        ctx.lineWidth = 3;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, rad, this.t * 0.8, this.t * 0.8 + Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        drawStarShape(ctx, pos.x + rad * 0.72, pos.y - rad * 0.72, 4, 8, 3.5, '#fff3a8', '#ffaa2b');
        ctx.restore();
      } else {
        drawStarShape(ctx, pos.x, pos.y - Math.min(40, pos.r * 0.65) + Math.sin(this.t * 3) * 3, 4, 7.5, 3.2, '#5ce1c6', '#fff');
      }
    }

    // Sparkle bursts
    for (const p of this.particles) {
      ctx.globalAlpha = Math.max(0, p.life);
      drawStarShape(ctx, p.x, p.y, 4, p.r * 1.4, p.r * 0.55, p.color, '#fff');
    }
    ctx.globalAlpha = 1;

    // Crisp, high-contrast speech reaction pills
    ctx.font = '700 15px Fredoka, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const b of this.bubbles) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, b.life * 2.1);
      const tw = ctx.measureText(b.text).width + 28;
      const bx = Math.max(tw / 2 + 12, Math.min(w - tw / 2 - 12, b.x));
      const by = Math.max(92, Math.min(h - 110, b.y));
      ctx.shadowColor = 'rgba(10, 14, 28, 0.4)';
      ctx.shadowBlur = 12;
      ctx.shadowOffsetY = 4;
      ctx.fillStyle = '#fffaf2';
      roundRect(ctx, bx - tw / 2, by - 18, tw, 36, 18);
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = '#ffcf56';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.fillStyle = '#2d1a12';
      ctx.fillText(b.text, bx, by + 1);
      ctx.restore();
    }
  }

  /** Level 1: Marshmallow Bubble Bath (uses generated Pixar photo, or cozy procedural fallback if offline) */
  _drawMarshmallowBathScene(ctx, w, h) {
    if (this.bgLoaded && this.bgImg && this.bgImg.naturalWidth > 0) {
      const img = this.bgImg;
      const ir = img.width / img.height;
      const cr = w / h;

      if (cr < ir * 0.92) {
        // Portrait / narrower screens (iPhone portrait, iPad portrait, Duo):
        // Draw softly blurred ambient cover backdrop + crisp full-frame `contain` photo so ALL 4 surprises stay visible!
        const coverScale = Math.max(w / img.width, h / img.height);
        const cw = img.width * coverScale;
        const ch = img.height * coverScale;
        ctx.save();
        ctx.filter = 'blur(18px) brightness(0.68)';
        ctx.drawImage(img, (w - cw) / 2, (h - ch) / 2, cw, ch);
        ctx.restore();

        const dw = w;
        const dh = w / ir;
        const dx = 0;
        const dy = (h - dh) / 2;
        this.imgBox = { dx, dy, dw, dh };
        ctx.save();
        ctx.shadowColor = 'rgba(0,0,0,0.45)';
        ctx.shadowBlur = 24;
        ctx.drawImage(img, dx, dy, dw, dh);
        ctx.restore();
      } else {
        // Landscape / desktop: seamless full-bleed cover crop
        let dw = w, dh = h, dx = 0, dy = 0;
        if (cr > ir) {
          dh = w / ir;
          dy = (h - dh) / 2;
        } else {
          dw = h * ir;
          dx = (w - dw) / 2;
        }
        this.imgBox = { dx, dy, dw, dh };
        ctx.drawImage(img, dx, dy, dw, dh);
      }
      this._drawSunbeamsAndDust(ctx, w, h, 'rgba(255, 240, 195, 0.14)');
      return;
    }

    // Cozy warm bathroom marshmallow spa backdrop (never flashes Level 5!)
    this.imgBox = { dx: 0, dy: 0, dw: w, dh: h };
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#ffe8d8');
    bg.addColorStop(0.55, '#f4d9df');
    bg.addColorStop(1, '#d79e6f');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle frosted window
    ctx.fillStyle = '#c8e8ff';
    roundRect(ctx, w * 0.10, h * 0.08, w * 0.28, h * 0.34, 16);
    ctx.fill();
    ctx.strokeStyle = '#fff9f2';
    ctx.lineWidth = 10;
    ctx.stroke();

    // Cozy sink filled with fluffy marshmallows & rubber duckies
    ctx.fillStyle = '#fffaf5';
    roundRect(ctx, w * 0.14, h * 0.50, w * 0.68, h * 0.32, 34);
    ctx.fill();
    ctx.strokeStyle = '#e6d3c3';
    ctx.lineWidth = 6;
    ctx.stroke();
    for (let i = 0; i < 24; i++) {
      const mx = w * (0.19 + (i * 0.025) % 0.58);
      const my = h * (0.55 + Math.floor(i / 8) * 0.065);
      ctx.fillStyle = '#fff';
      roundRect(ctx, mx - 12, my - 10, 24, 20, 8);
      ctx.fill();
    }
    ctx.font = `${Math.round(Math.min(w, h) * 0.09)}px serif`;
    ctx.textAlign = 'center';
    ctx.fillText('🦆', w * 0.44, h * 0.64);
    ctx.fillText('🦆', w * 0.55, h * 0.62);
    ctx.fillText('🍬', w * 0.22, h * 0.66);

    drawElfie(ctx, w * 0.72, h * 0.38 + Math.sin(this.t * 3.8) * 5, {
      t: this.t,
      scale: Math.max(0.85, Math.min(1.4, w / 680)),
      dreamGlow: true,
    });
    this._drawSunbeamsAndDust(ctx, w, h, 'rgba(255, 248, 224, 0.18)');
  }

  _drawSunbeamsAndDust(ctx, w, h, color) {
    ctx.save();
    for (let i = 0; i < 3; i++) {
      const gx = w * (0.14 + i * 0.24) + Math.sin(this.t * 0.3 + i) * 18;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx + w * 0.12, 0);
      ctx.lineTo(gx + w * 0.26, h);
      ctx.lineTo(gx + w * 0.08, h);
      ctx.closePath();
      ctx.fill();
    }
    for (let i = 0; i < 24; i++) {
      const px = ((i * 197 + this.t * 14) % w);
      const pyRaw = (i * 113 + Math.sin(this.t * 1.1 + i) * 28);
      const py = ((pyRaw % h) + h) % h;
      const alpha = 0.25 + 0.55 * Math.abs(Math.sin(this.t * 2 + i));
      ctx.fillStyle = `rgba(255, 248, 210, ${alpha})`;
      ctx.beginPath();
      ctx.arc(px, py, 2 + (i % 3), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  /** Rich storybook curved evergreen Christmas tree with boughs, tinsel, warm glow & glowing ornaments */
  _drawLushChristmasTree(ctx, cx, baseY, treeW, treeH, scaleBounce = 1) {
    ctx.save();
    ctx.translate(cx, baseY);
    ctx.scale(scaleBounce, scaleBounce);

    // Warm radial tree glow
    const tg = ctx.createRadialGradient(0, -treeH * 0.45, 16, 0, -treeH * 0.45, treeW * 1.15);
    tg.addColorStop(0, 'rgba(255, 224, 130, 0.38)');
    tg.addColorStop(0.6, 'rgba(255, 170, 200, 0.12)');
    tg.addColorStop(1, 'rgba(255, 224, 130, 0)');
    ctx.fillStyle = tg;
    ctx.beginPath();
    ctx.arc(0, -treeH * 0.45, treeW * 1.15, 0, Math.PI * 2);
    ctx.fill();

    // Trunk & festive tree skirt
    ctx.fillStyle = '#5c3621';
    roundRect(ctx, -treeW * 0.08, -treeH * 0.12, treeW * 0.16, treeH * 0.14, 6);
    ctx.fill();
    ctx.fillStyle = '#d62843';
    ctx.beginPath();
    ctx.ellipse(0, 6, treeW * 0.42, treeH * 0.075, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffdf6b';
    ctx.lineWidth = 3;
    ctx.stroke();

    // 4 sculpted, layered curved bough tiers!
    const tiers = 4;
    for (let i = 0; i < tiers; i++) {
      const f = i / (tiers - 1);
      const topY = -treeH * (0.96 - f * 0.56);
      const botY = -treeH * (0.68 - f * 0.64);
      const halfW = treeW * (0.24 + f * 0.34);

      const g = ctx.createLinearGradient(-halfW, topY, halfW, botY);
      g.addColorStop(0, '#32ba82');
      g.addColorStop(0.55, '#1e8a60');
      g.addColorStop(1, '#13573d');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(0, topY);
      ctx.quadraticCurveTo(halfW * 0.58, (topY + botY) * 0.52, halfW, botY);
      ctx.quadraticCurveTo(halfW * 0.5, botY + 18, 0, botY + 6);
      ctx.quadraticCurveTo(-halfW * 0.5, botY + 18, -halfW, botY);
      ctx.quadraticCurveTo(-halfW * 0.58, (topY + botY) * 0.52, 0, topY);
      ctx.closePath();
      ctx.fill();

      // Golden garland swoop across tier
      ctx.strokeStyle = 'rgba(255, 224, 128, 0.72)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-halfW * 0.72, botY - 8);
      ctx.quadraticCurveTo(0, botY + 10, halfW * 0.72, botY - 8);
      ctx.stroke();
    }

    // Glowing pastel & gold ornaments
    const cols = ['#ff7eb3', '#ffdf6b', '#5ce1c6', '#c4a1ff', '#ff5e7e'];
    for (let i = 0; i < 22; i++) {
      const row = i / 21;
      const spread = treeW * (0.09 + row * 0.42);
      const ox = Math.sin(i * 2.4) * spread;
      const oy = -treeH * (0.86 - row * 0.72);
      const col = cols[(i + Math.floor(this.t * 2)) % cols.length];
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(ox, oy, 5.5 + (i % 2) * 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.68)';
      ctx.beginPath();
      ctx.arc(ox - 1.8, oy - 1.8, 2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Sparkling Star Topper
    drawStarShape(ctx, 0, -treeH * 0.99, 5, Math.min(30, treeW * 0.14), Math.min(13, treeW * 0.06), '#fff4a3', '#ffae19');
    ctx.restore();
  }

  /** Shaped plush stocking with rounded heel, toe, fluffy stitched cuff, and name tag */
  _drawStocking(ctx, x, y, color, name, s) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    // Drop shadow
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    ctx.ellipse(2, 62, 18, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    // Leg + rounded foot boot shape
    ctx.fillStyle = color;
    roundRect(ctx, -16, 4, 32, 42, 12);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(-10, 48, 22, 14, -0.1, 0, Math.PI * 2);
    ctx.fill();
    // Heel & toe patches
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(10, 42, 8, 0, Math.PI * 2);
    ctx.arc(-24, 50, 9, 0, Math.PI * 2);
    ctx.fill();
    // Fluffy fur cuff
    ctx.fillStyle = '#fffaf2';
    roundRect(ctx, -20, -6, 40, 18, 9);
    ctx.fill();
    ctx.strokeStyle = 'rgba(220, 190, 160, 0.5)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    // Cute embroidered name
    ctx.fillStyle = '#361a2e';
    ctx.font = '700 10.5px Fredoka, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(name, 0, 3.5);
    ctx.restore();
  }

  /** Level 2: Rainbow Unicorn Pancake Party in Sunny Kitchen */
  _drawBreakfastKitchen(ctx, w, h) {
    const s = Math.max(0.56, Math.min(1.18, Math.min(w / 960, h / 560)));

    const wall = ctx.createLinearGradient(0, 0, 0, h * 0.65);
    wall.addColorStop(0, '#fff4e8');
    wall.addColorStop(1, '#ffd4c2');
    ctx.fillStyle = wall;
    ctx.fillRect(0, 0, w, h);

    // Cozy sunlit window showing snowy winter pines
    const wx = w * 0.06, wy = h * 0.14, ww = w * 0.28, wh = h * 0.34;
    const sky = ctx.createLinearGradient(0, wy, 0, wy + wh);
    sky.addColorStop(0, '#8dd4ff');
    sky.addColorStop(1, '#ffe8b8');
    ctx.fillStyle = sky;
    roundRect(ctx, wx, wy, ww, wh, 16);
    ctx.fill();
    ctx.strokeStyle = '#fff9f2';
    ctx.lineWidth = Math.max(5, 9 * s);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(wx + ww / 2, wy); ctx.lineTo(wx + ww / 2, wy + wh);
    ctx.moveTo(wx, wy + wh / 2); ctx.lineTo(wx + ww, wy + wh / 2);
    ctx.stroke();

    // Pastel backsplash tiles
    ctx.fillStyle = '#fff7f2';
    ctx.fillRect(0, h * 0.54, w, h * 0.14);
    ctx.strokeStyle = 'rgba(235, 195, 185, 0.55)';
    ctx.lineWidth = 1.5;
    for (let x = 0; x < w; x += 48 * s) {
      ctx.beginPath(); ctx.moveTo(x, h * 0.54); ctx.lineTo(x, h * 0.68); ctx.stroke();
    }

    // Warm woodgrain kitchen countertop
    const wood = ctx.createLinearGradient(0, h * 0.64, 0, h);
    wood.addColorStop(0, '#dca16d');
    wood.addColorStop(0.25, '#c68652');
    wood.addColorStop(1, '#8c532e');
    ctx.fillStyle = wood;
    ctx.fillRect(0, h * 0.64, w, h * 0.36);
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    ctx.fillRect(0, h * 0.64, w, 5);

    // Elfie cheering behind the pancake tower!
    const elfBounce = (this.bounceMap.get('elfie') || 0) * 16 * s;
    drawElfie(ctx, w * 0.50, h * 0.30 - elfBounce + Math.sin(this.t * 3.5) * 4, {
      t: this.t,
      scale: 1.25 * s,
      tilt: -0.05,
      dreamGlow: true,
    });

    // Giant Rainbow Pancake Stack (scales cleanly for phones!)
    const pScale = s * (1 + (this.bounceMap.get('pancakes') || 0) * 0.14);
    ctx.save();
    ctx.translate(w * 0.50, h * 0.66);
    ctx.scale(pScale, pScale);
    ctx.fillStyle = 'rgba(60, 30, 12, 0.22)';
    ctx.beginPath(); ctx.ellipse(0, 20, 122, 26, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.ellipse(0, 12, 118, 28, 0, 0, Math.PI * 2); ctx.fill();
    const layers = ['#ff7eb3', '#ffcf56', '#72f0c8', '#7acbff', '#c49bff', '#ff9f6b'];
    layers.forEach((c, i) => {
      ctx.fillStyle = '#f2c179';
      ctx.beginPath(); ctx.ellipse(0, -i * 22, 84 - i * 2, 18, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = c;
      ctx.beginPath(); ctx.ellipse(0, -i * 22 - 4, 80 - i * 2, 14, 0, 0, Math.PI * 2); ctx.fill();
    });
    ctx.fillStyle = '#fff5bd';
    roundRect(ctx, -18, -layers.length * 22 - 8, 36, 16, 5);
    ctx.fill();
    for (let sp = 0; sp < 14; sp++) {
      ctx.fillStyle = layers[sp % layers.length];
      ctx.fillRect(-55 + (sp * 9) % 110, -40 - (sp * 17) % 85, 6, 3);
    }
    ctx.restore();

    // Cute Unicorn Plush Figurine (left)
    const uBounce = (this.bounceMap.get('unicorn') || 0) * 18 * s;
    drawCollectible(ctx, { x: w * 0.24, y: h * 0.60 - uBounce, type: 'unicorn', radius: 34 * s, seed: 1 }, this.t);

    // Pink Frosted Cupcakes (right)
    const cBounce = (this.bounceMap.get('cupcakes') || 0) * 16 * s;
    drawCollectible(ctx, { x: w * 0.76, y: h * 0.61 - cBounce, type: 'squishy', variant: 2, radius: 30 * s, seed: 2 }, this.t);
    drawCollectible(ctx, { x: w * 0.85, y: h * 0.64 - cBounce * 0.7, type: 'squishy', variant: 0, radius: 24 * s, seed: 3 }, this.t);

    this._drawFairyGarland(ctx, w, h * 0.08);
    this._drawSunbeamsAndDust(ctx, w, h, 'rgba(255, 245, 210, 0.16)');
  }

  /** Level 3: Glowing Squishy Pillow Fort in Cozy Living Room */
  _drawSquishyPillowFort(ctx, w, h) {
    const s = Math.max(0.54, Math.min(1.14, Math.min(w / 960, h / 560)));

    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#2a224d');
    bg.addColorStop(0.62, '#5a4375');
    bg.addColorStop(1, '#4a352d');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Hardwood floor & plush pastel rug
    ctx.fillStyle = '#734b35';
    ctx.fillRect(0, h * 0.68, w, h * 0.32);
    ctx.fillStyle = '#ffeaf5';
    ctx.beginPath(); ctx.ellipse(w * 0.46, h * 0.79, w * 0.36, h * 0.10, 0, 0, Math.PI * 2); ctx.fill();

    // Lush Christmas tree on the right!
    const tBounce = 1 + (this.bounceMap.get('tree') || 0) * 0.08;
    this._drawLushChristmasTree(ctx, w * 0.81, h * 0.68, 175 * s, 290 * s, tBounce);

    // Cozy pastel Blanket & Pillow Fort (scaled cleanly for phones!)
    const fScale = s * (1 + (this.bounceMap.get('fort') || 0) * 0.06);
    ctx.save();
    ctx.translate(w * 0.46, h * 0.66);
    ctx.scale(fScale, fScale);
    const leftGrad = ctx.createLinearGradient(-220, -210, 220, 0);
    leftGrad.addColorStop(0, '#ffadd8');
    leftGrad.addColorStop(0.55, '#ff77b0');
    leftGrad.addColorStop(1, '#d94f92');
    ctx.fillStyle = leftGrad;
    ctx.beginPath();
    ctx.moveTo(-240, 20); ctx.lineTo(-8, -210); ctx.lineTo(220, 20); ctx.closePath(); ctx.fill();
    // Warm glowing interior opening!
    const doorGrad = ctx.createRadialGradient(-8, -10, 12, -8, -10, 110);
    doorGrad.addColorStop(0, '#fff4cf');
    doorGrad.addColorStop(1, '#ffcf86');
    ctx.fillStyle = doorGrad;
    ctx.beginPath();
    ctx.moveTo(-95, 20); ctx.lineTo(-8, -110); ctx.lineTo(80, 20); ctx.closePath(); ctx.fill();
    // Elfie peeking out smiling!
    drawElfie(ctx, -6, -34 + Math.sin(this.t * 4) * 4, { t: this.t, scale: 0.98, dreamGlow: true });
    // Soft quilted pillows
    ctx.fillStyle = '#b9efff'; roundRect(ctx, -210, -24, 96, 54, 24); ctx.fill();
    ctx.fillStyle = '#d8c4ff'; roundRect(ctx, 116, -24, 96, 54, 24); ctx.fill();
    ctx.restore();

    // Bouncing Kawaii Squishy pile!
    const b1 = (this.bounceMap.get('sq_straw') || 0) * 24 * s;
    const b2 = (this.bounceMap.get('sq_kitty') || 0) * 24 * s;
    drawCollectible(ctx, { x: w * 0.28, y: h * 0.70 - b1, type: 'squishy', variant: 0, radius: 34 * s, seed: 1 }, this.t);
    drawCollectible(ctx, { x: w * 0.43, y: h * 0.73 - b1 * 0.5, type: 'squishy', variant: 2, radius: 28 * s, seed: 2 }, this.t);
    drawCollectible(ctx, { x: w * 0.58, y: h * 0.71 - b2, type: 'squishy', variant: 1, radius: 34 * s, seed: 3 }, this.t);
    drawCollectible(ctx, { x: w * 0.69, y: h * 0.74 - b2 * 0.5, type: 'rainbow', radius: 26 * s, seed: 4 }, this.t);

    this._drawFairyGarland(ctx, w, h * 0.14);
    this._drawSunbeamsAndDust(ctx, w, h, 'rgba(255, 224, 180, 0.08)');
  }

  /** Level 4: Staircase Snow Sled Race! */
  _drawStaircaseSledRace(ctx, w, h) {
    const s = Math.max(0.56, Math.min(1.15, Math.min(w / 960, h / 560)));

    const wall = ctx.createLinearGradient(0, 0, w, h);
    wall.addColorStop(0, '#f7ece0');
    wall.addColorStop(1, '#d8c0aa');
    ctx.fillStyle = wall;
    ctx.fillRect(0, 0, w, h);

    // Tall sunlit arched winter window
    ctx.fillStyle = '#9cd9ff';
    roundRect(ctx, w * 0.62, h * 0.09, w * 0.28, h * 0.36, [120, 120, 12, 12]);
    ctx.fill();
    ctx.strokeStyle = '#fffaf2';
    ctx.lineWidth = Math.max(5, 8 * s);
    ctx.stroke();

    // Warm wooden staircase steps with fluffy cotton-snow track!
    const steps = 8;
    for (let i = 0; i < steps; i++) {
      const sx = w * (0.04 + i * 0.115);
      const sy = h * (0.24 + i * 0.08);
      ctx.fillStyle = i % 2 === 0 ? '#9c6644' : '#7f4f24';
      ctx.fillRect(sx, sy, w * 0.24, h - sy);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(sx + w * 0.08, sy + 6, w * 0.11, 16 * s, 0.35, 0, Math.PI * 2);
      ctx.fill();
    }

    this._drawFairyGarland(ctx, w, h * 0.24);

    // Live-tracked racing sleds!
    const sp = this._getSledPositions(w, h);
    this._drawTinySled(ctx, sp.sled1.x, sp.sled1.y, '#ff5e7e', s);
    drawCollectible(ctx, { x: sp.sled1.x, y: sp.sled1.y - 22 * s, type: 'unicorn', radius: 26 * s, seed: 1 }, this.t);

    this._drawTinySled(ctx, sp.sled2.x, sp.sled2.y, '#2ec4b6', s);
    ctx.font = `${Math.round(42 * s)}px serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🐧', sp.sled2.x, sp.sled2.y - 20 * s);

    const eBounce = (this.bounceMap.get('elfie') || 0) * 18 * s;
    drawElfie(ctx, w * 0.22, h * 0.62 - eBounce + Math.sin(this.t * 4) * 3, {
      t: this.t, scale: 1.12 * s, tilt: 0.08, dreamGlow: true,
    });

    this._drawSunbeamsAndDust(ctx, w, h, 'rgba(255, 248, 224, 0.18)');
  }

  _drawTinySled(ctx, x, y, color, s = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.rotate(0.45);
    ctx.fillStyle = color;
    roundRect(ctx, -38, -8, 76, 12, 6);
    ctx.fill();
    ctx.strokeStyle = '#ffdf6b';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-42, 10); ctx.lineTo(42, 10); ctx.quadraticCurveTo(54, 8, 50, -4); ctx.stroke();
    ctx.restore();
  }

  /** Level 5: Grand Christmas Morning Wonder! */
  _drawChristmasMorningFinale(ctx, w, h) {
    const s = Math.max(0.54, Math.min(1.16, Math.min(w / 960, h / 560)));

    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#181842');
    bg.addColorStop(0.55, '#46306e');
    bg.addColorStop(1, '#663f32');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Rainbow fairy-light arcs sweeping overhead
    const bands = ['#ff6ca8', '#ffcf56', '#5ce1c6', '#a78bfa'];
    bands.forEach((c, i) => {
      ctx.strokeStyle = c;
      ctx.globalAlpha = 0.28;
      ctx.lineWidth = 9 * s;
      ctx.beginPath();
      ctx.arc(w * 0.49, h * 0.72, Math.min(w * 0.46, h * 0.65) + i * 18 * s, Math.PI, 0);
      ctx.stroke();
    });
    ctx.globalAlpha = 1;

    // Cozy crimson velvet rug
    ctx.fillStyle = '#9e263c';
    ctx.beginPath(); ctx.ellipse(w * 0.49, h * 0.78, w * 0.42, h * 0.12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255, 218, 128, 0.5)';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Lush Grand Christmas Tree with curved boughs & tinsel!
    const tScale = 1 + (this.bounceMap.get('tree') || 0) * 0.08;
    this._drawLushChristmasTree(ctx, w * 0.49, h * 0.72, 240 * s, 330 * s, tScale);

    // Cozy Fireplace Mantel & shaped Ila/Camilla stockings!
    const sBounce = (this.bounceMap.get('stockings') || 0) * 14 * s;
    const mx = w * 0.78;
    ctx.fillStyle = '#73442a';
    roundRect(ctx, mx - 88 * s, h * 0.23, 176 * s, 18 * s, 8 * s);
    ctx.fill();
    this._drawStocking(ctx, mx - 38 * s, h * 0.255 - sBounce, '#ff7eb3', 'Ila', s * 1.02);
    this._drawStocking(ctx, mx + 38 * s, h * 0.255 - sBounce, '#b794ff', 'Camilla', s * 1.02);

    // Glowing Crystal Snow Globe with swirling golden magic!
    const gx = w * 0.24, gy = h * 0.62;
    const gScale = s * (1 + (this.bounceMap.get('globe') || 0) * 0.12);
    ctx.save();
    ctx.translate(gx, gy);
    ctx.scale(gScale, gScale);
    const gg = ctx.createRadialGradient(-14, -18, 6, 0, 0, 62);
    gg.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
    gg.addColorStop(0.5, 'rgba(180, 232, 255, 0.45)');
    gg.addColorStop(1, 'rgba(255, 210, 120, 0.36)');
    ctx.fillStyle = gg;
    ctx.beginPath(); ctx.arc(0, -10, 56, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8b4d32';
    roundRect(ctx, -46, 36, 92, 22, 8);
    ctx.fill();
    ctx.fillStyle = '#ffdf6b';
    ctx.fillRect(-38, 42, 76, 4);
    for (let i = 0; i < 12; i++) {
      const a = this.t * 2 + i * 0.55;
      ctx.fillStyle = '#ffe066';
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 32, -10 + Math.sin(a * 1.4) * 26, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Overflowing Presents & Squishies!
    const prBounce = (this.bounceMap.get('presents') || 0) * 18 * s;
    drawCollectible(ctx, { x: w * 0.67, y: h * 0.66 - prBounce, type: 'gift', variant: 0, radius: 34 * s, seed: 1 }, this.t);
    drawCollectible(ctx, { x: w * 0.77, y: h * 0.67 - prBounce * 0.7, type: 'gift', variant: 1, radius: 30 * s, seed: 2 }, this.t);
    drawCollectible(ctx, { x: w * 0.85, y: h * 0.69 - prBounce * 0.5, type: 'unicorn', radius: 26 * s, seed: 3 }, this.t);
    drawCollectible(ctx, { x: w * 0.36, y: h * 0.69, type: 'squishy', variant: 0, radius: 28 * s, seed: 4 }, this.t);

    // Elfie dancing joyfully beside the snow globe!
    drawElfie(ctx, w * 0.32, h * 0.49 + Math.sin(this.t * 5) * 6, { t: this.t, scale: 1.08 * s, dashing: true, dreamGlow: true });

    this._drawFairyGarland(ctx, w, h * 0.09);
    this._drawSunbeamsAndDust(ctx, w, h, 'rgba(255, 224, 150, 0.14)');
  }

  _drawFairyGarland(ctx, w, y) {
    ctx.save();
    ctx.strokeStyle = '#1f7a5a';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.quadraticCurveTo(w * 0.25, y + 32, w * 0.5, y + 8);
    ctx.quadraticCurveTo(w * 0.75, y + 34, w, y);
    ctx.stroke();

    const cols = ['#ff7eb3', '#ffdf6b', '#5ce1c6', '#c4a1ff'];
    for (let i = 0; i < 16; i++) {
      const lx = (i / 15) * w;
      const ly = y + Math.sin((i / 15) * Math.PI * 2) * 12 + 12;
      ctx.fillStyle = cols[(i + Math.floor(this.t * 3)) % cols.length];
      ctx.beginPath();
      ctx.arc(lx, ly, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  destroy() {
    this.stop();
    this.canvas.removeEventListener('pointerdown', this._onClick);
  }
}
