// Silky-smooth 60fps flight engine for Elfie's Midnight Magic

import { audio } from './audio.js';
import { drawCollectible, drawDreamGirl, drawElfie, drawNorthPoleArrival, drawObstacle, drawStarShape } from './sprites.js';

export class FlightEngine {
  constructor(canvas, callbacks = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.cb = callbacks;

    this.width = 1280;
    this.height = 720;
    this.dpr = 1;

    this.active = false;
    this.paused = false;
    this.rafId = null;
    this.lastTime = 0;

    this.level = null;
    this.flyers = ['elfie'];
    this.dreamMode = false;

    this.elapsed = 0;
    this.distance = 0;
    this.totalDistance = 1;
    this.progress = 0; // 0..1
    this.arriving = false;
    this.arrivalTimer = 0;

    // Player state
    this.px = 200;
    this.py = 360;
    this.targetX = 200;
    this.targetY = 360;
    this.vy = 0;
    this.vx = 0;
    this.tilt = 0;
    this.squashX = 1;
    this.squashY = 1;
    this.hearts = 4;
    this.maxHearts = 4;
    this.invulnTimer = 0;
    this.surprisedTimer = 0;
    this.magnetTimer = 0;
    this.dashTimer = 0;
    this.dashCharge = 1; // 0..1 (1 = ready!)
    this.dashDuration = 1.65;
    this.dashCooldown = 6.2;

    // Score & stats
    this.score = 0;
    this.gifts = 0;
    this.squishies = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.currentZoneIndex = -1;

    // Entities & VFX
    this.obstacles = [];
    this.collectibles = [];
    this.particles = [];
    this.floatingTexts = [];
    this.trail = [];
    this.stars = [];
    this.snow = [];
    this.bgClouds = [];
    this.bgHouses = [];
    this.spawnTimer = 0.6;
    this.itemTimer = 0.35;
    this.screenShake = 0;
    this.rainbowFlash = 0;

    // Input state (pointerId tracked for true iPad/iPhone multi-touch!)
    this.pointerActive = false;
    this.activePointerId = null;
    this.keys = new Set();

    // Companion trailing positions (smooth follow!)
    this.companionPos = {
      ila: { x: 140, y: 310 },
      camilla: { x: 140, y: 410 },
    };

    this._initAmbient();
    this._bindEvents();
    this.resize();
  }

  _clampTargetX(x) {
    const rightLimit = this.width < 640 ? this.width - 104 : this.width * 0.78;
    const leftLimit = this.flyers.length > 1 ? 108 : 62;
    return Math.max(leftLimit, Math.min(Math.max(leftLimit + 20, rightLimit), x));
  }

  _clampTargetY(y) {
    return Math.max(72, Math.min(this.height - 68, y));
  }

  _initAmbient() {
    this.stars = Array.from({ length: 70 }, () => ({
      x: Math.random(),
      y: Math.random() * 0.78,
      r: 0.9 + Math.random() * 2.1,
      tw: Math.random() * Math.PI * 2,
      sp: 0.8 + Math.random() * 2.2,
    }));
    this.snow = Array.from({ length: 48 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 1.4 + Math.random() * 3.0,
      vx: -0.05 - Math.random() * 0.08,
      vy: 0.04 + Math.random() * 0.08,
      a: 0.35 + Math.random() * 0.55,
    }));
    this.bgClouds = Array.from({ length: 9 }, (_, i) => ({
      x: (i / 9) * 1.4,
      y: 0.14 + Math.random() * 0.62,
      scale: 0.7 + Math.random() * 0.9,
      speed: 0.04 + Math.random() * 0.06,
      alpha: 0.28 + Math.random() * 0.34,
    }));
    this.bgHouses = Array.from({ length: 7 }, (_, i) => ({
      x: i * 240,
      w: 110 + (i % 3) * 28,
      h: 82 + (i % 2) * 34,
      roof: ['#a62b42', '#265c4b', '#4d3e72'][i % 3],
      lights: i % 2 === 0,
    }));
  }

  _bindEvents() {
    this._onResize = () => this.resize();
    window.addEventListener('resize', this._onResize);

    const pointerToCanvas = (e) => {
      const rect = this.canvas.getBoundingClientRect();
      return {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
      };
    };

    this._onPointerDown = (e) => {
      if (!this.active || this.paused || this.arriving) return;
      if (e.target !== this.canvas) return;
      if (this.activePointerId !== null && this.activePointerId !== e.pointerId) return;
      audio.unlock();
      this.pointerActive = true;
      this.activePointerId = e.pointerId;
      const p = pointerToCanvas(e);
      const isTouch = e.pointerType === 'touch';
      this.targetX = this._clampTargetX(p.x + (isTouch ? 24 : 0));
      this.targetY = this._clampTargetY(p.y - (isTouch ? 30 : 0));
    };

    this._onPointerMove = (e) => {
      if (!this.active || this.paused || this.arriving || !this.pointerActive) return;
      if (this.activePointerId !== null && e.pointerId !== this.activePointerId) return;
      const p = pointerToCanvas(e);
      const isTouch = e.pointerType === 'touch';
      this.targetX = this._clampTargetX(p.x + (isTouch ? 24 : 0));
      this.targetY = this._clampTargetY(p.y - (isTouch ? 30 : 0));
    };

    this._onPointerUp = (e) => {
      if (this.activePointerId === null || e.pointerId === this.activePointerId) {
        this.pointerActive = false;
        this.activePointerId = null;
      }
    };

    this._onKeyDown = (e) => {
      if (!this.active) return;
      const key = e.key.toLowerCase();
      if (key === 'escape' || key === 'p') {
        e.preventDefault();
        this.cb.onTogglePause?.();
        return;
      }
      if (this.cb.isModalOpen?.()) return;
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', 'w', 'a', 's', 'd'].includes(key)) {
        e.preventDefault();
      }
      this.keys.add(key);
      if (key === ' ' && !this.paused && !this.arriving) {
        this.triggerDash();
      }
    };

    this._onKeyUp = (e) => {
      this.keys.delete(e.key.toLowerCase());
    };

    this._clearKeys = () => {
      this.keys.clear();
      this.pointerActive = false;
      this.activePointerId = null;
    };

    this.canvas.addEventListener('pointerdown', this._onPointerDown);
    window.addEventListener('pointermove', this._onPointerMove);
    window.addEventListener('pointerup', this._onPointerUp);
    window.addEventListener('pointercancel', this._onPointerUp);
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('blur', this._clearKeys);
    document.addEventListener('visibilitychange', this._clearKeys);
  }

  resize() {
    const rect = this.canvas.parentElement?.getBoundingClientRect() || { width: window.innerWidth, height: window.innerHeight };
    this.width = Math.max(320, Math.round(rect.width || window.innerWidth));
    this.height = Math.max(320, Math.round(rect.height || window.innerHeight));
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    this.px = this._clampTargetX(this.px);
    this.py = this._clampTargetY(this.py);
    this.targetX = this._clampTargetX(this.targetX);
    this.targetY = this._clampTargetY(this.targetY);
  }

  /** Update Dream State & companions live mid-flight (e.g. from Pause -> Menu) */
  updateParty({ dreamMode, flyers }) {
    this.dreamMode = Boolean(dreamMode);
    this.flyers = Array.isArray(flyers) && flyers.length ? [...flyers] : ['elfie'];
    this.targetX = this._clampTargetX(this.targetX);
    if (this.flyers.includes('ila')) {
      this.companionPos.ila = { x: Math.max(46, this.px - 68), y: Math.max(70, this.py - 56) };
    }
    if (this.flyers.includes('camilla')) {
      const offsetY = this.flyers.includes('ila') ? 56 : -46;
      this.companionPos.camilla = { x: Math.max(46, this.px - (this.flyers.includes('ila') ? 86 : 68)), y: Math.min(this.height - 70, Math.max(70, this.py + offsetY)) };
    }
    this._burst(this.px, this.py, 18, ['#ff9fd6', '#d8b4fe', '#ffe082', '#5ce1c6']);
  }

  startLevel(level, { flyers = ['elfie'], dreamMode = false } = {}) {
    this.level = level;
    this.flyers = flyers;
    this.dreamMode = dreamMode;

    this.elapsed = 0;
    this.distance = 0;
    this.totalDistance = level.speed * level.duration;
    this.progress = 0;
    this.arriving = false;
    this.arrivalTimer = 0;

    this.px = Math.max(96, this.width * 0.22);
    this.py = this.height * 0.46;
    this.targetX = this.px;
    this.targetY = this.py;
    this.vx = 0;
    this.vy = 0;
    this.tilt = 0;
    this.squashX = 1;
    this.squashY = 1;

    this.hearts = this.maxHearts;
    this.invulnTimer = 1.4; // welcoming grace shimmer leaving the house!
    this.surprisedTimer = 0;
    this.magnetTimer = 0;
    this.dashTimer = 0;
    this.dashCharge = 1;

    this.score = 0;
    this.gifts = 0;
    this.squishies = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.currentZoneIndex = -1;

    this.obstacles = [];
    this.collectibles = [];
    this.particles = [];
    this.floatingTexts = [];
    this.trail = [];
    this.spawnTimer = 1.1;
    this.itemTimer = 0.4;
    this.screenShake = 0;
    this.rainbowFlash = 0.45;

    this.companionPos.ila = { x: this.px - 66, y: this.py - 48 };
    this.companionPos.camilla = { x: this.px - 66, y: this.py + 52 };

    // Opening burst leaving the cozy house!
    this._burst(this.px, this.py, 22, ['#ffcf56', '#ff85c0', '#5ce1c6', '#fff']);
    this._popText(this.px + 74, Math.max(88, this.py - 68), dreamMode ? 'Sweet Dreams Flight!' : 'Off to Santa!', '#fff3a8');

    this.active = true;
    this.paused = false;
    this.lastTime = performance.now();
    this._emitHud();
    if (!this.rafId) {
      this.rafId = requestAnimationFrame((ts) => this._loop(ts));
    }
  }

  setPaused(paused) {
    this.paused = Boolean(paused);
    if (!this.paused) {
      this.lastTime = performance.now();
    }
  }

  stop() {
    this.active = false;
    this.paused = false;
    this._clearKeys();
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  triggerDash() {
    if (!this.active || this.paused || this.arriving) return false;
    if (this.dashTimer > 0 || this.dashCharge < 1) return false;
    this.dashTimer = this.dashDuration;
    this.dashCharge = 0;
    this.magnetTimer = Math.max(this.magnetTimer, 2.2);
    this.squashX = 1.28;
    this.squashY = 0.78;
    this.rainbowFlash = 0.45;
    audio.playDash();
    this._burst(this.px, this.py, 24, ['#ff6ca8', '#ffdf6b', '#5ce1c6', '#8ec5ff', '#c99bff']);
    this._popText(this.px + 10, this.py - 44, 'RAINBOW DASH!', '#fff');
    return true;
  }

  /** Friendly helper to gently test / fast-forward to North Pole arrival */
  skipToArrival() {
    if (!this.active || !this.level) return;
    this.distance = this.totalDistance * 0.995;
    this.progress = 0.995;
  }

  _loop(ts) {
    if (!this.active) {
      this.rafId = null;
      return;
    }
    const rawDt = (ts - this.lastTime) / 1000;
    this.lastTime = ts;
    const dt = Math.min(0.05, Math.max(0.001, rawDt));

    if (!this.paused) {
      this._update(dt);
      if (!this.active) {
        this.rafId = null;
        return;
      }
    }
    this._render();
    this.rafId = requestAnimationFrame((next) => this._loop(next));
  }

  _getCurrentZone() {
    const zones = this.level.zones;
    for (let i = 0; i < zones.length; i++) {
      if (this.progress <= zones[i].until) return { index: i, ...zones[i] };
    }
    return { index: zones.length - 1, ...zones[zones.length - 1] };
  }

  _update(dt) {
    this.elapsed += dt;
    const dashing = this.dashTimer > 0;
    const speedMult = this.arriving ? 0.55 : dashing ? 1.55 : 1.0;
    const moveSpeed = this.level.speed * speedMult;

    // Advance flight distance
    if (!this.arriving) {
      this.distance += moveSpeed * dt;
      this.progress = Math.min(1, this.distance / this.totalDistance);

      const zone = this._getCurrentZone();
      if (zone.index !== this.currentZoneIndex) {
        this.currentZoneIndex = zone.index;
        if (zone.index > 0) {
          this.cb.onZoneChange?.(zone);
          this._burst(this.px, this.py, 16, ['#ffdf6b', '#fff', '#5ce1c6']);
        }
      }

      if (this.progress >= 1) {
        this.arriving = true;
        this.arrivalTimer = 0;
        this.obstacles = [];
        this.collectibles = [];
        audio.playFanfare();
        audio.narrate('flight_arrived');
        this.cb.onToast?.('You reached the North Pole! Ho Ho Ho!');
        this._burst(this.px, this.py, 36, ['#ffcf56', '#ff85c0', '#5ce1c6', '#ffffff']);
      }
    } else {
      this.arrivalTimer += dt;
      // Gently swoop Elfie toward Santa's Workshop door
      const destX = this.width * 0.58;
      const destY = this.height * 0.52;
      this.px += (destX - this.px) * dt * 2.5;
      this.py += (destY - this.py) * dt * 2.5;
      this.tilt *= 0.92;
      if (this.arrivalTimer >= 2.2) {
        this.active = false;
        this.cb.onComplete?.({
          levelId: this.level.id,
          score: Math.round(this.score),
          gifts: this.gifts,
          squishies: this.squishies,
          hearts: this.hearts,
          dreamMode: this.dreamMode,
          flyers: [...this.flyers],
        });
        return;
      }
    }

    // Keyboard steering
    const keySpeed = Math.min(this.width, this.height) * 0.72;
    let kx = 0, ky = 0;
    if (this.keys.has('arrowleft') || this.keys.has('a')) kx -= 1;
    if (this.keys.has('arrowright') || this.keys.has('d')) kx += 1;
    if (this.keys.has('arrowup') || this.keys.has('w')) ky -= 1;
    if (this.keys.has('arrowdown') || this.keys.has('s')) ky += 1;
    if (kx !== 0 || ky !== 0) {
      const mag = Math.hypot(kx, ky);
      this.targetX = this._clampTargetX(this.targetX + (kx / mag) * keySpeed * dt);
      this.targetY = this._clampTargetY(this.targetY + (ky / mag) * keySpeed * dt);
    }

    // Smooth Elfie flight physics
    if (!this.arriving) {
      const prevX = this.px;
      const prevY = this.py;
      const followRate = 10.5;
      this.px += (this.targetX - this.px) * Math.min(1, followRate * dt);
      this.py += (this.targetY - this.py) * Math.min(1, followRate * dt);
      // Gentle playful bobbing hover
      const bob = Math.sin(this.elapsed * 3.8) * 0.35;
      this.py = Math.max(66, Math.min(this.height - 62, this.py + bob));
      this.vx = (this.px - prevX) / dt;
      this.vy = (this.py - prevY) / dt;
      const desiredTilt = Math.max(-0.34, Math.min(0.34, this.vy * 0.00075));
      this.tilt += (desiredTilt - this.tilt) * Math.min(1, 10 * dt);
    }

    // Companion cloud follow (only in Dream State, clamped cleanly inside screen!)
    if (this.flyers.includes('ila')) {
      const tx = Math.max(46, this.px - 68);
      const ty = Math.max(70, this.py - 56 + Math.sin(this.elapsed * 3.2) * 8);
      this.companionPos.ila.x += (tx - this.companionPos.ila.x) * Math.min(1, 7.5 * dt);
      this.companionPos.ila.y += (ty - this.companionPos.ila.y) * Math.min(1, 7.5 * dt);
    }
    if (this.flyers.includes('camilla')) {
      const offsetY = this.flyers.includes('ila') ? 58 : -46;
      const tx = Math.max(46, this.px - (this.flyers.includes('ila') ? 86 : 68));
      const ty = Math.min(this.height - 70, Math.max(70, this.py + offsetY + Math.cos(this.elapsed * 3.4) * 8));
      this.companionPos.camilla.x += (tx - this.companionPos.camilla.x) * Math.min(1, 6.8 * dt);
      this.companionPos.camilla.y += (ty - this.companionPos.camilla.y) * Math.min(1, 6.8 * dt);
    }

    // Timers & squash recovery
    this.squashX += (1 - this.squashX) * Math.min(1, 9 * dt);
    this.squashY += (1 - this.squashY) * Math.min(1, 9 * dt);
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.surprisedTimer > 0) this.surprisedTimer = Math.max(0, this.surprisedTimer - dt);
    if (this.magnetTimer > 0) this.magnetTimer = Math.max(0, this.magnetTimer - dt);
    if (this.dashTimer > 0) this.dashTimer = Math.max(0, this.dashTimer - dt);
    else if (this.dashCharge < 1) this.dashCharge = Math.min(1, this.dashCharge + dt / this.dashCooldown);
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 0;
    }
    if (this.screenShake > 0) this.screenShake = Math.max(0, this.screenShake - dt * 2.8);
    if (this.rainbowFlash > 0) this.rainbowFlash = Math.max(0, this.rainbowFlash - dt * 1.4);

    // Trail ribbon points
    this.trail.unshift({ x: this.px - 18, y: this.py + 8, life: 1, dashing });
    if (this.trail.length > 26) this.trail.pop();
    for (const tr of this.trail) {
      tr.x -= moveSpeed * dt * 0.45;
      tr.life -= dt * 2.1;
    }
    this.trail = this.trail.filter((tr) => tr.life > 0);

    // Spawn obstacles & collectibles
    if (!this.arriving) {
      const zone = this._getCurrentZone();
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        this._spawnObstacle(zone.type);
        this.spawnTimer = this.level.spawnInterval * (0.78 + Math.random() * 0.42);
      }

      this.itemTimer -= dt;
      if (this.itemTimer <= 0) {
        this._spawnCollectible(zone.type);
        this.itemTimer = 0.65 + Math.random() * 0.55;
      }
    }

    // Update obstacles
    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const o = this.obstacles[i];
      o.x -= (moveSpeed * o.speedMult) * dt;
      o.y += Math.sin(this.elapsed * 2.6 + o.seed) * o.bobAmp * dt;

      // Check collision with Elfie (forgiving radius so kids feel awesome!)
      const dist = Math.hypot(this.px - o.x, this.py - o.y);
      const hitR = o.hitR + 20;
      if (dist < hitR && !this.arriving) {
        if (dashing) {
          this._burst(o.x, o.y, 16, ['#ffdf6b', '#ff85c0', '#5ce1c6', '#fff']);
          this._popText(o.x, o.y - 16, 'POOF! +20', '#ffe066');
          this.score += 20;
          audio.playSparkle();
          this.obstacles.splice(i, 1);
          continue;
        } else if (this.invulnTimer <= 0) {
          this._handleBump(o);
          this.obstacles.splice(i, 1);
          continue;
        }
      }

      if (o.x < -140) this.obstacles.splice(i, 1);
    }

    // Update collectibles
    for (let i = this.collectibles.length - 1; i >= 0; i--) {
      const c = this.collectibles[i];
      c.x -= (moveSpeed * 0.88) * dt;

      // Unicorn magnet or Dash pulls nearby goodies right to Elfie!
      let dist = Math.hypot(this.px - c.x, this.py - c.y);
      const pullRadius = (this.magnetTimer > 0 || dashing) ? 240 : 72;
      if (dist < pullRadius && dist > 1) {
        const pull = (this.magnetTimer > 0 || dashing) ? 560 : 170;
        c.x += ((this.px - c.x) / dist) * pull * dt;
        c.y += ((this.py - c.y) / dist) * pull * dt;
        dist = Math.hypot(this.px - c.x, this.py - c.y);
      }

      if (dist < c.radius + 32) {
        this._collect(c);
        this.collectibles.splice(i, 1);
        continue;
      }
      if (c.x < -90) this.collectibles.splice(i, 1);
    }

    // Update background scroll elements
    for (const h of this.bgHouses) {
      h.x -= moveSpeed * 0.32 * dt;
      if (h.x + h.w < -120) {
        const maxX = Math.max(...this.bgHouses.map((b) => b.x));
        h.x = Math.max(this.width + 60, maxX + 200 + Math.random() * 60);
      }
    }
    for (const cl of this.bgClouds) {
      cl.x -= cl.speed * speedMult * dt;
      if (cl.x < -0.25) {
        cl.x = 1.25;
        cl.y = 0.12 + Math.random() * 0.62;
      }
    }
    for (const s of this.snow) {
      s.x += s.vx * dt * speedMult;
      s.y += s.vy * dt;
      if (s.x < -0.02) s.x = 1.02;
      if (s.y > 1.02) { s.y = -0.02; s.x = Math.random(); }
    }

    // Update particles & floating texts
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += p.gravity * dt;
      p.life -= dt * p.decay;
      if (p.life <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.y -= 48 * dt;
      ft.life -= dt * 1.15;
      if (ft.life <= 0) this.floatingTexts.splice(i, 1);
    }

    this._emitHud();
  }

  _spawnObstacle(zoneType) {
    const roadTop = this.height * 0.72;
    const seed = Math.random() * 100;
    const variant = Math.floor(Math.random() * 4);

    if (zoneType === 'street') {
      // Cozy evening street traffic in the bottom lanes + occasional low owl/plane up high!
      if (Math.random() < 0.72) {
        const types = ['car', 'van', 'snowplow'];
        const type = types[Math.floor(Math.random() * types.length)];
        const w = type === 'van' ? 104 : 88;
        const h = type === 'van' ? 56 : 48;
        const laneY = Math.random() < 0.55 ? roadTop + 26 : this.height - 56;
        this.obstacles.push({
          type,
          x: this.width + 90,
          y: Math.min(this.height - 46, laneY),
          w, h,
          hitR: type === 'van' ? 30 : 25,
          speedMult: 1.05 + Math.random() * 0.25,
          bobAmp: 0,
          variant,
          seed,
        });
      } else {
        this.obstacles.push({
          type: 'owl',
          x: this.width + 70,
          y: 110 + Math.random() * (roadTop - 190),
          w: 62, h: 48,
          hitR: 20,
          speedMult: 0.98,
          bobAmp: 22,
          variant,
          seed,
        });
      }
    } else if (zoneType === 'clouds') {
      const types = ['storm_cloud', 'plane', 'owl'];
      const type = types[Math.floor(Math.random() * types.length)];
      this.obstacles.push({
        type,
        x: this.width + 90,
        y: 88 + Math.random() * (this.height - 175),
        w: type === 'storm_cloud' ? 86 : 68,
        h: type === 'storm_cloud' ? 54 : 44,
        hitR: type === 'storm_cloud' ? 28 : 20,
        speedMult: type === 'plane' ? 1.2 : 0.95,
        bobAmp: type === 'storm_cloud' ? 12 : 24,
        variant,
        seed,
      });
    } else {
      const types = this.level.id >= 4 ? ['snowball', 'gondola', 'storm_cloud'] : ['snowball', 'storm_cloud', 'plane'];
      const type = types[Math.floor(Math.random() * types.length)];
      this.obstacles.push({
        type,
        x: this.width + 90,
        y: 92 + Math.random() * (this.height - 180),
        w: type === 'storm_cloud' ? 84 : 52,
        h: type === 'storm_cloud' ? 52 : 52,
        hitR: type === 'storm_cloud' ? 27 : 20,
        speedMult: type === 'snowball' ? 1.22 : 1.0,
        bobAmp: type === 'gondola' ? 18 : 26,
        variant,
        seed,
      });
    }
  }

  _spawnCollectible(zoneType) {
    const r = Math.random();
    let type = 'star';
    if (r < 0.24) type = 'squishy';
    else if (r < 0.44) type = 'gift';
    else if (r < 0.54) type = 'rainbow';
    else if (r < 0.61) type = 'unicorn';
    else if (r < 0.66 && this.hearts < this.maxHearts) type = 'heart';

    const maxY = zoneType === 'street' ? this.height * 0.78 : this.height - 92;
    const baseY = 92 + Math.random() * Math.max(120, maxY - 92);

    if (type === 'star' && Math.random() < 0.55) {
      // Delightful arc of 3 stars for rewarding combos!
      for (let i = 0; i < 3; i++) {
        this.collectibles.push({
          type: 'star',
          x: this.width + 60 + i * 54,
          y: baseY - Math.sin((i / 2) * Math.PI) * 34,
          radius: 19,
          variant: i,
          seed: Math.random() * 10,
        });
      }
      return;
    }

    this.collectibles.push({
      type,
      x: this.width + 65,
      y: baseY,
      radius: type === 'unicorn' || type === 'rainbow' ? 25 : 22,
      variant: Math.floor(Math.random() * 4),
      seed: Math.random() * 10,
    });
  }

  _collect(item) {
    this.combo = Math.min(12, this.combo + 1);
    this.comboTimer = 2.8;
    this.squashX = 1.18;
    this.squashY = 0.86;

    if (item.type === 'squishy') {
      this.squishies += 1;
      this.score += 35;
      this.dashCharge = Math.min(1, this.dashCharge + 0.25);
      audio.playSquish();
      this._burst(item.x, item.y, 16, ['#ff85c0', '#5ce1c6', '#fff', '#ffdf6b']);
      this._popText(item.x, item.y - 20, 'SQUISHY! +35', '#ff9fd6');
    } else if (item.type === 'gift') {
      this.gifts += 1;
      this.score += 25;
      this.dashCharge = Math.min(1, this.dashCharge + 0.16);
      audio.playGift();
      this._burst(item.x, item.y, 14, ['#ffdf6b', '#ff5e7e', '#5ce1c6']);
      this._popText(item.x, item.y - 18, 'GIFT! +25', '#ffdf6b');
    } else if (item.type === 'rainbow') {
      this.score += 45;
      this.dashCharge = 1;
      this.rainbowFlash = 0.35;
      audio.playRainbow();
      this._burst(item.x, item.y, 20, ['#ff5e7e', '#ffb347', '#ffe066', '#5ce1a8', '#68b5ff', '#b98cff']);
      this._popText(item.x, item.y - 22, 'RAINBOW READY!', '#7cf2e2');
    } else if (item.type === 'unicorn') {
      this.score += 60;
      this.magnetTimer = 6.5;
      this.dashCharge = Math.min(1, this.dashCharge + 0.4);
      audio.playRainbow();
      this._burst(item.x, item.y, 24, ['#ffa8e2', '#ffe066', '#9cf6ff', '#fff']);
      this._popText(item.x, item.y - 24, 'UNICORN MAGNET!', '#ffe3fa');
      this.cb.onToast?.('Unicorn Magic! Nearby gifts zoom to Elfie!');
    } else if (item.type === 'heart') {
      this.hearts = Math.min(this.maxHearts, this.hearts + 1);
      this.score += 20;
      audio.playSparkle();
      this._burst(item.x, item.y, 14, ['#ff6b9a', '#fff']);
      this._popText(item.x, item.y - 20, '♥ HEART!', '#ff8fb8');
    } else {
      const pts = 10 + (this.combo > 3 ? 5 : 0);
      this.score += pts;
      this.dashCharge = Math.min(1, this.dashCharge + 0.08);
      audio.playStar(this.combo);
      this._burst(item.x, item.y, 8, ['#ffdf6b', '#fff6c2']);
      this._popText(item.x, item.y - 16, `+${pts}`, '#fff3a8');
    }
  }

  _handleBump(obs) {
    this.hearts -= 1;
    this.invulnTimer = 1.9;
    this.surprisedTimer = 0.85;
    this.screenShake = 0.45;
    this.combo = 0;
    this.squashX = 0.82;
    this.squashY = 1.2;
    audio.playBoop();
    this._burst(obs.x, obs.y, 14, ['#fff', '#9bd0ff', '#ffd5e8']);

    if (this.hearts <= 0) {
      // Kid-safe Santa magic refill! Little girls never hit a harsh "GAME OVER" wall!
      this.hearts = this.maxHearts;
      this.invulnTimer = 2.6;
      this._burst(this.px, this.py, 26, ['#ffdf6b', '#ff85c0', '#5ce1c6', '#fff']);
      this._popText(this.px, this.py - 32, 'SANTA SHIELD!', '#ffe066');
      this.cb.onToast?.("Santa sent extra magic! Keep flying, Elfie!");
    } else {
      this._popText(this.px, this.py - 28, 'BOOP!', '#c4e4ff');
    }
  }

  _burst(x, y, count, colors) {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.45;
      const sp = 70 + Math.random() * 190;
      this.particles.push({
        x, y,
        vx: Math.cos(angle) * sp,
        vy: Math.sin(angle) * sp,
        r: 2.5 + Math.random() * 4.5,
        color: colors[i % colors.length],
        life: 1,
        decay: 1.3 + Math.random() * 1.1,
        gravity: 60,
        star: i % 3 === 0,
      });
    }
  }

  _popText(x, y, text, color) {
    this.floatingTexts.push({ x, y, text, color, life: 1 });
  }

  _emitHud() {
    const zone = this._getCurrentZone();
    this.cb.onHudUpdate?.({
      progress: this.progress,
      zoneLabel: this.arriving ? "Santa's Workshop!" : zone.label,
      hearts: this.hearts,
      maxHearts: this.maxHearts,
      squishies: this.squishies,
      gifts: this.gifts,
      score: Math.round(this.score),
      dashCharge: this.dashTimer > 0 ? 1 : this.dashCharge,
      dashing: this.dashTimer > 0,
    });
  }

  _render() {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const lv = this.level;
    if (!lv) return;

    ctx.save();
    if (this.screenShake > 0) {
      const amp = this.screenShake * 7;
      ctx.translate((Math.random() - 0.5) * amp, (Math.random() - 0.5) * amp);
    }

    // 1. Sky gradient (blends smoothly toward dreamy pastel aurora when Dream State is ON!)
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, lv.skyTop);
    sky.addColorStop(0.55, lv.skyMid);
    sky.addColorStop(1, lv.skyHorizon);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    if (this.dreamMode) {
      const dreamWash = ctx.createLinearGradient(0, 0, w, h);
      dreamWash.addColorStop(0, 'rgba(255, 130, 200, 0.14)');
      dreamWash.addColorStop(0.5, 'rgba(180, 140, 255, 0.10)');
      dreamWash.addColorStop(1, 'rgba(110, 240, 220, 0.12)');
      ctx.fillStyle = dreamWash;
      ctx.fillRect(0, 0, w, h);
    }

    // 2. Twinkling stars & crescent moon
    for (const s of this.stars) {
      const alpha = 0.35 + 0.65 * Math.abs(Math.sin(this.elapsed * s.sp + s.tw));
      ctx.fillStyle = `rgba(255, 250, 225, ${alpha})`;
      ctx.beginPath();
      ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Soft glowing moon
    const moonX = w * 0.82 - this.progress * w * 0.14;
    const moonY = h * 0.18;
    const mg = ctx.createRadialGradient(moonX, moonY, 8, moonX, moonY, 92);
    mg.addColorStop(0, 'rgba(255, 246, 204, 0.95)');
    mg.addColorStop(0.35, 'rgba(255, 232, 165, 0.34)');
    mg.addColorStop(1, 'rgba(255, 232, 165, 0)');
    ctx.fillStyle = mg;
    ctx.beginPath(); ctx.arc(moonX, moonY, 92, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff5d1';
    ctx.beginPath(); ctx.arc(moonX, moonY, 30, 0, Math.PI * 2); ctx.fill();

    // 3. Flowing Aurora Ribbons (grows stronger as you climb toward the North Pole!)
    const auroraStrength = Math.min(1, Math.max(0.25, (this.progress - 0.15) * 1.35));
    ctx.save();
    ctx.globalAlpha = auroraStrength;
    lv.auroraColors.forEach((col, idx) => {
      ctx.beginPath();
      const baseY = h * (0.20 + idx * 0.11);
      ctx.moveTo(0, baseY);
      for (let x = 0; x <= w + 40; x += 40) {
        const y = baseY + Math.sin(x * 0.004 + this.elapsed * (0.9 + idx * 0.2) + idx) * 32;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(w, baseY + 120);
      ctx.lineTo(0, baseY + 120);
      ctx.closePath();
      ctx.fillStyle = col;
      ctx.fill();
    });
    ctx.restore();

    // 4. Parallax Clouds
    for (const cl of this.bgClouds) {
      this._drawBgCloud(ctx, cl.x * w, cl.y * h, cl.scale * 56, lv.cloudColor, lv.cloudShadow, cl.alpha);
    }

    // 5. Snowy Town + Traffic Road (smoothly drops away as Elfie ascends out of town into the clouds!)
    const streetLift = Math.max(0, (this.progress - 0.26) / 0.18);
    if (streetLift < 1.15) {
      ctx.save();
      ctx.translate(0, streetLift * h * 0.42);
      // Distant snowy hills
      ctx.fillStyle = 'rgba(205, 224, 248, 0.28)';
      ctx.beginPath();
      ctx.moveTo(0, h * 0.68);
      for (let x = 0; x <= w + 60; x += 60) {
        ctx.lineTo(x, h * 0.64 + Math.sin(x * 0.008 + this.distance * 0.001) * 18);
      }
      ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.closePath();
      ctx.fill();

      // Cozy suburban houses glowing with warm windows!
      for (const bh of this.bgHouses) {
        const hy = h * 0.72 - bh.h;
        ctx.fillStyle = '#25395e';
        ctx.fillRect(bh.x, hy, bh.w, bh.h);
        // Pitched snowy roof
        ctx.fillStyle = bh.roof;
        ctx.beginPath();
        ctx.moveTo(bh.x - 10, hy);
        ctx.lineTo(bh.x + bh.w * 0.5, hy - 34);
        ctx.lineTo(bh.x + bh.w + 10, hy);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#eef5ff';
        ctx.lineWidth = 5;
        ctx.stroke();
        // Warm glowing windows
        ctx.fillStyle = '#ffd978';
        for (let wx = 18; wx < bh.w - 22; wx += 34) {
          ctx.fillRect(bh.x + wx, hy + 20, 18, 22);
        }
        // Little twinkling roof lights
        if (bh.lights) {
          for (let lx = 0; lx < bh.w; lx += 20) {
            ctx.fillStyle = ['#ff6b85', '#ffdf6b', '#5ce1c6'][(lx / 20 + Math.floor(this.elapsed * 2)) % 3];
            ctx.beginPath(); ctx.arc(bh.x + lx + 8, hy + 4, 2.8, 0, Math.PI * 2); ctx.fill();
          }
        }
      }

      // Snowy asphalt road strip
      const roadTop = h * 0.72;
      ctx.fillStyle = '#1f2b45';
      ctx.fillRect(0, roadTop, w, h - roadTop);
      // Snowbanks along curb
      ctx.fillStyle = lv.groundTint;
      ctx.fillRect(0, roadTop - 6, w, 10);
      // Dashed lane line scrolling smoothly
      ctx.fillStyle = 'rgba(255, 226, 130, 0.7)';
      const dashW = 54;
      const offset = (this.distance * 1.1) % (dashW * 2);
      for (let dx = -dashW * 2; dx < w + dashW; dx += dashW * 2) {
        ctx.fillRect(dx - offset, roadTop + (h - roadTop) * 0.45, dashW, 5);
      }
      ctx.restore();
    }

    // 6. North Pole Workshop Arrival swoop!
    if (this.progress > 0.88) {
      const arrivalEase = Math.min(1, (this.progress - 0.88) / 0.12);
      const npX = w * 1.16 - arrivalEase * w * 0.48;
      const npY = h * 0.56;
      drawNorthPoleArrival(ctx, npX, npY, this.elapsed);
    }

    // 7. Gentle ambient snowfall
    for (const s of this.snow) {
      ctx.fillStyle = `rgba(255, 255, 255, ${s.a})`;
      ctx.beginPath();
      ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 8. Magic Rainbow Ribbon Trail behind Elfie
    if (this.trail.length > 2) {
      for (let i = 0; i < this.trail.length - 1; i++) {
        const p1 = this.trail[i];
        const p2 = this.trail[i + 1];
        const colors = p1.dashing
          ? ['#ff6ca8', '#ffcf56', '#5ce1c6', '#a78bfa']
          : this.dreamMode
          ? ['#ff9fd6', '#d8b4fe', '#ffe082']
          : ['#ffe082', '#fff7d6'];
        ctx.strokeStyle = colors[i % colors.length];
        ctx.globalAlpha = Math.max(0, p1.life * (p1.dashing ? 0.82 : 0.48));
        ctx.lineWidth = (p1.dashing ? 16 : 9) * p1.life;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    // 9. Collectibles & Obstacles
    for (const c of this.collectibles) {
      drawCollectible(ctx, c, this.elapsed);
    }
    for (const o of this.obstacles) {
      drawObstacle(ctx, o, this.elapsed);
    }

    // 10. Dream State Companion Girls (ONLY drawn in Dream State!)
    if (this.flyers.includes('camilla')) {
      drawDreamGirl(ctx, 'camilla', this.companionPos.camilla.x, this.companionPos.camilla.y, {
        t: this.elapsed,
        scale: Math.min(0.95, Math.max(0.72, w / 1150)),
        tilt: this.tilt,
      });
    }
    if (this.flyers.includes('ila')) {
      drawDreamGirl(ctx, 'ila', this.companionPos.ila.x, this.companionPos.ila.y, {
        t: this.elapsed,
        scale: Math.min(0.98, Math.max(0.74, w / 1100)),
        tilt: this.tilt,
      });
    }

    // 11. Elfie!
    drawElfie(ctx, this.px, this.py, {
      t: this.elapsed,
      scale: Math.min(1.12, Math.max(0.84, w / 1000)),
      tilt: this.tilt,
      squashX: this.squashX,
      squashY: this.squashY,
      invuln: this.invulnTimer > 0,
      dashing: this.dashTimer > 0,
      surprised: this.surprisedTimer > 0,
      dreamGlow: this.dreamMode,
    });

    // Unicorn magnet subtle pulsing ring
    if (this.magnetTimer > 0) {
      const mr = 58 + Math.sin(this.elapsed * 9) * 8;
      ctx.strokeStyle = 'rgba(255, 180, 235, 0.55)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(this.px, this.py, mr, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 12. Sparkle particles
    for (const p of this.particles) {
      ctx.globalAlpha = Math.max(0, p.life);
      if (p.star) {
        drawStarShape(ctx, p.x, p.y, 4, p.r * 1.5, p.r * 0.6, p.color, p.color);
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;

    // 13. Floating pop-up text
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const ft of this.floatingTexts) {
      ctx.globalAlpha = Math.max(0, ft.life);
      ctx.font = '700 18px Fredoka, sans-serif';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(18, 22, 48, 0.78)';
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
    }
    ctx.globalAlpha = 1;

    // Soft rainbow magic flash on dash/rainbow pickup
    if (this.rainbowFlash > 0) {
      ctx.fillStyle = `rgba(255, 220, 248, ${this.rainbowFlash * 0.35})`;
      ctx.fillRect(0, 0, w, h);
    }

    ctx.restore();
  }

  _drawBgCloud(ctx, x, y, r, color, shadow, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = shadow;
    for (const [ox, oy, sr] of [[-r * 0.6, r * 0.16, r * 0.52], [0, r * 0.12, r * 0.66], [r * 0.62, r * 0.18, r * 0.48]]) {
      ctx.beginPath(); ctx.arc(x + ox, y + oy, sr, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = color;
    for (const [ox, oy, sr] of [[-r * 0.62, r * 0.04, r * 0.5], [0, -r * 0.08, r * 0.64], [r * 0.58, r * 0.06, r * 0.46]]) {
      ctx.beginPath(); ctx.arc(x + ox, y + oy, sr, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  destroy() {
    this.stop();
    window.removeEventListener('resize', this._onResize);
    this.canvas.removeEventListener('pointerdown', this._onPointerDown);
    window.removeEventListener('pointermove', this._onPointerMove);
    window.removeEventListener('pointerup', this._onPointerUp);
    window.removeEventListener('pointercancel', this._onPointerUp);
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    window.removeEventListener('blur', this._clearKeys);
    document.removeEventListener('visibilitychange', this._clearKeys);
  }
}
