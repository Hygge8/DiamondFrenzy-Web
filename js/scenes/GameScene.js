(function () {
var Scene = window.Scene;

class GameScene extends Scene {
  constructor(gameEngine) {
    super();
    this.gameEngine = gameEngine;
    this.name = 'game';
  }

  async init(data = {}) {
    const level = this.gameEngine.levelManager;
    const levelIndex = data?.levelIndex ?? level.currentLevelIndex;
    if (!Number.isInteger(levelIndex) || !(await level.loadLevel(levelIndex))) {
      throw new Error(`无法加载关卡，索引为 ${levelIndex}`);
    }
    await super.init(data);
  }

  update(deltaTime) {}

  render(ctx) {
    if (this.gameEngine.levelManager) {
      this.gameEngine.levelManager.render(ctx);
    }
  }

  destroy() {}
}

window.GameScene = GameScene;
})();
