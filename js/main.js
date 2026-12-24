// Main app bootstrap & UI controller for Elfie's Midnight Magic

import { audio } from './audio.js';
import { FlightEngine } from './engine.js';
import { HouseSceneRenderer } from './houseScenes.js';
import { getLevel, LEVELS, SQUISHY_CATALOG } from './levels.js';
import { gameState } from './state.js';

const $ = (id) => document.getElementById(id);

const canvas = $('game-canvas');
let activeScreen = 'title'; // 'title' | 'flight' | 'santa' | 'house'
let toastTimer = null;
let hintTimer = null;
let houseNarrationTimer = null;
let lastFlightResult = null;
let lastFlightLevel = null;

function isAnySubModalOpen() {
  return ['modal-menu', 'modal-levels', 'modal-toybox', 'modal-grownups']
    .some((id) => !$(id).classList.contains('hidden'));
}

function isAnyModalOpen() {
  return isAnySubModalOpen() || !$('modal-pause').classList.contains('hidden');
}

function getPrizeInfo(id) {
  return SQUISHY_CATALOG.find((item) => item.id === id) || null;
}

// Speaking-state golden pulse on Hear Santa / Hear Story buttons
audio.onSpeakingChange = (speaking) => {
  $('btn-santa-replay')?.classList.toggle('is-speaking', speaking && activeScreen === 'santa');
  $('btn-house-narrate')?.classList.toggle('is-speaking', speaking && activeScreen === 'house');
};

function getSantaIntroClip(result) {
  if (!result?.dreamMode) return 'santa_intro_solo';
  const hasIla = result.flyers.includes('ila');
  const hasCam = result.flyers.includes('camilla');
  if (hasIla && hasCam) return 'santa_intro_both';
  if (hasIla) return 'santa_intro_ila';
  if (hasCam) return 'santa_intro_camilla';
  return 'santa_intro_solo';
}

function playSantaNarration(level, result) {
  const intro = getSantaIntroClip(result);
  audio.narrateSequence([intro, `santa_level_${level.id}`, 'santa_deeds_prompt']);
}

function playHouseNarration(level) {
  audio.narrate(`house_${level.id}_intro`);
}

// ===== Engines =====
const engine = new FlightEngine(canvas, {
  onHudUpdate: updateFlightHud,
  onZoneChange: (zone) => {
    showToast(`✨ ${zone.label}!`);
  },
  onToast: (msg) => showToast(msg),
  onTogglePause: () => handleEscapeOrPause(),
  isModalOpen: () => isAnyModalOpen(),
  onComplete: (result) => handleFlightComplete(result),
});

const houseRenderer = new HouseSceneRenderer(canvas, {
  onProgress: (found, total, hit, isNew, foundAll, level) => {
    $('house-found-count').textContent = `${found} / ${total}`;
    if (hit) {
      const lvId = level?.id || lastFlightLevel?.id || gameState.data.currentLevel;
      const hotspotClip = `hs_${lvId}_${hit.id}`;
      if (isNew) {
        const unlockedId = gameState.addBonusMagic(25, foundAll);
        if (foundAll) {
          audio.playFanfare();
          audio.narrateSequence([hotspotClip, 'house_all_found']);
          if (unlockedId) {
            const prize = getPrizeInfo(unlockedId);
            showToast(`🎉 All surprises found! Unlocked ${prize?.emoji || '🧸'} ${prize?.name || 'Bonus Prize'}!`);
          } else {
            showToast('🎉 All morning surprises found! +25 Magic!');
          }
        } else {
          audio.narrate(hotspotClip);
          showToast(`${hit.emoji} Surprise found! +25 Magic!`);
        }
      } else {
        audio.narrate(hotspotClip);
      }
    }
  },
});

// ===== Helpers =====
function handleEscapeOrPause() {
  if (isAnySubModalOpen()) {
    ['modal-menu', 'modal-levels', 'modal-toybox', 'modal-grownups'].forEach((id) => $(id).classList.add('hidden'));
    audio.playClick();
    return;
  }
  togglePause();
}

function showScreen(name) {
  activeScreen = name;
  if (name !== 'house') clearTimeout(houseNarrationTimer);
  $('screen-title').classList.toggle('hidden', name !== 'title');
  $('hud-flight').classList.toggle('hidden', name !== 'flight');
  $('screen-santa').classList.toggle('hidden', name !== 'santa');
  $('screen-house').classList.toggle('hidden', name !== 'house');
  if (name === 'title') {
    engine.stop();
    houseRenderer.stop();
    audio.stopMusic();
    audio.stopNarration();
  }
  if (name === 'flight') {
    audio.stopNarration();
  }
}

function openModal(id) {
  audio.playClick();
  const modal = $(id);
  if (!modal) return;
  modal.classList.remove('hidden');
  const body = modal.querySelector('.modal-body');
  if (body) body.scrollTop = 0;
  renderModals();
}

function closeModal(id) {
  audio.playClick();
  $(id)?.classList.add('hidden');
}

function closeAllModals() {
  document.querySelectorAll('.modal').forEach((m) => m.classList.add('hidden'));
}

function showToast(message) {
  const el = $('toast-banner');
  el.textContent = message;
  el.classList.remove('hidden');
  // Re-trigger animation cleanly
  el.style.animation = 'none';
  void el.offsetWidth;
  el.style.animation = '';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), 2600);
}

// ===== Gentle falling snow on Title Screen =====
function initTitleSnow() {
  const container = $('title-snow');
  container.innerHTML = '';
  for (let i = 0; i < 34; i++) {
    const dot = document.createElement('span');
    dot.className = 'title-snow-dot';
    const size = 3 + Math.random() * 6;
    dot.style.width = `${size}px`;
    dot.style.height = `${size}px`;
    dot.style.left = `${Math.random() * 100}%`;
    dot.style.animationDuration = `${7 + Math.random() * 9}s`;
    dot.style.animationDelay = `${-Math.random() * 12}s`;
    container.appendChild(dot);
  }
}

// ===== Sync UI with State =====
function renderAll() {
  const d = gameState.data;
  const lv = getLevel(d.currentLevel);
  const summary = gameState.getDreamSummary();

  audio.configure({
    soundEnabled: d.soundEnabled,
    musicEnabled: d.musicEnabled,
    narrationEnabled: d.narrationEnabled,
    dreamMode: d.dreamMode,
  });

  // Top audio pills
  $('icon-sound').textContent = d.soundEnabled ? '🔊' : '🔇';
  $('btn-top-sound').classList.toggle('muted', !d.soundEnabled);
  $('icon-music').textContent = d.musicEnabled ? '🎵' : '🔕';
  $('btn-top-music').classList.toggle('muted', !d.musicEnabled);
  $('icon-voice').textContent = d.narrationEnabled ? '🗣️' : '🤫';
  $('btn-top-voice').classList.toggle('muted', !d.narrationEnabled);

  // Title Dream State card
  $('title-flight-card').classList.toggle('is-dream', d.dreamMode);
  $('title-mode-icon').textContent = summary.icon;
  $('title-mode-heading').textContent = summary.heading;
  $('title-mode-sub').textContent = summary.sub;
  $('btn-quick-dream').setAttribute('aria-pressed', String(d.dreamMode));
  $('quick-dream-label').textContent = d.dreamMode ? 'On' : 'Dream';

  // Play CTA label
  $('btn-play-sub').textContent = `Level ${lv.id} · ${lv.name}`;

  renderModals();
}

function renderModals() {
  const d = gameState.data;

  // Menu Dream Controls
  $('btn-menu-dream').setAttribute('aria-pressed', String(d.dreamMode));
  $('menu-dream-label').textContent = d.dreamMode ? 'On' : 'Off';
  $('companion-picker').classList.toggle('disabled', !d.dreamMode);
  $('alternate-next-note').textContent = `Next: ${d.nextAlternate === 'camilla' ? 'Camilla' : 'Ila'}`;
  document.querySelectorAll('.companion-card').forEach((card) => {
    card.classList.toggle('selected', card.dataset.companion === d.dreamCompanion);
    card.disabled = !d.dreamMode;
  });

  if (d.dreamMode) {
    const names = d.dreamCompanion === 'both'
      ? 'Ila & Camilla'
      : d.dreamCompanion === 'ila'
      ? 'Ila'
      : d.dreamCompanion === 'camilla'
      ? 'Camilla'
      : `${d.nextAlternate === 'camilla' ? 'Camilla' : 'Ila'} (taking turns!)`;
    $('dream-sleep-notice').textContent = `✨ Dream State is ON: Elfie meets ${names} in a magical dream bubble to visit Santa together!`;
  } else {
    $('dream-sleep-notice').textContent = '💤 Sleep Mode is ON: Ila & Camilla stay tucked in bed while Elfie sneaks back to Santa!';
  }

  // Audio toggles
  const sBtn = $('btn-menu-sound');
  sBtn.textContent = d.soundEnabled ? 'On' : 'Off';
  sBtn.classList.toggle('active', d.soundEnabled);
  const mBtn = $('btn-menu-music');
  mBtn.textContent = d.musicEnabled ? 'On' : 'Off';
  mBtn.classList.toggle('active', d.musicEnabled);
  const nBtn = $('btn-menu-narration');
  nBtn.textContent = d.narrationEnabled ? 'On' : 'Off';
  nBtn.classList.toggle('active', d.narrationEnabled);

  // Unlock all toggle
  const uBtn = $('btn-unlock-all');
  uBtn.textContent = d.unlockAllLevels ? 'On' : 'Off';
  uBtn.classList.toggle('active', d.unlockAllLevels);

  // Levels Grid
  const levelsGrid = $('levels-grid');
  levelsGrid.innerHTML = '';
  for (const lv of LEVELS) {
    const unlocked = gameState.isLevelUnlocked(lv.id);
    const stars = d.bestStars[lv.id] || 0;
    const card = document.createElement('div');
    card.className = `level-card ${unlocked ? '' : 'locked'} ${lv.id === d.currentLevel ? 'active' : ''}`;
    card.setAttribute('role', 'button');
    card.tabIndex = 0;
    card.innerHTML = `
      <div class="level-card-top">
        <span class="level-num-badge">Night ${lv.id}</span>
        <span class="level-stars-mini">${unlocked ? '⭐'.repeat(stars) + '☆'.repeat(3 - stars) : '🔒'}</span>
      </div>
      <div class="level-card-title">${lv.name}</div>
      <div class="level-card-desc">${lv.shortDesc}</div>
      <div class="level-card-footer">
        <span class="level-card-prize">${lv.prize.emoji} ${lv.prize.name}</span>
        ${unlocked ? `<button class="level-scene-btn" type="button" title="Jump to morning surprise">☀️ Room</button>` : ''}
      </div>
    `;
    const launchFlight = () => {
      if (!unlocked) {
        showToast('Finish the previous night or unlock all in Good Deeds!');
        return;
      }
      audio.playClick();
      gameState.setCurrentLevel(lv.id);
      closeAllModals();
      startFlight(lv.id);
    };
    card.addEventListener('click', launchFlight);
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        launchFlight();
      }
    });
    const sceneBtn = card.querySelector('.level-scene-btn');
    sceneBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      audio.playClick();
      lastFlightLevel = lv;
      gameState.setCurrentLevel(lv.id);
      closeAllModals();
      showHouseSurprise(lv);
    });
    levelsGrid.appendChild(card);
  }

  // Toy Box Grid
  $('toy-total-squishies').textContent = String(d.totalSquishies);
  $('toy-total-gifts').textContent = String(d.totalGifts);
  $('toy-total-magic').textContent = String(d.totalMagic);
  const toyGrid = $('toybox-grid');
  toyGrid.innerHTML = '';
  for (const item of SQUISHY_CATALOG) {
    const unlocked = d.unlockedPrizes.includes(item.id);
    const el = document.createElement('div');
    el.className = `toy-card ${unlocked ? 'unlocked' : 'locked'}`;
    el.innerHTML = `
      <span class="toy-emoji">${unlocked ? item.emoji : '🎁'}</span>
      <div class="toy-name">${unlocked ? item.name : 'Mystery Prize'}</div>
      <div class="toy-source">${item.source}</div>
    `;
    toyGrid.appendChild(el);
  }

  // Grown-Ups Good Deeds Grid
  const deedsGrid = $('grownups-deeds-grid');
  deedsGrid.innerHTML = '';
  for (const deed of d.goodDeeds) {
    const btn = document.createElement('button');
    btn.className = `grownup-deed-btn ${deed.done ? 'on' : ''}`;
    btn.innerHTML = `
      <span>${deed.emoji} ${deed.label}</span>
      <span>${deed.done ? '⭐' : '☆'}</span>
    `;
    btn.addEventListener('click', () => {
      audio.playStar(deed.done ? 1 : 4);
      gameState.toggleGoodDeed(deed.id);
    });
    deedsGrid.appendChild(btn);
  }
}

function syncFlightParty() {
  const flyers = gameState.getActiveFlyers();
  const dreamMode = gameState.data.dreamMode;

  $('hud-dream-badge').classList.toggle('hidden', !dreamMode);
  if (dreamMode) {
    const whoText = flyers.includes('ila') && flyers.includes('camilla')
      ? 'Dream · Ila & Camilla'
      : flyers.includes('ila')
      ? 'Dream · Ila'
      : 'Dream · Camilla';
    $('hud-dream-text').textContent = whoText;
  }

  const flyersWrap = $('hud-flyers');
  flyersWrap.innerHTML = '';
  const avatarMap = {
    elfie: 'assets/avatar_elfie.jpg',
    ila: 'assets/avatar_ila.jpg',
    camilla: 'assets/avatar_camilla.jpg',
  };
  for (const f of flyers) {
    const img = document.createElement('img');
    img.src = avatarMap[f];
    img.alt = f;
    img.className = 'hud-flyer-avatar';
    flyersWrap.appendChild(img);
  }
  return { flyers, dreamMode };
}

// ===== Flight Flow =====
function startFlight(levelId = gameState.data.currentLevel) {
  audio.unlock();
  houseRenderer.stop();
  const level = getLevel(levelId);
  gameState.setCurrentLevel(level.id);

  $('hud-level-pill').textContent = `Level ${level.id}`;
  const { flyers, dreamMode } = syncFlightParty();

  // Fade flight control hint after 5.5s (clear prior timer on restart!)
  const hint = $('hud-hint');
  hint.style.opacity = '1';
  clearTimeout(hintTimer);
  hintTimer = setTimeout(() => { hint.style.opacity = '0.35'; }, 5500);

  showScreen('flight');
  closeAllModals();
  audio.configure({
    soundEnabled: gameState.data.soundEnabled,
    musicEnabled: gameState.data.musicEnabled,
    dreamMode,
  });
  audio.startMusic();
  engine.resize();
  engine.startLevel(level, { flyers, dreamMode });
}

function updateFlightHud(info) {
  const pct = Math.max(0, Math.min(100, info.progress * 100));
  $('hud-progress-fill').style.width = `${pct}%`;
  $('hud-progress-elf').style.left = `${pct}%`;
  $('hud-zone-label').textContent = info.zoneLabel;
  $('hud-squishies').textContent = String(info.squishies);
  $('hud-score').textContent = String(info.score);

  // Hearts bar
  const heartsEl = $('hud-hearts');
  if (heartsEl.children.length !== info.maxHearts) {
    heartsEl.innerHTML = '';
    for (let i = 0; i < info.maxHearts; i++) {
      const span = document.createElement('span');
      span.className = 'heart-icon';
      span.textContent = '💖';
      heartsEl.appendChild(span);
    }
  }
  [...heartsEl.children].forEach((span, idx) => {
    span.classList.toggle('empty', idx >= info.hearts);
  });

  // Magic Dash ring gauge
  const ring = $('dash-ring-fill');
  const circ = 245;
  ring.style.strokeDashoffset = String(circ * (1 - info.dashCharge));
  const dashBtn = $('btn-dash');
  dashBtn.classList.toggle('ready', info.dashCharge >= 1);
  dashBtn.classList.toggle('charging', info.dashCharge < 1);
}

function togglePause() {
  if (activeScreen !== 'flight') return;
  const pauseModal = $('modal-pause');
  const willPause = pauseModal.classList.contains('hidden');
  pauseModal.classList.toggle('hidden', !willPause);
  engine.setPaused(willPause);
  audio.playClick();
}

// ===== North Pole Santa Report =====
function handleFlightComplete(result) {
  lastFlightResult = result;
  const level = getLevel(result.levelId);
  lastFlightLevel = level;

  const doneDeeds = gameState.data.goodDeeds.filter((d) => d.done).length;
  const stars = Math.min(3, Math.max(1, (result.squishies >= 2 ? 1 : 0) + (doneDeeds >= 4 ? 1 : 0) + (result.hearts >= 3 ? 1 : 0)));

  const bonusUnlocks = gameState.recordFlightWin({
    levelId: level.id,
    gifts: result.gifts,
    squishies: result.squishies,
    score: result.score,
    stars,
    prizeId: level.prize.id,
  });
  if (bonusUnlocks.length) {
    const bp = getPrizeInfo(bonusUnlocks[0]);
    if (bp) showToast(`🎉 Bonus Prize Unlocked: ${bp.emoji} ${bp.name}!`);
  }

  $('santa-level-label').textContent = `North Pole Report · Night ${level.id}`;
  if (result.dreamMode) {
    const names = result.flyers.includes('ila') && result.flyers.includes('camilla')
      ? 'Elfie, Ila & Camilla'
      : result.flyers.includes('ila')
      ? 'Elfie & Ila'
      : 'Elfie & Camilla';
    $('santa-headline').textContent = `Welcome Back, ${names}!`;
  } else {
    $('santa-headline').textContent = 'Welcome Back, Elfie!';
  }
  $('santa-speech').textContent = level.santaQuote;
  $('santa-gifts').textContent = String(result.gifts);
  $('santa-squishies').textContent = String(result.squishies);
  $('santa-score').textContent = String(result.score);
  $('santa-stars-row').textContent = '⭐'.repeat(stars) + '☆'.repeat(3 - stars);
  $('unlock-emoji').textContent = level.prize.emoji;
  $('unlock-name').textContent = level.prize.name;

  renderSantaDeeds();
  showScreen('santa');
  playSantaNarration(level, result);
}

function renderSantaDeeds() {
  const wrap = $('santa-deeds-list');
  wrap.innerHTML = '';
  for (const deed of gameState.data.goodDeeds) {
    const row = document.createElement('button');
    row.className = `deed-report-row ${deed.done ? 'checked' : ''}`;
    row.innerHTML = `
      <span class="deed-report-left"><span>${deed.emoji}</span><span>${deed.label}</span></span>
      <span class="deed-check">${deed.done ? '✅' : '⬜'}</span>
    `;
    row.addEventListener('click', () => {
      audio.playStar(deed.done ? 1 : 5);
      audio.narrate(`deed_${deed.id}`);
      gameState.toggleGoodDeed(deed.id);
      renderSantaDeeds();
    });
    wrap.appendChild(row);
  }
}

// ===== Morning House Surprise Scene =====
function showHouseSurprise(level) {
  engine.stop();
  const hs = level.houseScene;
  $('house-eyebrow').textContent = hs.eyebrow;
  $('house-title').textContent = hs.title;
  $('house-story').textContent = hs.story;
  $('house-found-count').textContent = `0 / ${hs.hotspots.length}`;
  $('btn-house-next').textContent = level.id < LEVELS.length ? `Night ${level.id + 1} →` : '🏠 Title Screen';

  showScreen('house');
  audio.playFanfare();
  houseRenderer.start(level);
  clearTimeout(houseNarrationTimer);
  houseNarrationTimer = setTimeout(() => {
    if (activeScreen === 'house' && lastFlightLevel?.id === level.id) {
      playHouseNarration(level);
    }
  }, 550);
}

// ===== Wire DOM Events =====
function bindUI() {
  $('btn-top-sound').addEventListener('click', () => {
    gameState.toggleSound();
    if (gameState.data.soundEnabled) audio.playClick();
  });
  $('btn-top-music').addEventListener('click', () => {
    gameState.toggleMusic();
    audio.playClick();
  });
  $('btn-top-voice').addEventListener('click', () => {
    audio.unlock();
    gameState.toggleNarration();
    if (gameState.data.narrationEnabled) {
      audio.narrate('welcome');
      showToast('🗣️ Story Voice ON!');
    } else {
      audio.playClick();
      showToast('🤫 Story Voice OFF');
    }
  });
  $('btn-top-menu').addEventListener('click', () => openModal('modal-menu'));

  const handleDreamToggle = () => {
    audio.unlock();
    const next = !gameState.data.dreamMode;
    const unlockedId = gameState.setDreamMode(next);
    if (activeScreen === 'flight') {
      engine.updateParty(syncFlightParty());
    }
    if (unlockedId) {
      const p = getPrizeInfo(unlockedId);
      audio.playRainbow();
      audio.narrate('dream_on');
      showToast(`✨ Dream State ON! Unlocked ${p?.emoji || '☁️'} ${p?.name || 'Dream Prize'}!`);
    } else if (next) {
      audio.playRainbow();
      audio.narrate('dream_on');
      showToast('✨ Dream State ON! Girls can join Elfie!');
    } else {
      audio.playClick();
      audio.narrate('sleep_on');
      showToast('💤 Sleep Mode ON — Elfie flies solo tonight!');
    }
  };

  $('btn-quick-dream').addEventListener('click', handleDreamToggle);
  $('btn-menu-dream').addEventListener('click', handleDreamToggle);

  document.querySelectorAll('.companion-card').forEach((card) => {
    card.addEventListener('click', () => {
      audio.playClick();
      gameState.setDreamCompanion(card.dataset.companion);
      if (activeScreen === 'flight') {
        engine.updateParty(syncFlightParty());
      }
    });
  });

  $('btn-menu-sound').addEventListener('click', () => {
    gameState.toggleSound();
    audio.playClick();
  });
  $('btn-menu-music').addEventListener('click', () => {
    gameState.toggleMusic();
    audio.playClick();
  });
  $('btn-menu-narration').addEventListener('click', () => {
    audio.unlock();
    gameState.toggleNarration();
    if (gameState.data.narrationEnabled) audio.narrate('welcome');
    else audio.playClick();
  });
  $('btn-santa-replay').addEventListener('click', () => {
    audio.unlock();
    if (!gameState.data.narrationEnabled) gameState.toggleNarration();
    playSantaNarration(lastFlightLevel || getLevel(gameState.data.currentLevel), lastFlightResult);
  });
  $('btn-house-narrate').addEventListener('click', () => {
    audio.unlock();
    if (!gameState.data.narrationEnabled) gameState.toggleNarration();
    playHouseNarration(lastFlightLevel || getLevel(gameState.data.currentLevel));
  });
  $('btn-menu-levels').addEventListener('click', () => { closeModal('modal-menu'); openModal('modal-levels'); });
  $('btn-menu-grownups').addEventListener('click', () => { closeModal('modal-menu'); openModal('modal-grownups'); });
  $('btn-menu-toybox').addEventListener('click', () => { closeModal('modal-menu'); openModal('modal-toybox'); });

  $('btn-play').addEventListener('click', () => startFlight(gameState.data.currentLevel));
  $('btn-open-levels').addEventListener('click', () => openModal('modal-levels'));
  $('btn-open-toybox').addEventListener('click', () => openModal('modal-toybox'));
  $('btn-open-grownups').addEventListener('click', () => openModal('modal-grownups'));

  $('btn-unlock-all').addEventListener('click', () => {
    audio.playSparkle();
    gameState.toggleUnlockAll();
  });
  $('btn-reset-progress').addEventListener('click', () => {
    audio.playBoop();
    gameState.resetProgress();
    showToast('Progress reset! Ready for Night 1!');
  });

  // In-game HUD buttons (pointerdown for instant thumb tap + click for keyboard/accessibility!)
  $('btn-pause').addEventListener('click', () => togglePause());
  $('btn-dash').addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    e.preventDefault();
    engine.triggerDash();
  });
  $('btn-dash').addEventListener('click', (e) => {
    e.stopPropagation();
    engine.triggerDash();
  });

  // Pause modal buttons
  $('btn-pause-resume-x').addEventListener('click', () => togglePause());
  $('btn-pause-resume').addEventListener('click', () => togglePause());
  $('btn-pause-dream').addEventListener('click', () => {
    openModal('modal-menu');
  });
  $('btn-pause-restart').addEventListener('click', () => {
    closeAllModals();
    startFlight(gameState.data.currentLevel);
  });
  $('btn-pause-home').addEventListener('click', () => {
    closeAllModals();
    showScreen('title');
  });

  // Santa report -> House Surprise
  $('btn-santa-home').addEventListener('click', () => {
    audio.playRainbow();
    showHouseSurprise(lastFlightLevel || getLevel(gameState.data.currentLevel));
  });

  // House Surprise buttons
  $('btn-house-replay').addEventListener('click', () => {
    const lv = lastFlightLevel || getLevel(gameState.data.currentLevel);
    startFlight(lv.id);
  });
  $('btn-house-next').addEventListener('click', () => {
    const lv = lastFlightLevel || getLevel(gameState.data.currentLevel);
    if (lv.id < LEVELS.length) {
      startFlight(lv.id + 1);
    } else {
      houseRenderer.stop();
      showScreen('title');
    }
  });

  // Modal close buttons & backdrop tap
  document.querySelectorAll('[data-close]').forEach((btn) => {
    btn.addEventListener('click', () => closeModal(btn.dataset.close));
  });
  document.querySelectorAll('.modal').forEach((modal) => {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        if (modal.id === 'modal-pause') togglePause();
        else closeModal(modal.id);
      }
    });
  });

  // Keep canvas sharp across rotations / foldable Duo unfolds
  window.addEventListener('orientationchange', () => {
    setTimeout(() => engine.resize(), 180);
  });
}

// ===== Boot =====
gameState.subscribe(renderAll);
initTitleSnow();
bindUI();
renderAll();
showScreen('title');

// Lightweight inspection / QA API for testing every level & state cleanly
window.__ELFIE_GAME__ = {
  getState: () => ({ ...gameState.data, activeScreen }),
  startLevel: (id) => startFlight(id),
  finishCurrentFlight: () => engine.skipToArrival(),
  triggerDash: () => engine.triggerDash(),
  openHouseScene: (id) => {
    const lv = getLevel(id);
    lastFlightLevel = lv;
    showHouseSurprise(lv);
  },
  getEngineStats: () => ({
    progress: engine.progress,
    hearts: engine.hearts,
    score: engine.score,
    squishies: engine.squishies,
    gifts: engine.gifts,
    flyers: [...engine.flyers],
    dreamMode: engine.dreamMode,
    obstacles: engine.obstacles.length,
    collectibles: engine.collectibles.length,
  }),
  getLastResult: () => lastFlightResult,
};
