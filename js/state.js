// Persistent game state for Elfie's Midnight Magic (saved locally on iPad/iPhone/Web)

import { DEFAULT_GOOD_DEEDS, LEVELS } from './levels.js';

const STORAGE_KEY = 'elfies_midnight_magic_v1';

function makeDefaultState() {
  return {
    unlockedLevel: 1,
    unlockAllLevels: false,
    currentLevel: 1,
    dreamMode: false,            // false = Sleep mode (Elfie flies solo). true = Dream State!
    dreamCompanion: 'alternate', // 'alternate' | 'ila' | 'camilla' | 'both'
    nextAlternate: 'ila',        // flips between 'ila' and 'camilla' each dream flight
    soundEnabled: true,
    musicEnabled: true,
    narrationEnabled: true,
    totalGifts: 0,
    totalSquishies: 0,
    totalMagic: 0,
    bestStars: {},               // { [levelId]: 1..3 }
    unlockedPrizes: [],          // squishy catalog IDs
    foundAllHouseOnce: false,
    goodDeeds: DEFAULT_GOOD_DEEDS.map((d) => ({ ...d })),
  };
}

class GameStateManager {
  constructor() {
    this.data = this._load();
    this.listeners = new Set();
  }

  _load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return makeDefaultState();
      const parsed = JSON.parse(raw);
      const base = makeDefaultState();
      const merged = { ...base, ...parsed };
      if (!Array.isArray(merged.goodDeeds) || merged.goodDeeds.length === 0) {
        merged.goodDeeds = base.goodDeeds;
      }
      if (!Array.isArray(merged.unlockedPrizes)) merged.unlockedPrizes = [];
      if (!merged.bestStars || typeof merged.bestStars !== 'object') merged.bestStars = {};
      merged.currentLevel = Math.max(1, Math.min(LEVELS.length, Number(merged.currentLevel) || 1));
      merged.unlockedLevel = Math.max(1, Math.min(LEVELS.length, Number(merged.unlockedLevel) || 1));
      return merged;
    } catch {
      return makeDefaultState();
    }
  }

  _save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
    } catch {
      // ignore private browsing quota errors
    }
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  emit() {
    this._save();
    for (const fn of this.listeners) fn(this.data);
  }

  /**
   * Returns active flyers for the next/current flight.
   * Outside Dream State, Ila & Camilla are sleeping, so ONLY Elfie flies!
   */
  getActiveFlyers() {
    if (!this.data.dreamMode) return ['elfie'];
    const comp = this.data.dreamCompanion;
    if (comp === 'both') return ['elfie', 'ila', 'camilla'];
    if (comp === 'ila') return ['elfie', 'ila'];
    if (comp === 'camilla') return ['elfie', 'camilla'];
    const who = this.data.nextAlternate === 'camilla' ? 'camilla' : 'ila';
    return ['elfie', who];
  }

  advanceAlternate() {
    if (this.data.dreamMode && this.data.dreamCompanion === 'alternate') {
      this.data.nextAlternate = this.data.nextAlternate === 'ila' ? 'camilla' : 'ila';
    }
  }

  getDreamSummary() {
    if (!this.data.dreamMode) {
      return {
        icon: '🌙',
        heading: 'Night Flight (Sleep Mode)',
        sub: 'Ila & Camilla are sleeping — Elfie flies solo!',
      };
    }
    const comp = this.data.dreamCompanion;
    if (comp === 'both') {
      return {
        icon: '✨',
        heading: 'Dream State: Both Girls!',
        sub: 'Elfie takes Ila & Camilla in their dreams!',
      };
    }
    if (comp === 'ila') {
      return {
        icon: '💖',
        heading: 'Dream State: Ila Joins!',
        sub: 'Elfie visits Ila in her sweet dream cloud!',
      };
    }
    if (comp === 'camilla') {
      return {
        icon: '🦄',
        heading: 'Dream State: Camilla Joins!',
        sub: 'Elfie visits Camilla in her sweet dream cloud!',
      };
    }
    const nextName = this.data.nextAlternate === 'camilla' ? 'Camilla' : 'Ila';
    return {
      icon: '🌈',
      heading: `Dream State: ${nextName}'s Turn!`,
      sub: `Taking turns — Ila one night, Camilla the next!`,
    };
  }

  setDreamMode(on) {
    this.data.dreamMode = Boolean(on);
    let newlyUnlocked = null;
    if (this.data.dreamMode && this.unlockPrize('cloud_puff')) {
      newlyUnlocked = 'cloud_puff';
    }
    this.emit();
    return newlyUnlocked;
  }

  setDreamCompanion(mode) {
    if (['alternate', 'ila', 'camilla', 'both'].includes(mode)) {
      this.data.dreamCompanion = mode;
      this.emit();
    }
  }

  setCurrentLevel(levelId) {
    const clamped = Math.max(1, Math.min(LEVELS.length, Number(levelId) || 1));
    this.data.currentLevel = clamped;
    this.emit();
  }

  isLevelUnlocked(levelId) {
    return this.data.unlockAllLevels || levelId <= this.data.unlockedLevel;
  }

  toggleUnlockAll() {
    this.data.unlockAllLevels = !this.data.unlockAllLevels;
    this.emit();
  }

  toggleSound() {
    this.data.soundEnabled = !this.data.soundEnabled;
    this.emit();
  }

  toggleMusic() {
    this.data.musicEnabled = !this.data.musicEnabled;
    this.emit();
  }

  toggleNarration() {
    this.data.narrationEnabled = !this.data.narrationEnabled;
    this.emit();
  }

  toggleGoodDeed(id) {
    const deed = this.data.goodDeeds.find((d) => d.id === id);
    if (deed) {
      deed.done = !deed.done;
      this.emit();
    }
  }

  unlockPrize(id) {
    if (id && !this.data.unlockedPrizes.includes(id)) {
      this.data.unlockedPrizes.push(id);
      return true;
    }
    return false;
  }

  recordFlightWin({ levelId, gifts, squishies, score, stars, prizeId }) {
    this.data.totalGifts += gifts;
    this.data.totalSquishies += squishies;
    this.data.totalMagic += score;
    this.data.bestStars[levelId] = Math.max(this.data.bestStars[levelId] || 0, stars);
    if (levelId >= this.data.unlockedLevel && levelId < LEVELS.length) {
      this.data.unlockedLevel = levelId + 1;
    }
    this.advanceAlternate();
    const bonusUnlocks = [];
    this.unlockPrize(prizeId);
    if (this.data.totalSquishies >= 5 && this.unlockPrize('cupcake')) {
      bonusUnlocks.push('cupcake');
    }
    this.emit();
    return bonusUnlocks;
  }

  addBonusMagic(amount, foundAll = false) {
    this.data.totalMagic += amount;
    let newlyUnlocked = null;
    if (foundAll && !this.data.foundAllHouseOnce) {
      this.data.foundAllHouseOnce = true;
      if (this.unlockPrize('heart_bear')) {
        newlyUnlocked = 'heart_bear';
      }
    }
    this._save();
    return newlyUnlocked;
  }

  resetProgress() {
    this.data = makeDefaultState();
    this.emit();
  }
}

export const gameState = new GameStateManager();
