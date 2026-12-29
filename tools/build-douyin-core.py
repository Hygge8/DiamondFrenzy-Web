from pathlib import Path
import re
root=Path(__file__).resolve().parent.parent
s=root/'js'
d=root/'douyin/src'
d.mkdir(parents=True, exist_ok=True)
for name in ['utils/MathUtils.js','entities/Entity.js','entities/Player.js','systems/TileArt.js','systems/LevelManager.js']:
    text=(s/name).read_text().replace('window.','GameGlobal.')
    if name.endswith('Entity.js'):
        text=text.replace('(function () {','(function () {\nconst MathUtils = GameGlobal.MathUtils;',1)
    if name.endswith('TileArt.js'):
        text=text.replace("document.createElement('canvas')","tt.createCanvas()")
        text=text.replace('const sprites = new Map();','const sprites = new Map();\n  const surfaces = new WeakMap();')
        text=text.replace('ctx.imageSmoothingEnabled = false;\n    return ctx;', 'ctx.imageSmoothingEnabled = false;\n    surfaces.set(ctx, canvas);\n    return ctx;')
        text=text.replace('target.canvas','surfaces.get(target)').replace('map.ctx.canvas','surfaces.get(map.ctx)')
        text=text.replace('ctx.canvas.width','level.viewportWidth').replace('ctx.canvas.height','level.viewportHeight')
    if name.endswith('LevelManager.js'):
        text=text.replace('ctx.canvas?.width','this.viewportWidth || ctx.canvas?.width').replace('ctx.canvas?.height','this.viewportHeight || ctx.canvas?.height')
    (d/Path(name).name).write_text(text)

# Douyin's production compiler in the CLI rejects ES2020 optional syntax.
import runpy
runpy.run_path(str(root / 'tools/lower-douyin-syntax.py'), run_name='__main__')
