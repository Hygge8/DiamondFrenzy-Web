"""Lower ES2020 optional operators used in the native port for Douyin's ES6 transpiler."""
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent / 'douyin'
REPLACEMENTS = {
    'src/MathUtils.js': [
        ('  static PI = Math.PI;\n',''),
        ('  static TWO_PI = Math.PI * 2;\n',''),
    ],
    'src/TileArt.js': [
        ('grid[y - 1]?.[x]', '(grid[y - 1] == null ? undefined : grid[y - 1][x])'),
        ('grid[y + 1]?.[x]', '(grid[y + 1] == null ? undefined : grid[y + 1][x])'),
        ('player.inventory?.[player.selectedItemIndex]?.type', '(player.inventory == null || player.inventory[player.selectedItemIndex] == null ? undefined : player.inventory[player.selectedItemIndex].type)'),
        ('level.grid[row]?.[col]', '(level.grid[row] == null ? undefined : level.grid[row][col])'),
    ],
    'src/LevelManager.js': [
        ("GameGlobal.StorageUtils?.get('setting_difficulty', 'normal')", "(GameGlobal.StorageUtils == null ? undefined : GameGlobal.StorageUtils.get('setting_difficulty', 'normal'))"),
        ('!this.gameState?.isPaused', '!(this.gameState && this.gameState.isPaused)'),
        ('this.gameState?.inputManager', '(this.gameState == null ? undefined : this.gameState.inputManager)'),
        ('this.player.selectItem?.(0)', 'this.player.selectItem != null && this.player.selectItem(0)'),
        ('input.isKeyPressed?.(code)', '(input.isKeyPressed != null && input.isKeyPressed(code))'),
        ('GameGlobal.audioManager?.playSFX?.(', 'GameGlobal.audioManager != null && GameGlobal.audioManager.playSFX != null && GameGlobal.audioManager.playSFX('),
        ('GameGlobal.audioManager.playSFX?.(', 'GameGlobal.audioManager.playSFX != null && GameGlobal.audioManager.playSFX('),
        ('this.player.inventory?.[this.player.selectedItemIndex]', '(this.player.inventory == null ? undefined : this.player.inventory[this.player.selectedItemIndex])'),
        ('this.player.addItem?.({', 'this.player.addItem != null && this.player.addItem({'),
        ('ctx.canvas?.width', '(ctx.canvas == null ? undefined : ctx.canvas.width)'),
        ('ctx.canvas?.height', '(ctx.canvas == null ? undefined : ctx.canvas.height)'),
        ('this.player?.diamondsCollected', '(this.player == null ? undefined : this.player.diamondsCollected)'),
        ('this.currentLevel?.targetDiamonds', '(this.currentLevel == null ? undefined : this.currentLevel.targetDiamonds)'),
    ],
    'game.js': [
        ('held?.key===key', '(held != null && held.key===key)'),
        ('result?.reason', '(result == null ? undefined : result.reason)'),
        ('t.clientX??t.x??t.pageX', 't.clientX != null ? t.clientX : t.x != null ? t.x : t.pageX'),
        ('t.clientY??t.y??t.pageY', 't.clientY != null ? t.clientY : t.y != null ? t.y : t.pageY'),
        ('e.changedTouches?.[0]', '(e.changedTouches == null ? undefined : e.changedTouches[0])'),
        ('e.touches?.[0]', '(e.touches == null ? undefined : e.touches[0])'),
        ('!e.touches?.length', '!(e.touches && e.touches.length)'),
        ('e.changedTouches?.some(t=>t.identifier===held.id)', '(e.changedTouches && e.changedTouches.some(t=>t.identifier===held.id))'),
    ]
}
if __name__ == '__main__':
    import sys
    root = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT
    for filename, replacements in REPLACEMENTS.items():
        p = root / filename
        source = p.read_text()
        for before, after in replacements:
            source = source.replace(before, after)
        if filename == 'src/MathUtils.js' and 'MathUtils.PI = Math.PI;' not in source:
            source = source.replace('GameGlobal.MathUtils = MathUtils;', 'MathUtils.PI = Math.PI;\nMathUtils.TWO_PI = Math.PI * 2;\nGameGlobal.MathUtils = MathUtils;')
        assert '?.' not in source and '??' not in source, filename
        p.write_text(source)
