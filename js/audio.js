// Magical synthesized Web Audio API music box & SFX (zero external files, instant offline playback)

class MagicAudio {
  constructor() {
    this.ctx = null;
    this.musicTimer = null;
    this.musicStep = 0;
    this.soundEnabled = true;
    this.musicEnabled = true;
    this.narrationEnabled = true;
    this.dreamMode = false;
    this.playing = false;

    // Narration player (single reused HTMLAudioElement so iOS unlocks once & voices never overlap)
    this.voiceEl = typeof Audio !== 'undefined' ? new Audio() : null;
    if (this.voiceEl) {
      this.voiceEl.preload = 'auto';
      this.voiceEl.playsInline = true;
    }
    this.narrationQueue = [];
    this.narrationToken = 0;
    this.isSpeaking = false;
    this.onSpeakingChange = null;
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      return this.ctx.resume().catch(() => {});
    }
    return null;
  }

  configure({ soundEnabled, musicEnabled, narrationEnabled, dreamMode }) {
    const dreamChanged = typeof dreamMode === 'boolean' && dreamMode !== this.dreamMode;
    if (typeof soundEnabled === 'boolean') this.soundEnabled = soundEnabled;
    if (typeof musicEnabled === 'boolean') this.musicEnabled = musicEnabled;
    if (typeof narrationEnabled === 'boolean') {
      this.narrationEnabled = narrationEnabled;
      if (!this.narrationEnabled) this.stopNarration();
    }
    if (typeof dreamMode === 'boolean') this.dreamMode = dreamMode;
    if (!this.musicEnabled) {
      this._clearTimer();
    } else if (this.playing) {
      if (dreamChanged) this._clearTimer();
      this.startMusic();
    }
  }

  _tone(freq, { type = 'sine', start = 0, duration = 0.25, gain = 0.08, endFreq = null } = {}) {
    if (!this.ctx) return;
    const playNow = () => {
      if (!this.ctx || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime + start;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
      }
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(gain, now + 0.018);
      g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.04);
    };
    if (this.ctx.state === 'running') {
      playNow();
    } else if (this.ctx.state === 'suspended') {
      this.ctx.resume().then(playNow).catch(() => {});
    }
  }

  playStar(combo = 1) {
    if (!this.soundEnabled) return;
    this.unlock();
    const pitchBoost = Math.min(8, combo - 1) * 55;
    this._tone(660 + pitchBoost, { type: 'triangle', duration: 0.16, gain: 0.09 });
    this._tone(990 + pitchBoost, { type: 'sine', start: 0.05, duration: 0.22, gain: 0.07 });
  }

  playGift() {
    if (!this.soundEnabled) return;
    this.unlock();
    this._tone(523.25, { type: 'triangle', duration: 0.18, gain: 0.1 });
    this._tone(659.25, { type: 'triangle', start: 0.06, duration: 0.2, gain: 0.1 });
    this._tone(783.99, { type: 'sine', start: 0.12, duration: 0.3, gain: 0.1 });
  }

  playSquish() {
    if (!this.soundEnabled) return;
    this.unlock();
    // Playful squishy boing-pop!
    this._tone(280, { type: 'sine', duration: 0.12, gain: 0.12, endFreq: 560 });
    this._tone(520, { type: 'triangle', start: 0.08, duration: 0.18, gain: 0.08, endFreq: 390 });
    this._tone(1046.5, { type: 'sine', start: 0.11, duration: 0.24, gain: 0.07 });
  }

  playRainbow() {
    if (!this.soundEnabled) return;
    this.unlock();
    const notes = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1318.5];
    notes.forEach((n, i) => {
      this._tone(n, { type: 'sine', start: i * 0.045, duration: 0.28, gain: 0.075 });
    });
  }

  playDash() {
    if (!this.soundEnabled) return;
    this.unlock();
    this._tone(340, { type: 'triangle', duration: 0.24, gain: 0.1, endFreq: 980 });
    this._tone(880, { type: 'sine', start: 0.04, duration: 0.32, gain: 0.07, endFreq: 1420 });
    this._tone(1320, { type: 'sine', start: 0.08, duration: 0.22, gain: 0.05 });
  }

  playBoop() {
    if (!this.soundEnabled) return;
    this.unlock();
    // Soft cushion boop (friendly for little kids!)
    this._tone(220, { type: 'sine', duration: 0.18, gain: 0.11, endFreq: 115 });
    this._tone(160, { type: 'triangle', start: 0.04, duration: 0.16, gain: 0.06, endFreq: 95 });
  }

  playDuck() {
    if (!this.soundEnabled) return;
    this.unlock();
    this._tone(580, { type: 'sawtooth', duration: 0.09, gain: 0.035, endFreq: 420 });
    this._tone(640, { type: 'sawtooth', start: 0.13, duration: 0.11, gain: 0.035, endFreq: 460 });
  }

  playSparkle() {
    if (!this.soundEnabled) return;
    this.unlock();
    [1046, 1318, 1568, 2093].forEach((n, i) => {
      this._tone(n, { type: 'sine', start: i * 0.055, duration: 0.26, gain: 0.06 });
    });
  }

  playChime() {
    if (!this.soundEnabled) return;
    this.unlock();
    this._tone(783.99, { type: 'triangle', duration: 0.22, gain: 0.08 });
    this._tone(1046.5, { type: 'sine', start: 0.09, duration: 0.35, gain: 0.07 });
  }

  playFanfare() {
    if (!this.soundEnabled) return;
    this.unlock();
    const melody = [
      [523.25, 0.0, 0.22],
      [659.25, 0.12, 0.22],
      [783.99, 0.24, 0.22],
      [1046.5, 0.38, 0.55],
      [783.99, 0.52, 0.25],
      [1046.5, 0.68, 0.65],
    ];
    melody.forEach(([f, s, d]) => {
      this._tone(f, { type: 'triangle', start: s, duration: d, gain: 0.09 });
      this._tone(f * 2, { type: 'sine', start: s, duration: d * 0.85, gain: 0.035 });
    });
  }

  playClick() {
    if (!this.soundEnabled) return;
    this.unlock();
    this._tone(720, { type: 'sine', duration: 0.07, gain: 0.06, endFreq: 880 });
  }

  startMusic() {
    this.playing = true;
    if (!this.musicEnabled || this.musicTimer) return;
    this.unlock();
    // Festive twinkling music-box arpeggio (classic cozy holiday warmth!)
    const nightMelody = [
      659.25, 659.25, 659.25, 0,
      659.25, 659.25, 659.25, 0,
      659.25, 783.99, 523.25, 587.33,
      659.25, 0, 0, 0,
      698.46, 698.46, 698.46, 698.46,
      698.46, 659.25, 659.25, 659.25,
      659.25, 587.33, 587.33, 659.25,
      587.33, 0, 783.99, 0,
    ];
    const dreamMelody = [
      523.25, 659.25, 783.99, 1046.5,
      987.77, 783.99, 659.25, 0,
      587.33, 783.99, 880.0, 1174.66,
      1046.5, 880.0, 783.99, 0,
    ];
    this.musicTimer = setInterval(() => {
      if (!this.musicEnabled || !this.ctx || this.ctx.state !== 'running') return;
      const notes = this.dreamMode ? dreamMelody : nightMelody;
      const note = notes[this.musicStep % notes.length];
      this.musicStep++;
      if (note > 0) {
        const duck = this.isSpeaking ? 0.25 : 1.0;
        const gain = (this.dreamMode ? 0.032 : 0.028) * duck;
        this._tone(note, { type: 'sine', duration: 0.42, gain });
        if (this.dreamMode) {
          this._tone(note * 0.5, { type: 'triangle', duration: 0.55, gain: 0.015 * duck });
        }
      }
    }, this.dreamMode ? 380 : 295);
  }

  _setSpeaking(flag) {
    if (this.isSpeaking !== flag) {
      this.isSpeaking = flag;
      this.onSpeakingChange?.(flag);
    }
  }

  stopNarration() {
    this.narrationToken++;
    this.narrationQueue = [];
    if (this.voiceEl) {
      this.voiceEl.onended = null;
      this.voiceEl.onerror = null;
      try {
        this.voiceEl.pause();
        this.voiceEl.currentTime = 0;
      } catch {
        // ignore if media element has no source yet
      }
    }
    this._setSpeaking(false);
  }

  narrate(clipName, { interrupt = true } = {}) {
    return this.narrateSequence([clipName], { interrupt });
  }

  narrateSequence(clipNames = [], { interrupt = true } = {}) {
    if (!this.narrationEnabled || !this.voiceEl) return;
    const valid = clipNames.filter(Boolean);
    if (!valid.length) return;

    if (interrupt) {
      this.stopNarration();
    } else if (this.isSpeaking) {
      this.narrationQueue.push(...valid);
      return;
    }

    const token = ++this.narrationToken;
    this.narrationQueue = [...valid];
    this._playNextClip(token);
  }

  _playNextClip(token) {
    if (token !== this.narrationToken) return;
    if (!this.narrationEnabled || !this.voiceEl || this.narrationQueue.length === 0) {
      this._setSpeaking(false);
      return;
    }

    const clipName = this.narrationQueue.shift();
    this._setSpeaking(true);
    this.voiceEl.src = `assets/audio/${clipName}.mp3`;
    this.voiceEl.volume = 1.0;

    const advance = () => {
      if (token !== this.narrationToken) return;
      if (this.narrationQueue.length > 0) {
        setTimeout(() => this._playNextClip(token), 180);
      } else {
        this._setSpeaking(false);
      }
    };

    this.voiceEl.onended = advance;
    this.voiceEl.onerror = advance;
    const p = this.voiceEl.play();
    if (p && typeof p.catch === 'function') {
      p.catch(() => {
        // Autoplay blocked before gesture or interrupted — clear speaking state cleanly
        if (token === this.narrationToken) {
          this._setSpeaking(false);
        }
      });
    }
  }

  _clearTimer() {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  stopMusic() {
    this.playing = false;
    this._clearTimer();
  }
}

export const audio = new MagicAudio();
