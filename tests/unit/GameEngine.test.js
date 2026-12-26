const { loadGameScripts } = require('../helpers/load-game-scripts');

describe('GameEngine', () => {
  let GameEngine;
  let engine;

  beforeEach(() => {
    GameEngine = loadGameScripts().GameEngine;
    document.body.innerHTML = '<canvas id="gameCanvas" width="960" height="720"></canvas>';
    const canvas = document.getElementById('gameCanvas');
    canvas.getBoundingClientRect = jest.fn(() => ({ width: 800, height: 600 }));
    engine = new GameEngine('gameCanvas');
  });

  afterEach(() => {
    engine.destroy();
  });

  async function startLevel(levelIndex = 0) {
    await engine.init({ loadAssets: false, initialScene: 'mainMenu' });
    engine.start();
    await engine.sceneManager.changeScene('game', { levelIndex }, { type: 'none' });
  }

  function pressKey(code, repeat = false) {
    return window.dispatchEvent(new KeyboardEvent('keydown', { code, repeat, cancelable: true }));
  }

  test('initializes engine properties', () => {
    expect(engine.canvas).toBe(document.getElementById('gameCanvas'));
    expect(engine.ctx).toBeTruthy();
    expect(engine.isRunning).toBe(false);
    expect(engine.fps).toBe(60);
  });

  test('starts and stops after initialization', async () => {
    await engine.init({ loadAssets: false, initialScene: 'mainMenu' });
    engine.start();

    expect(engine.isRunning).toBe(true);

    engine.stop();
    expect(engine.isRunning).toBe(false);
  });

  test('throws for a missing canvas', () => {
    expect(() => new GameEngine('missingCanvas')).toThrow('画布元素未找到: missingCanvas');
  });

  test('初始化与窗口缩放保留页面指定的画布尺寸', async () => {
    await startLevel();
    window.dispatchEvent(new Event('resize'));
    expect(engine.canvas.width).toBe(960);
    expect(engine.canvas.height).toBe(720);
  });

  test('按退出键暂停和继续，长按不连发，暂停期间的移动不会带入下一帧', async () => {
    await startLevel();
    const pause = jest.fn();
    const resume = jest.fn();
    engine.setPauseCallback(pause);
    engine.setResumeCallback(resume);
    const update = jest.spyOn(engine.levelManager, 'update');

    pressKey('ArrowRight');
    pressKey('Escape');
    pressKey('Escape', true);
    pressKey('ArrowDown');
    engine._update();
    expect(engine.isPaused).toBe(true);
    expect(update).not.toHaveBeenCalled();
    expect(pause).toHaveBeenCalledTimes(1);
    expect(pressKey('Enter')).toBe(true);

    window.dispatchEvent(new KeyboardEvent('keyup', { code: 'Escape' }));
    pressKey('Escape');
    expect(resume).toHaveBeenCalledTimes(1);
    expect(engine.isPaused).toBe(false);
    engine._update();
    expect(engine.levelManager.playerGrid).toEqual({ col: 1, row: 1 });
    pressKey('ArrowRight');
    engine._update();
    expect(engine.levelManager.playerGrid).toEqual({ col: 2, row: 1 });
  });

  test('从暂停菜单重玩本关，重新加载玩家并恢复键盘输入', async () => {
    await startLevel(1);
    const level = engine.levelManager;
    const oldPlayer = level.player;
    const oldStack = engine.sceneManager.getSceneStack();
    engine.pause();
    await engine.sceneManager.changeScene('game', { levelIndex: 1 }, { type: 'none' });
    expect(engine.sceneManager.getSceneStack()).toEqual(oldStack);
    expect(level.player).not.toBe(oldPlayer);
    expect(level.currentLevelIndex).toBe(1);
    expect(engine.isPaused).toBe(false);
    pressKey('ArrowRight');
    engine._update();
    expect(level.playerGrid).toEqual({ col: 2, row: 1 });
  });

  test('页面进入后台自动暂停，返回后等待玩家主动继续', async () => {
    await startLevel();
    const hidden = jest.spyOn(document, 'hidden', 'get').mockReturnValue(true);
    document.dispatchEvent(new Event('visibilitychange'));
    expect(engine.isPaused).toBe(true);
    expect(engine.levelManager.getGameState().isPaused).toBe(true);
    hidden.mockReturnValue(false);
    document.dispatchEvent(new Event('visibilitychange'));
    expect(engine.isPaused).toBe(true);
    engine.resume();
    expect(engine.levelManager.getGameState().isPaused).toBe(false);
  });

  test('暂停后退回菜单不再更新上一关，重新选关时恢复操作', async () => {
    await startLevel();
    const update = jest.spyOn(engine.levelManager, 'update');
    engine.pause();
    await engine.sceneManager.goToMainMenu();
    expect(engine.sceneManager.getSceneStack()).toHaveLength(0);
    expect(pressKey('Escape')).toBe(true);
    expect(engine.isPaused).toBe(false);
    engine._update();
    expect(update).not.toHaveBeenCalled();

    await engine.sceneManager.changeScene('game', { levelIndex: 1 }, { type: 'none' });
    engine._update();
    expect(update).toHaveBeenCalledTimes(1);
    expect(engine.isLevelActive()).toBe(true);
  });

  test.each(['_completeLevel', '_failLevel'])('关卡结算后不再拦截键盘或推进关卡，重试时恢复操作（%s）', async finish => {
    await startLevel();
    const level = engine.levelManager;
    const update = jest.spyOn(level, 'update');
    pressKey('ArrowRight');
    level[finish]();
    expect(engine.isLevelActive()).toBe(false);
    expect(pressKey('Escape')).toBe(true);
    expect(pressKey('Space')).toBe(true);
    expect(engine.isPaused).toBe(false);
    engine._update();
    expect(update).not.toHaveBeenCalled();

    await level.loadLevel(0);
    engine._update();
    expect(level.playerGrid).toEqual({ col: 1, row: 1 });
    expect(pressKey('ArrowRight')).toBe(false);
    engine._update();
    expect(level.playerGrid).toEqual({ col: 2, row: 1 });
  });

  test('无法加载的关卡向调用方报告错误，并保留原场景', async () => {
    await engine.init({ loadAssets: false, initialScene: 'mainMenu' });
    engine.start();
    const start = engine.sceneManager.changeScene('game', { levelIndex: -1 }, { type: 'none' });
    await expect(start).rejects.toThrow('无法加载关卡');
    expect(engine.sceneManager.isInScene('mainMenu')).toBe(true);
    expect(engine.sceneManager.isTransitioning).toBe(false);
    expect(engine.inputManager.isEnabled).toBe(false);
  });
});
