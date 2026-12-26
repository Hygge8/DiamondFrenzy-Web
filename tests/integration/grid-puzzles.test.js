const { loadGameScripts } = require('../helpers/load-game-scripts');

// 每条路线从出生点开始，数字为该方向步数，前缀“锤”表示先挥锤再走。
const routes = [
  '右2左2下2右2下2左2下3右上右3下4右10上3右下左下2左2上6左4锤左4上2右7上2左2右4',
  '右3左3下2右4左下2左3下4右2下2右锤右8上2左5右上2左2上2右2上4锤右6下2左右上2右3',
  '右4下4右3下2左7下2右2下2右2左4下2右16上4左上6左2右3上2左3',
  '右8下2左6下4右3左3上2左2下4右3下4左3上2右3上2锤右9上4左2上2右4上2',
  '下2右2下2左2下4右2下2左2下2右6上8左2上4左2右4下2右3下2右2左3下4右4下2右2下2左6右8上4右上2左上锤上5左3右4',
  '右3下2右左下2锤左3右4下8左4右4上4右3锤右上2左2上6右3左下4右2下4左2下2左2下2右4上2右4下2右2左2上2左2上2右上2左上6右5',
];

function walkRoute(level, route) {
  const directions = { 上: 'ArrowUp', 下: 'ArrowDown', 左: 'ArrowLeft', 右: 'ArrowRight' };
  let pressed = '';
  level.setGameState({
    inputManager: { isKeyPressed: code => code === pressed, isKeyDown: () => false },
  });

  // 每次短按后让落石、巡逻和倒计时继续运行，共推进 160 毫秒。
  function tap(code) {
    pressed = code;
    level.update(16);
    pressed = '';
    for (let frame = 1; frame < 10; frame++) level.update(16);
  }

  for (const [, hammer, direction, count] of route.matchAll(/(锤?)([上下左右])(\d*)/g)) {
    const code = directions[direction];
    if (hammer) {
      // 先面向挡路的巨石，再敲碎它。
      tap(code);
      tap('Space');
    }
    for (let step = 0; step < Number(count || 1); step++) tap(code);
  }
}

describe('格子谜题', () => {
  let level;

  beforeEach(() => {
    const { LevelManager } = loadGameScripts();
    level = new LevelManager();
  });

  async function loadMap(map) {
    level.levels = [level._buildLevel({ map, timeLimit: 30000 })];
    expect(await level.loadLevel(0)).toBe(true);
  }

  test.each(routes.map((route, index) => [index + 1, route]))('第 %i 关从起点可以无伤通关', async (number, route) => {
    expect(level.levels).toHaveLength(routes.length);
    expect(await level.loadLevel(number - 1)).toBe(true);
    level.onLevelComplete = jest.fn();
    walkRoute(level, route);
    expect(level.isLevelCompleted).toBe(true);
    expect(level.onLevelComplete).toHaveBeenCalledTimes(1);
    expect(level.player.diamondsCollected).toBe(level.currentLevel.targetDiamonds);
    expect(level.player.health).toBe(level.player.maxHealth);
    expect(level.player.keys).toBe(0);
    expect(level.grid.flat()).not.toContain('G');
    expect(level.movePlayer(-1, 0)).toBe(false);
    expect(level.useSelectedTool()).toBe(false);
  });

  test('一把钥匙只能开一道门，重复经过不扣钥匙，重玩恢复地图', async () => {
    await loadMap(['#########', '#KPG.GDE#', '#########']);
    expect(level.movePlayer(1, 0)).toBe(false);
    expect(level.movePlayer(-1, 0)).toBe(true);
    expect(level.player.keys).toBe(1);
    expect(level.player.inventory).toHaveLength(0);
    walkRoute(level, '右2');
    expect(level.player.keys).toBe(0);
    expect(level._getTile(3, 1)).toBe(' ');
    walkRoute(level, '左2右3');
    expect(level.playerGrid).toEqual({ col: 4, row: 1 });
    expect(level.movePlayer(1, 0)).toBe(false);
    await level.loadLevel(0);
    expect(level._getTile(3, 1)).toBe('G');
    expect(level.items[0].isActive).toBe(true);
  });

  test('暂停不耗时，超时后不能继续移动或挥锤', async () => {
    await loadMap(['#######', '#PH.DE#', '#######']);
    level.movePlayer(1, 0);
    level.update(100);
    level.setGameState({ isPaused: true });
    level.update(31000);
    expect(level.levelElapsedTime).toBe(100);
    expect(level.isLevelFailed).toBe(false);
    level.setGameState({ isPaused: false });
    level.onLevelFail = jest.fn();
    level.update(29900);
    level.update(100);
    expect(level.onLevelFail).toHaveBeenCalledTimes(1);
    expect(level.onLevelFail).toHaveBeenCalledWith(expect.objectContaining({ reason: 'time_limit' }));
    expect(level.useSelectedTool()).toBe(false);
    expect(level.movePlayer(1, 0)).toBe(false);
    expect(level._getTile(3, 1)).toBe('.');
  });

  test('静止巨石可以从下方敲碎，真正掉落的巨石会砸伤玩家', async () => {
    await loadMap(['########', '# R R  #', '#PH   E#', '#      #', '########']);
    level.movePlayer(1, 0);
    level.update(240);
    expect(level.player.health).toBe(3);
    expect(level.movePlayer(0, -1)).toBe(false);
    expect(level.useSelectedTool()).toBe(true);
    expect(level._getTile(2, 1)).toBe(' ');
    level.movePlayer(0, 1);
    level.movePlayer(1, 0);
    level.movePlayer(1, 0);
    level.update(240);
    expect(level.player.health).toBe(2);
    expect(level.playerGrid).toEqual(level.playerStartGrid);
  });

  test('横推巨石只能推入空地，不能覆盖钻石或跳格', async () => {
    await loadMap(['#######', '#PR DE#', '#######']);
    expect(level.movePlayer(2, 0)).toBe(false);
    expect(level.movePlayer(1, 0)).toBe(true);
    expect(level._getTile(3, 1)).toBe('R');
    expect(level.movePlayer(1, 0)).toBe(false);
    expect(level.diamonds[0].isCollected).toBe(false);
  });

  test('连按两次立即前进两格，按住方向键时限制移动速度', async () => {
    await loadMap(['#######', '#P..DE#', '#######']);
    const inputManager = {
      isKeyPressed: code => code === 'ArrowRight',
      isKeyDown: code => code === 'ArrowRight',
    };
    level.setGameState({ inputManager });
    level.update(16);
    level.update(16);
    inputManager.isKeyPressed = () => false;
    level.update(16);
    expect(level.playerGrid).toEqual({ col: 3, row: 1 });
    level.update(120);
    expect(level.player.diamondsCollected).toBe(1);
  });

  test('生命耗尽当帧即停止落石和移动', async () => {
    await loadMap(['#######', '#PS R #', '#   DE#', '#######']);
    level.player.health = 1;
    level.setGameState({
      inputManager: { isKeyPressed: code => code === 'ArrowRight', isKeyDown: () => false },
    });
    level.update(500);
    expect(level.isLevelFailed).toBe(true);
    expect(level.player.isDead).toBe(true);
    expect(level.movePlayer(1, 0)).toBe(false);
    expect(level._getTile(4, 1)).toBe('R');
  });
});
