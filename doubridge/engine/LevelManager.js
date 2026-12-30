import { GameGlobal } from './ns.js';
(function () {
var Player = GameGlobal.Player;

class LevelManager {
  constructor() {
    this.currentLevel = null;
    this.currentLevelIndex = 0;
    this.levels = [];
    this.worlds = {};

    this.isLevelLoaded = false;
    this.isLevelCompleted = false;
    this.isLevelFailed = false;
    this.levelElapsedTime = 0;

    this.entities = [];
    this.player = null;
    this.diamonds = [];
    this.obstacles = [];
    this.enemies = [];
    this.items = [];

    this.enemyManager = null;
    this.gameState = null;
    this.onLevelLoad = null;
    this.onLevelComplete = null;
    this.onLevelFail = null;

    this.grid = [];
    this.tileSize = 64;
    this.gridCols = 20;
    this.gridRows = 15;
    this.playerGrid = { col: 1, row: 1 };
    this.playerStartGrid = { col: 1, row: 1 };
    this.exitGrid = { col: 18, row: 1 };
    this.moveCooldown = 0;
    this.rockTimer = 0;
    this.enemyTimer = 0;
    this.message = '';
    this.messageTimer = 0;
    this.camera = {
      x: 0,
      y: 0,
      targetX: 0,
      targetY: 0,
      initialized: false,
    };
    this.cameraFollowStrength = 0.28;

    this._loadLevelData();
  }

  _loadLevelData() {
    this._createSampleLevels();
  }

  _createSampleLevels() {
    // 地图中 # 是墙，. 是泥土，空格是通道；P 为起点，E 为出口。
    // D 是钻石，R 是巨石，S 是蛇，H 是锤子，K 是钥匙，G 是闸门。
    this.worlds.angkor_wat = {
      name: '吴哥窟',
      description: '穿过遗迹中的土层，避开蛇与落石。',
      levels: [
        this._buildLevel({
          id: 1,
          name: '吴哥窟 · 遗迹入口',
          world: 'angkor_wat',
          timeLimit: 300000,
          map: [
            '####################',
            '#P.D.R....D...E....#',
            '#.###.######.###...#',
            '#...#....D...#.....#',
            '###.#.#######.#.####',
            '#...#...R.....#....#',
            '#.#####.#####.###..#',
            '#.....#...S...#....#',
            '#.D.#.###.###.#.D..#',
            '#...#.....R...#....#',
            '#.###.#######.#.#..#',
            '#.....H...D.....#..#',
            '#.###########.###..#',
            '#..................#',
            '####################',
          ],
        }),
        this._buildLevel({
          id: 2,
          name: '吴哥窟 · 秘密通道',
          world: 'angkor_wat',
          timeLimit: 360000,
          map: [
            '####################',
            '#P..D....R....D..E#',
            '#.######.#####.##.#',
            '#....H...#...D....#',
            '####.###.#.#####.##',
            '#D...#...#.....#..#',
            '#.##.#.#####.###..#',
            '#....#...S...R....#',
            '#.######.#####.####',
            '#......D.....#....#',
            '###.########.#.##.#',
            '#....R....D...#...#',
            '#.#############.#.#',
            '#...............#.#',
            '####################',
          ],
        }),
      ],
    };

    this.worlds.bavaria = {
      name: '巴伐利亚',
      description: '在地牢狭道中推开巨石，寻找出口。',
      levels: [
        this._buildLevel({
          id: 3,
          name: '巴伐利亚 · 地牢大门',
          world: 'bavaria',
          timeLimit: 390000,
          map: [
            '####################',
            '#P..D....R....E...#',
            '#.###.###########.#',
            '#...#....H....D...#',
            '###.#.####.#####.##',
            '#...#....#.....#..#',
            '#.######.#.###.#..#',
            '#....D...#..S..#..#',
            '#.########.###.#.##',
            '#......R.....#....#',
            '###.######.###.##.#',
            '#....D......R.....#',
            '#.###############.#',
            '#................D#',
            '####################',
          ],
        }),
      ],
    };

    this.worlds.tibet = {
      name: '西藏雪洞',
      description: '沿冰封回廊探路，留意头顶的巨石。',
      levels: [
        this._buildLevel({
          id: 4,
          name: '西藏雪洞 · 冰封回廊',
          world: 'tibet',
          timeLimit: 420000,
          map: [
            '####################',
            '#P....D......R.E..#',
            '#.#######.#####.#.#',
            '#.....H...#...D.#.#',
            '###.#####.#.###.#.#',
            '#...#.....#...#...#',
            '#.#.#.#######.###.#',
            '#.#...D..S....#...#',
            '#.###########.#.###',
            '#....R.....D..#...#',
            '####.#######.###..#',
            '#....#.....R......#',
            '#.##.#.##########.#',
            '#D.................#',
            '####################',
          ],
        }),
      ],
    };

    // 新世界追加在末尾，已有存档按关卡下标读取。
    this.worlds.mine = {
      name: '熔岩矿井',
      description: '寻找钥匙，一把钥匙只能打开一道闸门。',
      levels: [
        this._buildLevel({
          id: 5,
          name: '熔岩矿井 · 赤铜闸门',
          world: 'mine',
          timeLimit: 420000,
          map: [
            '####################',
            '#P.D....#.....D...E#',
            '#.###.#.#.###.###..#',
            '#...#.#..G..#...#..#',
            '###.#.####.####.#..#',
            '#D..#.H.#...D.#..R.#',
            '#.#.###.#.###.#.#.##',
            '#.#...R.#.. S ..#..#',
            '#.###.#.#.#######..#',
            '#K..#.#.#.....R...D#',
            '###.#.#.#####.###..#',
            '#...#...#...#...#..#',
            '#.#####.#.#####.#..#',
            '#....D..#D.........#',
            '####################',
          ],
        }),
        this._buildLevel({
          id: 6,
          name: '熔岩矿井 · 双锁深井',
          world: 'mine',
          timeLimit: 480000,
          map: [
            '####################',
            '#P..D.#...D.#..D..E#',
            '#.##..#.#.#.#.####.#',
            '#....H#.#.#.#.#..#.#',
            '####.##.#.###.#R.#.#',
            '#K.R..#.#...#.#..#.#',
            '#####.#.###.#.#.##.#',
            '#...#.#...#.#D. S..#',
            '#.#.#.###.#.##.#.#.#',
            '#.#..DG..R..#....#.#',
            '#.###.#.#.###.####.#',
            '#..S..#D..#.G...R..#',
            '#.###.#.###.###.##.#',
            '#D....#....K#....D.#',
            '####################',
          ],
        }),
      ],
    };

    Object.values(this.worlds).forEach(world => {
      this.levels.push(...world.levels);
    });
  }

  _buildLevel(data) {
    const tileSize = data.tileSize || 64;
    const normalizedWidth = Math.max(...data.map.map(row => row.length));
    const grid = this._normalizeMap(data.map, normalizedWidth);
    const width = grid[0].length * tileSize;
    const height = grid.length * tileSize;
    const targetDiamonds = grid.reduce((total, row) => {
      return total + Array.from(row).filter(tile => tile === 'D').length;
    }, 0);

    return {
      ...data,
      width,
      height,
      grid,
      targetDiamonds,
      tileSize,
    };
  }

  _normalizeMap(rows, width) {
    return rows.map((row, index) => {
      if (row.length === width) return row;

      if (row.length < width && row.endsWith('#')) {
        return `${row.slice(0, -1)}${'.'.repeat(width - row.length)}#`;
      }

      throw new Error(`地图第 ${index + 1} 行宽度应为 ${width}，实际为 ${row.length}`);
    });
  }

  async loadLevel(levelIndex) {
    if (!Number.isInteger(levelIndex) || levelIndex < 0 || levelIndex >= this.levels.length) {
      console.error(`无效的关卡编号 ${levelIndex}`);
      return false;
    }

    try {
      this._clearCurrentLevel();

      this.currentLevelIndex = levelIndex;
      this.currentLevel = this.levels[levelIndex];
      this.tileSize = this.currentLevel.tileSize;
      this.gridRows = this.currentLevel.grid.length;
      this.gridCols = this.currentLevel.grid[0].length;
      this.grid = this.currentLevel.grid.map(row => Array.from(row));

      this._parseGridObjects();
      this._createPlayer();
      this._refreshEntities();

      this.isLevelLoaded = true;
      this.isLevelCompleted = false;
      this.isLevelFailed = false;
      this.levelElapsedTime = 0;
      this.moveCooldown = 0;
      this.rockTimer = 0;
      this.enemyTimer = 0;
      this.message = this.currentLevel.world === 'mine'
        ? '拾取钥匙，走向闸门即可开锁'
        : '收齐钻石，再前往出口';
      this.messageTimer = 2600;
      this.camera = {
        x: 0,
        y: 0,
        targetX: 0,
        targetY: 0,
        initialized: false,
      };

      if (this.onLevelLoad) {
        this.onLevelLoad(this.currentLevel);
      }

      return true;
    } catch (error) {
      console.error('关卡加载失败', error);
      console.error(error.stack);
      return false;
    }
  }

  _parseGridObjects() {
    for (let row = 0; row < this.gridRows; row++) {
      for (let col = 0; col < this.gridCols; col++) {
        const tile = this.grid[row][col];

        if (tile === 'P') {
          this.playerStartGrid = { col, row };
          this.playerGrid = { col, row };
          this.grid[row][col] = ' ';
        } else if (tile === 'D') {
          this.diamonds.push(this._makeGridObject('diamond', col, row, { value: 100 }));
          this.grid[row][col] = ' ';
        } else if (tile === 'R') {
          this.obstacles.push(this._makeGridObject('boulder', col, row, { obstacleType: 'rock' }));
        } else if (tile === 'S') {
          this.enemies.push(this._makeGridObject('snake', col, row, { direction: 1 }));
          this.grid[row][col] = ' ';
        } else if (tile === 'H' || tile === 'K') {
          const itemType = tile === 'H' ? 'hammer' : 'key';
          this.items.push(this._makeGridObject(itemType, col, row, {
            itemType,
            name: tile === 'H' ? '锤子' : '钥匙',
            quantity: 1,
          }));
          this.grid[row][col] = ' ';
        } else if (tile === 'E') {
          this.exitGrid = { col, row };
        }
      }
    }
  }

  _createPlayer() {
    const start = this.playerStartGrid;
    const playerSize = Math.floor(this.tileSize * 0.66);
    const x = this._gridToPixelX(start.col, playerSize);
    const y = this._gridToPixelY(start.row, playerSize);

    if (Player) {
      this.player = new Player(x, y);
      this.player.init();
    } else {
      this.player = this._makeFallbackPlayer(x, y);
    }

    const difficulty = (GameGlobal.StorageUtils == null ? undefined : GameGlobal.StorageUtils.get('setting_difficulty', 'normal'));
    const healthByDifficulty = { easy: 5, normal: 3, hard: 1 };
    const maxHealth = healthByDifficulty[difficulty] || healthByDifficulty.normal;
    this.player.maxHealth = maxHealth;
    this.player.health = maxHealth;
    this.player.width = playerSize;
    this.player.height = playerSize;
    this.player.gridCol = start.col;
    this.player.gridRow = start.row;
    this.player.totalDiamonds = this.currentLevel.targetDiamonds;
    this.player.diamondsCollected = 0;
    this.player.score = 0;
    this.player.keys = 0;
    this.player.inventory = [];
    this.player.selectedItemIndex = 0;
    this.player.maxInventorySize = this.player.maxInventorySize || 8;
    this.player.energy = this.player.energy || 100;
    this.player.maxEnergy = this.player.maxEnergy || 100;
    this.player.facingDirection = 'right';
    this.player.invulnerable = false;
    this.player.invulnerabilityTimer = 0;
  }

  _makeFallbackPlayer(x, y) {
    return {
      x,
      y,
      width: 32,
      height: 32,
      health: 3,
      maxHealth: 3,
      score: 0,
      diamondsCollected: 0,
      totalDiamonds: 0,
      keys: 0,
      inventory: [],
      selectedItemIndex: 0,
      maxInventorySize: 8,
      energy: 100,
      maxEnergy: 100,
      isActive: true,
      isVisible: true,
      isDead: false,
      getHealthPercentage() {
        return this.health / this.maxHealth;
      },
      getEnergyPercentage() {
        return this.energy / this.maxEnergy;
      },
      getPlayerState() {
        return { ...this };
      },
      selectItem(index) {
        if (index >= 0 && index < this.inventory.length) this.selectedItemIndex = index;
      },
      addItem(item) {
        this.inventory.push(item);
        return true;
      },
    };
  }

  initEnemyManager(enemyManager) {
    this.enemyManager = enemyManager;
    if (this.gameState && this.enemyManager) {
      this.enemyManager.setGameState(this.gameState);
    }
  }

  setGameState(gameState) {
    this.gameState = gameState;
    if (this.enemyManager) {
      this.enemyManager.setGameState(gameState);
    }
  }

  getGameState() {
    return this.gameState;
  }

  _canAct() {
    return this.isLevelLoaded && !this.isLevelCompleted && !this.isLevelFailed
      && !this.player.isDead && !(this.gameState && this.gameState.isPaused);
  }

  update(deltaTime) {
    if (!this._canAct()) return;

    // 只累计正在游玩的帧，暂停和切出游戏时不消耗时限。
    this.levelElapsedTime += deltaTime;
    if (this.currentLevel.timeLimit && this.levelElapsedTime >= this.currentLevel.timeLimit) {
      this._failLevel('time_limit');
      return;
    }
    this.moveCooldown = Math.max(0, this.moveCooldown - deltaTime);
    this.rockTimer += deltaTime;
    this.enemyTimer += deltaTime;
    this.messageTimer = Math.max(0, this.messageTimer - deltaTime);

    this._updatePlayerStatus(deltaTime);
    this._handleInput();
    if (!this._canAct()) return;

    if (this.rockTimer >= 240) {
      this.rockTimer %= 240;
      this._updateBoulders();
    }

    if (this._canAct() && this.enemyTimer >= 430) {
      this.enemyTimer %= 430;
      this._updateEnemies();
    }
  }

  _updatePlayerStatus(deltaTime) {
    if (!this.player) return;

    if (this.player.invulnerable) {
      this.player.invulnerabilityTimer -= deltaTime;
      if (this.player.invulnerabilityTimer <= 0) {
        this.player.invulnerable = false;
        this.player.invulnerabilityTimer = 0;
      }
    }
  }

  _handleInput() {
    const input = (this.gameState == null ? undefined : this.gameState.inputManager);
    if (!input) return;

    if (this._isInputActive(input, 'Digit1')) {
      this.player.selectItem != null && this.player.selectItem(0);
    }

    if (this._isInputActive(input, 'Space')) {
      this.useSelectedTool();
      return;
    }

    const direction = this._readMoveDirection(input);
    if (direction) {
      this.movePlayer(direction.dx, direction.dy);
      this.moveCooldown = 135;
    }
  }

  _readMoveDirection(input) {
    if (this._isInputActive(input, 'ArrowUp') || this._isInputActive(input, 'KeyW')) return { dx: 0, dy: -1 };
    if (this._isInputActive(input, 'ArrowDown') || this._isInputActive(input, 'KeyS')) return { dx: 0, dy: 1 };
    if (this._isInputActive(input, 'ArrowLeft') || this._isInputActive(input, 'KeyA')) return { dx: -1, dy: 0 };
    if (this._isInputActive(input, 'ArrowRight') || this._isInputActive(input, 'KeyD')) return { dx: 1, dy: 0 };
    return null;
  }

  _isInputActive(input, code) {
    // 短按立即响应，只有持续按住才需要等待下一步。
    return (input.isKeyPressed != null && input.isKeyPressed(code)) || (this.moveCooldown <= 0 && input.isKeyDown(code));
  }

  movePlayer(dx, dy) {
    if (!this._canAct() || !Number.isInteger(dx) || !Number.isInteger(dy)
      || Math.abs(dx) + Math.abs(dy) !== 1) return false;

    const targetCol = this.playerGrid.col + dx;
    const targetRow = this.playerGrid.row + dy;
    const targetTile = this._getTile(targetCol, targetRow);

    if (dx < 0) this.player.facingDirection = 'left';
    if (dx > 0) this.player.facingDirection = 'right';
    if (dy < 0) this.player.facingDirection = 'up';
    if (dy > 0) this.player.facingDirection = 'down';

    if (targetTile === null || targetTile === '#') {
      this._setMessage('这里是石墙，试试绕路');
      return false;
    }

    if (targetTile === 'R') {
      if (dy === 0 && this._pushBoulder(targetCol, targetRow, dx)) {
        this._setPlayerGridPosition(targetCol, targetRow);
        return true;
      }

      const firstRock = this.currentLevel.id === 1 && targetCol === 5 && targetRow === 1;
      this._setMessage(firstRock && !this.player.inventory.length
        ? '回到起点，向下挖土找到锤子'
        : '横推到空地，或用锤子敲碎巨石');
      return false;
    }

    if (targetTile === 'E' && !this._isExitUnlocked()) {
      this._setMessage(`还差 ${this.player.totalDiamonds - this.player.diamondsCollected} 颗钻石`);
      return false;
    }

    if (targetTile === 'G') {
      if (this.player.keys === 0) {
        this._setMessage('闸门上锁了，先去找钥匙');
        return false;
      }
      this.player.keys--;
      this._setTile(targetCol, targetRow, ' ');
      this._setMessage('已用一把钥匙打开闸门');
      GameGlobal.audioManager != null && GameGlobal.audioManager.playSFX != null && GameGlobal.audioManager.playSFX('gate.wav', 0.7);
    }

    if (targetTile === '.') {
      this._setTile(targetCol, targetRow, ' ');
      this.player.score += 1;
    }

    this._setPlayerGridPosition(targetCol, targetRow);
    this._collectObjectsAt(targetCol, targetRow);

    if (targetTile === 'E' && this._isExitUnlocked()) {
      this._completeLevel();
    }

    return true;
  }

  _pushBoulder(col, row, dx) {
    const nextCol = col + dx;
    const nextRow = row;

    if (!this._isClearPassage(nextCol, nextRow)) return false;

    const boulder = this._findBoulderAt(col, row);
    if (!boulder) return false;

    this._setTile(col, row, ' ');
    this._setTile(nextCol, nextRow, 'R');
    boulder.col = nextCol;
    boulder.row = nextRow;
    boulder.falling = false;
    this._syncObjectPixel(boulder);
    this._setMessage('已推开巨石');
    return true;
  }

  useSelectedTool() {
    if (!this._canAct()) return false;
    const used = this._useSelectedTool();
    if (used) {
      this.moveCooldown = 160;
    }
    return used;
  }

  _useSelectedTool() {
    const selected = (this.player.inventory == null ? undefined : this.player.inventory[this.player.selectedItemIndex]);
    if (!selected || selected.type !== 'hammer') {
      this._setMessage('先去拾取锤子');
      return false;
    }

    const offsets = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };
    const [dx, dy] = offsets[this.player.facingDirection];
    const targetCol = this.playerGrid.col + dx;
    const targetRow = this.playerGrid.row + dy;
    const tile = this._getTile(targetCol, targetRow);

    if (tile === 'R') {
      const boulder = this._findBoulderAt(targetCol, targetRow);
      if (boulder) {
        boulder.isActive = false;
        boulder.isDead = true;
      }
      this._setTile(targetCol, targetRow, ' ');
      this.player.score += 25;
      this._setMessage('巨石已敲碎');
      GameGlobal.audioManager != null && GameGlobal.audioManager.playSFX != null && GameGlobal.audioManager.playSFX('break.wav', 0.7);
      return true;
    }

    if (tile === '.') {
      this._setTile(targetCol, targetRow, ' ');
      this.player.score += 1;
      return true;
    }

    this._setMessage('请面向泥土或巨石挥锤');
    return false;
  }

  _collectObjectsAt(col, row) {
    const diamond = this.diamonds.find(item => item.col === col && item.row === row && !item.isCollected);
    if (diamond) {
      diamond.isCollected = true;
      diamond.isActive = false;
      diamond.isDead = true;
      this.player.diamondsCollected++;
      this.player.score += diamond.value;

      if (GameGlobal.audioManager) {
        GameGlobal.audioManager.playSFX != null && GameGlobal.audioManager.playSFX('collect_diamond.wav', 0.7);
      }

      if (this._isExitUnlocked()) {
        this._setMessage('钻石已集齐，快去出口');
      }
    }

    const item = this.items.find(entry => entry.col === col && entry.row === row && entry.isActive);
    if (item) {
      item.isActive = false;
      item.isDead = true;
      if (item.itemType === 'key') {
        this.player.keys++;
        this._setMessage('已拾取钥匙，走向闸门即可开锁');
        GameGlobal.audioManager != null && GameGlobal.audioManager.playSFX != null && GameGlobal.audioManager.playSFX('key.wav', 0.7);
      } else {
        this.player.addItem != null && this.player.addItem({
          type: item.itemType,
          itemType: item.itemType,
          name: item.name,
          quantity: item.quantity || 1,
          cooldown: 0,
          use: () => true,
        });
        GameGlobal.audioManager != null && GameGlobal.audioManager.playSFX != null && GameGlobal.audioManager.playSFX('hammer.wav', 0.6);
        this._setMessage(`已拾取${item.name}`);
      }
    }

    const enemy = this.enemies.find(entry => entry.col === col && entry.row === row && entry.isActive);
    if (enemy) {
      this._damagePlayer(1, 'enemy');
    }
  }

  _updateBoulders() {
    const activeBoulders = this.obstacles
      .filter(boulder => boulder.isActive && !boulder.isDead)
      .sort((a, b) => b.row - a.row);

    activeBoulders.forEach(boulder => {
      if (!this._canAct()) return;
      const belowCol = boulder.col;
      const belowRow = boulder.row + 1;

      if (this._isPlayerAt(belowCol, belowRow)) {
        // 只有已经下落的巨石才会砸伤玩家，静止的巨石可从下方敲碎。
        if (boulder.falling) this._damagePlayer(1, 'boulder');
        boulder.falling = false;
        return;
      }

      if (!this._isClearPassage(belowCol, belowRow)) {
        boulder.falling = false;
        return;
      }

      boulder.falling = true;
      this._setTile(boulder.col, boulder.row, ' ');
      this._setTile(belowCol, belowRow, 'R');
      boulder.col = belowCol;
      boulder.row = belowRow;
      this._syncObjectPixel(boulder);
    });
  }

  _updateEnemies() {
    this.enemies.forEach(enemy => {
      if (!this._canAct() || !enemy.isActive || enemy.isDead) return;

      if (this._isPlayerAt(enemy.col, enemy.row)) {
        this._damagePlayer(1, 'enemy');
        return;
      }

      const nextCol = enemy.col + enemy.direction;
      const nextRow = enemy.row;

      if (this._isClearPassage(nextCol, nextRow)) {
        enemy.col = nextCol;
        this._syncObjectPixel(enemy);
        if (this._isPlayerAt(nextCol, nextRow)) this._damagePlayer(1, 'enemy');
      } else {
        enemy.direction *= -1;
      }
    });
  }

  render(ctx) {
    if (!this.isLevelLoaded) return;

    const canvasWidth = this.viewportWidth || (ctx.canvas == null ? undefined : ctx.canvas.width) || this.currentLevel.width;
    const canvasHeight = this.viewportHeight || (ctx.canvas == null ? undefined : ctx.canvas.height) || this.currentLevel.height;
    this._updateCamera(canvasWidth, canvasHeight);

    ctx.save();
    ctx.translate(-Math.round(this.camera.x), -Math.round(this.camera.y));
    GameGlobal.TileArt.render(ctx, this);
    ctx.restore();
  }

  _updateCamera(viewportWidth, viewportHeight) {
    if (!this.player || !this.currentLevel) return;

    const playerCenterX = this.player.x + this.player.width / 2;
    const playerCenterY = this.player.y + this.player.height / 2;
    const maxX = Math.max(0, this.currentLevel.width - viewportWidth);
    const maxY = Math.max(0, this.currentLevel.height - viewportHeight);

    this.camera.targetX = this._clamp(playerCenterX - viewportWidth / 2, 0, maxX);
    this.camera.targetY = this._clamp(playerCenterY - viewportHeight / 2, 0, maxY);

    if (!this.camera.initialized) {
      this.camera.x = this.camera.targetX;
      this.camera.y = this.camera.targetY;
      this.camera.initialized = true;
      return;
    }

    this.camera.x += (this.camera.targetX - this.camera.x) * this.cameraFollowStrength;
    this.camera.y += (this.camera.targetY - this.camera.y) * this.cameraFollowStrength;
  }

  _damagePlayer(amount, source) {
    if (!this._canAct() || this.player.invulnerable) return;

    this.player.health = Math.max(0, this.player.health - amount);
    this.player.invulnerable = true;
    this.player.invulnerabilityTimer = 900;

    if (GameGlobal.audioManager) {
      GameGlobal.audioManager.playSFX != null && GameGlobal.audioManager.playSFX('player_hurt.wav', 0.8);
    }

    if (this.player.health <= 0) {
      this.player.isDead = true;
      this.player.isActive = false;
      this._failLevel(source || 'damage');
      return;
    }

    this._setMessage(source === 'boulder' ? '被落石砸中，已回到起点' : '被蛇咬伤，已回到起点');
    this._setPlayerGridPosition(this.playerStartGrid.col, this.playerStartGrid.row);
  }

  _completeLevel() {
    if (!this._canAct()) return;

    this.isLevelCompleted = true;

    if (GameGlobal.audioManager) {
      GameGlobal.audioManager.playSFX != null && GameGlobal.audioManager.playSFX('level_complete.wav', 0.8);
    }

    if (this.onLevelComplete) {
      this.onLevelComplete({
        level: this.currentLevel,
        score: this.player.score,
        time: this.levelElapsedTime,
        diamonds: this.player.diamondsCollected,
      });
    }
  }

  _failLevel(reason = 'failed') {
    if (this.isLevelCompleted || this.isLevelFailed) return;

    this.isLevelFailed = true;

    if (this.onLevelFail) {
      this.onLevelFail({
        level: this.currentLevel,
        reason,
      });
    }
  }

  _isExitUnlocked() {
    return (this.player == null ? undefined : this.player.diamondsCollected) >= (this.currentLevel == null ? undefined : this.currentLevel.targetDiamonds);
  }

  _setPlayerGridPosition(col, row) {
    this.playerGrid = { col, row };
    this.player.gridCol = col;
    this.player.gridRow = row;
    this.player.x = this._gridToPixelX(col, this.player.width || 32);
    this.player.y = this._gridToPixelY(row, this.player.height || 32);
  }

  _makeGridObject(type, col, row, extra = {}) {
    const object = {
      id: `${type}_${col}_${row}_${Math.random().toString(36).slice(2, 8)}`,
      type,
      col,
      row,
      x: col * this.tileSize,
      y: row * this.tileSize,
      width: this.tileSize,
      height: this.tileSize,
      isActive: true,
      isVisible: true,
      isDead: false,
      isCollidable: true,
      isCollected: false,
      ...extra,
      getBounds() {
        return { x: this.x, y: this.y, width: this.width, height: this.height };
      },
      getCollisionBounds() {
        return { x: this.x, y: this.y, width: this.width, height: this.height };
      },
      getCenter() {
        return { x: this.x + this.width / 2, y: this.y + this.height / 2 };
      },
      getDistance(other) {
        const a = this.getCenter();
        const b = other.getCenter ? other.getCenter() : {
          x: other.x + other.width / 2,
          y: other.y + other.height / 2,
        };
        return Math.hypot(a.x - b.x, a.y - b.y);
      },
    };

    return object;
  }

  _refreshEntities() {
    this.entities = [
      ...this.diamonds,
      ...this.obstacles,
      ...this.items,
      ...this.enemies,
    ];
  }

  _syncObjectPixel(object) {
    object.x = object.col * this.tileSize;
    object.y = object.row * this.tileSize;
  }

  _gridToPixelX(col, width) {
    return col * this.tileSize + Math.floor((this.tileSize - width) / 2);
  }

  _gridToPixelY(row, height) {
    return row * this.tileSize + Math.floor((this.tileSize - height) / 2);
  }

  _getTile(col, row) {
    if (col < 0 || row < 0 || col >= this.gridCols || row >= this.gridRows) {
      return null;
    }
    return this.grid[row][col];
  }

  _setTile(col, row, tile) {
    if (this._getTile(col, row) === null) return;
    this.grid[row][col] = tile;
  }

  _findBoulderAt(col, row) {
    return this.obstacles.find(boulder => {
      return boulder.col === col && boulder.row === row && boulder.isActive && !boulder.isDead;
    });
  }

  _isPlayerAt(col, row) {
    return this.playerGrid.col === col && this.playerGrid.row === row;
  }

  _isClearPassage(col, row) {
    if (this._getTile(col, row) !== ' ') return false;
    // 留出复活位置，避免落石和巡逻的蛇堵死起点。
    if (col === this.playerStartGrid.col && row === this.playerStartGrid.row) return false;
    if (this.diamonds.some(item => item.col === col && item.row === row && !item.isCollected)) return false;
    if (this.items.some(item => item.col === col && item.row === row && item.isActive)) return false;
    if (this.enemies.some(item => item.col === col && item.row === row && item.isActive)) return false;
    return true;
  }

  _setMessage(message) {
    this.message = message;
    this.messageTimer = 1800;
  }

  _clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  showExitDirection() {
    if (!this.player || !this.currentLevel) return;
    this._setMessage(`出口在第 ${this.exitGrid.col + 1} 列，第 ${this.exitGrid.row + 1} 行`);
  }

  getNearbyObstacles(player, range) {
    return this.obstacles.filter(obstacle => {
      return obstacle.isActive && !obstacle.isDead && obstacle.getDistance(player) <= range;
    });
  }

  getNearbyEnemies(player, range) {
    return this.enemies.filter(enemy => {
      return enemy.isActive && !enemy.isDead && enemy.getDistance(player) <= range;
    });
  }

  getObjectsByType(type) {
    if (type === 'diamond') {
      return this.diamonds.filter(diamond => !diamond.isCollected && !diamond.isDead);
    }

    if (type === 'enemy') {
      return this.enemies.filter(enemy => enemy.isActive && !enemy.isDead);
    }

    if (type === 'item') {
      return this.items.filter(item => item.isActive && !item.isDead);
    }

    if (type === 'rock' || type === 'boulder') {
      return this.obstacles.filter(obstacle => obstacle.isActive && !obstacle.isDead);
    }

    return [];
  }

  getGrappleTargets(player, range) {
    return [...this.items, ...this.diamonds].filter(target => {
      return target.isActive && !target.isDead && target.getDistance(player) <= range;
    });
  }

  getEnemiesInRange(area) {
    return this.enemies.filter(enemy => this._objectIntersectsArea(enemy, area));
  }

  getObstaclesInRange(area) {
    return this.obstacles.filter(obstacle => this._objectIntersectsArea(obstacle, area));
  }

  _objectIntersectsArea(object, area) {
    if (!object.isActive || object.isDead) return false;

    return (
      object.x < area.x + area.width &&
      object.x + object.width > area.x &&
      object.y < area.y + area.height &&
      object.y + object.height > area.y
    );
  }

  addReward(reward) {
    if (!reward) return null;

    const col = Math.floor((reward.x || 0) / this.tileSize);
    const row = Math.floor((reward.y || 0) / this.tileSize);
    const item = this._makeGridObject(reward.type || 'hammer', col, row, {
      itemType: reward.type || 'hammer',
      name: reward.name || '奖励',
      quantity: reward.quantity || 1,
    });

    this.items.push(item);
    this._refreshEntities();
    return item;
  }

  _clearCurrentLevel() {
    this.entities = [];
    this.diamonds = [];
    this.obstacles = [];
    this.enemies = [];
    this.items = [];
    this.player = null;
    this.grid = [];
    this.isLevelLoaded = false;
    this.isLevelCompleted = false;
    this.isLevelFailed = false;
  }

  clearAllEnemies() {
    this.enemies = [];
    if (this.enemyManager) {
      this.enemyManager.clearAllEnemies();
    }
  }

  getCurrentLevelInfo() {
    if (!this.currentLevel) return null;

    return {
      level: this.currentLevel,
      index: this.currentLevelIndex,
      isLoaded: this.isLevelLoaded,
      isCompleted: this.isLevelCompleted,
      isFailed: this.isLevelFailed,
      elapsedTime: this.levelElapsedTime,
      playerState: this.player ? this.player.getPlayerState() : null,
      grid: {
        cols: this.gridCols,
        rows: this.gridRows,
        tileSize: this.tileSize,
        player: { ...this.playerGrid },
        exit: { ...this.exitGrid },
        camera: {
          x: Math.round(this.camera.x),
          y: Math.round(this.camera.y),
          targetX: Math.round(this.camera.targetX),
          targetY: Math.round(this.camera.targetY),
        },
      },
    };
  }

  getAvailableLevels() {
    return this.levels.map((level, index) => ({
      index,
      name: level.name,
      world: level.world,
      targetDiamonds: level.targetDiamonds,
      timeLimit: level.timeLimit,
    }));
  }
}

GameGlobal.LevelManager = LevelManager;
})();
