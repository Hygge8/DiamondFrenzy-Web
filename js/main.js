(function () {
  let gameEngine = null;
  let initializationPromise = null;
  let selectedWorldFilter = 'all';
  const progressStorageKey = 'progress';

  document.addEventListener('DOMContentLoaded', async () => {
    setupUIEvents();
    setupSettingsEvents();
    setupMobileControls();
    setupCanvasFocus();
    try {
      initializationPromise = initializeGame();
      await initializationPromise;
      gameEngine.start();
      renderLevelCards();
      updateStartLabel();
      drawIconCanvases();
    } catch (error) {
      console.error('游戏启动失败', error);
      showNotice('游戏启动失败，请刷新页面重试');
    }
  });

  async function initializeGame() {
    gameEngine = new window.GameEngine('game-canvas');
    gameEngine.setInitCallback(onGameInit);
    gameEngine.setUpdateCallback(onGameUpdate);
    gameEngine.setRenderCallback(onGameRender);
    gameEngine.setPauseCallback(onGamePause);
    gameEngine.setResumeCallback(onGameResume);
    gameEngine.setShutdownCallback(onGameShutdown);
    gameEngine.setLevelCompleteCallback(onLevelComplete);
    gameEngine.setLevelFailCallback(onLevelFail);
    await gameEngine.init({ loadAssets: false, initialScene: 'mainMenu' });
    window.audioManager = gameEngine.audioManager;
    window.levelManager = gameEngine.levelManager;
    window.diamondFrenzy.gameEngine = gameEngine;
  }

  function setupUIEvents() {
    bindClick('start-game', () => startGame(getProgress().lastLevelIndex || 0));
    bindClick('level-select', showLevelSelect);
    bindClick('settings', showSettings);
    bindClick('help', showHelp);
    bindClick('back-to-menu', showMainMenu);
    bindClick('back-to-menu-settings', showMainMenu);
    bindClick('back-to-menu-help', showMainMenu);
    bindClick('pause-btn', togglePause);
    bindClick('restart-btn', restartLevel);
    bindClick('tool-btn', useSelectedTool);
    bindClick('resume-game', resumeGame);
    bindClick('restart-level', restartLevel);
    bindClick('back-to-main-menu', showMainMenu);
    bindClick('next-level', nextLevel);
    bindClick('replay-level', replayLevel);
    bindClick('back-to-level-select', showLevelSelect);
    bindClick('retry-game', retryGame);
    bindClick('back-to-main-menu-gameover', showMainMenu);
  }

  function bindClick(id, handler) {
    const element = document.getElementById(id);
    if (!element) return;
    element.addEventListener('click', event => {
      event.preventDefault();
      handler();
    });
  }

  function setupSettingsEvents() {
    const sfx = document.getElementById('sfx-volume');
    const sfxValue = document.getElementById('sfx-volume-value');
    const difficulty = document.getElementById('difficulty');
    const touchMode = document.getElementById('touch-mode');
    if (sfx && sfxValue) {
      sfx.value = String(readSetting('sfx-volume', 70));
      sfxValue.textContent = sfx.value + '%';
      sfx.addEventListener('input', event => {
        const value = Number(event.target.value);
        sfxValue.textContent = value + '%';
        gameEngine?.audioManager?.setSFXVolume(value / 100);
        saveSetting('sfx-volume', value);
      });
    }
    if (difficulty) {
      const saved = readSetting('difficulty', 'normal');
      difficulty.value = ['easy', 'normal', 'hard'].includes(saved) ? saved : 'normal';
      difficulty.addEventListener('change', event => saveSetting('difficulty', event.target.value));
    }
    if (touchMode) {
      const saved = readSetting('touch-mode', 'auto');
      touchMode.value = ['auto', 'on', 'off'].includes(saved) ? saved : 'auto';
      applyTouchMode(touchMode.value);
      touchMode.addEventListener('change', event => {
        saveSetting('touch-mode', event.target.value);
        applyTouchMode(event.target.value);
      });
    }
  }

  function saveSetting(key, value) {
    if (window.StorageUtils?.set('setting_' + key, value)) return;
    try { window.localStorage?.setItem('diamond-frenzy-setting-' + key, String(value)); } catch (error) {}
  }

  function readSetting(key, fallback) {
    const value = window.StorageUtils?.get('setting_' + key, null);
    if (value !== null && value !== undefined) return value;
    try { return window.localStorage?.getItem('diamond-frenzy-setting-' + key) || fallback; } catch (error) { return fallback; }
  }

  function applyTouchMode(mode) {
    document.body.dataset.touchMode = mode;
  }

  function setupMobileControls() {
    document.querySelectorAll('[data-move]').forEach(button => {
      button.addEventListener('pointerdown', event => {
        event.preventDefault();
        const values = button.dataset.move.split(',').map(Number);
        moveBy(values[0], values[1]);
      });
    });
    document.getElementById('mobile-action')?.addEventListener('pointerdown', event => {
      event.preventDefault();
      useSelectedTool();
    });
  }

  function setupCanvasFocus() {
    document.getElementById('game-canvas')?.addEventListener('pointerdown', focusGameCanvas);
  }

  function focusGameCanvas() {
    const canvas = document.getElementById('game-canvas');
    if (!canvas || typeof canvas.focus !== 'function') return;
    try { canvas.focus({ preventScroll: true }); } catch (error) { canvas.focus(); }
  }

  async function startGame(levelIndex = 0) {
    if (initializationPromise) await initializationPromise;
    if (!gameEngine) return;
    const maximum = gameEngine.levelManager.levels.length - 1;
    const safeIndex = Math.max(0, Math.min(Number(levelIndex) || 0, maximum));
    closeAllDialogs();
    hideAllScreens();
    showScreen('game-screen');
    try {
      await gameEngine.audioManager?.resumeContext();
      await gameEngine.sceneManager.changeScene('game', { levelIndex: safeIndex }, { type: 'none', reload: true });
      if (!gameEngine.isRunning) gameEngine.start();
      saveLastLevel(safeIndex);
      focusGameCanvas();
      updateGameUI();
      drawIconCanvases();
    } catch (error) {
      console.error('开始关卡失败', error);
      showNotice('开始关卡失败，请重试');
      await showMainMenu();
    }
  }

  async function showLevelSelect() {
    closeAllDialogs();
    await changeSceneIfReady('levelSelect');
    hideAllScreens();
    showScreen('level-select-screen');
    renderLevelCards();
  }

  async function showSettings() {
    closeAllDialogs();
    await changeSceneIfReady('settings');
    hideAllScreens();
    showScreen('settings-screen');
  }

  async function showHelp() {
    closeAllDialogs();
    await changeSceneIfReady('help');
    hideAllScreens();
    showScreen('help-screen');
    drawIconCanvases();
  }

  async function showMainMenu() {
    closeAllDialogs();
    if (gameEngine?.sceneManager?.goToMainMenu) await gameEngine.sceneManager.goToMainMenu();
    hideAllScreens();
    showScreen('main-menu');
    gameEngine?.audioManager?.stopMusic(false);
    updateStartLabel();
  }

  async function changeSceneIfReady(sceneName) {
    if (gameEngine?.sceneManager) await gameEngine.sceneManager.changeScene(sceneName, null, { type: 'none' });
  }

  function renderWorldFilters() {
    const container = document.getElementById('worlds');
    if (!container || !gameEngine?.levelManager) return;
    container.replaceChildren();
    const worlds = [['all', '全部区域']];
    Object.entries(gameEngine.levelManager.worlds).forEach(entry => worlds.push([entry[0], entry[1].name]));
    worlds.forEach(item => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = item[0] === selectedWorldFilter ? 'world-filter selected' : 'world-filter';
      button.textContent = item[1];
      button.addEventListener('click', () => {
        selectedWorldFilter = item[0];
        renderLevelCards();
      });
      container.appendChild(button);
    });
  }

  function renderLevelCards() {
    const list = document.getElementById('level-list');
    if (!list || !gameEngine?.levelManager) return;
    renderWorldFilters();
    const progress = getProgress();
    const levels = gameEngine.levelManager.getAvailableLevels().filter(level => selectedWorldFilter === 'all' || level.world === selectedWorldFilter);
    list.replaceChildren();
    levels.forEach(level => {
      const saved = progress.completedLevels[String(level.index)];
      const button = document.createElement('button');
      button.type = 'button';
      button.className = saved ? 'level-card completed' : 'level-card';
      const title = document.createElement('strong');
      title.textContent = String(level.index + 1).padStart(2, '0') + '  ' + level.name;
      const meta = document.createElement('span');
      meta.textContent = getWorldName(level.world) + ' · ' + level.targetDiamonds + ' 颗钻石 · ' + formatTime(level.timeLimit);
      const status = document.createElement('small');
      status.textContent = saved
        ? '已完成 · 最高 ' + (saved.bestScore || 0) + ' 分 · ' + formatTime(saved.bestTime || 0)
        : '尚未完成 · 点击开始探险';
      button.append(title, meta, status);
      button.addEventListener('click', () => startGame(level.index));
      list.appendChild(button);
    });
    setText('progress-count', Object.keys(progress.completedLevels).length + '/' + gameEngine.levelManager.levels.length + ' 已完成');
    drawIconCanvases();
  }

  function getWorldName(world) {
    return { angkor_wat: '吴哥窟', bavaria: '巴伐利亚', tibet: '西藏雪洞', mine: '熔岩矿井' }[world] || world;
  }

  function createDefaultProgress() {
    return { version: 1, lastLevelIndex: 0, highestUnlockedLevel: 0, completedLevels: {}, updatedAt: null };
  }

  function getProgress() {
    let saved = window.StorageUtils?.get(progressStorageKey, null);
    if (!saved) {
      try {
        const raw = window.localStorage?.getItem('diamond-frenzy-' + progressStorageKey);
        saved = raw ? JSON.parse(raw) : null;
      } catch (error) {}
    }
    const result = { ...createDefaultProgress(), ...(saved || {}) };
    result.lastLevelIndex = Math.max(0, Math.min(Number(result.lastLevelIndex) || 0, 5));
    result.completedLevels = saved?.completedLevels && typeof saved.completedLevels === 'object' ? saved.completedLevels : {};
    return result;
  }

  function saveProgress(progress) {
    const next = { ...progress, updatedAt: new Date().toISOString() };
    if (window.StorageUtils?.set(progressStorageKey, next)) return next;
    try { window.localStorage?.setItem('diamond-frenzy-' + progressStorageKey, JSON.stringify(next)); } catch (error) {}
    return next;
  }

  function saveLastLevel(levelIndex) {
    const progress = getProgress();
    progress.lastLevelIndex = Math.max(0, Math.min(Number(levelIndex) || 0, 5));
    saveProgress(progress);
  }

  function saveLevelProgress(data) {
    const levelIndex = gameEngine?.levelManager?.currentLevelIndex || 0;
    const progress = getProgress();
    const key = String(levelIndex);
    const previous = progress.completedLevels[key] || {};
    progress.lastLevelIndex = levelIndex;
    progress.highestUnlockedLevel = Math.max(progress.highestUnlockedLevel || 0, levelIndex + 1);
    progress.completedLevels[key] = {
      completed: true,
      bestScore: Math.max(previous.bestScore || 0, data.score || 0),
      bestTime: previous.bestTime ? Math.min(previous.bestTime, data.time || 0) : data.time || 0,
      diamonds: Math.max(previous.diamonds || 0, data.diamonds || 0),
      completedAt: new Date().toISOString(),
    };
    saveProgress(progress);
  }

  function updateStartLabel() {
    const label = document.getElementById('start-label');
    const note = document.getElementById('save-note');
    const progress = getProgress();
    const level = gameEngine?.levelManager?.levels?.[progress.lastLevelIndex];
    if (label) label.textContent = progress.lastLevelIndex > 0 ? '继续第 ' + (progress.lastLevelIndex + 1) + ' 关' : '开始游戏';
    if (note) {
      note.hidden = !level;
      note.textContent = level ? level.name + ' · 进度保存在本浏览器' : '';
    }
  }

  function formatTime(milliseconds = 0) {
    const seconds = Math.max(0, Math.floor(Number(milliseconds) / 1000));
    return String(Math.floor(seconds / 60)).padStart(2, '0') + ':' + String(seconds % 60).padStart(2, '0');
  }

  function moveBy(dx, dy) {
    if (!gameEngine?.isLevelActive() || gameEngine.isPaused) return;
    if (gameEngine.levelManager.movePlayer(dx, dy)) updateGameUI();
  }

  function useSelectedTool() {
    if (!gameEngine?.isLevelActive() || gameEngine.isPaused) return;
    if (gameEngine.levelManager.useSelectedTool()) updateGameUI();
  }

  function togglePause() {
    if (!gameEngine) return;
    if (gameEngine.isPaused) gameEngine.resume();
    else gameEngine.pause();
  }

  function resumeGame() { gameEngine?.resume(); }
  async function restartLevel() { if (gameEngine?.levelManager) await startGame(gameEngine.levelManager.currentLevelIndex); }
  async function nextLevel() {
    const next = (gameEngine?.levelManager?.currentLevelIndex || 0) + 1;
    if (!gameEngine?.levelManager || next >= gameEngine.levelManager.levels.length) await showLevelSelect();
    else await startGame(next);
  }
  async function replayLevel() { await restartLevel(); }
  async function retryGame() { await restartLevel(); }

  function showScreen(id) { document.getElementById(id)?.classList.add('active'); }
  function hideAllScreens() { document.querySelectorAll('.screen').forEach(screen => screen.classList.remove('active')); }

  function openDialog(id) {
    const dialog = document.getElementById(id);
    if (!dialog) return;
    if (typeof dialog.showModal === 'function' && !dialog.open) dialog.showModal();
    else dialog.classList.add('open');
  }

  function closeDialog(id) {
    const dialog = document.getElementById(id);
    if (!dialog) return;
    if (typeof dialog.close === 'function' && dialog.open) dialog.close();
    dialog.classList.remove('open');
  }

  function closeAllDialogs() { ['pause-menu', 'level-complete', 'game-over'].forEach(closeDialog); }

  function showNotice(message) {
    const notice = document.getElementById('notice');
    if (!notice) return;
    notice.textContent = message;
    notice.hidden = false;
    clearTimeout(showNotice.timer);
    showNotice.timer = setTimeout(() => { notice.hidden = true; }, 2800);
  }

  function onGameInit() { hideAllScreens(); showScreen('main-menu'); }
  function onGameUpdate() { updateGameUI(); }
  function onGameRender() {}
  function onGamePause() { openDialog('pause-menu'); }
  function onGameResume() { closeDialog('pause-menu'); focusGameCanvas(); }
  function onGameShutdown() {}

  function onLevelComplete(data) {
    saveLevelProgress(data);
    updateLevelCompleteUI(data);
    openDialog('level-complete');
  }

  function onLevelFail(data) {
    const reasons = { time_limit: '时间耗尽，遗迹重新沉寂。', boulder: '落石击中了你。', enemy: '蛇影扑了上来。' };
    setText('fail-reason', reasons[data.reason] || '探险暂时中断。');
    openDialog('game-over');
  }

  function updateGameUI() {
    const player = gameEngine?.levelManager?.player;
    const level = gameEngine?.levelManager?.currentLevel;
    if (!player || !level) return;
    setText('hearts', '♥'.repeat(Math.max(0, player.health)) + '♡'.repeat(Math.max(0, player.maxHealth - player.health)));
    setText('score-text', player.score);
    setText('diamonds-text', player.diamondsCollected + '/' + player.totalDiamonds);
    setText('keys-text', player.keys);
    setText('level-number', '关卡 ' + String((gameEngine.levelManager.currentLevelIndex || 0) + 1).padStart(2, '0'));
    setText('level-name', level.name);
    setText('level-hint', gameEngine.levelManager.message || '');
    setText('time-text', formatTime(Math.max(0, (level.timeLimit || 0) - gameEngine.levelManager.levelElapsedTime)));
    const tool = player.inventory?.[player.selectedItemIndex];
    setText('tool-text', tool ? '空格 · ' + (tool.name || '道具') : '暂无道具');
  }

  function updateLevelCompleteUI(data) {
    setText('final-score', data.score || 0);
    setText('final-diamonds', (data.diamonds || 0) + '/' + (data.level?.targetDiamonds || 0));
    setText('final-time', formatTime(data.time || 0));
    setText('complete-title', (data.level?.name || '关卡') + ' · 完成');
  }

  function setText(id, value) {
    const element = document.getElementById(id);
    if (element) element.textContent = String(value);
  }

  function drawIconCanvases() {
    if (!window.TileArt) return;
    document.querySelectorAll('canvas[data-icon]').forEach(canvas => {
      const context = canvas.getContext('2d');
      if (!context) return;
      context.clearRect(0, 0, canvas.width, canvas.height);
      window.TileArt.icon(context, canvas.dataset.icon, 0, 0, canvas.width);
    });
  }

  window.diamondFrenzy = {
    get gameEngine() { return gameEngine; },
    set gameEngine(value) { gameEngine = value; },
    startGame,
    showMainMenu,
    togglePause,
    getProgress,
  };
})();
